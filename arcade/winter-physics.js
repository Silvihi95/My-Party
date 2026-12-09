import {approach,clamp,lerp,mod} from './core.js';
export const pistes=[
 {name:'Lärchenwiese',grade:'Blau',length:620,width:13,gain:.115,frequency:136,bend:17,ice:.97},
 {name:'Adlergrat',grade:'Rot',length:760,width:15,gain:.149,frequency:103,bend:25,ice:1},
 {name:'Schwarzer Kessel',grade:'Schwarz',length:920,width:16,gain:.172,frequency:83,bend:32,ice:.95}
];
export const conditions=[{name:'Pulverschnee',traction:.85,drag:.076,sky:0xa9d4e4,flake:.62},
 {name:'Firn und Sonne',traction:1,drag:.05,sky:0x9bd5f1,flake:0},
 {name:'Hartschnee und Schneetreiben',traction:.72,drag:.034,sky:0x9eacc2,flake:1}];
export const athletes=[{name:'Mira',color:0x419aa1,pants:0x1e4f6b,helmet:0xf5bd74,grip:1.04,pop:1},
 {name:'Kenji',color:0xc96348,pants:0x303655,helmet:0xf9e6be,grip:.94,pop:1.14},
 {name:'Ayla',color:0x766bb7,pants:0x324851,helmet:0xaee2bf,grip:1.12,pop:.95},
 {name:'Ilyas',color:0xf6af53,pants:0x3c547b,helmet:0xd9e6f4,grip:.88,pop:1.21}];
const center=(p,d)=>p.bend*(Math.sin(d/p.frequency)-.46*Math.sin(d/(p.frequency*.57)));
export function routePosition(route,d,side=0){
  const z=d-route.length*.5, x=center(route,d)-side;
  const park=route.parks.find(p=>d>=p.start&&d<=p.end);
  const bowl=park&&park.kind==='pipe'?Math.pow(Math.min(1,Math.abs(side)/route.width),3)*5*Math.sin(Math.PI*(d-park.start)/(park.end-park.start))**.45:0;
  return {x,y: (route.length-d)*route.gain+Math.sin(d/41)*1.25+Math.cos(d/89)*.9+bowl,z,tx:(center(route,d+1)-center(route,d-1))*.5,tz:1};
}
export function winterRoute(piste,discipline,board=false){
  const interval=discipline==='slalom'?31:discipline==='giant'?51:102;
  const gates=[];if(!board)for(let s=55;s<piste.length-24;s+=interval){
    const idx=gates.length,side=Math.sin(idx*1.93+(piste.gain-.11)*20)*(discipline==='slalom'?7:discipline==='giant'?8:4.7);
    gates.push({s,side,half:discipline==='slalom'?2.9:discipline==='giant'?3.9:7.7});
  }
  const parks=board?[{start:89,end:111,kind:'kicker',side:-4},{start:149,end:179,kind:'rail',side:4},
    {start:219,end:324,kind:'pipe',side:0},{start:365,end:389,kind:'kicker',side:4.4},
    {start:430,end:470,kind:'rail',side:-4.8},{start:502,end:523,kind:'kicker',side:0},
    {start:570,end:595,kind:'kicker',side:3}]:
    [{start:133,end:149,kind:'kicker',side:0},{start:297,end:325,kind:'kicker',side:-4.4},{start:471,end:499,kind:'kicker',side:4.2}];
  const obstacles=Array.from({length:Math.floor(piste.length/85)},(_,i)=>({s:81+i*85,side:(i%2?-1:1)*(9.8+i%3),radius:1.4}));
  return {...piste,gates,parks,obstacles,discipline};
}
export function riderAt(i,kit,human,board){return {i,kit,human,side:i%2?2.45:-2.45,s:-Math.floor(i/2)*3,
 speed:0,lateral:0,carve:0,air:0,vy:0,spin:0,grab:0,grind:0,combo:0,lastTrick:'',score:0,penalty:0,misses:0,gate:0,stun:0,finish:0,jumpHeld:false,board,lastRamp:null};}
