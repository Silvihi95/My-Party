import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {area,geo,dist} from '../arcade/schladming-data.js';

const [demPath,osmPath,destination='assets/schladming']=process.argv.slice(2);
if(!demPath||!osmPath)throw Error('Aufruf: node scripts/import-schladming.mjs Höhenmodell.tif OSM-Ausschnitt-Ordner [Ausgabe]');
const {fromFile}=await import(process.env.SCHLADMING_GEOTIFF||'geotiff');
await mkdir(destination,{recursive:true});
const dem=await fromFile(demPath);
const image=await dem.getImage();
const [west,north]=image.getOrigin(),[dx,dz]=image.getResolution();
const xPixel=x=>(area.lon+x/area.mx-west)/dx;
const zPixel=z=>(area.lat-z/area.mz-north)/dz;
const x0=Math.floor(xPixel(area.x)),z0=Math.floor(zPixel(area.z));
const x1=Math.ceil(xPixel(area.x+(area.cols-1)*area.step))+1,z1=Math.ceil(zPixel(area.z+(area.rows-1)*area.step))+1;
const window=await image.readRasters({window:[x0,z0,x1,z1],interleave:true});
const width=x1-x0;
const grid=new Uint16Array(area.cols*area.rows);
for(let z=0;z<area.rows;z++)for(let x=0;x<area.cols;x++){
  const u=xPixel(area.x+x*area.step)-x0,v=zPixel(area.z+z*area.step)-z0;
  const a=Math.floor(u),b=Math.floor(v),t=u-a,s=v-b,i=b*width+a;
  grid[z*area.cols+x]=Math.round((window[i]*(1-t)+window[i+1]*t)*(1-s)+
    (window[i+width]*(1-t)+window[i+width+1]*t)*s);
}
await writeFile(join(destination,'hoehen.bin'),new Uint8Array(grid.buffer));
await dem.close();

const nodes=new Map(),ways=new Map(),relations=new Map();
for(const name of (await readdir(osmPath)).filter(file=>file.endsWith('.json')).sort()){
  const source=JSON.parse(await readFile(resolve(osmPath,name),'utf8'));
  for(const entry of source.elements){
    const indexed=entry.type==='node'?nodes:entry.type==='way'?ways:relations;
    if((indexed.get(entry.id)?.version||0)<=entry.version)indexed.set(entry.id,entry);
  }
}
const position=node=>geo(node.lat,node.lon).map(n=>Math.round(n*10)/10);
const geometry=way=>way.nodes.every(id=>nodes.has(id))?way.nodes.map(id=>position(nodes.get(id))):[];
const names=tags=>tags.name||tags['piste:name']||tags['name:de']||'';
const regional=(x,z)=>x>-10500&&x<11900&&z>-3890&&z<7200;
const height=(x,z)=>grid[Math.round((z-area.z)/area.step)*area.cols+Math.round((x-area.x)/area.step)]||0;
function center(points){
  const n=points.length;
  return points.reduce(([x,z],p)=>[x+p[0]/n,z+p[1]/n],[0,0]).map(n=>Math.round(n*10)/10);
}
function reduce(points,tolerance=2.3){
  if(points.length<3)return points;
  const a=points[0],b=points.at(-1),dx=b[0]-a[0],dz=b[1]-a[1],span=dx*dx+dz*dz;
  let max=tolerance,index=0;
  for(let i=1;i<points.length-1;i++){
    const [x,z]=points[i],f=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(span||1)));
    const d=dist(x,z,a[0]+dx*f,a[1]+dz*f);
    if(d>max){max=d;index=i;}
  }
  return index?[...reduce(points.slice(0,index+1),tolerance).slice(0,-1),...reduce(points.slice(index),tolerance)]:[a,b];
}
const routeTags=new Map();
for(const {tags={},members=[]} of relations.values()){
  if(!tags['piste:type']?.split(';').includes('downhill'))continue;
  for(const m of members)if(m.type==='way'){
    const existing=routeTags.get(m.ref);
    if(!existing||(!existing['piste:ref']&&tags['piste:ref']))routeTags.set(m.ref,tags);
  }
}

