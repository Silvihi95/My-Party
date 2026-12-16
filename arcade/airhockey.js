import {T,box,sphere,cylinder,coat,glow,piece,lighting,canvasStage,bulk,flat,silhouette} from './world.js';
import {attack,hockeyAt,hockeyStep,malletGoal,rink} from './hockey-physics.js';
import {clamp,fixed,record} from './core.js';
import {dragControl,scoreHUD,speed} from './table.js';
export const music=2;
const designs=[['Koralle & Petrol',0x2d6872,0xe6f4f3,0xe47466,0x307b9b],['Neonklub',0x433468,0xd4e7fc,0xd868a9,0x455bb5],['Nordlicht',0x3e6080,0xe2f3ff,0xd68d55,0x378b85]];
export const settings=[
 {name:'mode',label:'Spielart',values:[['solo','Gegen Computer'],['table','Zu zweit · Tischmodus']]},
 {name:'level',label:'Computergegner',values:[['0','Einsteiger'],['1','Sport'],['2','Profi']],initial:'1',when:c=>c.mode==='solo'},
 {name:'design',label:'Tischdesign',values:designs.map((d,i)=>[i,d[0]])},
 {name:'target',label:'Spielen bis',values:[['5','5 Tore'],['7','7 Tore'],['11','11 Tore']],initial:'7'}
];
export const help=[
 'Auf einem flach liegenden Tablet sitzt ihr euch gegenüber. Berühre deine Tischhälfte und führe den Schläger mit dem Finger. Zwei Finger von zwei Personen werden unabhängig erfasst. Der Schläger bleibt auf der eigenen Hälfte.',
 'Computer: Pfeile oder Maus ziehen. Zu zweit nutzt Person 1 die Pfeile, Person 2 WASD. Beide können auch je einen kompatiblen Gamecontroller anschließen und mit dem linken Stick steuern.',
 'Triff die Öffnung auf der Gegenseite. Wer zuerst die gewählte Torzahl erreicht, gewinnt. Nach jedem Tor beginnt der Aufschlag in der Hälfte, die das Tor kassiert hat.'
];
function table(scene,palette){
  const {w,l,goal}=rink, [,edge,ice,red,blue]=palette;
  piece(scene,box(),coat(0x263344),0,-.74,0,35,1,40);
  piece(scene,box(),coat(edge,true),0,-.166,0,w*2+.58,.34,l*2+.58);
  piece(scene,box(),coat(ice,true),0,.017,0,w*2,.03,l*2);
  for(const sign of [-1,1]){piece(scene,box(),glow(sign<0?red:blue),sign*(w+.25),.11,0,.035,.055,l*2);piece(scene,box(),coat(sign<0?red:blue,true),0,.033,sign*(l-1.6),goal*2+.6,.008,2.1);}
  const posts=[],light=[];
  for(const s of [-1,1]){
    piece(scene,box(),coat(edge,true),s*(w+.13),.18,0,.26,.40,l*2+.55);
    piece(scene,box(),glow(0xbdebee),s*(w+.13),.387,0,.053,.019,l*2+.4);
    for(const a of [-1,1]){
      piece(scene,box(),coat(edge,true),a*(w+goal)/2,.18,s*(l+.12),w-goal+.20,.40,.25);
      posts.push([a*goal,.20,s*l,.12,.43,.12]);
      light.push([a*(w+goal)/2,.385,s*(l+.09),w-goal-.02,.018,.062]);
    }
    piece(scene,box(),coat(s>0?blue:red),0,-.015,s*(l+.34),goal*2,.25,.64);
    piece(scene,box(),glow(s>0?blue:red),0,.20,s*(l+.66),goal*2,.11,.08);
    piece(scene,flat(),glow(s>0?blue:red),0,.037,s*(l-2.85),.099,1,.099);
    const circle=new T.TorusGeometry(1.05,.019,6,40).rotateX(-Math.PI/2);
    piece(scene,circle,glow(s>0?blue:red),0,.036,s*(l-2.85));
  }
  bulk(scene,cylinder(),coat(0xf6e7c7,true),posts);bulk(scene,box(),glow(0xf0f6e8),light);
  piece(scene,box(),glow(edge),0,.036,0,w*2,.013,.055);
  piece(scene,new T.TorusGeometry(1.48,.022,6,44).rotateX(-Math.PI/2),glow(edge),0,.038,0);
  piece(scene,flat(),glow(edge),0,.037,0,.10,1,.10);
  const perforation=[];
  for(let z=-l+.35;z<l;z+=.37)for(let x=-w+.2;x<w;x+=.38)perforation.push([x,.033,z,.021,1,.021]);
  bulk(scene,flat(),glow(0x9caeb5),perforation);
}
function mallet(scene,color){
  const group=new T.Group();scene.add(group);const r=rink.mallet;
  silhouette(group,0,.045,0,r*1.13,r*1.1);
  piece(group,cylinder(.92,1,28),coat(0x354655,true),0,.113,0,r,.12,r);
  piece(group,cylinder(.94,1,28),coat(color,true),0,.206,0,r,.142,r);
  piece(group,cylinder(.88,.96,27),coat(color,true),0,.33,0,r*.39,.27,r*.39);
  piece(group,sphere(),coat(color,true),0,.468,0,r*.348,.073,r*.348);
  piece(group,flat(),glow(0xece7df),0,.543,0,r*.26,1,r*.26);return group;
}
export function create({config,field,input,audio,comment,end,heading,prompt,interrupted}){
  const variant=designs[+config.design], versus=config.mode==='table',level=+config.level,win=+config.target;
  const scene=lighting(0x314859,0x456875,94,true);table(scene,variant);
  const stage=canvasStage(field,scene,config.quality,interrupted),camera=new T.OrthographicCamera(-6,6,9,-9,.1,80);
  camera.position.set(0,23,0);camera.up.set(0,0,1);camera.lookAt(0,0,0);
  const hud=scoreHUD(field),view=[mallet(scene,variant[3]),mallet(scene,variant[4])];
  const puckMesh=piece(scene,cylinder(1,1,28),coat(0x172b3b,true),0,.115,0,rink.puck,.135,rink.puck);
  const inset=piece(scene,flat(),glow(0x697b87),0,.188,0,.172,1,.172);
  const shadow=silhouette(scene,0,.035,0,.31,.31);
  const banner=document.createElement('div');banner.className='banner';field.append(banner);
  const remote=new Map();let match=hockeyAt(),scores=[0,0],time=0,serve=1.1,server=0,stalled=0,sounded=0,done=false,wide=false,rally=0;
  heading(`My-Airhockey · ${variant[0]}`);comment.react('start');
  const unlisten=dragControl(stage.canvas,camera,{
    start(point,event){const side=versus&&point.z>0?1:0;if([...remote.values()].some(t=>t.side===side))return false;
      remote.set(event.pointerId,{side,x:point.x,z:point.z});},
    move(point,_start,event){const target=remote.get(event.pointerId);if(target){target.x=point.x;target.z=point.z;}},
    end(_point,_start,event){remote.delete(event.pointerId);}
  });
  function goal(side){
    scores[side]++;audio.fx('point');
    if(scores[side]>=win){
      done=true;if(!versus&&side===0)record('airhockey.'+level+'.'+win,scores[1]);
      const first=side===0?'Person 1':versus?'Person 2':'Computer',second=side===1?'Person 1':versus?'Person 2':'Computer';
      end(first+' gewinnt',[`${first} · ${scores[side]} Tore`,`${second} · ${scores[1-side]} Tore`],{label:'Endstand',won:side===0,player:0});return;
    }
    comment.react(side===0||versus?'score':'conceded',side===0||!versus?0:1);
    server=1-side;match=hockeyAt(server);stalled=0;rally=0;serve=1.3;
  }
  const update=fixed(dt=>{
    if(done)return;time+=dt;sounded=Math.max(0,sounded-dt);
    for(const [side,ord] of match.mallets.entries()){
      const touch=[...remote.values()].find(target=>target.side===side);
      if(touch){malletGoal(ord,touch.x,touch.z,side,dt,29);continue;}
      if(side===1&&!versus){const target=attack(match.puck,level,time);malletGoal(ord,target.x,target.z,side,dt,target.cap);continue;}
      const v=input.values(side);
      const vertical=v.gas-v.brake;
      malletGoal(ord,ord.x+(wide?vertical:-v.steer)*dt*14,ord.z+(wide?v.steer:vertical)*dt*14,side,dt,16);
    }
    if(serve>0){serve=Math.max(0,serve-dt);if(!serve){match.puck.vz=server===0?-5.1:5.1;audio.fx('start');}return;}
    const winner=hockeyStep(match,dt,(event,side,towardGoal)=>{
      if(sounded<=0){audio.fx('hit');sounded=.08;}
      if(event==='wall'){comment.react('bank');return;}
      rally++;
      const puck=match.puck,save=towardGoal&&Math.abs(puck.z)>rink.l*.56&&Math.abs(puck.x)<rink.goal+.4&&
        (side===0?1:-1)*puck.vz>0;
      if(save&&(side===0||versus))comment.react('save',side);
      else if(rally===5)comment.react('rally');
      else if(side===0||versus)comment.react('clash',side);
    });
    if(winner!=null){goal(winner);return;}
    if(speed(match.puck)<.22)stalled+=dt;else stalled=0;
    if(stalled>3.7){match.puck.vz=Math.sign(match.puck.z||1)*3.9;match.puck.vx=(match.puck.x>0?-1:1)*1.95;stalled=0;}
  });
  function frame(dt){
    const aspect=field.clientWidth/Math.max(1,field.clientHeight);
    wide=aspect>1.17;
    camera.up.set(wide?1:0,0,wide?0:1);camera.lookAt(0,0,0);
    const fit=Math.max(wide?5.25:8.7,(wide?8.7:5.25)/aspect);
    update(dt);
    camera.left=-fit*aspect;camera.right=fit*aspect;camera.top=fit;camera.bottom=-fit;camera.updateProjectionMatrix();
    for(const [side,p] of match.mallets.entries())view[side].position.set(p.x,0,p.z);
    puckMesh.position.set(match.puck.x,.112,match.puck.z);inset.position.set(match.puck.x,.181,match.puck.z);shadow.position.set(match.puck.x,.039,match.puck.z);
    hud(`Person 1 · ${scores[0]}`,`Bis ${win} Tore`,`${versus?'Person 2':'Computer'} · ${scores[1]}`);
    const message=serve?'Aufschlag':'';if(banner.textContent!==message)banner.textContent=message;
    prompt(versus?'Jede Person berührt ihre Tischhälfte.':'Mit Maus, Touch, Pfeilen oder Gamepad steuern.');stage.draw([camera],dt);
  }
  return {frame,dispose(){unlisten();stage.dispose();},pause(){remote.clear();}};
}
