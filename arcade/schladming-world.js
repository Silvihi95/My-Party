import {T,box,cylinder,coat,glow,piece,bulk} from './world.js';
import {random} from './core.js';
import {area,clamp,dist,grades,terrainTile,project} from './schladming-data.js';

const DAYS={
  morning:{sky:0xa8cde4,haze:0xc2d5e7,sun:0xffe6c6,power:2.05,ground:0x9cadbd},
  noon:{sky:0x7bb1d5,haze:0xc4ddeb,sun:0xfff0d7,power:2.4,ground:0x9eb7c9},
  dusk:{sky:0x7b82a2,haze:0xd9a6a0,sun:0xff9662,power:2.04,ground:0x7584ae}
};
const pineShape=new T.ConeGeometry(1,1,7);
const stoneShape=new T.DodecahedronGeometry(1,0);
const grove=new T.MeshLambertMaterial({vertexColors:false});
const dots=Math.floor(terrainTile/36);
const tileKey=(x,z)=>Math.floor(x/terrainTile)+':'+Math.floor(z/terrainTile);
const woodland=0x344c50;
const snow=0xe3edf1;
const groomed=0xf5f8fc;
const ledge=0x596573;
const pasture=0xa8b5a8;
const stationTint=0x4c7085;
const tech=0x263e50;
const timber=0x775142;
const metal=0x4b5e6d;
const ice=0x91c3d6;
const ash=0x899aa4;

function generatedGrain(){
  const n=96, data=new Uint8Array(n*n*4), rand=random(44);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const c=Math.min(255,Math.round((.951+rand()*.041+Math.sin(x*.48+y*.11)*.010)*255));
    data.set([c,c,Math.min(255,c+2),255],(y*n+x)*4);
  }
  const texture=new T.DataTexture(data,n,n);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;texture.needsUpdate=true;
  return texture;
}

function slopesGeometry(atlas,tx,tz,segments,near){
  const n=segments+1, array=[],colors=[],uv=[],triangles=[],normals=[];
  const snowColor=new T.Color(snow),iceColor=new T.Color(groomed),rock=new T.Color(ledge),soil=new T.Color(pasture),
    forestColor=new T.Color(0x738a89);
  const c=new T.Color();
  const interval=terrainTile/segments;
  for(let rz=0;rz<n;rz++)for(let rx=0;rx<n;rx++){
    const x=tx*terrainTile+rx*interval,z=tz*terrainTile+rz*interval;
    const h=atlas.height(x,z);
    const sx=(atlas.height(x-22,z)-atlas.height(x+22,z))/44,sz=(atlas.height(x,z-22)-atlas.height(x,z+22))/44;
    const slope=Math.hypot(sx,sz),length=Math.hypot(sx,1,sz);
    const shape=.5+.3*Math.cos(x*.023+z*.007)*Math.sin(z*.012-x*.008)+.2*Math.sin(x*.052-z*.072);
    const base=clamp((987-h)/380,0,.62),rockAmount=clamp((slope-.47)*(.9+shape*.83),0,.87);
    c.copy(snowColor).lerp(soil,base).lerp(rock,rockAmount).multiplyScalar(.96+shape*.09);
    const belt=clamp((h-930)/190,0,1)*clamp((1780-h)/290,0,1);
    c.lerp(forestColor,belt*(.07+shape*.21)*clamp(slope*2.35,.17,1));
    if(near){
      const piste=atlas.nearPiste(x,z);
      if(piste&&piste.distance<31)c.lerp(iceColor,(1-piste.distance/31)*.8);
    }
    array.push(x,h,z);colors.push(c.r,c.g,c.b);uv.push(x/14,z/14);
    normals.push(sx/length,1/length,sz/length);
  }
  for(let z=0;z<segments;z++)for(let x=0;x<segments;x++){
    const a=z*n+x,b=a+n;
    triangles.push(a,b,a+1,b,b+1,a+1);
  }
  const perimeter=[];
  for(let i=0;i<segments;i++)perimeter.push(i,i*n+segments,segments*n+segments-i,(segments-i)*n);
  for(let side=0;side<4;side++)for(let i=0;i<segments;i++){
    const a=perimeter[i*4+side],b=perimeter[((i+1)%segments)*4+side]??a;
    const next=i===segments-1?perimeter[(side+1)%4]:b;
    const o=array.length/3, p=a*3,q=next*3;
    array.push(array[p],array[p+1]-90,array[p+2],array[q],array[q+1]-90,array[q+2]);
    colors.push(...colors.slice(p,p+3),...colors.slice(q,q+3));
    normals.push(...normals.slice(p,p+3),...normals.slice(q,q+3));
    uv.push(...uv.slice(a*2,a*2+2),...uv.slice(next*2,next*2+2));
    triangles.push(a,next,o,next,o+1,o,o,next,a,o,o+1,next);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(array,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geometry.setIndex(triangles);
  return geometry;
}

function featureBuckets(atlas){
  const cells=new Map();
  function get(x,z){
    const key=tileKey(x,z);
    if(!cells.has(key))cells.set(key,{buildings:[],landmarks:[],paths:[],water:[],forest:[]});
    return cells.get(key);
  }
  for(const building of atlas.buildings)get(building[0],building[1]).buildings.push(building);
  for(const landmark of atlas.features)if(landmark.kind==='hut'&&atlas.height(landmark.x,landmark.z)>970)get(landmark.x,landmark.z).landmarks.push(landmark);
  for(const station of atlas.stations)get(station.x,station.z).landmarks.push({...station,kind:'lift'});
  function scatter(segments,key){
    for(const segment of segments){
      const [a,b]=segment;
      const count=Math.ceil(dist(...a,...b)/18);
      for(let i=0;i<count;i++){
        const s=i/count,t=(i+1)/count;
        const p=[a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s];
        const q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        get((p[0]+q[0])/2,(p[1]+q[1])/2)[key].push([p,q,...segment.slice(2)]);
      }
    }
  }
  for(const piste of atlas.pistes)scatter(piste.points.slice(1).map((b,i)=>[piste.points[i],b,piste]),'paths');
  for(const river of atlas.water)scatter(river.slice(1).map((b,i)=>[river[i],b]),'water');
  for(const poly of atlas.land){
    const xx=poly.map(p=>p[0]),zz=poly.map(p=>p[1]);
    const minx=Math.floor(Math.min(...xx)/terrainTile),maxx=Math.floor(Math.max(...xx)/terrainTile);
    const minz=Math.floor(Math.min(...zz)/terrainTile),maxz=Math.floor(Math.max(...zz)/terrainTile);
    for(let x=minx;x<=maxx;x++)for(let z=minz;z<=maxz;z++)get(x*terrainTile,z*terrainTile).forest.push(poly);
  }
  return (x,z)=>get(x*terrainTile,z*terrainTile);
}

function inside(poly,x,z){
  let odd=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])odd=!odd;
  }
  return odd;
}
const forests=(cells,x,z)=>cells.some(poly=>inside(poly,x,z));

