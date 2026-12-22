import * as T from './lib/three.js';
import {random,clamp} from './core.js';
export {T};
const shapes=new Map(), surfaces=new Map();
function cached(collection,key,make){if(!collection.has(key))collection.set(key,make());return collection.get(key);}
export const box=()=>cached(shapes,'box',()=>new T.BoxGeometry());
export const sphere=()=>cached(shapes,'sphere',()=>new T.SphereGeometry(1,24,16));
export const cone=()=>cached(shapes,'cone',()=>new T.ConeGeometry(1,1,12));
export const cylinder=(top=1,bottom=1,segments=12)=>cached(shapes,`cyl:${top}:${bottom}:${segments}`,()=>new T.CylinderGeometry(top,bottom,1,segments));
export const flat=()=>cached(shapes,'disc',()=>new T.CircleGeometry(1,22).rotateX(-Math.PI/2));
export const coat=(color,gloss=false)=>cached(surfaces,`${color}:${gloss}`,()=>gloss?new T.MeshPhongMaterial({color,shininess:35,specular:0x666666}):new T.MeshLambertMaterial({color}));
export const glow=color=>cached(surfaces,'emissive:'+color,()=>new T.MeshBasicMaterial({color}));
export function piece(parent,geometry,material,x,y,z,sx=1,sy=sx,sz=sx){
  const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
}
export function silhouette(parent,x,y,z,sx,sz){const m=piece(parent,flat(),glow(0x161b22),x,y,z,sx,1,sz);m.material=cached(surfaces,'shadow',()=>new T.MeshBasicMaterial({color:0x122431,transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));return m;}
export function pathShape(points,depth,bevel=.12){
  const path=new T.Shape();points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
  return new T.ExtrudeGeometry(path,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:4}).rotateX(Math.PI/2);
}
export function bulk(parent,geometry,material,entries){
  if(!entries.length)return;
  const mesh=new T.InstancedMesh(geometry,material,entries.length), dummy=new T.Object3D();
  entries.forEach(([x,y,z,sx,sy,sz,yaw=0,color],i)=>{
    dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    if(color)mesh.setColorAt(i,new T.Color(color));
  });
  parent.add(mesh);return mesh;
}
export function lighting(background,ground,range=370,night=false){
  const scene=new T.Scene();scene.background=new T.Color(background);
  scene.fog=new T.Fog(background,range*.32,range);
  scene.add(new T.HemisphereLight(night?0xa9d2ff:0xf7fbff,ground,night?1.5:1.75));
  const sun=new T.DirectionalLight(night?0xc1bafc:0xffe6c6,night?1.7:2.7);sun.position.set(-50,90,-42);scene.add(sun);
  return scene;
}
export function canvasStage(field,scene,quality,interrupted,{shadows=false,far,ratioCap}={}){
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:quality!=='low',powerPreference:'high-performance'});}
  catch{throw new Error('Das 3D-Spielfeld benötigt WebGL 2. Öffne das Spiel in einem Browser mit aktivierter Hardwarebeschleunigung.');}
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  if(shadows){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;}
  renderer.domElement.tabIndex=-1;renderer.domElement.setAttribute('aria-label','Interaktive 3D-Spielansicht');field.prepend(renderer.domElement);
  const lost=event=>{event.preventDefault();interrupted?.();};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  let width=0,height=0,ratio=0,adaptive=1,clock=0,frames=0;
  function draw(cameras,dt){
    const w=field.clientWidth,h=field.clientHeight;
    if(!w||!h)return;
    clock+=dt;frames++;
    if(clock>2.5){const rate=frames/clock;if(rate<42)adaptive=Math.max(.56,adaptive-.15);else if(rate>56)adaptive=Math.min(1,adaptive+.08);clock=0;frames=0;}
    const cap=ratioCap??(quality==='high'?1.65:quality==='medium'?1.45:.85);
    const scale=Math.min(devicePixelRatio||1,cap,cameras.length>2?1.05:2.5)*adaptive;
    if(w!==width||h!==height||scale!==ratio){width=w;height=h;ratio=scale;renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);}
    const cols=cameras.length>2?2:1,rows=cameras.length>1?2:1;
    renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
    cameras.forEach((camera,i)=>{
      const x=Math.floor(i%cols*width/cols),right=Math.floor((i%cols+1)*width/cols);
      const y=Math.floor((rows-1-Math.floor(i/cols))*height/rows),top=Math.floor((rows-Math.floor(i/cols))*height/rows);
      if(far&&camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
      if(camera.isPerspectiveCamera&&camera.aspect!==(right-x)/(top-y)){camera.aspect=(right-x)/(top-y);camera.updateProjectionMatrix();}
      renderer.setViewport(x,y,right-x,top-y);renderer.setScissor(x,y,right-x,top-y);renderer.render(scene,camera);
    });
  }
  return {draw,canvas:renderer.domElement,dispose(){
    const sharedGeometry=new Set(shapes.values()),sharedMaterial=new Set(surfaces.values()),geometry=new Set(),materials=new Set();
    scene.traverse(object=>{
      if(object.geometry&&!sharedGeometry.has(object.geometry))geometry.add(object.geometry);
      for(const material of [object.material].flat())if(material&&!sharedMaterial.has(material))materials.add(material);
      if(object.isInstancedMesh)object.dispose();
    });
    geometry.forEach(item=>item.dispose());materials.forEach(item=>item.dispose());
    renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }};
}
export function landscapeRing(scene,{sky,mountain,ground,snow,seed=1,extent=200,water,quality='medium'}){
  const rnd=random(seed), green=coat(ground);
  piece(scene,flat(),green,0,-3.4,0,extent*3,1,extent*3);
  if(water)piece(scene,flat(),coat(water,true),0,-2.8,0,extent*.91,1,extent*.88);
  const count=quality==='low'?13:24;
  const geometry=new T.BufferGeometry(),vertices=[],colors=[];
  for(let ridge=0;ridge<2;ridge++){
    const radius=extent*(1.12+ridge*.25);
    const peaks=Array.from({length:count},(_,i)=>[Math.cos(i*Math.PI*2/count)*radius,(12+rnd()*72)*(ridge?.9:1.1),Math.sin(i*Math.PI*2/count)*radius]);
    const tri=(a,b,c,color)=>{
      vertices.push(...a,...b,...c);for(let n=0;n<3;n++)colors.push(color.r,color.g,color.b);
    };
    const base=peaks.map(([x,,z])=>[x*.64,-3.5,z*.64]);
    for(let i=0;i<count;i++){
      const j=(i+1)%count,p=peaks[i],q=peaks[j],a=base[i],b=base[j];
      const crest=p.map((v,k)=>(v+q[k])*.5);crest[1]*=.56;
      const col=new T.Color(mountain).lerp(new T.Color(sky),.08+ridge*.23+rnd()*.16);
      tri(a,p,crest,col.clone().multiplyScalar(.73));tri(a,crest,b,col);tri(b,crest,q,col.clone().multiplyScalar(.94));
      if(snow&&p[1]>36){const shard=p.map((v,k)=>v*.63+crest[k]*.37);const edge=p.map((v,k)=>v*.67+a[k]*.33);tri(p,shard,edge,new T.Color(snow));}
    }
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  scene.add(new T.Mesh(geometry,cached(surfaces,'mountain',()=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))));
  if(quality==='low')return;
  const clouds=Array.from({length:20},(_,i)=>{
    const angle=Math.PI*2*i/20;return [Math.sin(angle)*extent*1.35,58+rnd()*27,Math.cos(angle)*extent*1.35,7+rnd()*13,1.9+rnd()*3,5+rnd()*9,angle,sky];
  });bulk(scene,sphere(),glow(0xe4f2f7),clouds.map(entry=>entry.slice(0,7)));
}
export function scenery(parent,entries,theme){
  const trunks=[],branches=[],caps=[],rocks=[],windows=[],roofs=[],walls=[],palms=[],lights=[];
  entries.forEach(({x,y,z,size:s,kind,rotation:r})=>{
    if(kind==='pine'){
      trunks.push([x,y+s*.53,z,s*.095,s*1.06,s*.10]);
      [0,.38,.72].forEach((a,i)=>{const radius=s*(.55-i*.11);branches.push([x,y+s*(.73+a),z,radius,s*(.92-i*.13),radius,r]);
        if(theme.snow)caps.push([x,y+s*(.89+a),z,radius*.79,s*.56,radius*.79,r]);});
    }else if(kind==='palm'){
      trunks.push([x,y+s*.73,z,s*.08,s*1.46,s*.08]);
      for(let j=0;j<5;j++){const a=j*Math.PI*.4;palms.push([x+Math.cos(a)*s*.36,y+s*1.5,z+Math.sin(a)*s*.36,s*.61,.18,s*.13,-a]);}
    }else if(kind==='hut'||kind==='tower'){
      const h=kind==='tower'?4*s:s*.8;
      walls.push([x,y+h/2,z,s*1.15,h,s*.94,0]);roofs.push([x,y+h+s*.27,z,s*.86,s*.57,s*.83,Math.PI/4]);
      for(let floor=0;floor<(kind==='tower'?6:1);floor++)for(const a of [-.29,.29])for(const d of [-.477,.477])windows.push([x+a*s,y+s*(.41+floor*.55),z+d*s,s*.22,s*.20,.09]);
    }else if(kind==='light'){
      trunks.push([x,y+s*.62,z,s*.025,s*1.2,s*.025]);lights.push([x,y+s*1.3,z,s*.09,s*.065,s*.09]);
    }else rocks.push([x,y+s*.25,z,s*.8,s*.44,s*.66,r]);
  });
  bulk(parent,cylinder(.8,1,6),coat(theme.trunk||0x624936),trunks);
  bulk(parent,cone(),coat(theme.forest||0x315e45),branches);
  bulk(parent,cone(),coat(theme.snow||0xe6e9e9),caps);
  bulk(parent,sphere(),coat(theme.forest||0x315e45),palms);
  bulk(parent,new T.DodecahedronGeometry(1,0),coat(theme.rock||0x889792),rocks);
  bulk(parent,box(),coat(theme.building||0x84634d),walls);
  bulk(parent,cylinder(0,1,4),coat(theme.roof||0x654e47),roofs);
  bulk(parent,box(),glow(theme.window||0xfad189),windows);
  bulk(parent,sphere(),glow(theme.window||0xffe5a0),lights);
}
export function perspective(fov=62){return new T.PerspectiveCamera(fov,1,.25,720);}
export function follow(camera,x,y,z,tx,tz,dt,{distance=9,height=4.4,look=13,slope=0}={}){
  const alpha=clamp(1-Math.exp(-dt*12),0,1);
  camera.position.lerp(new T.Vector3(x-tx*distance,y+height,z-tz*distance),camera.userData.ready?alpha:1);camera.userData.ready=true;
  camera.lookAt(x+tx*look,y+1+slope*look,z+tz*look);
}
export function spray(scene,quality,color,seed=1,{map,size=.11}={}){
  const count=quality==='low'?54:quality==='medium'?105:168,rnd=random(seed);
  const particles=Array.from({length:count},()=>({life:0,x:0,y:0,z:0,vx:0,vy:0,vz:0,color:new T.Color(color)}));
  const position=new T.BufferAttribute(new Float32Array(count*3),3);position.setUsage(T.DynamicDrawUsage);
  const hues=new T.BufferAttribute(new Float32Array(count*3),3);hues.setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',position);geometry.setAttribute('color',hues);
  const cloud=new T.Points(geometry,new T.PointsMaterial({vertexColors:true,size,map:map??null,transparent:true,opacity:.78,
    depthWrite:false,blending:T.AdditiveBlending}));
  cloud.frustumCulled=false;scene.add(cloud);const base=new T.Color(color);let pointer=0;
  return {
    emit(x,y,z,tx,tz,amount=1,burstColor=base){
      const col=typeof burstColor==='number'?new T.Color(burstColor):burstColor;
      for(let i=0;i<amount;i++){
        const p=particles[pointer++%count];p.life=.35+rnd()*.41;p.x=x+(rnd()-.5)*.8;p.y=y+rnd()*.19;p.z=z+(rnd()-.5)*.8;
        p.vx=-tx*(2+rnd()*3)+(rnd()-.5)*5;p.vz=-tz*(2+rnd()*3)+(rnd()-.5)*5;p.vy=1.1+rnd()*1.8;
        p.color=col.clone().multiplyScalar(.7+rnd()*.34);
      }
    },
    step(dt){particles.forEach((p,i)=>{p.life-=dt;
      if(p.life>0){p.vy-=dt*4.3;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;position.setXYZ(i,p.x,p.y,p.z);
        const intensity=Math.min(1,p.life*2.7);hues.setXYZ(i,p.color.r*intensity,p.color.g*intensity,p.color.b*intensity);}
      else{position.setXYZ(i,0,-200,0);hues.setXYZ(i,0,0,0);}
    });position.needsUpdate=hues.needsUpdate=true;}
  };
}
