import {clamp,dist,nearestLine,project} from './schladming-data.js';
const smooth=(a,b,h,dt)=>a+(b-a)*(1-Math.exp(-h*dt));
export const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const gear={
  ski:{edge:6.1,swing:2.65,traction:.97,drag:.0057,skate:5.35,stop:17.2,pop:4.15},
  board:{edge:3.9,swing:1.98,traction:.77,drag:.00485,skate:4.96,stop:14.4,pop:5.0}
};
const ground={
  piste:{drag:.22,grip:1},pulver:{drag:1.02,grip:.62},
  wald:{drag:1.45,grip:.68},tal:{drag:1.95,grip:.80}
};
export const climates={
  sun:{name:'Sonne',grip:1,drag:0,snow:.08},
  snow:{name:'Schneefall',grip:.78,drag:.26,snow:.88},
  ice:{name:'Hartschnee',grip:.66,drag:-.11,snow:.18}
};
export function athleteAt(start,board,equipment){
  return {x:start.x,z:start.z,yaw:start.yaw||0,vx:0,vz:0,speed:0,carve:0,air:0,dy:0,board,
    equipment,stopped:true,jumpHeld:false,brake:0,meters:0};
}

// Velocity has its own direction. Heading only changes in response to steering input.
export function slide(rider,controls,atlas,climate,dt,assist=false){
  const kit=rider.board?gear.board:gear.ski, v=rider.speed;
  const gas=clamp(controls.gas||0,0,1), brake=clamp(controls.brake||0,0,1), steer=clamp(controls.steer||0,-1,1);
  const onGround=rider.air<=0;
  const run=ground[atlas.surface(rider.x,rider.z)]||ground.pulver;
  const tuning=rider.equipment;
  const grip=kit.traction*run.grip*climate.grip*(tuning?.grip??1);
  rider.carve=smooth(rider.carve,steer,kit.edge*(onGround?1:.42)*(tuning?.turn??1),dt);
  rider.brake=brake;
  const turn=kit.swing*(.44+(.75*clamp(v/6,0,1)))/(1+v*.035);
  rider.yaw-=rider.carve*turn*(onGround?1:.43)*(1+brake*.21)*(tuning?.turn??1)*dt;
  const fx=Math.sin(rider.yaw),fz=Math.cos(rider.yaw), lx=Math.cos(rider.yaw),lz=-fx;
  const n=7, x=rider.x,z=rider.z;
  const slopeX=(atlas.height(x-n,z)-atlas.height(x+n,z))/(2*n);
  const slopeZ=(atlas.height(x,z-n)-atlas.height(x,z+n))/(2*n);
  const fall=clamp(slopeX*fx+slopeZ*fz,-.64,.72);
  let forward=rider.vx*fx+rider.vz*fz,lateral=rider.vx*lx+rider.vz*lz;
  if(onGround){
    if(rider.stopped&&gas<.08&&Math.abs(steer)<.14)return;
    const weight=1/Math.sqrt(1+slopeX*slopeX+slopeZ*slopeZ);
    const skate=gas*kit.skate*clamp(1-v/9,0,1);
    const snowDrag=rider.board&&tuning?.model===3&&run!==ground.piste ? .65 : 1;
    const resistance=run.drag*snowDrag+climate.drag+Math.abs(rider.carve)*.95+kit.drag*(tuning?.drag??1)*(1-gas*.44)*v*v;
    const hintBrake=assist?clamp((v-17)*.72,0,3.8):0;
    forward=clamp(forward+(fall*9.81*weight+skate-resistance-brake*kit.stop-hintBrake)*dt,0,35);
    lateral=smooth(lateral+(slopeX*lx+slopeZ*lz)*3.2*dt,0,(3.2+brake*5.8)*grip,dt);
    if(forward<.12&&brake>.18){forward=0;lateral=0;rider.stopped=true;}
    else rider.stopped=false;
    rider.vx=fx*forward+lx*lateral;rider.vz=fz*forward+lz*lateral;
  }
  if(controls.jump&&!rider.jumpHeld&&onGround&&v>3.1){rider.air=.045;rider.dy=(kit.pop+v*.055)*(tuning?.pop??1);}
  rider.jumpHeld=Boolean(controls.jump);
  if(rider.air>0){
    rider.dy-=12.6*dt;rider.air+=rider.dy*dt;
    if(rider.air<=0){rider.air=0;rider.dy=0;}
  }
  const limits=atlas.bounds;
  const xx=limits?clamp(x+rider.vx*dt,limits[0],limits[2]):x+rider.vx*dt;
  const zz=limits?clamp(z+rider.vz*dt,limits[1],limits[3]):z+rider.vz*dt;
  rider.meters+=dist(x,z,xx,zz);
  rider.speed=dist(x,z,xx,zz)/dt;
  rider.x=xx;rider.z=zz;
}

export function checkpoints(route,interval=125){
  const marks=Array.from({length:Math.floor(route.length/interval)},(_,i)=>Math.min(route.length,(i+1)*interval));
  if(marks.at(-1)!==route.length)marks.push(route.length);
  return marks.map((s,i)=>({...route.at(s),s,radius:i===marks.length-1?28:40}));
}
export function raceProgress(route,gates,current,x,z,previous){
  let gate=gates[current];
  while(gate&&project(gate.x,gate.z,previous,[x,z]).dist2<gate.radius**2)gate=gates[++current];
  if(!gate)return {current,s:route.length,finished:true};
  const distance=nearestLine(route,x,z,current?gates[current-1].s-30:0,gate.s+36).s;
  return {current,s:Math.min(gate.s-.1,distance),finished:false};
}
