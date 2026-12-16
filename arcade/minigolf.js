import {T,box,sphere,cylinder,coat,glow,piece,flat,lighting,canvasStage,perspective,silhouette,bulk} from './world.js';
import {holes} from './golf-courses.js';
import {golfBall,golfRadius,golfStep,strikeGolf} from './golf-physics.js';
import {clamp,fixed,random,record} from './core.js';
import {action,dragControl,scoreHUD} from './table.js';
export const music=3;
export const settings=[
 {name:'course',label:'Spielstrecke',values:[['all','Kompletter Kurs · 18 Bahnen'],['practice','Einzelne Bahn trainieren']]},
 {name:'hole',label:'Bahn',values:holes.map((h,i)=>[i,`${i+1} · ${h.name}`]),when:config=>config.course==='practice'},
 {name:'players',label:'Personen am Gerät',values:[1,2,3,4,5,6].map(n=>[n,n===1?'Solo':n+' Personen · abwechselnd'])}
];
export const help=[
 'Ziehe im Spielfeld vom Ball weg. Die Linie zeigt die Schlagrichtung und ihre Länge die Stärke. Lass los, um zu schlagen. Du kannst auch mit Links/Rechts zielen, Hoch/Runter für die Stärke nutzen und mit Eingabe schlagen.',
 'Gamepad: Analogstick für Richtung und Stärke, A/Kreuz für den Schlag. Ihr wechselt nach jedem Schlag. Wasser kostet einen Extraschlag und versetzt den Ball zurück. Nach zehn Schlägen ist die Bahn beendet.',
 'An Banden kannst du abprallen. Rampen tragen den Ball bei ausreichend Tempo. Langsame Bälle fallen leichter ins Loch. Für die Rangliste zählen die Schläge aller Bahnen.'
];
const playerColors=[0xfaf1d8,0xf2bc59,0x68b7dc,0xf3827d,0xc3acfc,0x8be5ac];
const archGeo=(()=>{
  const a=new T.Shape();a.moveTo(-1.25,0);a.lineTo(-1.25,1.31);a.quadraticCurveTo(-1.25,2.1,0,2.1);a.quadraticCurveTo(1.25,2.1,1.25,1.31);a.lineTo(1.25,0);
  a.lineTo(.82,0);a.lineTo(.82,1.28);a.quadraticCurveTo(.82,2.0,0,1.68);a.quadraticCurveTo(-.82,1.68,-.82,1.28);a.lineTo(-.82,0);a.closePath();
  return new T.ExtrudeGeometry(a,{depth:.38,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:1,curveSegments:9});
})();
function garden(scene,hole){
  const {palette:p,width:w,length:l}=hole,r=random(800+hole.id), plants=[],flowers=[],trunks=[],walk=[];
  piece(scene,box(),coat(p.earth),0,-.55,l/2,80,.8,80);
  piece(scene,box(),coat(p.border,true),0,-.16,l/2,w+.42,.29,l+.51);
  for(const sign of [-1,1])for(let z=.5;z<l;z+=2.2){piece(scene,cylinder(),coat(0x344c49,true),sign*(w*.5+.35),.24,z,.055,.48,.055);piece(scene,sphere(),glow(0xffdf98),sign*(w*.5+.35),.52,z,.095,.075,.095);}
  // Narrow organic bands give the cut turf a mowing pattern.
  for(let z=0;z<l;z+=.69)piece(scene,box(),coat(z%1.38<.70?p.turf:new T.Color(p.turf).multiplyScalar(.91).getHex()),0,-.02,z+Math.min(.69,l-z)*.5,w,.045,Math.min(.69,l-z)+.002);
  for(const s of [-1,1]){
    piece(scene,box(),coat(p.border,true),s*w*.5,.155,l*.5,.166,.35,l+.25);
    for(let i=0;i<34;i++){
      const x=s*(w/2+.63+r()*3),z=r()*(l+4)-1.5,size=.28+r()*.54;
      if(i%5===0){trunks.push([x,.47,z,.11,.95,.1]);plants.push([x,1.11,z,size+.32,size+.32,size+.26,0,i%3===0?0x76935a:0x527f63]);}
      else plants.push([x,size*.28,z,size,size*.56,size*.83,0,i%2?0x548964:0x69a075]);
      if(i%2===0)flowers.push([x-.12,size*.62+.14,z-.20,size*.35,size*.23,size*.35,0,[0xf4cb85,0xf5a7bc,0xc8a9e3][i%3]]);
      if(i%3===0)walk.push([s*(w*.5+.32),-.03,z,.37,.09,.69,r()*.16]);
    }
  }
  piece(scene,box(),coat(p.border,true),0,.155,0,w,.35,.17);piece(scene,box(),coat(p.border,true),0,.155,l,w,.35,.17);
  bulk(scene,sphere(),coat(0xffffff),plants);bulk(scene,sphere(),coat(0xffffff),flowers);bulk(scene,cylinder(),coat(0x885d42),trunks);bulk(scene,box(),coat(p.border),walk);
  piece(scene,flat(),glow(0x18272b),hole.cup.x,.016,hole.cup.z,.267,1,.267);
  const ring=new T.TorusGeometry(.265,.026,6,25).rotateX(-Math.PI/2);
  piece(scene,ring,coat(0xf4efe4),hole.cup.x,.021,hole.cup.z);
  const pin=piece(scene,cylinder(.023,.026,8),coat(0xf7f0dd),hole.cup.x,.82,hole.cup.z,1,1.66,1);
  const flag=piece(scene,box(),coat([0xf19479,0xffca66,0xe6aefd][Math.floor(hole.id/6)]),hole.cup.x+.21,1.48,hole.cup.z,.42,.29,.035);
  const mills=[];
  for(const o of hole.obstacles){
    if(o.kind==='water'){
      piece(scene,box(),coat(p.water,true),o.x,.015,o.z,o.w,.035,o.l);
      for(let i=0;i<9;i++)piece(scene,box(),glow(i%2?0xbce3dd:0x75b9bc),o.x+(r()-.5)*o.w*.77,.039,o.z+(r()-.5)*o.l*.76,.13+r()*.25,.008,.024);
    }else if(o.kind==='ramp'){
      const shape=new T.BufferGeometry();const w=o.w/2,l=o.l/2;
      shape.setAttribute('position',new T.Float32BufferAttribute([-w,0,-l,w,0,-l,-w,.53,l,-w,.53,l,w,0,-l,w,.53,l,-w,.53,l,w,.53,l,w,0,l,-w,.53,l,w,0,l,-w,0,l],3));shape.computeVertexNormals();
      piece(scene,shape,new T.MeshLambertMaterial({color:p.border,side:T.DoubleSide}),o.x,.024,o.z);
      piece(scene,box(),glow(0xf5eaba),o.x,.56,o.z+l,o.w,.04,.12);
    }else if(o.kind==='arch'){
      piece(scene,archGeo,coat(p.border,true),o.x,.02,o.z-.2,o.w/2.5,1,1);
    }else if(o.kind==='mill'){
      const turntable=new T.Group();scene.add(turntable);turntable.position.set(o.x,.25,o.z);
      piece(turntable,box(),coat(0xa3644c,true),0,0,0,o.w,.35,o.l);
      for(const s of [-1,1])piece(turntable,box(),coat(0xf3d7ab),s*o.w*.34,.19,0,o.w*.24,.06,o.l*.82);
      piece(scene,cylinder(.155,.2),coat(p.border),o.x,.45,o.z,1,.91,1);
      piece(scene,sphere(),coat(0xf2c881,true),o.x,.815,o.z,.18,.16,.18);mills.push(turntable);
    }else if(o.kind==='stone'){
      const stone=new T.DodecahedronGeometry(1,1);piece(scene,stone,coat(0xaba591),o.x,.38,o.z,o.w*.55,.57,o.l*.55).rotation.y=o.angle;
    }else if(o.kind==='tower'){
      piece(scene,cylinder(.76,1,16),coat(0xe1dabd,true),o.x,.67,o.z,o.w*.52,1.32,o.l*.53);
      piece(scene,cylinder(.68,.75,16),coat(p.border,true),o.x,1.42,o.z,o.w*.53,.23,o.l*.53);
      piece(scene,cylinder(.1,1,10),coat(0x5d637a,true),o.x,1.83,o.z,o.w*.45,.67,o.l*.45);
    }else if(o.kind==='hedge'){
      piece(scene,box(),coat(0x4c8059),o.x,.25,o.z,o.w,.50,o.l).rotation.y=o.angle;
      for(let i=0;i<5;i++)piece(scene,sphere(),coat(i%2?0x63975e:0x52855b),o.x+(r()-.5)*o.w*.70,.56,o.z+(r()-.5)*o.l*.66,o.w*.31,.33,Math.min(.65,o.l*.4));
    }else{
      piece(scene,box(),coat(p.border),o.x,.26,o.z,o.w,.52,o.l).rotation.y=o.angle;
      piece(scene,box(),coat(0xf0cd9d),o.x,.53,o.z,o.w,.08,o.l).rotation.y=o.angle;
    }
  }
  return {pin,flag,mills};
}
export function create({config,field,actions,input,audio,comment,end,heading,prompt,interrupted}){
  const practice=config.course==='practice',num=+config.players,results=Array.from({length:num},()=>[]);
  let holeId=practice?+config.hole:0,hole,stage,camera,view,balls,now,current,angle,power,pressed,drag,paused,clock,transition,aim,ballMesh,shadow,unlisten;
  const hud=scoreHUD(field);
  function boot(){
    unlisten?.();stage?.dispose();hole=holes[holeId];
    const scene=lighting(hole.palette.back,hole.palette.earth,105,holeId>=12);
    view=garden(scene,hole);stage=canvasStage(field,scene,config.quality,interrupted);camera=perspective(52);
    balls=Array.from({length:num},()=>({...golfBall(hole.tee),shots:0,done:false}));
    ballMesh=piece(scene,sphere(),coat(playerColors[0],true),0,.17,0,golfRadius);shadow=silhouette(scene,0,.03,0,.27,.25);
    aim=piece(scene,cylinder(.022,.032,8),glow(0xffdf8d),0,.06,0,1,1,1);aim.rotation.x=Math.PI/2;
    current=0;now=0;clock=0;transition=0;drag=null;pressed=false;paused=false;
    prepare();comment.react('start',current);
    unlisten=dragControl(stage.canvas,camera,{
      start(point){const b=balls[current];if(paused||b.state!=='ready'||transition||Math.hypot(point.x-b.x,point.z-b.z)>4.4)return false;drag={x:point.x,z:point.z};},
      move(point){if(!drag)return;const dx=drag.x-point.x,dz=drag.z-point.z;if(Math.hypot(dx,dz)>.08){angle=Math.atan2(dx,dz);power=clamp(Math.hypot(dx,dz)*.27,.08,1);}},
      end(point){if(point&&drag&&Math.hypot(drag.x-point.x,drag.z-point.z)>.17){const dx=drag.x-point.x,dz=drag.z-point.z;angle=Math.atan2(dx,dz);power=clamp(Math.hypot(dx,dz)*.27,.08,1);launch();}drag=null;}
    });
    heading(`My-Minigolf · ${hole.name}`);
  }
  function prepare(){const b=balls[current];angle=Math.atan2(hole.cup.x-b.x,hole.cup.z-b.z);power=.44;ballMesh.material=coat(playerColors[current],true);}
  function launch(){const ball=balls[current];if(paused||transition||ball.done||!strikeGolf(ball,angle,power))return;
    ball.shots++;audio.fx('shot');}
  action(actions,'Schlagen',launch);
  function finishHole(){
    for(let i=0;i<num;i++)results[i].push(balls[i].shots);
    const sums=results.map(entries=>entries.reduce((a,b)=>a+b,0));
    const rank=sums.map((sum,i)=>({sum,i})).sort((a,b)=>a.sum-b.sum);
    const next=!practice&&holeId<holes.length-1?()=>{holeId++;boot();}:undefined;
    if(!next&&num===1)record('minigolf.'+(practice?holeId:'full'),sums[0]);
    const list=rank.map(({sum,i})=>`Person ${i+1} · ${sum} ${sum===1?'Schlag':'Schläge'}${next?` insgesamt · ${balls[i].shots} auf dieser Bahn`:''}`);
    end(next?hole.name:practice?'Bahn abgeschlossen':'Runde abgeschlossen',list,{label:next?`Bahn ${holeId+1} von 18`:'Schlagwertung',next,button:'Nächste Bahn',won:rank[0].i===0,player:0,outcome:next||num===1?'finish':undefined});
  }
  function nextTurn(){
    const b=balls[current];
    if(b.state==='water'){b.shots++;Object.assign(b,golfBall(b.from),{shots:b.shots});}
    if(b.state==='holed'||b.shots>=10){if(b.state!=='holed')comment.react('limit',current);b.done=true;b.shots=Math.min(10,b.shots);}
    if(balls.every(player=>player.done)){finishHole();return;}
    do{current=(current+1)%num;}while(balls[current].done);
    prepare();
  }
  const update=fixed(dt=>{
    const ball=balls[current];now+=dt;clock+=dt;
    if(transition){transition=Math.max(0,transition-dt);if(!transition)nextTurn();return;}
    const v=input.values(0),was=ball.state;
    if(ball.state==='ready'){
      angle-=v.steer*dt*1.63;power=clamp(power+(v.gas-v.brake)*dt*.64,.08,1);
      if(v.jump&&!pressed)launch();
    }
    pressed=Boolean(v.jump);
    golfStep(ball,hole,dt,clock,event=>{audio.fx(event==='ramp'?'boost':'hit');comment.react(event,current);});
    if(was==='rolling'&&ball.state!=='rolling'){
      if(ball.state==='holed'){audio.fx('point');comment.react('hole',current);}
      if(ball.state==='water'){audio.fx('hit');comment.react('water',current);}
      if(ball.state==='ready'&&Math.hypot(ball.x-hole.cup.x,ball.z-hole.cup.z)<.84)comment.react('near',current);
      transition=ball.state==='holed'?.65:ball.state==='water'?.74:.22;
    }
  });
  function frame(dt){
    update(dt);const b=balls[current], aspect=field.clientWidth/Math.max(1,field.clientHeight);
    const distance=Math.max(9,hole.width/Math.max(.45,aspect)*.83);
    camera.position.set(.9,distance*.93+hole.length*.30,-hole.length*.27-distance*.29);
    camera.lookAt(0,0,hole.length*.49);
    view.mills.forEach((motor)=>{motor.rotation.y=clock*1.72;});
    view.pin.visible=view.flag.visible=b.state!=='holed';view.flag.rotation.y=Math.sin(now*2)*.2;
    ballMesh.position.set(b.x,golfRadius+b.y-(b.state==='holed'?(1-transition/.65)*.3:0),b.z);
    ballMesh.visible=b.state!=='water';ballMesh.rotation.x=b.roll*2.7;
    shadow.position.set(b.x,.018,b.z);shadow.visible=ballMesh.visible&&b.state!=='holed';
    aim.visible=b.state==='ready'&&!transition;
    const length=.55+power*3.35;
    aim.position.set(b.x+Math.sin(angle)*length*.5,.11,b.z+Math.cos(angle)*length*.5);aim.scale.y=length;
    aim.rotation.set(Math.PI/2,0,-angle,'YXZ');
    hud(`Bahn ${holeId+1} · Par ${hole.par}`,`Person ${current+1} · ${b.shots} Schläge`,b.state==='ready'?Math.round(power*100)+' % Stärke':b.state==='water'?'Wasser · +1':b.state==='holed'?'Eingelocht!':'Ball rollt');
    prompt('Ziehen und loslassen · Pfeile zum Zielen · Eingabe schlägt');
    stage.draw([camera],dt);
  }
  boot();return {frame,dispose(){unlisten?.();stage.dispose();},pause(value){paused=value;drag=null;}};
}
