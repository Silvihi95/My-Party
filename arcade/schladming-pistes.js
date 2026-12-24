import {T,bulk,cylinder,coat} from './world.js';
import {grades,clamp,dist,line,nearestLine} from './schladming-data.js';

export const pisteGrade=piste=>grades[piste.grade]||grades.unknown;
const shades={easy:0x1470c2,intermediate:0xc83832,advanced:0x1d2631,expert:0x1c2531,novice:0x18896b,freeride:0xec8b2f,unknown:0x68828e};
const gradeColor=piste=>shades[piste.grade]||shades.unknown;
const label=p=>[p.ref,p.name?.split(',')[0]].filter(Boolean).join(' · ');
const vector=(a,b)=>{
  const length=dist(...a,...b)||1;
  return [(b[0]-a[0])/length,(b[1]-a[1])/length];
};
const point=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];

export function pisteMaterials(){
  const grain=document.createElement('canvas');grain.width=128;grain.height=128;
  const ctx=grain.getContext('2d');
  ctx.fillStyle='#f8fbff';ctx.fillRect(0,0,128,128);
  for(let i=0;i<128;i+=4){
    ctx.fillStyle=i%16===0?'#d8e6f4':'#e2edf7';ctx.fillRect(i,0,1,128);
    ctx.fillStyle='#ffffff';ctx.fillRect(i+1,0,1,128);
  }
  const grooming=new T.CanvasTexture(grain);
  grooming.wrapS=grooming.wrapT=T.RepeatWrapping;grooming.colorSpace=T.SRGBColorSpace;
  grooming.anisotropy=4;
  const mesh=document.createElement('canvas');mesh.width=mesh.height=64;
  const pattern=mesh.getContext('2d');pattern.fillStyle='#f85a34';
  pattern.fillRect(0,0,64,5);pattern.fillRect(0,0,5,64);
  const net=new T.CanvasTexture(mesh);net.wrapS=net.wrapT=T.RepeatWrapping;
  net.colorSpace=T.SRGBColorSpace;
  const surface=new T.MeshLambertMaterial({vertexColors:true,map:grooming,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1});
  const safety=new T.MeshBasicMaterial({map:net,side:T.DoubleSide,alphaTest:.24});
  return {surface,safety,dispose(){grooming.dispose();net.dispose();}};
}