function ribbon(parent,atlas,segments,material,isWater=false){
  if(!segments.length)return;
  const vertices=[];
  for(const [a,b,piste] of segments){
    const w=isWater?7:(grades[piste.grade]||grades.unknown).width*.94;
    const s=dist(...a,...b)||1,dx=(b[1]-a[1])*w/s,dz=(a[0]-b[0])*w/s;
    const v=(p,sign)=>{
      const x=p[0]+dx*sign,z=p[1]+dz*sign;
      return [x,atlas.height(x,z)+(isWater?.77:.29),z];
    };
    const left=v(a,-1),right=v(a,1),c=v(b,-1),d=v(b,1);
    vertices.push(...left,...c,...right,...right,...c,...d);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  mesh.receiveShadow=true;parent.add(mesh);
}

function sign(parent,resources,text,pos,size=3.1,fill='#1d4058',yaw=0){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=112;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=fill;ctx.fillRect(0,0,512,112);
  ctx.strokeStyle='#e3f4fc';ctx.lineWidth=4;ctx.strokeRect(5,5,502,102);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='800 44px system-ui';ctx.fillStyle='#f7fbff';
  ctx.fillText(text,256,57,478);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;resources.add(tex);
  const face=piece(parent,new T.PlaneGeometry(size,size*.21875),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),...pos);
  face.rotation.y=yaw;
  return face;
}

