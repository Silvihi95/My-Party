import {clamp} from './core.js';
import {collide,rebound,speed} from './table.js';
export const rink={w:4.7,l:7.8,goal:1.55,mallet:.55,puck:.29};
export function hockeyAt(server=0){return {puck:{x:0,z:server===0?-1.18:1.18,vx:0,vz:0,mass:1},
  mallets:[{x:0,z:-4.7,vx:0,vz:0,mass:Infinity},{x:0,z:4.7,vx:0,vz:0,mass:Infinity}]};}
export function malletGoal(mallet,x,z,side,dt,limit=20){
  const {w,l,mallet:r}=rink;const ox=mallet.x,oz=mallet.z;
  const dx=clamp(x,-w+r,w-r)-ox,dz=clamp(z,side===0?-l+r:r,side===0?-r:l-r)-oz;
  const distance=Math.hypot(dx,dz),step=Math.min(1,limit*dt/Math.max(.0001,distance));
  mallet.x+=dx*step;mallet.z+=dz*step;mallet.vx=(mallet.x-ox)/dt;mallet.vz=(mallet.z-oz)/dt;
}
export function attack(puck,level,clock){
  const behind=Math.max(.4,Math.min(1,(puck.z-.65)/4)), speedLimit=[8.5,12,16][level];
  if(puck.z>0&&puck.vz>-.5&&puck.z<6.7){return {x:puck.x*(.72+level*.12),z:Math.max(.58,puck.z+behind),cap:speedLimit};}
  const glance=clamp(puck.x+puck.vx*.12,-3.7,3.7);
  return {x:glance*(.61+level*.11)+Math.sin(clock*1.6)*[.53,.2,.08][level],z:puck.z>4.5?6.48:5.7,cap:speedLimit};
}
export function hockeyStep(match,dt,hit=()=>{}){
  const {puck,mallets}=match,{w,l,goal,puck:r,mallet:m}=rink;
  puck.x+=puck.vx*dt;puck.z+=puck.vz*dt;
  const energy=Math.exp(-dt*.16);puck.vx*=energy;puck.vz*=energy;
  for(const [side,mallet] of mallets.entries()){
    const towardGoal=(side===0?-1:1)*puck.vz>2;
    if(collide(puck,mallet,r,m,.92))hit('mallet',side,towardGoal);
  }
  const cap=25,v=speed(puck);if(v>cap){puck.vx*=cap/v;puck.vz*=cap/v;}
  if(puck.x> w-r&&rebound(puck,w-r,puck.z,-1,0,.92)||puck.x < -w+r&&rebound(puck,-w+r,puck.z,1,0,.92))hit('wall');
  for(const x of [-goal,goal])for(const z of [-l,l])if(collide(puck,{x,z,vx:0,vz:0,mass:Infinity},r,.095,.85))hit('wall');
  if(Math.abs(puck.z)>l-r){
    const sign=Math.sign(puck.z);
    if(Math.abs(puck.x)>goal-r*.59&&rebound(puck,puck.x,sign*(l-r),0,-sign,.89))hit('wall');
    if(Math.abs(puck.z)>l+r&&Math.abs(puck.x)<=goal-r*.54)return sign>0?0:1;
  }
  return null;
}