export function preparePistes(atlas,add){
  const paths=atlas.pistes.map(p=>({p,track:line(p.points),
    downhill:atlas.height(...p.points[0])>=atlas.height(...p.points.at(-1))?1:-1}));
  const junctions=new Map();
  for(const {p,track,downhill} of paths){
    const points=track.points;
    const offsets=points.map((curr,i)=>{
      const before=i?vector(points[i-1],curr):vector(curr,points[1]);
      const after=i<points.length-1?vector(curr,points[i+1]):before;
      const nx=before[1]+after[1],nz=-before[0]-after[0];
      const length=Math.hypot(nx,nz)||1;
      const f=clamp(2/length,1,1.32);
      return [nx/length*f,nz/length*f];
    });
    let nextPole=12,nextSign=45;
    if(p.ref)for(const [i,position] of points.entries()){
      const key=position.join(',');
      if(!junctions.has(key))junctions.set(key,[]);
      junctions.get(key).push({p,track,downhill,s:track.marks[i]});
    }
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],length=dist(...a,...b);
      if(length<.1)continue;
      const count=Math.ceil(length/12), normal=[(b[1]-a[1])/length,(a[0]-b[0])/length];
      const section=t=>({
        center:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],
        offset:t===0?offsets[i-1]:t===1?offsets[i]:normal
      });
      for(let j=0;j<count;j++){
        const start=section(j/count),end=section((j+1)/count);
        const s=track.marks[i-1]+j*length/count;
        const segment={start,end,piste:p,normal,s,length:length/count};
        add((start.center[0]+end.center[0])/2,(start.center[1]+end.center[1])/2).pisteSegments.push(segment);
        if(s+segment.length>=nextPole){
          const q=track.at(nextPole);
          add(q.x,q.z).poles.push({piste:p,x:q.x,z:q.z,yaw:q.yaw});
          nextPole+=32;
        }
        if(s+segment.length>=nextSign&&label(p)){
          const q=track.at(nextSign);
          add(q.x,q.z).signs.push({piste:p,x:q.x,z:q.z,yaw:q.yaw+(downhill<0?Math.PI:0),text:label(p)});
          nextSign+=375;
        }
      }
    }
  }
  // Shared OSM vertices can be inside both ways, as on pistes 1 and 2 above Hochalm.
  for(const junction of junctions.values()){
    if(junction.length<2)continue;
    const [first]=junction;
    const q=first.track.at(first.s);
    const branches=[];
    for(const {p,track,s,downhill} of junction){
      const before=track.at(s-28*downhill),after=track.at(s+28*downhill);
      if(dist(q.x,q.z,after.x,after.z)<8||branches.some(b=>b.piste.ref===p.ref))continue;
      branches.push({piste:p,angle:Math.atan2(after.x-q.x,after.z-q.z),
        incoming:dist(before.x,before.z,q.x,q.z)>8?Math.atan2(q.x-before.x,q.z-before.z):null});
    }
    if(branches.length<2)continue;
    const yaw=branches.find(b=>b.incoming!==null)?.incoming;
    if(yaw===undefined)continue;
    const panels=branches.map(({piste,angle})=>{
      const delta=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
      const arrow=Math.abs(delta)<.25?'↑':delta>0?'←':'→';
      return {piste,text:arrow+'  '+label(piste)};
    });
    if(new Set(panels.map(b=>b.text[0])).size<2)continue;
    const signs=add(q.x,q.z).forks;
    if(!signs.some(item=>dist(item.x,item.z,q.x,q.z)<38))signs.push({x:q.x,z:q.z,yaw,paths:panels});
  }
  // A branch may terminate close to the main piste without sharing a vertex.
  for(const {p,track} of paths){
    if(!p.ref||track.length<45)continue;
    const ends=[track.at(0),track.at(track.length)];
    const from=atlas.height(ends[0].x,ends[0].z)>=atlas.height(ends[1].x,ends[1].z)?0:1;
    const q=ends[from],to=track.at(from?track.length-32:32);
    const branch=Math.atan2(to.x-q.x,to.z-q.z);
    const candidates=atlas.pistesAround(q.x,q.z).filter(v=>v!==p&&v.ref&&v.ref!==p.ref);
    for(const other of candidates){
      const cross=line(other.points);
      const n=nearestLine(cross,q.x,q.z);
      if(n.dist2>20**2)continue;
      const start=cross.at(n.s),end=cross.at(n.s+(atlas.height(...other.points[0])>atlas.height(...other.points.at(-1))?32:-32));
      if(dist(start.x,start.z,end.x,end.z)<8)continue;
      const yaw=Math.atan2(end.x-start.x,end.z-start.z);
      const separation=Math.atan2(Math.sin(branch-yaw),Math.cos(branch-yaw));
      if(Math.abs(separation)<.24||Math.abs(separation)>2.35)continue;
      const signs=add(q.x,q.z).forks;
      if(signs.some(item=>dist(item.x,item.z,q.x,q.z)<38))break;
      signs.push({x:q.x,z:q.z,yaw,paths:[{piste:other,text:'↑  '+label(other)},{piste:p,text:(separation>0?'←  ':'→  ')+label(p)}]});
      break;
    }
  }
}