const pistes=[],lifts=[],features=[],buildings=[],water=[],land=[];
const buildingSeen=new Set();
function pointFeature(id,tags,x,z,footprint){
  if(!profiles(taggable(tags),x,z))return;
  const name=names(tags);
  if(!name)return;
  const kind=tags.natural==='peak'?'peak':tags.place?'town':tags.aerialway==='station'?'station':'hut';
  if(features.some(f=>f.name===name&&dist(x,z,f.x,f.z)<50))return;
  features.push({id,name,kind,x,z,...(footprint?{footprint}:{})});
}
const taggable=tags=>tags.natural==='peak'||['town','village'].includes(tags.place)||tags.aerialway==='station'||
  tags.tourism==='alpine_hut'||tags.amenity==='restaurant';
const profiles=(tag,x,z)=>tag&&regional(x,z);
for(const node of nodes.values()){
  if(!node.tags||!taggable(node.tags))continue;
  pointFeature('n'+node.id,node.tags,...position(node));
}
for(const {id,tags={},nodes:ids} of ways.values()){
  const route=routeTags.get(id)||{}, data={...route,...tags};
  const isPiste=data['piste:type']?.split(';').includes('downhill');
  const isLift=['gondola','chair_lift','mixed_lift','cable_car','drag_lift','t-bar','platter','rope_tow','magic_carpet'].includes(tags.aerialway);
  const isWater=tags.waterway==='river'&&tags.name==='Enns';
  const isForest=tags.landuse==='forest'||tags.natural==='wood';
  const isBuilding=Boolean(tags.building)&&['house','residential','apartments','hotel','commercial','yes','church','retail','public'].includes(tags.building);
  const named=taggable(tags)||id===197541353;
  if(!isPiste&&!isLift&&!isWater&&!isForest&&!isBuilding&&!named)continue;
  const way={nodes:ids},points=geometry(way);
  if(points.length<2||!points.some(p=>regional(...p)))continue;
  const [x,z]=center(points);
  if(isPiste&&tags.area!=='yes'){
    const routeName=data['piste:name']||data.name||'';
    const ref=String(data['piste:ref']||data.ref||'');
    const grade=data['piste:difficulty']||'unknown';
    const track=reduce(points,2.1);
    if(track.some((p,i)=>i&&dist(...p,...track[i-1])>5))pistes.push({id,ref,name:routeName,grade,points:track});
  }
  if(isLift){
    const track=reduce(points,1.3);
    if(dist(...track[0],...track.at(-1))>24)lifts.push({id,name:names(tags)||tags.ref||'Lift '+id,type:tags.aerialway,points:track});
  }
  if(isWater)water.push(reduce(points,2.8));
  if(isForest&&points.length>6&&ids[0]===ids.at(-1))land.push(reduce(points,8));
  if(named){
    const footprint=id===197541353?points:undefined;
    if(id===197541353){
      for(let i=features.length-1;i>=0;i--)if(features[i].name==='Hochalm'&&dist(x,z,features[i].x,features[i].z)<75)features.splice(i,1);
    }
    pointFeature('w'+id,tags,x,z,footprint);
  }
  if(isBuilding&&ids[0]===ids.at(-1)&&points.length>=4&&height(x,z)<1010&&x>-4200&&x<9950&&z<2400){
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
    const key=Math.round(x/4)+':'+Math.round(z/4);
    if(w>6&&d>5&&w<150&&d<140&&!buildingSeen.has(key)){
      buildings.push([x,z,Math.round(w),Math.round(d),Number(tags['building:levels']||0),tags.building==='church'?1:0]);
      buildingSeen.add(key);
    }
  }
}

const bounds=[-10500,-4150,11200,7390];
const starts=[{id:'hochalm',name:'Hochalm · Reiteralm',...(()=>{const [x,z]=geo(47.36689,13.59697);return {x,z};})(),yaw:Math.PI}];
const result={source:'OpenStreetMap, 22.12.2026',bounds,pistes,lifts,features,buildings,water,land,starts};
await writeFile(join(destination,'geografie.json'),JSON.stringify(result));
console.log({tiles:await readdir(osmPath).then(v=>v.length),pistes:pistes.length,lifts:lifts.length,features:features.length,buildings:buildings.length,forest:land.length});