function timberRoof(parent,x,eave,z,width,depth,tilt,color){
  const run=width*.5, rise=Math.tan(tilt)*run, panel=(run+.54)/Math.cos(tilt);
  for(const s of [-1,1]){
    const geometry=new T.BufferGeometry(),front=z+s*depth*.5;
    geometry.setAttribute('position',new T.Float32BufferAttribute([
      x-run,eave-.12,front,x+run,eave-.12,front,x,eave+rise,front
    ],3));geometry.computeVertexNormals();
    parent.add(new T.Mesh(geometry,new T.MeshLambertMaterial({color:0x906646,side:T.DoubleSide})));
  }
  for(const side of [-1,1]){
    const y=eave+rise*.5;
    const roof=piece(parent,box(),coat(color),x+side*run*.5,y,z,panel,.23,depth+1.52);
    roof.rotation.z=-side*tilt;
    const cap=piece(parent,box(),coat(0xe4eff5),roof.position.x,y+.16,z,panel-.05,.22,depth+1.49);
    cap.rotation.z=roof.rotation.z;
  }
}
function chalet(parent,terrain,feature,detailed,resources){
  const land=terrain.height(feature.x,feature.z);
  const root=new T.Group();root.position.set(feature.x,land,feature.z);parent.add(root);
  root.rotation.y=detailed?.48:.35;
  const back=coat(timber), siding=coat(0xa87953), frame=coat(0x513f38), panes=glow(0xf5daba), footing=coat(0x838388);
  const w=detailed?43:8.2,d=detailed?25:11,h=detailed?5.3:3.1;
  piece(root,box(),footing,0,-1.7,0,w+.36,3.8,d+.40);
  piece(root,box(),back,0,h*.5,0,w,h,d);
  if(detailed)piece(root,box(),coat(0xd0c6b8),w*.502,1.95,-3,.12,3.8,16.9);
  if(detailed)piece(root,box(),siding,-2,h*.75,d*.17,17,h*.48,22);
  timberRoof(root,0,h+.13,0,w,d,detailed?.24:.39,0x303f4b);
  if(detailed){
    timberRoof(root,-.2,3.98,13,16,10,.38,0x3c4651);
    for(const x of [-7,6])piece(root,box(),footing,x,h+3.1,-3,1.08,4.2,1.22);
  }
  for(const side of [-1,1]){
    const z=side*(d/2+.065);
    for(let i=0;i<(detailed?12:5);i++){
      const y=.42+i*(h-.55)/(detailed?12:5);
      piece(root,box(),i%2?siding:back,0,y,z,w,.135,.12);
    }
    for(let x=-w/2+1.9;x<w/2-1.25;x+=detailed?3.8:3.3)for(let y=1.65;y<h-1;y+=2.95){
      if(side===1&&Math.abs(x)<1.9&&y<2)continue;
      piece(root,box(),frame,x,y,z+side*.06,1.5,1.45,.16);
      piece(root,box(),panes,x,y,z+side*.151,1.19,1.12,.08);
      piece(root,box(),back,x,y,z+side*.205,.09,1.14,.055);
      piece(root,box(),back,x,y,z+side*.205,1.19,.079,.055);
      if(detailed){
        for(const s of [-1,1])piece(root,box(),coat(0x385653),x+s*.91,y,z+side*.13,.43,1.34,.08);
        piece(root,box(),coat(0xdce9ee),x,y-.72,z+side*.23,1.79,.11,.34);
      }
    }
  }
  piece(root,box(),frame,0,1.28,d/2+.12,2.2,2.58,.2);
  if(!detailed)return;
  const terrace=new T.Group();root.add(terrace);terrace.position.set(1,.27,23.5);
  piece(terrace,box(),coat(0x7c604b),0,-.17,0,40,.36,20);
  for(let i=-19;i<=19;i++){
    piece(terrace,box(),coat(i%2?0xa4764e:0x96704e),i,.045,0,.94,.055,14.9);
    if(i%2===0)piece(terrace,cylinder(),frame,i,.61,7.23,.085,1.25,.085);
  }
  for(const y of [.35,.97])piece(terrace,box(),frame,0,y,7.23,29,.12,.15);
  for(const x of [-10,-5,0,5,10])for(const z of [-3.6,2.35]){
    piece(terrace,box(),coat(0xbc8760),x,.71,z,2.78,.125,1.13);
    for(const side of [-1,1]){
      piece(terrace,box(),back,x,.40,z+side*.92,2.6,.105,.32);
      for(const end of [-1,1])piece(terrace,box(),frame,x+end*.92,.29,z+side*.55,.11,.60,.12);
    }
  }
  for(const [x,z] of [[-11,4.4],[-5,3.5],[3,4.1],[10,4.5]]){
    piece(terrace,cylinder(),frame,x,1.14,z,.045,2.26,.045);
    piece(terrace,cylinder(0,1,8),coat(0xac4742),x,2.08,z,1.65,.43,1.65);
  }
  const glass=new T.MeshPhongMaterial({color:0x7d9aaa,transparent:true,opacity:.26,depthWrite:false});
  for(let z=-6;z<8;z+=2.6){
    piece(terrace,box(),glass,19.7,.78,z,.06,1.32,2.55);
    piece(terrace,box(),frame,19.73,.78,z-1.28,.08,1.44,.079);
  }
  // The barrel bar and terrace are independent game models, built from public descriptions.
  const barrel=new T.Group();terrace.add(barrel);barrel.position.set(-16,.11,-4.65);
  const hull=piece(barrel,cylinder(2.15,2.15,24),back,0,2.11,0,1,4.7,1);
  hull.rotation.x=Math.PI/2;
  for(const z of [-1.66,1.66]){
    const rim=piece(barrel,new T.TorusGeometry(2.15,.095,6,24),coat(metal),0,2.11,z);
    rim.rotation.z=.2;
  }
  piece(barrel,box(),panes,0,2.05,2.39,2.00,1.38,.12);
  for(const x of [-.63,0,.63])piece(barrel,box(),frame,x,2.05,2.46,.095,1.36,.1);
  sign(barrel,resources,'FASSLBAR',[0,3.67,2.46],3.1,'#663f31');
  sign(root,resources,'HOCHALM',[0,5.25,18.19],8.3,'#674130');
  sign(root,resources,'2  REITERALM-ABFAHRT',[14,1.8,34],4.7,'#9b3e31',-.28);
}

