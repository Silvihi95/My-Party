import {clamp} from './core.js';
import {boxContact,rebound,speed} from './table.js';
export const golfRadius=.18;
export const golfBall=point=>({...point,vx:0,vz:0,y:0,vy:0,rest:0,roll:0,state:'ready',from:{...point},ramp:null});
export function strikeGolf(ball,angle,power){
  if(ball.state!=='ready')return false;
  ball.from={x:ball.x,z:ball.z};ball.vx=Math.sin(angle)*clamp(power,.08,1)*18;ball.vz=Math.cos(angle)*clamp(power,.08,1)*18;
  ball.state='rolling';ball.rest=0;ball.ramp=null;return true;
}
export function golfStep(ball,hole,dt,clock,onHit=()=>{}){
  if(ball.state!=='rolling')return;
  const r=golfRadius,limit=hole.width*.5-r;
  ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.roll+=speed(ball)*dt;
  if(ball.y>0||ball.vy>0){ball.vy-=13*dt;ball.y=Math.max(0,ball.y+ball.vy*dt);if(ball.y===0)ball.vy=0;}
  if(ball.x < -limit&&rebound(ball,-limit,ball.z,1,0,.81)||ball.x > limit&&rebound(ball,limit,ball.z,-1,0,.81)||
    ball.z < r&&rebound(ball,ball.x,r,0,1,.81)||ball.z > hole.length-r&&rebound(ball,ball.x,hole.length-r,0,-1,.81))onHit('bank');
  for(const obstacle of hole.obstacles){
    const {kind,x,z,w,l}=obstacle;
    const inside=Math.abs(ball.x-x)<w/2&&Math.abs(ball.z-z)<l/2;
    if(kind==='water'){if(inside&&ball.y<.14){ball.state='water';ball.vx=ball.vz=0;return;}continue;}
    if(kind==='ramp'){
      if(inside&&ball.ramp!==obstacle&&ball.y<=0&&ball.vz>2.8){ball.ramp=obstacle;ball.vy=Math.min(4.5,ball.vz*.31);ball.y=.03;onHit('ramp');}continue;
    }
    if(ball.y>.72)continue;
    if(kind==='arch'){
      for(const sign of [-1,1])if(boxContact(ball,{x:x+sign*w*.416,z,w:w*.17,l:.49},r))onHit('bank');
      continue;
    }
    if(boxContact(ball,obstacle,r,kind==='mill'?clock*1.72:obstacle.angle))onHit('bank');
  }
  if(Math.hypot(ball.x-hole.cup.x,ball.z-hole.cup.z)<.34&&speed(ball)<5.35&&ball.y<.09){ball.state='holed';ball.x=hole.cup.x;ball.z=hole.cup.z;ball.vx=ball.vz=0;return;}
  const v=speed(ball);
  const newSpeed=Math.max(0,v-(.65+v*.54)*dt);
  if(v){ball.vx*=newSpeed/v;ball.vz*=newSpeed/v;}
  if(newSpeed<.115&&ball.y<=0){ball.rest+=dt;if(ball.rest>.22){ball.vx=ball.vz=0;ball.state='ready';}}
  else ball.rest=0;
}