export function riderAI(d,route,level,clock,wantedLane=null){
  const gate=route.gates[d.gate], target=gate&&gate.s-d.s<(wantedLane==null?82:55)?gate.side:wantedLane??Math.sin(clock*1.4+d.i*1.79)*(2.1-level*.45);
  const steering=clamp((target-d.side)*.26-d.lateral*.04,-1,1);
  const cap=route.discipline==='slalom'?[14,17,20][level]:[19,25,31][level];
  const limit=d.board?cap*1.10:cap;
  return {steer:steering,gas:Number(d.speed<limit),brake:d.speed>limit*1.12?.23:0,action:d.board&&d.air>0?1:0,
    jump:Number(route.parks.some(p=>p.kind==='kicker'&&d.s>p.start-2&&d.s<p.start+3)),extra:0};
}
export function winterStep(d,input,route,weather,dt,event=()=>{}){
  const previous=d.s, oldSide=d.side;
  const snow=weather.traction*route.ice*d.kit.grip*(d.gripTime>0?1.18:1);
  const edge=Math.abs(d.side)>route.width-1;
  const tuck=d.board?.54:1;
  const braking=input.brake*(d.board?15:19);
  const accel=4.4+route.gain*26+input.gas*7.7*tuck-braking-d.speed*(weather.drag+(d.board?.025:.043)+Math.abs(d.carve)*.072)-(edge?7.2:0)-(d.stun>0?9:0)+(d.boost>0?14.5:0)-(d.hit>0?6.2:0);
  d.speed=clamp(d.speed+accel*dt,2.4,(d.board?40:43)+(d.boost>0?7:0));
  if(d.air<=0){
    d.carve=approach(d.carve,input.steer,d.board?4.7:9.25,dt);
    const force=d.carve*d.speed*(d.board?.58:.62)*snow;
    d.lateral=approach(d.lateral,force,d.board?2.6*snow:6.4*snow,dt);
  }else if(d.board){d.spin+=input.steer*dt*(input.extra?590:410);if(input.action)d.grab+=dt;}
  d.side=clamp(d.side+d.lateral*dt,-route.width,route.width);
  if(d.side!==oldSide+d.lateral*dt)d.lateral*=.70;
  d.s+=d.speed*dt*(1-Math.abs(d.carve)*(d.board?.092:.062));
  const park=route.parks.find(p=>d.s>=p.start&&d.s<p.end);
  const hitRamp=park?.kind==='kicker'&&Math.abs(d.side-park.side)<(d.board?3:4)&&d.lastRamp!==park;
  const pipe=d.board&&park?.kind==='pipe'&&Math.abs(oldSide)<route.width*.77&&Math.abs(d.side)>=route.width*.77&&Math.sign(d.lateral)===Math.sign(d.side);
  if(d.air<=0&&(input.jump&&!d.jumpHeld&&d.stun<=0&&d.speed>6 || hitRamp || pipe)){
    d.lastRamp=park||null;d.vy=(d.board?5.8:4.4)+d.speed*(hitRamp||pipe?.20:.079)*d.kit.pop;
    d.air=.05;d.spin=0;d.grab=0;event('jump');
  }
  d.jumpHeld=Boolean(input.jump);
  if(d.air>0){
    d.vy-=13.8*dt;d.air+=d.vy*dt;
    if(d.air<=0){
      d.air=0;
      if(d.board){
        const angular=Math.abs(mod(d.spin+90,180)-90), turns=Math.floor(Math.abs(d.spin)/175);
        const held=d.grab>.24, trick=turns>0||held;
        if(trick&&angular>48){d.speed*=.65;d.combo=0;d.lastTrick='Landung verpatzt';event('badLanding');}
        else if(trick){d.combo=Math.min(5,d.combo+1);const points=Math.round((turns*125+(held?100:0))*(1+(d.combo-1)*.32));
          d.score+=points;d.lastTrick=`${turns?turns*180+'° ':''}${held?'Grab ':''}+${points}${d.combo>1?' · ×'+d.combo:''}`;event('point');}
      }
      d.spin=0;
    }
  }
  const rail=d.board&&park?.kind==='rail'&&Math.abs(d.side-park.side)<.85&&input.action&&d.air<.70;
  if(rail){d.side=lerp(d.side,park.side,.28);d.lateral*=.82;d.grind+=dt;d.speed=Math.max(d.speed,9);}
  else if(d.grind>0){if(d.grind>.18){d.combo=Math.min(5,d.combo+1);const p=Math.round(d.grind*180*(1+(d.combo-1)*.3));d.score+=p;d.lastTrick=`Rail +${p} · ×${d.combo}`;event('rail');}d.grind=0;}
  const gate=route.gates[d.gate];
  if(gate&&d.s>=gate.s){
    const side=lerp(oldSide,d.side,clamp((gate.s-previous)/Math.max(.0001,d.s-previous),0,1));
    const cleared=Math.abs(side-gate.side)<=gate.half;
    if(!cleared){d.misses++;d.penalty+=route.discipline==='slalom'?3:4;}d.gate++;event(cleared?'gate':'miss');
  }
  if(d.stun<=0&&d.air<.45&&route.obstacles.some(o=>Math.abs(d.s-o.s)<1.9&&Math.abs(d.side-o.side)<o.radius)){
    d.stun=.85;d.speed*=.47;d.combo=0;event('hit');
  }
  d.stun=Math.max(0,d.stun-dt);
  for(const key of ['boost','shield','gripTime','hit'])if(d[key]>0)d[key]=Math.max(0,d[key]-dt);
}