function stationModel(group,atlas,station,resources){
  const p=station.lift.path.at(station.index?station.lift.path.length:0);
  const y=atlas.height(p.x,p.z);
  const root=new T.Group();root.position.set(p.x,y,p.z);root.rotation.y=p.yaw;group.add(root);
  const high=['chair_lift','mixed_lift','cable_car','gondola'].includes(station.lift.type);
  const w=high?8.7:3.3, h=high?5.0:2.1,d=high?9.8:3.2;
  piece(root,box(),coat(ash),0,-.55,0,w,.93,d);
  piece(root,box(),coat(stationTint),0,h*.57,0,w,h*.48,d);
  const facade=station.index?5.4:-5.4;
  for(const s of [-1,1]){
    piece(root,box(),coat(metal),s*w*.43,h*.35,0,.53,h*.8,d*.75);
    if(high)piece(root,box(),coat(ice,true),s*w*.51,h*.66,0,.085,1.15,d*.79);
  }
  piece(root,box(),coat(0xdce9ef),0,h*.84,0,w+.57,.35,d+.46);
  sign(root,resources,station.lift.name,[0,h*.8,facade*.86],high?7.2:3.65,'#24425b',station.index?0:Math.PI);
  if(high){
    const l=piece(root,cylinder(.9,.9,16),coat(tech),0,h*.49,facade*.55);
    l.rotation.x=Math.PI/2;
    for(const s of [-1,1])piece(root,box(),coat(0xea8b4e),s*2,.41,facade*.8,.32,.82,.39);
  }
}

