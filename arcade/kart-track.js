import {T,bulk,box,coat,glow,landscapeRing,lighting,scenery,sphere,cone,cylinder,piece} from './world.js';
import {clamp,lerp,mod,random} from './core.js';
export const circuits=[
 {name:'Alpenpass',place:'Österreich',land:'alps',sky:0x9bd5ed,mountain:0x547ea5,ground:0x5d8651,forest:0x2d5943,snow:0xe9f7fe,curb:0xe7784e,width:8.6,
  points:[[0,1,80],[-70,7,82],[-132,17,15],[-129,25,-83],[-59,35,-105],[6,33,-55],[4,24,-6],[65,16,-14],[130,9,-46],[152,4,43],[85,0,85]]},
 {name:'Küstenstraße',place:'Mallorca',land:'shore',sky:0x9ee3e4,mountain:0xb8a489,ground:0xd9ad77,forest:0x54724e,rock:0xb9a184,water:0x3aa9b5,curb:0x329d91,width:8.1,
  points:[[0,2,70],[-78,3,68],[-122,5,12],[-91,10,-60],[-30,15,-75],[24,22,-127],[99,20,-123],[128,13,-73],[75,8,-37],[98,4,33],[62,0,75]]},
 {name:'Lavaring',place:'Island',land:'lava',sky:0xaebccd,mountain:0x687382,ground:0x5a5d62,forest:0x5b6255,rock:0x46474c,hot:0xe08c55,curb:0xe48e45,width:8.7,
  points:[[0,1,95],[-100,3,96],[-145,11,45],[-112,8,-10],[-162,14,-67],[-85,21,-103],[8,22,-98],[41,17,-35],[107,9,-78],[167,5,-25],[155,0,60],[80,2,97]]},
 {name:'Aurorapass',place:'Lappland',land:'winter',sky:0x8097bb,mountain:0x6a83ad,ground:0xacc7dd,forest:0x37716c,snow:0xf0f6ff,curb:0x6abeef,width:9.6,
  points:[[0,1,108],[-69,3,109],[-135,8,66],[-149,16,-41],[-54,21,-107],[68,17,-99],[145,10,-44],[124,7,10],[45,3,8],[42,1,65],[78,0,107]]},
 {name:'Neonhafen',place:'Nachtstadt',land:'city',sky:0x526088,mountain:0x404863,ground:0x2f4354,forest:0x3d6171,building:0x3b4c66,roof:0x30374c,window:0x94ddfc,curb:0xe761b7,width:8.7,
  points:[[0,1,99],[-104,1,99],[-135,1,66],[-135,1,-45],[-97,1,-81],[-33,1,-82],[1,1,-120],[105,1,-120],[141,1,-78],[139,1,8],[88,1,9],[51,1,48],[99,1,91],[59,1,99]]},
 {name:'Laguneninsel',place:'Tropen',land:'island',sky:0x9de7ec,mountain:0x3b907e,ground:0xd1bb77,forest:0x338664,water:0x2db4b6,building:0xa67851,curb:0xf29d54,width:9.3,
  points:[[0,1,75],[-71,3,74],[-118,7,24],[-109,11,-52],[-46,16,-70],[0,13,-115],[76,15,-92],[131,11,-49],[91,7,7],[135,4,49],[81,0,92],[34,0,82]]}
];
export function trackFor(circuit){
  const curve=new T.CatmullRomCurve3(circuit.points.map(p=>new T.Vector3(...p)),true,'centripetal');curve.arcLengthDivisions=1200;
  const length=curve.getLength(), count=440, step=length/count;
  const samples=Array.from({length:count},(_,i)=>{
    const p=curve.getPointAt(i/count),t=curve.getTangentAt(i/count);const v=Math.hypot(t.x,t.z)||1;
    return {x:p.x,y:p.y,z:p.z,tx:t.x/v,tz:t.z/v};
  });
  samples.forEach((v,i)=>{const a=samples[mod(i-2,count)], b=samples[(i+2)%count];
    v.turn=Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz)/(4*step);});
  function at(distance,offset=0){
    const index=mod(distance,length)/step,i=Math.floor(index),mix=index-i,a=samples[i],b=samples[(i+1)%count];
    const tx=lerp(a.tx,b.tx,mix),tz=lerp(a.tz,b.tz,mix),nx=-tz,nz=tx;
    const turn=lerp(a.turn,b.turn,mix),width=circuit.width*(.94+.08*Math.sin(index/count*Math.PI*6));
    const bank=clamp(-turn*2.7,-.14,.14);
    return {x:lerp(a.x,b.x,mix)+nx*offset,y:lerp(a.y,b.y,mix)+bank*offset,z:lerp(a.z,b.z,mix)+nz*offset,tx,tz,nx,nz,turn,width};
  }
  return {length,count,step,at};
}
function band(track,left,right,lift,colors,spacing=1){
  const vertices=[], shade=[], total=track.count;
  for(let i=0;i<total;i++){
    const a=track.at(i*track.step), b=track.at((i+1)*track.step), aa=track.at(i*track.step,left(a)),bb=track.at(i*track.step,right(a));
    const c=track.at((i+1)*track.step,left(b)), d=track.at((i+1)*track.step,right(b));
    const color=new T.Color(colors[Math.floor(i/spacing)%colors.length]);
    for(const p of [aa,bb,c,c,bb,d]){vertices.push(p.x,p.y+lift,p.z);shade.push(color.r,color.g,color.b);}
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(shade,3));geometry.computeVertexNormals();
  return new T.Mesh(geometry,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
}
function terrain(track,circuit,quality){
  const line=Array.from({length:220},(_,i)=>track.at(i*track.length/220));
  const height=(x,z)=>{
    let nearest,dist=Infinity;
    for(const point of line){const d=(point.x-x)**2+(point.z-z)**2;if(d<dist){dist=d;nearest=point;}}
    const lateral=(x-nearest.x)*nearest.nx+(z-nearest.z)*nearest.nz;
    const off=Math.max(0,Math.sqrt(dist)-nearest.width-1);
    const slope=Math.exp(-((off/(circuit.water?23:45))**1.65));
    const wide=(Math.sin(x*.07+z*.04)*2.1+Math.cos(z*.10-x*.03)*1.6)*Math.min(1,off/24);
    const bank=clamp(-nearest.turn*2.7,-.14,.14)*clamp(lateral,-nearest.width,nearest.width);
    return lerp(circuit.water?-3.8:-3.25,nearest.y+bank-.54,slope)+wide*slope;
  };
  const divisions=quality==='low'?58:90,size=426;
  const geo=new T.PlaneGeometry(size,size,divisions,divisions).rotateX(-Math.PI/2);
  const vertex=geo.getAttribute('position'),colors=[],color=new T.Color(circuit.ground);
  for(let i=0;i<vertex.count;i++){
    const x=vertex.getX(i),z=vertex.getZ(i),y=height(x,z);vertex.setY(i,y);
    const intensity=.81+.12*Math.sin(x*.066+z*.025)+.11*Math.cos(z*.049-x*.015)+Math.min(.10,y*.004);
    colors.push(color.r*intensity,color.g*intensity,color.b*intensity);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true}));
  return {mesh,height};
}
// Decorative geometry is batched and never participates in race physics.
function trackDetails(scene,track,circuit,land,quality,index){
  const rnd=random(921+index), low=quality==='low', theme=circuit.land;
  const stones=[],plants=[],flowers=[],stems=[],lights=[],poles=[],rails=[],walls=[],roofs=[],windows=[],doors=[],banners=[],water=[],lava=[],snow=[],aurora=[];
  const palette=theme==='winter'?[0xf5fbff,0xd3e9f4]:theme==='lava'?[0x30343d,0x77747c]:[0x8b8777,0xb6b0a1];
  for(let d=15;d<track.length;d+=low?13:7){
    const c=track.at(d),yaw=Math.atan2(c.tx,c.tz);
    for(const side of [-1,1]){
      const p=track.at(d,side*(c.width+2.7+rnd()*2.2));
      const y=land.height(p.x,p.z),scale=.22+rnd()*.45;
      stones.push([p.x,y+.12,p.z,scale,.17+scale*.38,scale*.9,rnd()*6.28,palette[rnd()>.5?0:1]]);
      if(theme==='alps'||theme==='shore'||theme==='island'){
        for(let j=0;j<(low?1:3);j++){
          const q=track.at(d+j*.7,side*(c.width+3.1+rnd()*2.7)),h=land.height(q.x,q.z),a=.22+rnd()*.25;
          plants.push([q.x,h+.22,q.z,.23,a,.25,rnd()*6.28,theme==='alps'?0x567b39:0x43864d]);
          if(rnd()>.45){stems.push([q.x,h+.39,q.z,.035,.43,.035]);flowers.push([q.x,h+.63,q.z,.14,.12,.14,0,[0xffd35d,0xffeeee,0xee779d][Math.floor(rnd()*3)]]);}
        }
      }else if(theme==='winter')snow.push([p.x,y+.08,p.z,.8,.18,.52,yaw]);
      else if(theme==='lava')lava.push([p.x,y+.11,p.z,.16,.12,.55,yaw, rnd()>.5?0xff9a38:0xde4d27]);
      if(Math.floor(d/(low?13:7))%4===0){
        const q=track.at(d,side*(c.width+2.0));
        poles.push([q.x,q.y+.7,q.z,.14,1.4,.14,yaw]);
        lights.push([q.x,q.y+1.42,q.z,.17,.16,.17,0,theme==='city'?0x83e9ff:0xffe6a1]);
      }
    }
  }
  // Small themed settlements beyond the road shoulder.
  if(theme==='alps'||theme==='shore'||theme==='island'||theme==='winter'||theme==='city'){
    const count=low?5:12;
    for(let i=0;i<count;i++){
      const d=track.length*(.12+i*.047),c=track.at(d),side=i%2?1:-1;
      const p=track.at(d,side*(c.width+13+rnd()*7)),y=land.height(p.x,p.z),yaw=Math.atan2(c.tx,c.tz),w=3.4+rnd()*2,h=theme==='city'?9+rnd()*16:2.7+rnd()*1.8;
      const at=(x,z)=>[p.x+Math.cos(yaw)*x+Math.sin(yaw)*z,p.z-Math.sin(yaw)*x+Math.cos(yaw)*z];
      walls.push([p.x,y+h/2,p.z,w,h,w*.85,yaw,theme==='city'?0x354968:theme==='alps'||theme==='winter'?0x9b6849:0xf0d4a0]);
      roofs.push([p.x,y+h+.6,p.z,w*.76,1.65,w*.76,yaw+Math.PI/4,theme==='winter'?0xe9f8ff:theme==='city'?0x273b58:0x984f3e]);
      const [dx,dz]=at(0,w*.43);doors.push([dx,y+.85,dz,.85,1.7,.1,yaw]);
      for(let f=0;f<Math.floor(h/2);f++)for(const a of [-.3,.3])for(const side of [-1,1]){
        const [x,z]=at(a*w,side*w*.431);windows.push([x,y+1.3+f*2,z,.53,.73,.11,yaw,theme==='city'?0x80e9ff:0xffe0a0]);
      }
    }
  }
  if(circuit.water){
    for(let i=0;i<(low?60:180);i++){
      const x=(rnd()-.5)*340,z=(rnd()-.5)*340;
      if(x*x+z*z<165*165&&land.height(x,z)<-3.05)water.push([x,-2.77,z,1+rnd()*3,.018,.065+rnd()*.10,rnd()*Math.PI,0x9ae5df]);
    }
  }
  if(theme==='winter'){
    // Layered translucent aurora ribbons, distant from the track.
    for(let j=0;j<3;j++){
      const vertices=[];
      for(let i=0;i<=64;i++){
        const a=i/64*Math.PI*1.3-.4,r=225+j*7,y=65+Math.sin(a*4+j)*12;
        vertices.push(Math.cos(a)*r,y,Math.sin(a)*r,Math.cos(a)*r,y+14+Math.sin(a*6)*5,Math.sin(a)*r);
      }
      const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      const ids=[];for(let i=0;i<64;i++){const a=i*2;ids.push(a,a+1,a+2,a+1,a+3,a+2);}geo.setIndex(ids);
      scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({color:[0x70e5b3,0x68c9ec,0xb18ce7][j],opacity:.17,transparent:true,side:T.DoubleSide,depthWrite:false,fog:false})));
    }
  }
  const batches=[[sphere(),coat(0xffffff),stones],[sphere(),coat(0xffffff),plants],[sphere(),coat(0xffffff),flowers],[box(),coat(0x47834a),stems],[box(),coat(0x697b87,true),poles],[sphere(),glow(0xffffff),lights],[box(),coat(0xffffff),walls],[cylinder(0,1,4),coat(0xffffff),roofs],[box(),glow(0xffffff),windows],[box(),coat(0x614936),doors],[box(),glow(0xffffff),water],[box(),glow(0xffffff),lava],[sphere(),coat(0xffffff),snow]];
  for(const [g,m,entries] of batches)bulk(scene,g,m,entries);
  // Procedural finish arch: checkered panel, flags and countdown lamps.
  const p=track.at(0),gate=new T.Group();gate.position.set(p.x,p.y,p.z);gate.rotation.y=Math.atan2(p.tx,p.tz);scene.add(gate);
  const checks=[];for(let row=0;row<2;row++)for(let i=0;i<18;i++)checks.push([(i-8.5)*p.width/9,5.72+row*.34,0,p.width/9,.34,.22,0,(row+i)%2?0x223342:0xfff2d8]);
  bulk(gate,box(),coat(0xffffff),checks);
  for(let i=-1;i<=1;i++)piece(gate,sphere(),glow([0xff785d,0xffcf56,0x7affb5][i+1]),i*.48,4.87,.10,.16,.16,.16);
}
export function kartWorld(circuit,track,quality,index){
  const scene=lighting(circuit.sky,circuit.ground,390,circuit.land==='city'), rnd=random(340+index);
  landscapeRing(scene,{...circuit,seed:index+29,extent:190,quality});
  const land=terrain(track,circuit,quality);scene.add(land.mesh);
  scene.add(band(track,r=>-r.width-4,r=>r.width+4,-.23,[circuit.ground],20));
  scene.add(band(track,r=>-r.width,r=>r.width,0,[0x41494e,0x424a4f,0x434b50,0x424a4f],3));
  for(const sign of [-1,1]){
    scene.add(band(track,r=>sign<0?-r.width+.33:r.width-.45,r=>sign<0?-r.width+.45:r.width-.33,.025,[0xf4ecd5],1));
    scene.add(band(track,r=>sign<0?-r.width-.9:r.width+.2,r=>sign<0?-r.width-.2:r.width+.9,.06,[circuit.curb,0xf5ebd6],2));
  }
  scene.add(band(track,r=>-r.width-1.0,r=>-r.width+.08,.055,[circuit.curb,0xf5ebd6],2));
  scene.add(band(track,r=>r.width-.08,r=>r.width+1.0,.055,[circuit.curb,0xf5ebd6],2));
  const shoulders=[],marks=[],sides=[],entries=[],guard=[],chevrons=[],posts=[],flags=[];
  for(let s=0;s<track.length;s+=7.5){
    const c=track.at(s),yaw=Math.atan2(c.tx,c.tz);
    if(mod(s,112)>87) marks.push([c.x,c.y+.03,c.z,.18,.025,2.2,yaw]);
    for(const sign of [-1,1]){
      const p=track.at(s,sign*(c.width+1.65));
      const marker=track.at(s,sign*(c.width+.60));shoulders.push([marker.x,marker.y+.12,marker.z,.16,.24,.48,yaw,Math.round(s/7.5)%2?0xffffff:circuit.curb]);
      if(s>18 && (circuit.land==='city'||Math.abs(c.turn)>.013||mod(s,140)<33)){
        sides.push([p.x,p.y+.53,p.z,.12,1.15,.12,yaw]);guard.push([p.x,p.y+.66,p.z,.13,.19,7.53,yaw]);
      }
      if(Math.abs(c.turn)>.013&&sign===Math.sign(c.turn)&&mod(s,15)<1){
        const q=track.at(s,sign*(c.width+2.35));
        posts.push([q.x,q.y+.7,q.z,.13,1.4,.13,yaw]);
        flags.push([q.x,q.y+1.65,q.z,1.28,.72,.15,yaw]);
        for(const h of [-1,1])chevrons.push([q.x+c.nx*h*.26,q.y+1.65,q.z+c.nz*h*.26,.12,.43,.18,yaw+sign*.25]);
      }
      if(rnd()<.87){
        const distance=c.width+3.4+rnd()*17;
        const p=track.at(s,sign*distance);
        const kind=circuit.land==='city'?(Math.round(s/7.5)%2===0?'light':'tower'):circuit.land==='lava'?'rock':
          ((circuit.land==='island'||circuit.land==='shore')?(rnd()>.28?'palm':'rock'):rnd()>.20?'pine':'rock');
        entries.push({...p,size:kind==='tower'?4+rnd()*3:1.9+rnd()*3.4,kind,rotation:rnd()*6.28});
      }
    }
  }
  entries.push({...track.at(23,-15),size:5.2,kind:'hut',rotation:0});
  if(circuit.land==='city')entries.push({...track.at(18,19),size:7,kind:'tower',rotation:0});
  scenery(scene,entries.map(item=>({...item,y:land.height(item.x,item.z)-.04})),circuit);
  bulk(scene,box(),glow(0xfaf2d4),marks);bulk(scene,box(),coat(0xffffff,true),shoulders);
  bulk(scene,box(),coat(0xa6afba,true),sides);
  bulk(scene,box(),coat(circuit.land==='city'?0x668eb2:0xbebdc2,true),guard);
  bulk(scene,box(),coat(0xf4eee1),posts);
  bulk(scene,box(),coat(0xf2bc59,true),flags);
  bulk(scene,box(),coat(0x24323a),chevrons);
  const gate=track.at(0), yaw=Math.atan2(gate.tx,gate.tz), arch=new T.Group();
  arch.position.set(gate.x,gate.y,gate.z);arch.rotation.y=yaw;scene.add(arch);
  const gatePosts=[], checks=[];
  for(const sign of [-1,1]) gatePosts.push([sign*(gate.width+.5),2.6,0,.32,5.25,.48]);
  gatePosts.push([0,5.8,0,gate.width*2+1.32,.30,.40]);bulk(arch,box(),coat(circuit.curb,true),gatePosts);
  for(let row=0;row<2;row++)for(let i=0;i<20;i++)checks.push([(i-9.5)*gate.width/10,.02,(row-.5)*.51,gate.width/10,.025,.5,0,(row+i)%2?0x242b33:0xfff3dd]);
  bulk(arch,box(),glow(0xffffff),checks);
  trackDetails(scene,track,circuit,land,quality,index);
  // Repeated striped race pennants and illuminated apex markers.
  const poles=[],pennants=[],apex=[];
  for(let s=35;s<track.length;s+=quality==='low'?65:32){const p=track.at(s),side=Math.sin(s)>.0?1:-1,q=track.at(s,side*(p.width+2.6)),angle=Math.atan2(p.tx,p.tz);poles.push([q.x,q.y+1.9,q.z,.07,3.8,.07]);pennants.push([q.x,q.y+3.45,q.z,1.0,.62,.06,angle,Math.floor(s/32)%2?circuit.curb:0xffe6a1]);}
  for(let s=0;s<track.length;s+=5){const p=track.at(s);if(Math.abs(p.turn)<.012)continue;const q=track.at(s,Math.sign(p.turn)*(p.width-.65));apex.push([q.x,q.y+.065,q.z,.19,.035,.68,Math.atan2(p.tx,p.tz)]);}
  bulk(scene,cylinder(),coat(0xe6e1d7),poles);bulk(scene,box(),coat(0xffffff),pennants);bulk(scene,box(),glow(0xfde5a4),apex);
  return scene;
}
