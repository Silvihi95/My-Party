import {T} from './world.js';
import {clamp} from './core.js';
export const speed=(o)=>Math.hypot(o.vx,o.vz);
export function collide(a,b,ar,br,restitution=.78){
  let dx=b.x-a.x,dz=b.z-a.z;
  const length=Math.hypot(dx,dz),overlap=ar+br-length;
  if(overlap<=0)return false;
  if(length<.0001){dx=1;dz=0;}else{dx/=length;dz/=length;}
  const am=a.mass===Infinity?0:1/(a.mass||1),bm=b.mass===Infinity?0:1/(b.mass||1),sum=am+bm;
  if(!sum)return false;
  a.x-=dx*overlap*am/sum;a.z-=dz*overlap*am/sum;b.x+=dx*overlap*bm/sum;b.z+=dz*overlap*bm/sum;
  const v=(b.vx-a.vx)*dx+(b.vz-a.vz)*dz;
  if(v>=0)return false;
  const impulse=-(1+restitution)*v/sum;
  a.vx-=impulse*am*dx;a.vz-=impulse*am*dz;
  b.vx+=impulse*bm*dx;b.vz+=impulse*bm*dz;
  return true;
}
export function rebound(ball,x,z,nx,nz,restitution){
  ball.x=x;ball.z=z;
  const v=ball.vx*nx+ball.vz*nz;if(v<0){ball.vx-=(1+restitution)*v*nx;ball.vz-=(1+restitution)*v*nz;return true;}return false;
}
export function boxContact(ball,wall,radius,angle=wall.angle??0){
  const cos=Math.cos(angle),sin=Math.sin(angle),x=ball.x-wall.x,z=ball.z-wall.z;
  const u=x*cos-z*sin,v=x*sin+z*cos;
  const along=clamp(u,-wall.w/2,wall.w/2),across=clamp(v,-wall.l/2,wall.l/2);
  let du=u-along,dv=v-across,length=Math.hypot(du,dv),stretch=radius-length;
  if(stretch<=0)return false;
  if(length<.0001){
    const left=wall.w/2-Math.abs(u),front=wall.l/2-Math.abs(v);
    if(left<front){du=Math.sign(u)||1;dv=0;stretch=left+radius;}else{du=0;dv=Math.sign(v)||1;stretch=front+radius;}
  }else{du/=length;dv/=length;}
  const nx=du*cos+dv*sin,nz=-du*sin+dv*cos;
  return rebound(ball,ball.x+nx*stretch,ball.z+nz*stretch,nx,nz,wall.bounce??.82);
}
export function planePoint(canvas,camera,event,y=0){
  const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return null;camera.updateMatrixWorld();const ray=new T.Raycaster();
  ray.setFromCamera({x:(event.clientX-rect.x)/rect.width*2-1,y:1-(event.clientY-rect.y)/rect.height*2},camera);
  return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),new T.Vector3());
}
export function dragControl(canvas,camera,handlers){
  const points=new Map(),listener=new AbortController(), options={signal:listener.signal};
  const reset=()=>{for(const [id,point] of points){handlers.end?.(null,point,{pointerId:id});}points.clear();};
  globalThis.addEventListener?.('blur',reset,options);
  canvas.addEventListener('pointerdown',event=>{
    const point=planePoint(canvas,camera,event);if(!point||handlers.start?.(point,event)===false)return;
    if(event.isTrusted)canvas.setPointerCapture(event.pointerId);
    points.set(event.pointerId,point);event.preventDefault();
  },options);
  canvas.addEventListener('pointermove',event=>{const before=points.get(event.pointerId);if(!before)return;
    const point=planePoint(canvas,camera,event);if(point)handlers.move?.(point,before,event);
  },options);
  const release=(event,cancel)=>{const before=points.get(event.pointerId);if(!before)return;points.delete(event.pointerId);
    const point=planePoint(canvas,camera,event);handlers.end?.(cancel?null:point,before,event);};
  canvas.addEventListener('pointerup',event=>release(event,false),options);canvas.addEventListener('pointercancel',event=>release(event,true),options);
  canvas.addEventListener('lostpointercapture',event=>release(event,true),options);
  return ()=>{reset();listener.abort();};
}
export function action(parent,label,callback){const button=document.createElement('button');button.type='button';button.textContent=label;button.onclick=callback;parent.append(button);return button;}
export function scoreHUD(field){const wrap=document.createElement('div'),bits=Array.from({length:3},()=>document.createElement('span'));wrap.className='score-ui';wrap.append(...bits);field.append(wrap);
  return (...text)=>bits.forEach((bit,i)=>{const value=text[i]||'';if(bit.textContent!==value)bit.textContent=value;bit.hidden=!value;});}
