import {grades,dist} from './schladming-data.js';

export function miniMap(atlas,openMap){
  const button=document.createElement('button');
  button.type='button';button.className='resort-mini';button.onclick=openMap;
  button.setAttribute('aria-label','Minimap öffnen');
  const view=document.createElement('canvas'),base=document.createElement('canvas');
  const size=192,scale=.24,ctx=view.getContext('2d'),ground=base.getContext('2d');
  view.width=view.height=base.width=base.height=size;
  button.append(view);
  let x=Infinity,z=Infinity,course;
  const px=(a,b)=>[size/2+(a-x)*scale,size/2+(b-z)*scale];
  const drawPath=(points,color,width)=>{
    ground.beginPath();
    points.forEach(([a,b],i)=>{
      const [u,v]=px(a,b);
      if(i)ground.lineTo(u,v);else ground.moveTo(u,v);
    });
    ground.lineWidth=width;ground.strokeStyle=color;ground.stroke();
  };
  function bake(rider,route){
    x=rider.x;z=rider.z;course=route;
    ground.fillStyle='#102939';ground.fillRect(0,0,size,size);
    ground.lineCap='round';ground.lineJoin='round';
    const near=new Set();
    for(let i=-450;i<=450;i+=150)for(let j=-450;j<=450;j+=150){
      for(const piste of atlas.pistesAround(x+i,z+j))near.add(piste);
    }
    for(const piste of near){
      const grade=grades[piste.grade]||grades.unknown;
      drawPath(piste.points,'#091823',8.2);
      drawPath(piste.points,grade.color,5.6);
    }
    ground.setLineDash([5,4]);
    for(const lift of atlas.lifts)drawPath(lift.path.points,'#d7e5eb',1.8);
    ground.setLineDash([]);
    if(route)drawPath(route.points,'#ffde80',2.4);
    for(const point of [...atlas.stations,...atlas.features]){
      if(dist(x,z,point.x,point.z)>430||(!point.lift&&point.kind!=='hut'))continue;
      const [u,v]=px(point.x,point.z);
      ground.fillStyle=point.lift?'#e1f6fc':'#f7b578';
      ground.fillRect(u-3,v-3,6,6);
    }
  }
  function show(rider,route,target){
    if(dist(x,z,rider.x,rider.z)>72||route!==course)bake(rider,route);
    ctx.fillStyle='#102939';ctx.fillRect(0,0,size,size);
    ctx.drawImage(base,(x-rider.x)*scale,(z-rider.z)*scale);
    ctx.fillStyle='#d3ecf7';ctx.font='bold 14px system-ui';ctx.textAlign='center';ctx.fillText('N',96,17);
    if(target){
      const dx=(target.x-rider.x)*scale,dz=(target.z-rider.z)*scale;
      const factor=Math.min(1,76/Math.max(.1,Math.hypot(dx,dz)));
      ctx.strokeStyle='#ffd978';ctx.lineWidth=2;ctx.beginPath();ctx.arc(96+dx*factor,96+dz*factor,6,0,Math.PI*2);ctx.stroke();
    }
    ctx.save();ctx.translate(96,96);ctx.rotate(-rider.yaw);
    ctx.fillStyle='#fff0a7';ctx.strokeStyle='#122333';ctx.lineWidth=3.5;
    ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(-8,-9);ctx.lineTo(0,-5);ctx.lineTo(8,-9);ctx.closePath();
    ctx.fill();ctx.stroke();ctx.restore();
    // Mark the current direction for assistive technology and the HUD.
    const compass=['S','SO','O','NO','N','NW','W','SW'];
    const direction=compass[(Math.round(rider.yaw/(Math.PI/4))%8+8)%8];
    view.setAttribute('aria-label','Fahrtrichtung '+direction);
  }
  return {button,show};
}
