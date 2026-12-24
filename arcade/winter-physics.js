import {approach,clamp,lerp,mod} from './core.js';
export const pistes=[
 {id:'laerchenwiese',name:'Lärchenwiese',grade:'Blau',length:620,width:13,gain:.115,frequency:136,bend:17,ice:.97,theme:0,
   description:'Breite Waldpiste mit einer Abkürzung an der Almhütte.',cut:[.28,.39,-1]},
 {id:'adlergrat',name:'Adlergrat',grade:'Rot',length:760,width:15,gain:.149,frequency:103,bend:25,ice:1,theme:1,
   description:'Offene Grate, schnelle Wellen und eine schmale Lifttrasse.',cut:[.33,.45,-1]},
 {id:'schwarzer-kessel',name:'Schwarzer Kessel',grade:'Schwarz',length:920,width:16,gain:.172,frequency:83,bend:32,ice:.95,theme:2,
   description:'Steile Kehren, dunkler Fels und eine Mutprobe im Kessel.',cut:[.41,.51,1]}
];
export const conditions=[{name:'Pulverschnee',traction:.85,drag:.076,sky:0xa9d4e4,flake:.62},
 {name:'Firn und Sonne',traction:1,drag:.05,sky:0x9bd5f1,flake:0},
 {name:'Hartschnee und Schneetreiben',traction:.72,drag:.034,sky:0x9eacc2,flake:1}];
export const athletes=[
 {id:'mira',name:'Mira',suit:'Gletscherblau',color:0x218c9d,pants:0x243d62,helmet:0xffcd86,accent:0xd4f2e8,skin:0xc88c6e,grip:1.04,pop:1},
 {id:'kenji',name:'Kenji',suit:'Kupferrot',color:0xe45838,pants:0x283448,helmet:0xf7e4c3,accent:0x66c4cb,skin:0xbe8765,grip:.94,pop:1.14},
 {id:'ayla',name:'Ayla',suit:'Alpinviolett',color:0x7967bc,pants:0x294351,helmet:0xdcf5da,accent:0xc6f3c6,skin:0x855640,grip:1.12,pop:.95},
 {id:'ilyas',name:'Ilyas',suit:'Bernsteingelb',color:0xe9a33e,pants:0x334768,helmet:0xe2edef,accent:0xffe6a3,skin:0xa46751,grip:.88,pop:1.21},
 {id:'leonie',name:'Leonie',suit:'Latschenkiefer',color:0x287861,pants:0x213142,helmet:0x76ded5,accent:0xc3eb9e,skin:0xe3aa8b,grip:1,pop:1},
 {id:'noah',name:'Noah',suit:'Himbeerrot',color:0xaa3863,pants:0x2d3f61,helmet:0xbec5fa,accent:0xffc991,skin:0x705043,grip:1,pop:1},
 {id:'sophie',name:'Sophie',suit:'Rosenholz',color:0xdf7796,pants:0x18202d,helmet:0xe5e8f4,accent:0x70344d,skin:0xffc5a1},
 {id:'lukas',name:'Lukas',suit:'Nachtblau',color:0x275285,pants:0xaebdca,helmet:0xe18536,accent:0xf8c819,skin:0xe9a781},
 {id:'maja',name:'Maja',suit:'Sonnengelb',color:0xfbbf34,pants:0x34284d,helmet:0x634575,accent:0xceeaf1,skin:0x73402b},
 {id:'samir',name:'Samir',suit:'Gletscherweiß',color:0xe3e9ee,pants:0x345557,helmet:0x20363a,accent:0x77edca,skin:0xad7051},
 {id:'nora',name:'Nora',suit:'Kobalt',color:0x3e56ba,pants:0x2b3146,helmet:0xea5e40,accent:0xffe6a1,skin:0xf5bd98},
 {id:'david',name:'David',suit:'Waldgrün',color:0x315347,pants:0xaa7f52,helmet:0x879197,accent:0xffee87,skin:0xdc9a79}
].map((athlete,i)=>({
  grip:1,pop:1,...athlete,gender:i%2?'Männlich':'Weiblich',
  hair:[0x422523,0x211d20,0x282229,0x27211e,0xe5ba76,0x201e1c,0x96492b,0x7d4924,0x231920,0x292124,0xd49748,0x756659][i],
  hairStyle:['braid','short','curls','short','tail','curls','tail','short','braid','short','curls','short'][i],
  beard:[3,7,9,11].includes(i),height:[.96,1.02,.99,1.04,.94,1.06,1,1.05,.97,1.01,.95,1.04][i],
  build:[.94,.97,.99,1.07,.91,1.09,.94,1.02,.98,1.04,.93,1.07][i],
  goggles:[0x58bee8,0xff9831,0xc0a1f2,0xa0e7e6,0xda7655,0xf0d96b][i%6]
}));
const center=(p,d)=>p.bend*(Math.sin(d/p.frequency)-.46*Math.sin(d/(p.frequency*.57)))+
  p.theme*4*Math.sin(d/34)*Math.sin(d/p.length*Math.PI);
