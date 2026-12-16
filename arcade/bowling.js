import {T,box,sphere,cylinder,coat,glow,piece,lighting,canvasStage,perspective,silhouette,bulk} from './world.js';
import {ballRadius,bowlingFrames,bowlingMarks,bowlingStep,lane,pinRack,rollBall} from './bowling-physics.js';
import {approach,clamp,fixed,random,record} from './core.js';
import {action,dragControl,scoreHUD,speed} from './table.js';
export const music=3;
const alleys=[['Nussbaum',0x44435a,0xe39c69,0x423045,0xffcf8f],['Mondlicht',0x243b59,0x91c5da,0x28485a,0x89e2fe],['Bernsteinhafen',0x635042,0xefbc70,0x624a48,0xffb66b]];
const balls=[['Lagune',0x218c91],['Koralle',0xda6557],['Sternnacht',0x7365b4],['Kupfer',0xd99239],['Nebel',0xc2d5d7],['Wald',0x69a673]];
export const settings=[
 {name:'lane',label:'Bahndesign',values:alleys.map((x,i)=>[i,x[0]])},
 {name:'design',label:'Kugel',values:balls.map((x,i)=>[i,x[0]])},
 {name:'players',label:'Personen am Gerät',values:[1,2,3,4,5,6].map(n=>[n,n===1?'Solo':n+' Personen · abwechselnd'])}
];
export const help=[
 'Ziehe nach vorn in Richtung Pins und lass los. Die Länge und Geschwindigkeit des Wischens bestimmen die Wurfstärke. Ein seitlich auslaufender Wisch verleiht Drall.',
 'Links/Rechts wählen den Winkel, Hoch/Runter ändern die Stärke. Umschalttaste und / setzen den Drall. Eingabe wirft. Gamepad: Stick, Trigger für Stärke, X/Quadrat und B/Kreis für Drall sowie A/Kreuz für den Wurf.',
 'Jede Person spielt zehn Frames. Ein Strike zählt zehn plus die nächsten zwei Würfe, ein Spare zehn plus den nächsten Wurf. Im zehnten Frame gibt es bei Strike oder Spare Füllwürfe.'
];
const point=(x,y)=>new T.Vector2(x,y);
const pinGeo=new T.LatheGeometry([[0,0],[.104,0],[.145,.077],[.16,.19],[.148,.32],[.105,.48],[.078,.62],[.089,.77],[.074,.89],[.045,.94],[0,.953]].map(p=>point(...p)),16);
const stripes=[.60,.69].map(y=>new T.TorusGeometry(.081,.018,6,16).rotateX(-Math.PI/2).translate(0,y,0));
function alley(scene,d){
  const rnd=random(71),[name,sky,plank,wall,light]=d,planks=[],walls=[],beams=[],lights=[],dots=[];
  piece(scene,box(),coat(0x293740),0,-.8,11,45,1.1,100);
  for(let i=0;i<24;i++)for(let line=0;line<7;line++){
    const col=new T.Color(plank).multiplyScalar(.77+rnd()*.24).getHex();
    planks.push([(i-11.5)*lane.half/12,-.045,line*3.4+1.25+(i%2?.31:0),lane.half/12-.006,.12,3.54,0,col]);
  }
  bulk(scene,box(),coat(0xffffff,true),planks);
  piece(scene,box(),coat(0x986a4c,true),0,-.07,-1.66,3.1,.17,3.1);
  for(const sign of [-1,1]){
    piece(scene,box(),coat(0x212e39,true),sign*1.79,-.205,10.45,.49,.19,22.64);
    piece(scene,box(),coat(0x6b5750),sign*2.08,.015,10.45,.11,.44,22.64);
    piece(scene,box(),coat(wall),sign*4.4,1.71,10.75,.65,3.95,29);
    for(let i=0;i<9;i++){
      walls.push([sign*4.03,1.52,i*3-1,.035,1.26,1.84]);
      lights.push([sign*3.92,2.50,i*3-1,.065,.09,1.7]);
      beams.push([sign*2.18,.16,i*2.55,.14,.12,.58]);
    }
  }
  for(let i=0;i<7;i++)dots.push([(i-3)*.258,.022,5.7-Math.abs(i-3)*.29,.073,.018,.20,0]);
  for(let i=0;i<5;i++)beams.push([0,4.52,i*4.35,8.85,.13,.55]);
  bulk(scene,box(),coat(wall,true),walls);bulk(scene,box(),coat(0x353942),beams);bulk(scene,box(),glow(light),lights);bulk(scene,box(),coat(0x97795d),dots);
  for(let i=0;i<5;i++)piece(scene,sphere(),glow(light),0,4.18,2+i*4.65,.28,.18,.28);
  piece(scene,box(),coat(sky),0,1.95,lane.end+1.05,9.3,4.5,.4);
  for(const sign of [-1,1])for(let z=0;z<20;z+=2.6){piece(scene,box(),glow(light),sign*2.15,.26,z,.035,.025,1.9);}
  for(let z=1;z<20;z+=4.5){piece(scene,box(),glow(light),0,4.40,z,4.6,.035,.11);}
  piece(scene,box(),coat(0x181d26),0,1.56,21.8,4.38,1.6,.39);
  piece(scene,box(),glow(light),0,2.6,21.56,4.4,.046,.048);
  piece(scene,box(),glow(0xb76655),0,.020,1.0,3.11,.013,.043);
}
function pinModel(scene){const group=new T.Group();scene.add(group);piece(group,pinGeo,coat(0xf6e9d8,true),0,0,0);for(const stripe of stripes)piece(group,stripe,coat(0xd76b50,true),0,0,0);return group;}
function renderScore(field,count){
  const wrap=document.createElement('details'),head=document.createElement('summary'),table=document.createElement('table');wrap.className='bowling-board';head.textContent='Wertung';wrap.append(head,table);field.append(wrap);
  const thead=table.createTHead(), row=thead.insertRow();
  for(const label of ['Person',...Array.from({length:10},(_,i)=>String(i+1)),'Σ']){const th=document.createElement('th');th.textContent=label;th.scope='col';row.append(th);}
  const body=table.createTBody();const cells=Array.from({length:count},(_,i)=>{
    const line=body.insertRow(), label=document.createElement('th');label.scope='row';label.textContent='P'+(i+1);line.append(label);
    return Array.from({length:11},()=>line.insertCell());
  });
  return (turns,current)=>turns.forEach((rolls,i)=>{
    const score=bowlingFrames(rolls);cells[i][0].parentNode.classList.toggle('active-player',current===i);
    for(let j=0;j<10;j++){const f=score.frames[j];cells[i][j].textContent=f?bowlingMarks(f):'';}
    cells[i][10].textContent=String(score.score);
  });
}
export function create({config,field,actions,input,audio,comment,end,heading,prompt,interrupted}){
  const palette=alleys[+config.lane],count=+config.players,turns=Array.from({length:count},()=>[]);
  const scene=lighting(palette[1],0x6a453b,89,true);alley(scene,palette);
  const stage=canvasStage(field,scene,config.quality,interrupted),camera=perspective(55), hud=scoreHUD(field), table=renderScore(field,count);
  const models=Array.from({length:10},()=>pinModel(scene)), object=new T.Group();scene.add(object);
  const ballSkin=piece(object,sphere(),coat(balls[+config.design][1],true),0,0,0,ballRadius);
  const swirls=new T.TorusGeometry(ballRadius*.89,.017,7,24).rotateX(Math.PI*.55);
  piece(object,swirls,coat(0xe4c7a6,true),0,.14,0).rotation.y=.5;
  for(const [x,z] of [[-.075,-.02],[.081,-.02],[.004,.096]])piece(object,sphere(),coat(0x202730),x,.30,z,.039,.025,.039);
  const guide=piece(scene,box(),glow(0xffd183),0,.055,2,.038,.023,4.6),shadow=silhouette(scene,0,.03,0,.44,.41);
  let current=0,pins=pinRack(),racked=10,ball=null,angle=0,power=.67,spin=0,aimX=0,elapsed=0,knock=0,finish=0,pressed=false,holdSpin=0,delay=0,paused=false,completed=false,eventBanner='',bannerTimer=0,swipe=null;
  heading('My-Bowling · '+palette[0]);table(turns,current);comment.react('start',0);
  function launch(){if(ball||delay||paused||completed)return;ball=rollBall(aimX,angle,power,spin);elapsed=0;knock=0;finish=0;audio.fx('shot');}
  action(actions,'Drall ↶',()=>{if(!ball)spin=clamp(spin-.20,-1,1);});
  action(actions,'Drall ↷',()=>{if(!ball)spin=clamp(spin+.20,-1,1);});
  action(actions,'Werfen',launch);
  const stopDrag=dragControl(stage.canvas,camera,{
    start(point){if(ball||delay||paused||point.z>7||Math.abs(point.x)>3)return false;swipe={point,last:point,time:performance.now(),bend:0};aimX=clamp(point.x,-1.15,1.15);},
    move(point){if(!swipe)return;const dz=Math.max(.08,point.z-swipe.point.z), dx=point.x-swipe.point.x;
      angle=clamp(Math.atan2(dx,dz)*.27,-.28,.28);power=clamp(dz*.12+.18,.08,1);
      if(point.z>swipe.last.z+.025)swipe.bend=approach(swipe.bend,(point.x-swipe.last.x)/(point.z-swipe.last.z)-dx/dz,12,.06);
      spin=clamp(swipe.bend*.83,-1,1);swipe.last=point;},
    end(point){if(point&&swipe&&point.z-swipe.point.z>.30){const dz=point.z-swipe.point.z;angle=clamp(Math.atan2(point.x-swipe.point.x,dz)*.27,-.28,.28);power=clamp(dz*.12+.18,.08,1);power=clamp(power+(point.z-swipe.point.z)*140/Math.max(120,performance.now()-swipe.time)*.09,.08,1);launch();}swipe=null;}
  });
  function completeRoll(){
    const own=turns[current],standing=pins.filter(p=>p.standing), amount=racked-standing.length;
    const before=bowlingFrames(own).frames.at(-1);
    const tail=before.balls.at(-1), secondOfRack=before.balls.length===1||before.number===10&&before.balls.length===2&&before.balls[0]===10;
    const spare=secondOfRack&&tail<10&&tail+amount===10;
    const split=before.balls.length===0&&standing.length>=2&&standing.every(p=>p.i!==0)&&
      Math.max(...standing.map(p=>p.x))-Math.min(...standing.map(p=>p.x))>.75;
    own.push(amount);
    const {frames,finished}=bowlingFrames(own),frame=frames.at(-1);
    racked=standing.length;eventBanner=spare?'Spare!':amount===10?'Strike!':amount+' Pins';
    const cue=spare?'spare':amount===10?'strike':ball.gutter&&amount===0?'gutter':amount===9?'close':split?'split':amount>0?'roll':null;
    if(cue)comment.react(cue,current);
    bannerTimer=1.35; if(amount>=9)audio.fx('point');
    const turnOver=finished||frame.balls.length===0;
    if(turns.every(rolls=>bowlingFrames(rolls).finished)){
      completed=true;table(turns,current);
      const order=turns.map((rolls,i)=>({i,score:bowlingFrames(rolls).score})).sort((a,b)=>b.score-a.score);
      if(count===1)record('bowling.highscore',order[0].score,true);
      end('Letzter Frame',order.map(r=>`Person ${r.i+1} · ${r.score} Punkte`),{label:'Bahnrangliste',won:order[0].i===0,player:0,outcome:count===1?'finish':undefined});return;
    }
    if(turnOver){do{current=(current+1)%count;}while(bowlingFrames(turns[current]).finished);}
    const active=bowlingFrames(turns[current]).frames.at(-1);
    if(turnOver||active.nextReset){pins=pinRack();racked=10;}
    else{pins=pins.filter(p=>p.standing);pins.forEach(p=>{p.vx=0;p.vz=0;});}
    ball=null;angle=0;power=.67;spin=0;aimX=0;delay=.42;table(turns,current);
  }
  const update=fixed(dt=>{
    if(completed)return;
    bannerTimer=Math.max(0,bannerTimer-dt);delay=Math.max(0,delay-dt);
    if(!ball){
      const v=input.values(0);
      if(!swipe){angle=clamp(angle-v.steer*dt*.36,-.28,.28);power=clamp(power+(v.gas-v.brake)*dt*.6,.08,1);spin=clamp(spin+(v.extra-v.action)*dt*1.19,-1,1);}
      if(v.jump&&!pressed)launch();pressed=Boolean(v.jump);return;
    }
    elapsed+=dt;knock=Math.max(0,knock-dt);
    bowlingStep(ball,pins,dt,()=>{if(knock<=0){audio.fx('pin');knock=.08;}});
    if(ball.z>lane.end||elapsed>7.5)finish+=dt;
    if(finish>1.25||elapsed>9.2)completeRoll();
  });
  function frame(dt){
    update(dt);
    const z=ball?Math.min(lane.end-1,ball.z):0;
    const aspect=field.clientWidth/Math.max(1,field.clientHeight);
    const camY=aspect<.9?6.7:5.15;
    camera.position.set(0,approach(camera.position.y,camY+(ball?-.8:0),8,dt),approach(camera.position.z,-7+z*.63,6,dt));
    camera.lookAt(0,.20,10.6+z*.41);
    for(let i=0;i<models.length;i++){
      const p=pins.find(pin=>pin.i===i), model=models[i];model.visible=Boolean(p);if(!p)continue;
      model.position.set(p.x,.034,p.z);model.rotation.set(-p.tilt*Math.cos(p.turn),0,p.tilt*Math.sin(p.turn));
    }
    object.visible=!ball||ball.z<lane.end+.8;ballSkin.visible=true;
    object.position.set(ball?.x??aimX,ballRadius+(ball?.gutter?-.17:.03),ball?.z??0);object.rotation.x=ball?(ball.roll/ballRadius):0;
    shadow.position.set(object.position.x,.027,object.position.z);shadow.visible=object.visible;
    const length=3+power*4;
    guide.visible=!ball;guide.rotation.y=angle;guide.position.set(aimX+Math.sin(angle)*length*.5,.061,Math.cos(angle)*length*.5);guide.scale.z=length/4.6;
    const {frames,score}=bowlingFrames(turns[current]);
    hud(`Person ${current+1} · Frame ${frames.at(-1).number}/10`,bannerTimer?eventBanner:`${score} Punkte`,ball?'Kugel läuft':`Stärke ${Math.round(power*100)} % · Drall ${Math.round(spin*100)}`);
    prompt('Wisch nach vorn oder steuere per Tastatur und Gamepad.');stage.draw([camera],dt);
  }
  return {frame,dispose(){stopDrag();stage.dispose();},pause(value){paused=value;swipe=null;}};
}