export function drawPistes(parent,atlas,cell,materials,sign,resources,quality){
  const positions=[],indices=[],uv=[],colors=[],fence=[],netUV=[],posts=[],flags=[],red=[];
  const low=quality==='low';
  const base=new T.Color(0xf6fbff),edge=new T.Color(0xb7d2e8),bank=new T.Color(0xdce9f5);
  for(const {start,end,piste,normal,s,length} of cell.pisteSegments){
    const w=pisteGrade(piste).width;
    const section=[[-w-1.6,.01,edge],[-w-.55,.46,bank],[-w+.15,.17,edge],[-w+.65,.12,base],
      [-w*.45,.09,base],[0,.10,base],[w*.45,.09,base],[w-.65,.12,base],[w-.15,.17,edge],[w+.55,.46,bank],[w+1.6,.01,edge]];
    if(low){section.splice(6,1);section.splice(4,1);}
    const startIndex=positions.length/3;
    for(const [row,offset] of [[start,0],[end,length]]){
      for(const [side,h,tint] of section){
        const [x,z]=point(row.center,row.offset,side);
        const height=atlas.height(x,z);
        const lift=h>.2?h*(.79+.18*Math.cos(s+offset)):h;
        positions.push(x,height+lift,z);uv.push(side/3.2,(s+offset)/5.5);colors.push(tint.r,tint.g,tint.b);
      }
    }
    for(let i=0;i<section.length-1;i++){
      const a=startIndex+i,b=a+section.length;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    for(const dir of [-1,1]){
      const a=point(start.center,normal,dir*(w+.7)),b=point(end.center,normal,dir*(w+.7));
      const outside=point(start.center,normal,dir*(w+8));
      const h=atlas.height(...a),h2=atlas.height(...b);
      const drop=h-atlas.height(...outside);
      if(drop<2.8||s%155>64||atlas.nearPiste(...a)?.distance<w*.77)continue;
      const min=h+.26,max=h+1.53,baseY=h2+.26,upper=h2+1.53;
      fence.push(a[0],min,a[1],b[0],baseY,b[1],a[0],max,a[1],a[0],max,a[1],b[0],baseY,b[1],b[0],upper,b[1]);
      const startUV=s/.36,endUV=(s+length)/.36;
      netUV.push(startUV,0,endUV,0,startUV,4,startUV,4,endUV,0,endUV,4);
      red.push([a[0],h+.84,a[1],.057,1.69,.057,0,0xf65332]);
      if(!low)red.push([(a[0]+b[0])*.5,(h+h2)*.5+.84,(a[1]+b[1])*.5,.047,1.68,.047,0,0xf65332]);
    }
  }
  if(positions.length){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
    const mesh=new T.Mesh(g,materials.surface);mesh.receiveShadow=true;parent.add(mesh);
  }
  if(fence.length){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(fence,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(netUV,2));parent.add(new T.Mesh(g,materials.safety));
  }
  for(const {x,z,yaw,piste} of cell.poles){
    const w=pisteGrade(piste).width;
    for(const dir of [-1,1]){
      const a=x+Math.cos(yaw)*dir*(w+.48),b=z-Math.sin(yaw)*dir*(w+.48);
      if(atlas.nearPiste(a,b)?.distance<w*.8)continue;
      const h=atlas.height(a,b);
      posts.push([a,h+.92,b,.078,1.84,.078,0,gradeColor(piste)]);
      flags.push([a,h+1.55,b,.09,.19,.09,0,0xf8f8f2]);
      if(dir===1)flags.push([a,h+1.81,b,.095,.32,.095,0,0xff9a32]);
    }
  }
  bulk(parent,cylinder(1,1,7),coat(0xffffff),[...posts,...flags,...red]);
  function post(x,z,yaw,panels){
    const w=pisteGrade(panels[0].piste).width;
    const a=x+Math.cos(yaw)*(w+2.55),b=z-Math.sin(yaw)*(w+2.55),h=atlas.height(a,b);
    const height=2.44+panels.length*.83;
    const postX=a+.18*Math.sin(yaw),postZ=b+.18*Math.cos(yaw);
    bulk(parent,cylinder(1,1,7),coat(0x466176),[[postX,h+height*.5,postZ,.088,height,.088]]);
    for(const [i,panel] of panels.entries()){
      const fill='#'+gradeColor(panel.piste).toString(16).padStart(6,'0');
      sign(parent,resources,panel.text,[a,h+height-i*1.05,b],6.1,fill,yaw+Math.PI);
    }
  }
  for(const item of cell.signs)post(item.x,item.z,item.yaw,[item]);
  for(const fork of cell.forks)post(fork.x,fork.z,fork.yaw,fork.paths);
}