const grade=(p,d)=>(p.length-d)*p.gain+Math.sin(d/41)*1.25+Math.cos(d/89)*.9+
  p.theme*.65*Math.sin(d/15)*Math.sin(d/p.length*Math.PI);
export const shortcutDepth=(cut,d)=>cut?Math.sin(Math.PI*clamp((d-cut.start)/(cut.end-cut.start),0,1))**1.18:0;
export const shortcutAt=(route,s,side)=>shortcutDepth(route.shortcut,s)>.13&&
  Math.abs(side-route.shortcut.side)<route.shortcut.half;
export function pisteHeight(route,d,side=0){
  const park=route.parks.find(p=>d>=p.start&&d<=p.end);
  const bowl=park?.kind==='pipe'?Math.pow(Math.min(1,Math.abs(side)/route.width),3)*3.2*Math.sin(Math.PI*(d-park.start)/(park.end-park.start))**.45:0;
  const bank=(center(route,d+12)+center(route,d-12)-2*center(route,d))*.032;
  const cut=route.shortcut, depth=shortcutDepth(cut,d);
  const bankedIsland=depth>0?Math.max(0,1-Math.abs(side-cut.side+Math.sign(cut.side)*3.4)/2.15)*depth:0;
  return grade(route,d)+side*bank+bowl+bankedIsland*.62;
}
export function routePosition(route,d,side=0){
  return {x:center(route,d)-side,y:pisteHeight(route,d,side),z:d-route.length*.5,
    tx:(center(route,d+1)-center(route,d-1))*.5,tz:1};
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
  const obstacles=Array.from({length:Math.floor(piste.length/85)},(_,i)=>({
    s:81+i*85,side:(i%2?-1:1)*(9.8+i%3),radius:1.4,kind:i%3===1?'drift':'rock'
  }));
  if(['downhill','cross'].includes(discipline))for(const [at,side,kind] of [
    [.24,2.1,'drift'],[.47,-2.8,'rock'],[.66,piste.theme===2?-.7:2.6,'drift'],[.83,1.9,'rock']
  ])obstacles.push({s:piste.length*at,side,radius:kind==='rock'?1.5:1.30,kind});
  const [begin,end,side]=piste.cut;
  const shortcut=['downhill','cross','free'].includes(discipline)?{
    start:piste.length*begin,end:piste.length*end,side:side*(piste.width-2.8),half:2.5
  }:null;
  if(shortcut)obstacles.push({s:lerp(shortcut.start,shortcut.end,.56),side:shortcut.side,radius:.9,kind:'drift'});
  const boostPositions=[.19,.51,.73,.88].map((at,i)=>({s:Math.round(piste.length*at),side:[0,-4,4,0][i],half:2.5}));
  return {...piste,gates,parks,obstacles,discipline,shortcut,boosts:[],boostPositions};
}
export function riderAt(i,kit,human,board){return {i,kit,human,side:i%2?2.45:-2.45,s:-Math.floor(i/2)*3,
 speed:0,lateral:0,carve:0,air:0,vy:0,spin:0,grab:0,grind:0,combo:0,lastTrick:'',score:0,penalty:0,misses:0,gate:0,stun:0,finish:0,jumpHeld:false,board,lastRamp:null};}
