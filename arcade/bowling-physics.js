import {clamp} from './core.js';
import {collide,speed} from './table.js';
export const lane={half:1.55,deck:18.1,end:22.4};
export const pinRadius=.163, ballRadius=.32;
const pinPositions=Array.from({length:4},(_,row)=>Array.from({length:row+1},(_,i)=>({x:(i-row*.5)*.51,z:lane.deck+row*.48}))).flat();
export function pinRack(){return pinPositions.map((p,i)=>({...p,i,vx:0,vz:0,mass:.39,standing:true,tilt:0,turn:0,fall:0}));}
export function rollBall(x,angle,strength,spin){const v=6.9+clamp(strength,.08,1)*11.8;return {x:clamp(x,-1.22,1.22),z:0,vx:Math.sin(angle)*v,vz:Math.cos(angle)*v,spin:clamp(spin,-1,1),gutter:0,roll:0,mass:1.12};}
export function bowlingStep(ball,pins,dt,onHit=()=>{}){
  if(!ball.gutter)ball.vx+=ball.spin*Math.min(2.30,ball.z*.105)*dt;
  ball.x+=ball.vx*dt;ball.z+=ball.vz*dt;ball.roll+=speed(ball)*dt;
  if(!ball.gutter&&Math.abs(ball.x)>lane.half-ballRadius*.43&&ball.z>1.3){ball.gutter=Math.sign(ball.x);ball.x=ball.gutter*(lane.half+.14);ball.vx=0;}
  if(ball.gutter)ball.vz*=1-dt*.24;
  else for(const p of pins){
    const before=speed(p);if(collide(ball,p,ballRadius,pinRadius*(p.standing?1:1.36),.46)){
      if(p.standing&&speed(p)>Math.max(.70,before+1)){p.standing=false;p.turn=Math.atan2(p.vx,p.vz);onHit();}
    }
  }
  for(const p of pins){
    p.x+=p.vx*dt;p.z+=p.vz*dt;
    p.vx*=Math.exp(-dt*(p.standing?3.5:2.13));p.vz*=Math.exp(-dt*(p.standing?3.5:2.13));
    if(!p.standing){p.tilt=Math.min(1.48,p.tilt+dt*6.4);p.fall+=dt;}
    if(Math.abs(p.x)>2.35){p.x=Math.sign(p.x)*2.34;p.vx*=-.28;}if(p.z>lane.end+.9){p.z=lane.end+.88;p.vz*=-.33;}
  }
  for(let i=0;i<pins.length;i++)for(let j=i+1;j<pins.length;j++){
    const a=pins[i],b=pins[j],impact=collide(a,b,pinRadius*(a.standing?1:1.48),pinRadius*(b.standing?1:1.48),.43);
    if(impact)for(const p of [a,b])if(p.standing&&speed(p)>.66){p.standing=false;p.turn=Math.atan2(p.vx,p.vz);onHit();}
  }
}
export function bowlingFrames(rolls){
  const frames=[];let cursor=0,total=0;
  for(let i=0;i<10;i++){
    const a=rolls[cursor],b=rolls[cursor+1],c=rolls[cursor+2];
    if(a==null){frames.push({number:i+1,balls:[],rack:10,done:false,nextReset:true,total:null});break;}
    if(i===9){
      const bonus=a===10||b!=null&&a+b===10, count=bonus?3:2, balls=rolls.slice(cursor,cursor+count), done=balls.length===count;
      const reset=a===10&&b==null||balls.length===2&&(a===10&&b===10||a<10&&a+b===10);
      if(done)total+=balls.reduce((s,n)=>s+n,0);
      frames.push({number:10,balls,rack:reset?10:a===10?10-(b||0):10-a,done,nextReset:reset,total:done?total:null});break;
    }
    if(a===10){
      if(b!=null&&c!=null)total+=10+b+c;
      frames.push({number:i+1,balls:[a],rack:10,done:true,nextReset:true,total:b!=null&&c!=null?total:null});cursor++;continue;
    }
    if(b==null){frames.push({number:i+1,balls:[a],rack:10-a,done:false,nextReset:false,total:null});break;}
    const spare=a+b===10;
    if(!spare||c!=null)total+=a+b+(spare?c:0);
    frames.push({number:i+1,balls:[a,b],rack:10,done:true,nextReset:true,total:!spare||c!=null?total:null});cursor+=2;
  }
  return {frames,score:total,finished:frames.length===10&&frames[9].done};
}
export function bowlingMarks(frame){return frame.balls.map((n,i)=>i>0&&frame.balls[i-1]<10&&frame.balls[i-1]+n===10&&(i===1||frame.balls[0]===10)?'/':n===10?'X':n===0?'–':String(n)).join(' ');}
