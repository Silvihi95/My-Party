import {T,box,cylinder,coat,glow,piece,bulk} from './world.js';
import {clamp,lerp,random} from './core.js';
import {routePosition,shortcutDepth} from './winter-physics.js';

const palettes=[
  {top:0x347cac,horizon:0xc2e0eb,fog:0xc5dfe6,sun:0xffe6bc,forest:0x234d4b,rock:0x52667c,snow:0xd9e8ef,mark:0x28bfe2},
  {top:0x255e95,horizon:0xb8dbe9,fog:0xc0d9e8,sun:0xffe6c6,forest:0x24414d,rock:0x4c6077,snow:0xd4e7f2,mark:0xf37852},
  {top:0x334775,horizon:0xa8bdd8,fog:0xa0b8d3,sun:0xffc7ac,forest:0x1d3946,rock:0x414d66,snow:0xcddff3,mark:0xb68bff}
];
const noise=(x,z)=>Math.sin(x*.059+z*.023)*Math.cos(z*.051-x*.074)*.57+
  Math.sin(x*.171-z*.16)*Math.cos(z*.123+x*.083)*.28+Math.sin(x*.46+z*.37)*.15;
const terrainY=(route,s,side,p)=>{
  const margin=Math.max(0,Math.abs(side)-route.width-.4);
  const amplitude=Math.min(24,margin*.42);
  return p.y+amplitude*(noise(side,s)*.8+Math.sin(s*.023+side*.038)*.38-(route.theme===1?.71:.36));
};