export function riderAI(d,route,level,clock,wantedLane=null,riders=[]){
  const gate=route.gates[d.gate], cut=route.shortcut;
  const chaseGate=gate&&gate.s-d.s<Math.max(30,d.speed*1.85);
  const shortcut=level===2&&d.i%2===0&&cut&&d.s>cut.start-41&&d.s<cut.end-5;
  const boost=route.boosts.find(p=>p.s>d.s&&p.s-d.s<Math.max(15,d.speed*.94));
  const lane=Math.sin(clock*.51+d.i*1.71)*(2.8-level*.37)+(d.i%3-1)*1.9;
  let target=shortcut?cut.side:chaseGate?gate.side:boost&&level>0?boost.side:wantedLane??lane;
  const danger=route.obstacles.find(o=>o.s>d.s&&o.s-d.s<Math.max(12,d.speed*.75)&&
    Math.abs(o.side-target)<o.radius+1.35);
  const jumpDistance=d.speed*(d.board?.26:.22);
  const jump=Boolean(danger?.kind==='drift'&&danger.s-d.s<jumpDistance);
  if(danger&&(danger.kind==='rock'||level===0))target+=danger.side>0?-3.2:3.2;
  const blocker=riders.some(o=>o!==d&&!o.finish&&o.s>d.s+1&&o.s-d.s<12&&o.speed<d.speed-1&&Math.abs(o.side-d.side)<1.9);
  if(blocker&&!shortcut&&!chaseGate)target+=target>0?-2.8:2.8;
  const steering=clamp((target-d.side)*.26-d.lateral*.06,-1,1);
  const cap=(route.discipline==='slalom'?[14,17,21]:[21,30,40])[level];
  const bend=Math.abs(center(route,d.s+22)+center(route,d.s-22)-2*center(route,d.s));
  const limit=(d.board?cap*1.055:cap)-(bend*.85+Math.abs(steering)*1.9)*(3-level)*.58;
  const brake=clamp((d.speed-limit-1)*.14,0,.85);
  return {steer:steering,gas:clamp((limit+1-d.speed)*.29,0,1),brake,action:d.board&&d.air>0?1:0,
    jump:Number(jump||route.parks.some(p=>p.kind==='kicker'&&d.s>p.start-2&&d.s<p.start+3&&Math.abs(d.side-p.side)<2)),extra:0};
}
export function winterStep(d,input,route,weather,dt,event=()=>{}){
  const previous=d.s, oldSide=d.side;
  const snow=weather.traction*route.ice*d.kit.grip*(d.gripTime>0?1.18:1);
  const cut=shortcutAt(route,d.s,d.side);
  const edge=Math.abs(d.side)>route.width-1&&!cut;
  const tuck=d.board?.54:1;
  const braking=input.brake*(d.board?19:23);
  const gradient=clamp((grade(route,d.s-1)-grade(route,d.s+1))*.5,.035,.28);
  const resistance=(weather.drag+(d.board?.014:.036))*(d.kit.drag??1)+Math.abs(d.carve)*.089;
  const accel=3.0+gradient*32+input.gas*8.6*tuck-braking-d.speed*resistance-(edge?7.2:0)-(d.stun>0?9:0)+(d.boost>0?14.5:0)-(d.hit>0?6.2:0);
  d.speed=clamp(d.speed+accel*dt,2.4,(d.board?40:43)+(d.boost>0?7:0));
  if(d.air<=0){
    d.carve=approach(d.carve,input.steer,(d.board?7.2:9.25)*(d.kit.turn??1),dt);
    const force=d.carve*d.speed*(d.board?.39:.49)*snow*(1+input.brake*.32);
    d.lateral=approach(d.lateral,force,d.board?5.0*snow:7.1*snow,dt);
  }else if(d.board){d.spin+=input.steer*dt*(input.extra?590:410);if(input.action)d.grab+=dt;}
  d.side=clamp(d.side+d.lateral*dt,-route.width,route.width);
  if(d.side!==oldSide+d.lateral*dt)d.lateral*=.70;
  d.s+=d.speed*dt*(1-Math.abs(d.carve)*(d.board?.092:.062)+(cut?.24*shortcutDepth(route.shortcut,d.s):0));
  if(cut&&!d.shortcut)event('shortcut');
  d.shortcut=cut;
  const pad=route.boosts.find(p=>previous<p.s&&d.s>=p.s&&Math.abs(d.side-p.side)<p.half);
  if(pad&&d.air<.66){d.boost=Math.max(d.boost||0,1.35);event('boost');}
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
  if(d.stun<=0&&route.obstacles.some(o=>d.air<(o.kind==='drift'?.48:1.15)&&
    Math.abs(d.s-o.s)<1.75&&Math.abs(d.side-o.side)<o.radius)){
    if(d.shield)d.shield=0;
    else{d.stun=.85;d.speed*=.47;d.combo=0;event('hit');}
  }
  d.stun=Math.max(0,d.stun-dt);
  for(const key of ['boost','shield','gripTime','hit'])if(d[key]>0)d[key]=Math.max(0,d[key]-dt);
}