function details(group,atlas,cells,tx,tz,quality,resources){
  const rng=random((tx+41)*3739+(tz+53)*21871);
  const trees=[],caps=[],trunks=[],boulders=[],homes=[],roof=[],lights=[],marks=[];
  const low=quality==='low', stride=low?32:25;
  const lodge=atlas.features.find(f=>f.id==='w197541353');
  for(let i=12;i<terrainTile;i+=stride)for(let j=12;j<terrainTile;j+=stride){
    if(rng()<.53)continue;
    const x=tx*terrainTile+i+(rng()-.5)*stride,z=tz*terrainTile+j+(rng()-.5)*stride,h=atlas.height(x,z);
    if(h<905||h>1965||lodge&&dist(x,z,lodge.x,lodge.z)<51)continue;
    if(cells.landmarks.some(p=>dist(x,z,p.x,p.z)<34))continue;
    const piste=atlas.nearPiste(x,z);
    if(piste&&piste.distance<(grades[piste.piste.grade]||grades.unknown).width+11)continue;
    const chaletTrees=lodge&&z<lodge.z+6&&dist(x,z,lodge.x,lodge.z)<150;
    if(!chaletTrees&&!forests(cells.forest,x,z)&&rng()<.89)continue;
    const s=6+rng()*13, rotation=rng()*6.28, normalTint=rng()>.45?0x284b44:woodland;
    trunks.push([x,h+s*.36,z,s*.041,s*.71,s*.042,0,0x6a5651]);
    for(let n=0;n<(low?2:3);n++){
      const radius=s*(.25-.051*n),y=h+s*(.48+n*.153);
      trees.push([x,y,z,radius,s*.58,radius,rotation+n*.4,normalTint]);
      caps.push([x+.065,y+s*.085,z,radius*.80,s*.43,radius*.88,rotation+n*.4,0xe4eff5]);
    }
    if(rng()<.055)boulders.push([x+2,h+.33,z-1,s*.14,s*.20,s*.19,rotation,0x62707d]);
  }
  for(const [x,z,w,d,stories,church] of cells.buildings){
    const p=atlas.height(x,z),h=stories?Math.min(stories*3.1,19):Math.min(11,2.4+Math.min(w,d)*.38);
    const color=[0xebdcc8,0xe4e8e8,0xcbb9a6,0xc9d2d7,0xb7b9b5][Math.floor(rng()*5)];
    homes.push([x,p+h/2-.45,z,w,h,d,0,color]);
    roof.push([x,p+h-.16+Math.min(w,d)*.12,z,w*.73,Math.min(w,d)*.37,d*.74,Math.PI*.25,
      rng()>.48?0x78838c:0x9a8d87]);
    if(w>12&&d>8&&z>-1990&&z<480)lights.push([x,p+h*.56,z+d*.501,Math.min(w*.61,6.1),.43,.055,0,0xd7b68d]);
    if(church){
      homes.push([x+w*.21,p+h*1.04,z-d*.28,Math.max(w*.22,3),h*1.40,Math.max(d*.22,3),0,0xe1e0d1]);
      roof.push([x+w*.21,p+h*1.92,z-d*.28,w*.21,h*.64,d*.20,Math.PI*.25,0x485c68]);
    }
  }
  for(let i=0;i<cells.paths.length;i+=7){
    const [a,b,piste]=cells.paths[i], w=(grades[piste.grade]||grades.unknown).width;
    if(i%14===0&&piste.ref){
      for(const side of [-1,1]){
        const d=dist(...a,...b)||1,x=a[0]+(b[1]-a[1])*w*side/d,z=a[1]+(a[0]-b[0])*w*side/d;
        const h=atlas.height(x,z);
        marks.push([x,h+.62,z,.076,1.25,.076,0,piste.grade==='easy'?0x3b86ba:piste.grade==='advanced'?0x3d465c:0xbc564d]);
      }
    }
  }
  const white=coat(0xffffff);
  bulk(group,pineShape,grove,trees);bulk(group,pineShape,white,caps);
  bulk(group,cylinder(1,1,7),white,[...trunks,...marks]);
  bulk(group,stoneShape,white,boulders);
  bulk(group,box(),white,homes);bulk(group,cylinder(0,1,4),white,roof);
  if(!low)bulk(group,box(),glow(0xffffff),lights);
  const stationSites=[];
  for(const feature of cells.landmarks){
    if(feature.kind==='lift'){
      if(!stationSites.some(p=>dist(p.x,p.z,feature.x,feature.z)<12)){
        stationSites.push(feature);stationModel(group,atlas,feature,resources);
      }
      continue;
    }
    const highlight=feature.id==='w197541353';
    chalet(group,atlas,feature,highlight,resources);
    if(!highlight&&!low&&feature.name.length<29)sign(group,resources,feature.name,
      [feature.x,atlas.height(feature.x,feature.z)+2.35,feature.z+6.6],5.4,'#714b3e');
  }
  const seen=new Set();
  for(const [p,,track] of cells.paths){
    if(!track.ref||seen.has(track.id)||seen.size>9)continue;
    seen.add(track.id);
    const yaw=Math.atan2(track.points[1][0]-track.points[0][0],track.points[1][1]-track.points[0][1]);
    const w=(grades[track.grade]||grades.unknown).width;
    const x=p[0]+Math.cos(yaw)*(w+2.6),z=p[1]-Math.sin(yaw)*(w+2.6),h=atlas.height(x,z);
    piece(group,cylinder(),coat(metal),x,h+1.24,z,.095,2.48,.095);
    const fill=track.grade==='easy'?'#216791':track.grade==='advanced'?'#35354a':'#963e31';
    sign(group,resources,[track.ref,track.name].filter(Boolean).join('  '),[x,h+2.44,z],5.2,fill,yaw+Math.PI);
  }
}

function cableAt(atlas,lift,s){
  const p=lift.path.at(s),l=lift.path.length,start=lift.path.points[0],end=lift.path.points.at(-1);
  const height=atlas.height(...start)+(atlas.height(...end)-atlas.height(...start))*s/l;
  const clearance=['gondola','chair_lift','cable_car','mixed_lift'].includes(lift.type)?16:4;
  return {...p,y:Math.max(height+clearance*.72,atlas.height(p.x,p.z)+clearance*(.45+.51*Math.sin(Math.PI*s/l)))};
}
export function liftPosition(atlas,lift,s){return cableAt(atlas,lift,s);}