function sky(scene,palette,weather){
  const sun=new T.Vector3(-.72,.47,.52).normalize();
  const overcast=weather.flake;
  const horizon=new T.Color(palette.horizon).lerp(new T.Color(weather.sky),overcast*.54);
  const top=new T.Color(palette.top).lerp(new T.Color(weather.sky),overcast*.60);
  const material=new T.ShaderMaterial({
    uniforms:{uTop:{value:top},uHorizon:{value:horizon},uSun:{value:sun},uLight:{value:new T.Color(palette.sun)},uCloud:{value:.36+overcast*.5}},
    side:T.BackSide,depthWrite:false,fog:false,
    vertexShader:`
      varying vec3 vWorld;
      void main(){vWorld=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec3 vWorld;
      uniform vec3 uTop,uHorizon,uSun,uLight;
      uniform float uCloud;
      void main(){
        vec3 direction=normalize(vWorld);
        float h=max(0.,direction.y);
        vec3 color=mix(uHorizon,uTop,smoothstep(0.,.75,pow(h,.78)));
        float light=max(0.,dot(direction,uSun));
        color=mix(color,uLight,pow(light,16.)*.34*uCloud+pow(light,130.)*.27);
        color+=uLight*smoothstep(.99905,.99935,light)*.75*(1.-uCloud);
        vec2 p=direction.xz/(h+.26);
        float waves=sin(p.x*3.1+p.y*5.7)+sin(-p.x*8.4+p.y*1.6)*.5+sin(p.x*14.+p.y*9.)*.22;
        float clouds=smoothstep(.5,1.57,waves)*smoothstep(.01,.17,h)*(1.-smoothstep(.34,.8,h));
        color=mix(color,uHorizon*1.22,clouds*uCloud*.66);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  const dome=piece(scene,new T.SphereGeometry(1250,24,16),material,0,85,0);
  dome.frustumCulled=false;dome.renderOrder=-100;
  const light=new T.DirectionalLight(palette.sun,2.25-overcast*.9);
  light.position.copy(sun).multiplyScalar(110);
  scene.add(new T.HemisphereLight(0xdcecff,0x809ab2,1.95),light,light.target);
  return {light,sun};
}

function terrain(scene,route,palette,quality){
  const sides=[-230,-168,-124,-93,-70,-53,-40,-32,-26,-21,-17,-14,-10,-7,-4,-1,0,
    1,4,7,10,14,17,21,26,32,40,53,70,93,124,168,230];
  const base=new T.Color(palette.snow), piste=new T.Color(0xf4f8ff), cut=new T.Color(0xbde2ef), stone=new T.Color(palette.rock);
  const color=new T.Color(), step=quality==='low'?5:3.3;
  const grain=128, pixels=new Uint8Array(grain*grain*4), rand=random(456+route.theme);
  for(let y=0;y<grain;y++)for(let x=0;x<grain;x++){
    const furrow=.015*Math.cos(x*Math.PI/4)+.011*Math.sin(y*Math.PI/16+x*.11);
    const tint=Math.min(255,Math.round((.951+furrow+rand()*.030)*255));
    pixels.set([tint,tint,Math.min(255,tint+3),255],(y*grain+x)*4);
  }
  const snowMap=new T.DataTexture(pixels,grain,grain);
  snowMap.wrapS=snowMap.wrapT=T.RepeatWrapping;
  snowMap.magFilter=T.LinearFilter;snowMap.minFilter=T.LinearMipmapLinearFilter;
  snowMap.generateMipmaps=true;snowMap.needsUpdate=true;
  scene.userData.textures.push(snowMap);
  const material=new T.MeshLambertMaterial({vertexColors:true,map:snowMap});
  for(let begin=-47;begin<route.length+140;begin+=96){
    const verts=[],colors=[],indices=[],uv=[];
    const rows=Math.ceil(96/step);
    for(let i=0;i<=rows;i++){
      const s=begin+i*96/rows;
      const center=routePosition(route,s),depth=shortcutDepth(route.shortcut,s);
      for(const lane of sides){
        // Fine, fixed intervals on the skiable surface and wider intervals in the valley.
        const side=lane*(Math.abs(lane)<=17?route.width/13:1);
        const point=routePosition(route,s,side);
        const margin=Math.max(0,Math.abs(side)-route.width);
        const slope=terrainY(route,s,side,point);
        verts.push(center.x-side,slope,point.z);
        uv.push(side/3.5,s/16);
        color.copy(base).lerp(piste,1-clamp(margin/7,0,1));
        const texture=noise(side*2.7,s*1.9);
        if(margin>5)color.lerp(stone,clamp((texture-.38)*margin*.025*(route.theme+.7),0,.81));
        if(depth>0&&Math.abs(side-route.shortcut.side)<2.9)color.lerp(cut,depth*.69);
        const shade=1+texture*(margin>3?.12:.033)-Math.pow(clamp(Math.abs(side)/route.width,0,1),6)*.04;
        color.multiplyScalar(shade);
        colors.push(color.r,color.g,color.b);
      }
    }
    const n=sides.length;
    for(let i=0;i<rows;i++)for(let j=0;j<n-1;j++){
      const a=i*n+j,b=a+n;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const surface=new T.Mesh(geometry,material);
    surface.receiveShadow=true;scene.add(surface);
  }
}

function mountains(scene,route,palette,quality){
  const rnd=random(124+route.theme*619);
  const peaks=[];
  for(const [x,z,height,span] of [[-255,-238,176,160],[266,-165,197,143],[-271,13,203,160],[208,109,181,160],
    [-211,230,167,128],[252,421,186,164],[-236,493,164,162],[-140,613,184,158],[129,665,173,140],
    [5,829,249,210],[-285,795,255,194],[342,790,282,209],[-419,482,252,205],[418,261,236,190]]){
    peaks.push({x:x*(route.theme===1?.89:1),z:z+route.length*.18,height:height*(.84+route.theme*.13)+rnd()*39,span,angle:rnd()*6.28,seed:rnd()*25});
  }
  const rock=new T.Color(palette.rock), snow=new T.Color(0xeaf4ff), tint=new T.Color(palette.horizon);
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const {x,z,height,span,angle,seed} of peaks){
    const n=quality==='low'?20:29, vertices=[],indices=[],colors=[];
    const c=new T.Color();
    for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
      const u=(i/n*2-1),v=(j/n*2-1);
      const dx=u*Math.cos(angle)-v*Math.sin(angle),dz=u*Math.sin(angle)+v*Math.cos(angle);
      const a=Math.atan2(v,u),r=Math.hypot(u,v);
      const radial=r*(.99+.12*Math.sin(a*5+seed)+.072*Math.cos(a*8-seed)+.08*Math.sin(a*3));
      const shoulder=Math.max(0,1-Math.hypot((u+.34)*1.25,(v-.21)*1.5));
      const detail=noise(u*185+seed,v*165)*.16+Math.sin(u*48+v*9)*Math.cos(v*37-u*7)*.026;
      const peak=Math.max(0,(1-radial)*(1+detail),shoulder*.67);
      const y=-18+height*peak;
      vertices.push(x+dx*span,y,z+dz*span*.85);
      const couloir=Math.sin(a*8+radial*9+seed)*.5+noise(u*240,v*230)*.8;
      const coverage=clamp((peak-.18-couloir*.24)*2.65,0,1)*clamp(.56+couloir*1.72,0,1);
      c.copy(rock).lerp(snow,coverage).lerp(tint,.09+clamp((z-270)/1350,0,.33));
      c.multiplyScalar(.92+detail*.58);
      colors.push(c.r,c.g,c.b);
    }
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const a=i*(n+1)+j,b=a+n+1;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
    const mesh=new T.BufferGeometry();
    mesh.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3));mesh.setIndex(indices);mesh.computeVertexNormals();
    scene.add(new T.Mesh(mesh,material));
  }
}

const asphalt=0x28414f, timber=0x725046, windowLight=0xf8cf8d;

function needles(quality,snow=false){
  const tips=quality==='low'?7:11;
  const vertices=[],indices=[];
  for(let ring=0;ring<4;ring++)for(let i=0;i<tips*2;i++){
    const angle=Math.PI*i/tips;
    const radii=snow?[.76,.94,.48,.015]:[.71,1,.53,.012];
    const y=[-.57,-.32,.08,.54][ring],branch=i%2===0;
    const radius=radii[ring]*(branch?1:.73)*(1+Math.sin(i*15+ring)*.085);
    vertices.push(Math.cos(angle)*radius,y+(branch?-.042:.062)*(ring<2?1:.3),Math.sin(angle)*radius);
  }
  for(let ring=0;ring<3;ring++)for(let i=0;i<tips*2;i++){
    const a=ring*tips*2+i,b=ring*tips*2+(i+1)%(tips*2);
    indices.push(a,a+tips*2,b,b,a+tips*2,b+tips*2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

function objects(scene,route,palette,quality){
  const seed=random(735+route.theme*817);
  const batches=new Map();
  const rockShape=new T.DodecahedronGeometry(1,1);
  const spruce=needles(quality),whiteSpruce=needles(quality,true);
  const plank=box(),pole=cylinder(1,1,7),white=coat(0xffffff),emissive=glow(0xffffff);
  function put(shape,color,p,x,y,z,sx,sy,sz,yaw=0,light=false){
    const cell=Math.floor(p.z/86),key=shape.id+':'+cell+':'+light;
    if(!batches.has(key))batches.set(key,{shape,light,list:[]});
    batches.get(key).list.push([p.x+x,p.y+y,p.z+z,sx,sy,sz,yaw,color]);
  }
  function block(p,c,x,y,z,w,h,d,r,lit){put(plank,c,p,x,y,z,w,h,d,r,lit);}
  function post(p,c,x,y,z,r,h){put(pole,c,p,x,y,z,r,h,r);}
  const at=(s,side=0)=>routePosition(route,s,side);
  function ground(s,side){const p=at(s,side);p.y=terrainY(route,s,side,p);return p;}
  function hut(s,side,size=1){
    const p=ground(s,side), width=7.6*size,depth=5.8*size,height=2.9*size;
    block(p,0x596573,0,.32,0,width+.44,.64,depth+.44);
    block(p,timber,0,height*.56,0,width,height,depth);
    for(let row=1;row<=6;row++){
      const y=row*height/7+.42;
      block(p,row%2?0x9b6b50:0x875b49,0,y,depth*.5,width+.08,.075,.09);
      block(p,0xa27057,width*.5,y,0,.095,.075,depth+.11);
      block(p,0x97644e,-width*.5,y,0,.095,.075,depth+.11);
    }
    for(const dir of [-1,1]){
      const roof=piece(scene,box(),coat(0x485166),p.x+dir*width*.256,p.y+height+1.05*size,p.z,width*.63,.16,depth+1.3);
      roof.rotation.z=-dir*.43;roof.castShadow=true;
      const snowCap=piece(scene,box(),coat(palette.snow),roof.position.x,p.y+height+1.19*size,p.z,width*.65,.22,depth+1.4);
      snowCap.rotation.z=roof.rotation.z;
      block(p,0x472e29,dir*width*.31,height*.59,-depth*.51,1.31*size,1.12*size,.12);
      block(p,windowLight,dir*width*.31,height*.59,-depth*.53,1.10*size,.90*size,.1,0,true);
      block(p,0x683f31,dir*width*.31,height*.59,-depth*.55,.077,.98*size,.075);
    }
    block(p,0x6c5260,width*.24,height+1.6*size,depth*.22,.52,1.9*size,.52);
    block(p,0x9ca5a6,width*.24,height+2.55*size,depth*.22,.76,.14,.71);
    block(p,0x492f2a,0,height*.41,-depth*.51,1.18,1.91,.13);
    block(p,0x998276,0,.19,-depth*.64,width*.62,.32,1.45);
  }
  function fan(s,side){
    const p=ground(s,side);
    block(p,asphalt,0,.2,0,1.28,.34,1.22,.35);
    post(p,0x4e697a,0,.82,0,.14,1.36);
    const shell=piece(scene,cylinder(.54,.44,16),coat(0xff9f3f,true),p.x,p.y+1.45,p.z);
    shell.scale.y=1.03;shell.rotation.z=Math.sign(side)*1.11;
    piece(shell,cylinder(.42,.42,16),coat(0x254557),0,.525,0,1,.047,1);
    piece(shell,new T.TorusGeometry(.45,.06,6,16).rotateX(-Math.PI/2),coat(0xf7dc9e),0,.55,0);
  }
  for(const [side,s,scale] of [[-1,-12,1.18],[1,24,.87],[-1,route.length*.28,.95],[1,route.length*.62,1.07],[-1,route.length-22,1.22],[1,route.length+28,.85]]){
    hut(s,side*(route.width+8.5),scale);
  }
  for(let s=19;s<route.length;s+=104)fan(s,(s%3===1?-1:1)*(route.width+2.7));
  for(let s=-22;s<route.length+45;s+=quality==='low'?10:7){
    for(const side of [-1,1])for(let row=0;row<(quality==='low'?2:3);row++){
      const distance=route.width+4+row*14+seed()*13;
      const atS=s+seed()*8, lane=distance*side;
      const clearing=[-12,24,route.length*.28,route.length*.62,route.length-22,route.length+28].some(v=>Math.abs(v-atS)<11);
      if(clearing&&row===0||route.theme===1&&atS<route.length*.53&&seed()<.54||seed()<.09)continue;
      const p=ground(atS,lane),height=3.5+seed()*6.4,r=height*(.22+seed()*.07),yaw=seed()*6.28;
      post(p,0x4f4b51,0,height*.28,0,height*.038,height*.64);
      for(let tier=0;tier<(quality==='low'?3:4);tier++){
        const w=r*(1-tier*.18),y=height*(.48+tier*.135);
        put(spruce,palette.forest,p,0,y,0,w,height*.52,w,yaw+tier*.3);
        put(whiteSpruce,tier%2?palette.snow:0xc4dbe8,p,-w*.03,y+height*.060,0,w*.91,height*.47,w*.91,yaw+tier*.3);
      }
    }
  }
  for(let s=4;s<route.length;s+=10){
    for(const side of [-1,1]){
      const p=at(s,side*(route.width+.65));
      post(p,0x304c62,0,.52,0,.049,1.04);
      post(p,s%20===4?palette.mark:0xe37c52,0,.96,0,.070,.29);
    }
  }
  // Blue netting is drawn as a strip so the piste edge remains legible at speed.
  for(let s=8;s<route.length;s+=57){
    for(const side of [-1,1]){
      const offset=side*(route.width+.65),len=route.theme===0?8:13;
      for(let i=0;i<len;i+=2.6){
        const p=at(s+i,offset),q=at(s+i+2.6,offset),dy=q.y-p.y;
        const yaw=Math.atan2(q.x-p.x,2.6);
        for(const y of [.29,.50,.71])block(p,0x527f9a,(q.x-p.x)*.5,y+dy*.5,1.3,.048,.045,2.66,yaw);
        post(p,palette.mark,0,.55,0,.063,1.1);
      }
    }
  }
  for(const o of route.obstacles){
    const p=at(o.s,o.side);
    if(o.kind==='rock'){
      put(rockShape,palette.rock,p,0,.45,0,o.radius,1.24,.93,o.s);
      put(rockShape,palette.snow,p,-.11,1.00,-.12,o.radius*.84,.65,.7,o.s);
    }else{
      put(rockShape,0xd1e4ee,p,0,.16,0,o.radius*1.09,.64,1.53,o.s);
      for(const sign of [-1,1])post(p,0xef8753,sign*(o.radius+.25),.38,-.69,.048,.74);
    }
  }
  for(const [idx,gate] of route.gates.entries())for(const sign of [-1,1]){
    const p=at(gate.s,gate.side+sign*gate.half),color=idx%2?0x2d87c8:0xe7555a;
    post(p,color,0,1.04,0,.043,2.07);
    block(p,color,-sign*.37,1.63,0,.74,.57,.047);
    block(p,0xf6f5ee,-sign*.37,1.41,.03,.69,.041,.013);
  }
  for(const p of route.parks){
    if(p.kind==='pipe'){
      for(let s=p.start+5;s<p.end-3;s+=7)for(const side of [-1,1]){
        const q=at(s,side*route.width*.79);block(q,0x486ab0,0,.04,0,.26,.061,4.2,Math.atan2(q.tx,1),true);
      }
      continue;
    }
    if(p.kind==='rail'){
      const a=at(p.start,p.side),b=at(p.end,p.side);
      const beam=piece(scene,box(),coat(0xeaa64b,true),(b.x+a.x)/2,(b.y+a.y)/2+.53,(b.z+a.z)/2,.18,.16,
        Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));
      beam.lookAt(b.x,b.y+.53,b.z);
      for(let s=p.start;s<p.end;s+=4)post(at(s,p.side),asphalt,0,.23,0,.064,.48);
      continue;
    }
    const a=at(p.start-6,p.side),b=at(p.start+.6,p.side);
    const h=.68,w=2.6;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([
      a.x-w,a.y,a.z,a.x+w,a.y,a.z,b.x-w,b.y+h,b.z,
      a.x+w,a.y,a.z,b.x+w,b.y+h,b.z,b.x-w,b.y+h,b.z,
      b.x-w,b.y+h,b.z,b.x+w,b.y+h,b.z,b.x-w,b.y-.13,b.z,
      b.x+w,b.y+h,b.z,b.x+w,b.y-.13,b.z,b.x-w,b.y-.13,b.z
    ],3));g.computeVertexNormals();
    scene.add(new T.Mesh(g,new T.MeshLambertMaterial({color:0xe5f2fb,side:T.DoubleSide})));
    block(b,0x328cbb,0,h-.065,-.035,w*2,.106,.12,0,true);
  }
  if(route.shortcut){
    const cut=route.shortcut,sign=Math.sign(cut.side),after=cut.start+12;
    for(let s=after;s<cut.end-6;s+=6){
      const offset=cut.side-sign*3.45,p=at(s,offset);
      post(p,0x436d76,0,.53,0,.072,1.05);
      block(p,0x42c8b7,0,.96,0,.19,.16,.13,0,true);
    }
    for(const x of [cut.side-2.6,cut.side+2.6]){
      const p=at(cut.start+4,x);post(p,0x13837e,0,.87,0,.072,1.74);block(p,0x4eeac2,0,1.55,0,.25,.28,.21,0,true);
    }
  }
  for(const pad of route.boosts){
    for(let j=0;j<3;j++){
      const p=at(pad.s+(j-1)*1.45,pad.side);
      for(const dir of [-1,1])block(p,0x23aab6,dir*1.18,.065,-.18,.17,.052,2.73,dir*.94,true);
    }
    for(const dir of [-1,1])post(at(pad.s,pad.side+dir*2.9),0x38bcae,0,.3,0,.085,.6);
  }
  for(const [s,name,color] of [[6,'START',palette.mark],[route.length,'ZIEL',0xe57551]]){
    const p=at(s),width=name==='START'?route.width*.63:route.width*.62;
    for(const side of [-1,1]){
      block(p,asphalt,side*width,2.14,0,.50,4.28,.55);
      block(p,color,side*width,.71,0,.61,1.32,.68);
      for(let i=0;i<3;i++)block(p,0xe6f4fb,side*width,1.52+i*.69,-.32,.09,.43,.075);
    }
    block(p,asphalt,0,4.09,0,width*2+.59,.94,.46);
    block(p,color,0,4.58,0,width*2+.59,.11,.44,0,true);
    if(typeof document!=='undefined'){
      const canvas=document.createElement('canvas');canvas.width=768;canvas.height=72;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#132739';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='#e7f6ff';ctx.font='800 44px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(name+'    /    '+route.name.toUpperCase(),384,37);
      const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
      scene.userData.textures.push(tex);
      piece(scene,new T.PlaneGeometry(Math.min(10,width*2),.89),new T.MeshBasicMaterial({map:tex}),p.x,p.y+4.09,p.z-.245).rotation.y=Math.PI;
    }
    for(let ix=-Math.floor(route.width*1.5);ix<=Math.floor(route.width*1.5);ix++){
      const q=at(name==='START'?0:s,ix*.66);
      block(q,ix%2?color:0xf2f9fd,0,.041,0,.65,.034,.57,Math.atan2(q.tx,1));
    }
  }
  for(const {shape,light,list} of batches.values()){
    const mesh=bulk(scene,shape,light?emissive:white,list);
    if(quality==='high'&&shape===spruce&&!light)mesh.castShadow=true;
  }
}

function lift(scene,route,quality){
  const lane=-route.width-11, first=18,last=route.length*.89, count=Math.ceil((last-first)/63);
  const pylons=[],bars=[],rungs=[],chairs=[];
  const attach=(s,side)=>{
    const p=routePosition(route,s,lane+side);
    return new T.Vector3(p.x,terrainY(route,s,lane,p)+11,p.z);
  };
  for(let i=0;i<=count;i++){
    const s=lerp(first,last,i/count),p=attach(s,0);
    pylons.push([p.x,p.y-5.67,p.z,.26,11.3,.26],[p.x,p.y-10.85,p.z,.81,.62,.81]);
    bars.push([p.x,p.y-.16,p.z,5.1,.37,.31]);
    for(let h=2;h<10;h+=.52)rungs.push([p.x,p.y-h,p.z-.37,.44,.066,.081]);
  }
  for(const side of [-2,2]){
    const points=[];
    for(let i=0;i<=count*6;i++){
      const s=lerp(first,last,i/(count*6)),p=attach(s,side);
      p.y-=Math.sin((i%6)/6*Math.PI)*1.5;points.push(p);
    }
    const cable=new T.CatmullRomCurve3(points);
    piece(scene,new T.TubeGeometry(cable,count*7,.037,5,false),coat(0x3e5363),0,0,0);
    const number=quality==='low'?10:15;
    for(let i=0;i<number;i++){
      const group=new T.Group();scene.add(group);
      piece(group,cylinder(),coat(0x435865),0,-.52,0,.037,1.05,.037);
      piece(group,box(),coat(0x4e6877),0,-1.45,0,1.36,.1,.59);
      piece(group,box(),coat(0xb76248),0,-1.22,-.27,1.36,.46,.095);
      if(quality!=='low')piece(group,box(),coat(0x586e7b),0,-1.15,.22,1.37,.043,.043);
      chairs.push({group,cable,offset:i/number,speed:Math.sign(side)*.006});
    }
  }
  bulk(scene,cylinder(),coat(0x526d7a),pylons);
  bulk(scene,box(),coat(0x597382),bars);
  bulk(scene,box(),coat(0xa6b9c3),rungs);
  return t=>{
    for(const {group,cable,offset,speed} of chairs){
      const p=((offset+t*speed)%1+1)%1;
      group.position.copy(cable.getPoint(p));group.rotation.z=Math.sin(t+offset*11)*.047;
    }
  };
}

function snowSprite(scene){
  const size=32,pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1);
    pixels.set([234,248,255,Math.round((1-clamp(r,0,1))**1.25*255)],(y*size+x)*4);
  }
  const texture=new T.DataTexture(pixels,size,size);
  texture.colorSpace=T.SRGBColorSpace;texture.needsUpdate=true;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearFilter;
  scene.userData.textures.push(texture);
  return texture;
}

function flurries(scene,weather,quality,sprite){
  const rnd=random(615), count=quality==='low'?100:260, span=54;
  const positions=new Float32Array(count*3), seeds=[];
  for(let i=0;i<count;i++)seeds.push([(rnd()-.5)*span,rnd()*17,rnd()*74-12,.3+rnd()*.7]);
  const geometry=new T.BufferGeometry();
  const attr=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attr);
  const flakes=new T.Points(geometry,new T.PointsMaterial({color:0xf5fbff,size:weather.flake?.19:.12,map:sprite,
    sizeAttenuation:true,transparent:true,opacity:.58+weather.flake*.19,depthWrite:false}));
  flakes.frustumCulled=false;scene.add(flakes);
  return (time,p)=>{
    for(let i=0;i<count;i++){
      const [x,y,z,speed]=seeds[i], index=i*3;
      positions[index]=p.x+((x+span/2+time*(.8+weather.flake*2.7)*speed)%span)-span/2;
      positions[index+1]=p.y+((y+17000-time*speed*(.64+weather.flake*2.5))%17+17)%17-4;
      positions[index+2]=p.z+z;
    }
    attr.needsUpdate=true;
  };
}

export function winterTracks(scene,count,quality){
  const max=quality==='low'?60:125;
  const geometry=new T.BufferGeometry(),positions=new Float32Array(count*max*36);
  const attribute=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',attribute);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x7294ac,transparent:true,opacity:.36,
    depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
  mesh.frustumCulled=false;scene.add(mesh);
  const marks=Array.from({length:count},()=>({cursor:0,previous:null}));
  return (i,p,d)=>{
    const mark=marks[i],old=mark.previous;
    if(d.air>.13||d.grind||d.speed<3){mark.previous=null;return;}
    if(old&&Math.hypot(p.x-old.x,p.z-old.z)<.43)return;
    const track={x:p.x,y:p.y+.035,z:p.z};
    mark.previous=track;
    if(!old||Math.abs(old.z-track.z)>4)return;
    const index=(i*max+mark.cursor)*36;
    const stripe=(offset,w,part)=>{
      const x=old.x+offset,q=track.x+offset, y=old.y,z=old.z,a=track.y,b=track.z;
      positions.set([x-w,y,z,x+w,y,z,q-w,a,b,q-w,a,b,x+w,y,z,q+w,a,b],index+part*18);
    };
    if(d.board)stripe(0,.15+Math.abs(d.carve)*.055,0);
    else{stripe(-.18,.047,0);stripe(.18,.047,1);}
    mark.cursor=(mark.cursor+1)%max;
    attribute.needsUpdate=true;
  };
}

export function world(route,weather,board,quality){
  const palette=palettes[route.theme], scene=new T.Scene();
  scene.userData.textures=[];
  scene.fog=new T.Fog(new T.Color(palette.fog).lerp(new T.Color(weather.sky),weather.flake*.32),
    weather.flake>.8?34:92+route.theme*22,weather.flake>.8?245:920);
  const {light,sun}=sky(scene,palette,weather);
  terrain(scene,route,palette,quality);mountains(scene,route,palette,quality);objects(scene,route,palette,quality);
  const sprite=snowSprite(scene);
  const moveChairs=lift(scene,route,quality),snow=flurries(scene,weather,quality,sprite);
  moveChairs(0);
  function enableShadows(){
    light.castShadow=true;
    const shadow=light.shadow,camera=shadow.camera;
    shadow.mapSize.set(1024,1024);shadow.intensity=.42;shadow.normalBias=.09;shadow.bias=-.0002;
    camera.left=-21;camera.right=21;camera.top=24;camera.bottom=-24;camera.near=52;camera.far=147;
    camera.updateProjectionMatrix();
  }
  function frame(t,p){
    moveChairs(t);snow(t,p);
    if(light.castShadow){
      light.target.position.set(Math.round(p.x*2)/2,p.y,p.z+8);
      light.position.copy(light.target.position).addScaledVector(sun,96);
    }
  }
  return {scene,sprite,enableShadows,frame,dispose(){light.shadow.dispose();for(const texture of scene.userData.textures)texture.dispose();}};
}