function liftScene(scene,atlas,quality){
  const nearby=new Map(),moving=[];
  const pylonGeo=cylinder(1,1,7),cableMaterial=coat(0x41586b),white=coat(0xffffff);
  const bodyGeometry=new T.BoxGeometry(1,1,1);
  const shellMaterial=coat(0xa64149,true),windowMaterial=coat(0x82acc3,true),chairMaterial=coat(0x3d5868),stemMaterial=coat(0x5e7180);
  const active=new T.Group();active.visible=false;scene.add(active);
  piece(active,box(),shellMaterial,0,-.45,0,2.5,.20,1.62);
  piece(active,box(),stemMaterial,0,1.18,0,.12,1.53,.115);
  const chair=piece(active,box(),chairMaterial,0,.02,-.73,2.5,.88,.13);
  const cabin=new T.Group();active.add(cabin);
  piece(cabin,box(),shellMaterial,0,1.02,0,2.6,.18,1.67);
  for(const s of [-1,1])for(const x of [-1.22,1.22])piece(cabin,box(),shellMaterial,x,.28,s*.76,.12,1.38,.13);
  piece(cabin,box(),new T.MeshPhongMaterial({color:0x83aabc,transparent:true,opacity:.32,depthWrite:false}),0,.28,-.79,2.37,1.27,.065);
  for(const lift of atlas.lifts){
    const l=lift.path.length,count=Math.max(2,Math.ceil(l/225));
    const coords=[];
    for(let k=0;k<=count*4;k++){
      const p=cableAt(atlas,lift,l*k/(count*4));
      coords.push(new T.Vector3(p.x,p.y-.65*Math.sin((k%4)/4*Math.PI),p.z));
    }
    const curve=new T.CatmullRomCurve3(coords);
    const group=new T.Group();scene.add(group);
    piece(group,new T.TubeGeometry(curve,count*5,.078,4,false),cableMaterial,0,0,0);
    const towers=[],beams=[];
    for(let i=1;i<count;i++){
      const p=cableAt(atlas,lift,l*i/count),base=atlas.height(p.x,p.z),h=p.y-base;
      towers.push([p.x,base+h*.49,p.z,.24,h,.28,0,0x59707a]);
      beams.push([p.x,p.y-.14,p.z,3.8,.22,.23,p.yaw,0x5a6e78]);
    }
    bulk(group,pylonGeo,white,towers);bulk(group,box(),white,beams);
    const cabinLift=['gondola','cable_car','mixed_lift'].includes(lift.type);
    const seats=['gondola','cable_car','mixed_lift','chair_lift'].includes(lift.type);
    if(seats){
      const size=Math.max(2,Math.ceil(l/(quality==='low'?470:328)));
      const lower=new T.InstancedMesh(bodyGeometry,cabinLift?shellMaterial:chairMaterial,size);
      const top=new T.InstancedMesh(bodyGeometry,cabinLift?windowMaterial:stemMaterial,size);
      lower.instanceMatrix.setUsage(T.DynamicDrawUsage);top.instanceMatrix.setUsage(T.DynamicDrawUsage);
      lower.frustumCulled=top.frustumCulled=false;group.add(lower,top);
      moving.push({group,lift,count:size,cabin:cabinLift,lower,top});
    }
    const range=lift.path.points.reduce(([a,b,c,d],[x,z])=>[Math.min(a,x),Math.min(b,z),Math.max(c,x),Math.max(d,z)],[Infinity,Infinity,-Infinity,-Infinity]);
    nearby.set(group,range);
  }
  const dummy=new T.Object3D();
  function place(mesh,i,p,y,sx,sy,sz){
    dummy.position.set(p.x,p.y+y,p.z);dummy.rotation.set(0,p.yaw,0);
    dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  return {frame(time,x,z,ride){
    for(const [group,[a,b,c,d]] of nearby)group.visible=x>=a-3500&&x<=c+3500&&z>=b-3500&&z<=d+3500;
    for(const {group,lift,count,cabin,lower,top} of moving){
      if(!group.visible)continue;
      for(let i=0;i<count;i++){
        const s=((i/count+time*(i%2?.0039:-.0039))%1+1)%1;
        const p=liftPosition(atlas,lift,lift.path.length*s);
        p.x+=Math.cos(p.yaw)*(i%2?1.32:-1.32);p.z-=Math.sin(p.yaw)*(i%2?1.32:-1.32);
        place(lower,i,p,cabin?-2.28:-2.42,cabin?2.45:2.32,cabin?.86:.22,cabin?1.51:.67);
        place(top,i,p,cabin?-1.57:-1.30,cabin?2.30:.10,cabin?.61:2.11,cabin?1.41:.1);
      }
      lower.instanceMatrix.needsUpdate=top.instanceMatrix.needsUpdate=true;
    }
    active.visible=Boolean(ride);
    if(ride){
      active.position.set(ride.x,ride.y-2.40,ride.z);active.rotation.y=ride.yaw;
      cabin.visible=['gondola','cable_car','mixed_lift'].includes(ride.lift.type);
      chair.visible=!cabin.visible;
    }
  }};
}

function snowfall(scene,quality){
  const n=quality==='low'?115:245,data=new Float32Array(n*3);
  const attr=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage),geometry=new T.BufferGeometry();
  geometry.setAttribute('position',attr);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(16,16,1,16,16,15);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,32,32);
  const map=new T.CanvasTexture(canvas);
  const material=new T.PointsMaterial({map,color:0xe6f4ff,size:.35,transparent:true,depthWrite:false});
  const flakes=new T.Points(geometry,material);flakes.frustumCulled=false;scene.add(flakes);
  const rng=random(827),seed=Array.from({length:n},()=>[rng()*66,rng()*23,rng()*65,1+rng()*3]);
  return {map,draw(t,x,y,z,snow){
    material.opacity=snow*.76;
    for(let i=0;i<n;i++){
      const [a,b,c,v]=seed[i];
      attr.setXYZ(i,x+((a+t*v)%66)-33,y+((b+23000-t*v*.7)%23+23)%23-7,z+c-25);
    }
    attr.needsUpdate=true;
  }};
}

export function schladmingScene(atlas,quality){
  const scene=new T.Scene(),sky=new T.Color(DAYS.noon.sky),haze=new T.Color(DAYS.noon.haze);
  scene.background=sky;scene.fog=new T.Fog(haze,1400,22500);
  const domeMaterial=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{uSky:{value:sky},uHaze:{value:haze},uSun:{value:new T.Color(DAYS.noon.sun)}},
    vertexShader:`
      varying vec3 vRadius;
      void main(){vRadius=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec3 vRadius;
      uniform vec3 uSky,uHaze,uSun;
      void main(){
        vec3 ray=normalize(vRadius);
        float rise=smoothstep(-.05,.74,ray.y);
        vec3 color=mix(uHaze,uSky*.66,rise);
        vec2 p=ray.xz/(max(.0,ray.y)+.4);
        float cloud=sin(p.x*3.1+p.y*4.74)+sin(p.x*7.9-p.y*2.7)*.32;
        color=mix(color,uHaze*.94,smoothstep(.72,1.28,cloud)*rise*(1.-rise)*.88);
        float sun=max(.0,dot(normalize(vec3(-.72,.35,-.51)),ray));
        color+=uSun*pow(sun,36.)*.23;
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const dome=piece(scene,new T.SphereGeometry(19500,24,16),domeMaterial,0,0,0);
  dome.frustumCulled=false;dome.renderOrder=-110;
  const sun=new T.DirectionalLight(0xffe6c6,2.1);
  const hemi=new T.HemisphereLight(0xf1f7ff,0xaec1ce,1.65);
  sun.position.set(-3100,3800,-2450);scene.add(hemi,sun,sun.target);
  const grain=generatedGrain(),terrainFar=new T.MeshLambertMaterial({vertexColors:true});
  const terrainNear=new T.MeshLambertMaterial({vertexColors:true,map:grain});
  const pisteMaterial=new T.MeshLambertMaterial({color:0xeaf0f6,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
  const waterMaterial=new T.MeshPhongMaterial({color:0x527887,side:T.DoubleSide,shininess:56});
  const bins=featureBuckets(atlas),tiles=new Map(),overlays=new Map(),pending=[];
  const minX=Math.floor(area.x/terrainTile),maxX=Math.ceil((area.x+(area.cols-1)*area.step)/terrainTile);
  const minZ=Math.floor(area.z/terrainTile),maxZ=Math.ceil((area.z+(area.rows-1)*area.step)/terrainTile);
  for(let z=minZ;z<maxZ;z++)for(let x=minX;x<maxX;x++){
    const mesh=new T.Mesh(slopesGeometry(atlas,x,z,quality==='low'?7:9,false),terrainFar);
    scene.add(mesh);tiles.set(x+':'+z,{x,z,mesh});
  }
  function load(tile){
    const id=tile.x+':'+tile.z, group=new T.Group(),props=new T.Group(),textures=new Set();
    const mesh=new T.Mesh(slopesGeometry(atlas,tile.x,tile.z,quality==='high'?dots*2:dots,true),terrainNear);
    mesh.receiveShadow=true;group.add(mesh,props);
    const cell=bins(tile.x,tile.z);
    ribbon(props,atlas,cell.paths,pisteMaterial);
    ribbon(props,atlas,cell.water,waterMaterial,true);
    details(props,atlas,cell,tile.x,tile.z,quality,textures);
    scene.add(group);tile.mesh.visible=false;
    overlays.set(id,{tile,group,textures});
  }
  function release({tile,group,textures}){
    group.removeFromParent();tile.mesh.visible=true;
    group.traverse(object=>{
      if(object.isInstancedMesh)object.dispose();
      if(object.geometry?.type==='PlaneGeometry'||object.geometry?.type==='BufferGeometry')object.geometry.dispose();
      if(object.material?.map&&textures.has(object.material.map))object.material.dispose();
    });
    for(const texture of textures)texture.dispose();
  }
  let previous='',activeRoute=null,lights=false;
  function stream(x,z,immediate=false){
    const k=tileKey(x,z);
    if(k!==previous){
      previous=k;pending.length=0;
      const [a,b]=k.split(':').map(Number),radius=quality==='high'?2:1, wanted=new Map();
      for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
        const id=(a+dx)+':'+(b+dz), tile=tiles.get(id);
        if(tile)wanted.set(id,{tile,d:Math.abs(dx)+Math.abs(dz)});
      }
      for(const [id,value] of overlays)if(!wanted.has(id)){release(value);overlays.delete(id);}
      for(const [id,value] of wanted)if(!overlays.has(id))pending.push(value);
      pending.sort((a,b)=>a.d-b.d);
    }
    const count=immediate?Math.min(2,pending.length):Math.min(1,pending.length);
    for(let i=0;i<count;i++)load(pending.shift().tile);
  }
  const lift=liftScene(scene,atlas,quality),flakes=snowfall(scene,quality);
  if(quality==='high'){
    lights=true;sun.castShadow=true;
    sun.shadow.mapSize.set(1024,1024);sun.shadow.intensity=.34;sun.shadow.normalBias=.17;
    Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:3,far:150});
    sun.shadow.camera.updateProjectionMatrix();
  }
  function weather(day,climate){
    const d=DAYS[day]||DAYS.noon;
    const tint=new T.Color(0x9ab0c2);
    sky.setHex(d.sky).lerp(tint,climate.snow*.52);haze.setHex(d.haze).lerp(tint,climate.snow*.38);
    scene.fog.near=climate.snow>.7?110:950;scene.fog.far=climate.snow>.7?5700:21800;
    sun.color.setHex(d.sun);sun.intensity=d.power-climate.snow*.94;
    domeMaterial.uniforms.uSun.value.setHex(d.sun);
    hemi.groundColor.setHex(d.ground);
    sun.userData.offset=new T.Vector3(day==='dusk'?-47:-37,day==='noon'?75:47,day==='morning'?-58:29);
    sun.position.copy(sun.userData.offset).multiplyScalar(15);
  }
  function raceMarkers(route,gates,current){
    if(activeRoute){
      for(const mesh of activeRoute.children)mesh.dispose();
      activeRoute.removeFromParent();activeRoute=null;
    }
    if(!route||!gates[current])return;
    const group=new T.Group();activeRoute=group;scene.add(group);
    const posts=[],beams=[];
    for(let i=current;i<Math.min(gates.length,current+3);i++){
      const {x,z,yaw,radius}=gates[i],span=Math.min(radius*.72,17);
      const edgeX=Math.cos(yaw)*span,edgeZ=-Math.sin(yaw)*span;
      const color=i===current?0xffbe61:0x58a9c7;
      for(const s of [-1,1]){
        const a=x+s*edgeX,b=z+s*edgeZ,h=atlas.height(a,b);
        posts.push([a,h+1.61,b,.14,3.22,.14,yaw,color]);
        beams.push([a-s*Math.cos(yaw)*.55,h+2.69,b+s*Math.sin(yaw)*.55,1.20,.69,.08,yaw,color]);
      }
    }
    bulk(group,cylinder(),coat(0xffffff),posts);bulk(group,box(),glow(0xffffff),beams);
  }
  return {scene,stream,weather,raceMarkers,shadows:lights,sprite:flakes.map,
    frame(time,x,y,z,climate,ride){
      stream(x,z);
      dome.position.set(x,y,z);
      lift.frame(time,x,z,ride);flakes.draw(time,x,y,z,climate.snow);
      if(lights){
        sun.target.position.set(x,y,z);
        sun.position.copy(sun.target.position).add(sun.userData.offset);
      }
    },dispose(){
      for(const value of overlays.values())for(const texture of value.textures)texture.dispose();
      grain.dispose();flakes.map.dispose();sun.shadow.dispose();
    }};
}
