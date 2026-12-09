import {clamp,lerp,mod,random} from './core.js';

export const itemTypes={
  turbo:{name:'Turbo',kind:'help',color:0xffae51,boost:1.55},
  shield:{name:'Schild',kind:'guard',color:0x68d8f6,duration:3.3},
  ball:{name:'Gummiball',kind:'attack',color:0xe37af7,projectile:true,reach:58,slow:.79},
  confetti:{name:'Konfettibombe',kind:'attack',color:0xff9167,projectile:true,reach:44,slow:.84,spread:3},
  soap:{name:'Seifenspur',kind:'guard',color:0x70e2ae,trap:true,slow:.81},
  impulse:{name:'Impuls',kind:'attack',color:0xffde6b,radial:true,slow:.88},
  magnet:{name:'Boxenmagnet',kind:'help',color:0xb79afd,attract:3.6},
  snowball:{name:'Schneeball',kind:'attack',color:0xc9f9ff,projectile:true,reach:40,slow:.81},
  flurry:{name:'Pulverwolke',kind:'guard',color:0xe5f2fa,trap:true,slow:.86},
  wax:{name:'Gleitwachs',kind:'help',color:0x7dedc4,boost:1.45,grip:2.9},
  thermos:{name:'Wärmflasche',kind:'guard',color:0xff9d82,duration:2.85,grip:1.7},
  glide:{name:'Schneeschub',kind:'help',color:0x98baff,boost:1.78}
};
// Weights are mixed by place. Attack remains available throughout the field.
const tables={kart:{front:{shield:30,soap:29,ball:13,confetti:9,turbo:8,impulse:7,magnet:4},
  middle:{shield:13,soap:8,ball:24,confetti:20,turbo:14,impulse:12,magnet:9},
  rear:{shield:8,soap:4,ball:14,confetti:15,turbo:37,impulse:6,magnet:16}},
 winter:{front:{thermos:28,flurry:31,snowball:21,wax:13,glide:7},
  middle:{thermos:16,flurry:12,snowball:39,wax:20,glide:13},rear:{thermos:9,flurry:5,snowball:24,wax:32,glide:30}}};

export function chooseItem(style,place,total,roll){
  const t=tables[style];
  const fraction=total<2?.5:clamp(place/(total-1),0,1);
  const [a,b,p]=fraction<=.5?[t.front,t.middle,fraction*2]:[t.middle,t.rear,(fraction-.5)*2];
  let remainder=clamp(roll,0,.9999999)*100;
  for(const key of Object.keys(a)){remainder-=lerp(a[key],b[key],p);if(remainder<0)return key;}
  return Object.keys(a)[0];
}

export const itemName=held=>itemTypes[held]?.name||'';
export const flightHeight=(shot,age=shot.age)=>shot.trap?.075:.53+Math.sin(clamp(age/shot.flight,0,1)*Math.PI)*1.58;

export function raceItems({style='kart',length,width=9,distance,lane,wrapped=style==='kart',chaos=false,enabled=true,seed=1,onEvent=()=>{}}){
  const rnd=random(seed),boxes=[],projectiles=[],effects=[];
  let time=0;
  const gap=chaos?(style==='winter'?47:55):94;
  const lanes=chaos?[-.71,-.36,0,.36,.71]:[-.51,0,.51];
  if(enabled)for(let s=chaos?38:68;s<length-27;s+=gap){
    const w=typeof width==='function'?width(s):width;
    for(const side of lanes)boxes.push({s,x:w*side,at:0});
  }
  const relative=(a,b)=>wrapped?mod(a-b+length*.5,length)-length*.5:a-b;
  const coordinates=r=>({s:distance(r),x:lane(r)});
  const active=r=>!r.finished&&!r.finish;
  function burst(s,x,color,kind){
    if(effects.length>=24)effects.shift();
    effects.push({s,x,color,kind,age:0});
  }
  function impact(victim,owner,kind,s,x){
    if(!active(victim)||victim===owner||(victim.itemGrace||0)>time)return false;
    const def=itemTypes[kind], shielded=(victim.shield||0)>0;
    victim.itemGrace=time+(shielded?.44:chaos?2.45:3.10);
    if(shielded)victim.shield=0;
    else{victim.speed*=def.slow;victim.hit=Math.max(victim.hit||0,.59);}
    burst(s,x,shielded?0xa9eeff:def.color,shielded?'block':'hit');
    onEvent(shielded?'block':'hit',{driver:owner,victim,kind});
    return true;
  }
  function pickup(driver,racers){
    if(driver.item||(driver.itemReady||0)>time||(driver.air||0)>2.35)return;
    const {s,x}=coordinates(driver);
    if(s<3)return;
    const magnet=(driver.magnetUntil||0)>time;
    let target;
    for(const box of boxes){
      if(box.at>time||Math.abs(relative(box.s,s))>(magnet?3.4:2.0)||Math.abs(box.x-x)>(magnet?4.8:1.52))continue;
      if(!target||Math.abs(box.x-x)<Math.abs(target.x-x))target=box;
    }
    if(!target)return;
    const place=racers.filter(other=>other!==driver&&(other.finished||other.finish||distance(other)>s)).length;
    driver.item=chooseItem(style,place,racers.length,rnd());
    target.at=time+(chaos?4.0:7.3);
    burst(target.s,target.x,0x927eff,'box');onEvent('box',{driver,kind:driver.item});
  }
  function use(driver,direction,racers){
    const kind=driver.item,def=itemTypes[kind];if(!enabled||!def||!active(driver))return false;
    driver.item=null;driver.itemReady=time+(chaos?1.35:2.85);
    const {s,x}=coordinates(driver);
    if(def.duration){driver.shield=def.duration;if(def.grip)driver.gripTime=def.grip;burst(s,x,def.color,'block');onEvent('shield',{driver,kind});}
    else if(def.boost){driver.boost=Math.max(driver.boost||0,def.boost);if(def.grip)driver.gripTime=def.grip;onEvent('boost',{driver,kind});}
    else if(def.attract){driver.magnetUntil=time+def.attract;burst(s,x,def.color,'box');onEvent('shield',{driver,kind});}
    else if(def.radial){
      burst(s,x,def.color,'hit');onEvent('throw',{driver,kind});
      for(const other of racers)if(Math.abs(relative(distance(other),s))<12&&Math.abs(lane(other)-x)<6)impact(other,driver,kind,distance(other),lane(other));
    }else{
      if(projectiles.length>=24)projectiles.shift();
      const trap=Boolean(def.trap), forward=direction!==-1;
      const velocity=forward?(driver.speed||0)+29:-23;
      const flight=trap?3.6:clamp(def.reach/Math.max(22,Math.abs(velocity-(forward?15:0))),.38,1.51);
      projectiles.push({s:s+(trap||!forward?-2.8:2.6),x,velocity:trap?0:velocity,age:0,flight,owner:driver,kind,trap,forward,color:def.color});
      onEvent(trap?'trap':'throw',{driver,kind});
    }
    return true;
  }
  function boxLane(driver){
    if(!enabled||driver.item)return null;
    const {s,x}=coordinates(driver);
    let target, score=Infinity;
    for(const box of boxes){
      const ahead=relative(box.s,s);if(box.at>time||ahead<6||ahead>45)continue;
      const rank=ahead+Math.abs(x-box.x)*4.0;
      if(rank<score){target=box;score=rank;}
    }
    return target?.x??null;
  }
  function aiUse(driver,racers,curve,difficulty=1){
    if(!driver.item)return;
    if(driver.itemThink==null){driver.itemThink=time+[1.6,.92,.52][difficulty]+rnd()*.45;return;}
    if(time<driver.itemThink)return;
    driver.itemThink=time+[1.48,.81,.49][difficulty]+rnd()*.34;
    const def=itemTypes[driver.item], {s,x}=coordinates(driver);
    const candidates=racers.filter(r=>r!==driver&&active(r)&&Math.abs(relative(distance(r),s))<49&&Math.abs(lane(r)-x)<(def.spread?3.4:2.08));
    const forward=candidates.some(r=>{const ahead=relative(distance(r),s);return ahead>3&&ahead<(def.reach||18)*.78&&!r.shield&&(r.itemGrace||0)<=time;});
    const back=candidates.some(r=>{const delta=relative(distance(r),s);return delta< -3&&delta> -33&&!r.shield&&(r.itemGrace||0)<=time;});
    const incoming=projectiles.some(p=>!p.trap&&p.owner!==driver&&Math.abs(relative(p.s,s))<15&&Math.abs(p.x-x)<2.65);
    let direction=0;
    if(def.boost&&Math.abs(curve)<.018&&driver.speed>8)direction=1;
    else if(def.duration&&(incoming||chaos&&(forward||back)))direction=1;
    else if(def.attract&&boxes.some(b=>b.at<=time&&relative(b.s,s)>4&&relative(b.s,s)<55))direction=1;
    else if(!def.duration&&!def.boost&&!def.attract&&(forward||back))direction=def.trap?(back?-1:0):forward?1:-1;
    if(direction&&use(driver,direction,racers))driver.itemThink=null;
  }
  function step(dt,racers){
    time+=dt;if(!enabled)return;
    for(const driver of racers)if(active(driver))pickup(driver,racers);
    for(let i=projectiles.length-1;i>=0;i--){
      const p=projectiles[i], def=itemTypes[p.kind];
      p.age+=dt;
      const before=p.s;p.s+=p.velocity*dt;
      if(p.age>p.flight||!wrapped&&(p.s<1||p.s>length+7)){projectiles.splice(i,1);continue;}
      if(p.age<(p.trap?.16:.045))continue;
      const height=flightHeight(p);
      for(const driver of racers){
        if(driver===p.owner||!active(driver))continue;
        const {s,x}=coordinates(driver),relativeStart=relative(s,before),relativeEnd=relative(s,p.s);
        const cross=relativeStart*relativeEnd<=0&&Math.abs(relativeStart-relativeEnd)<9;
        const radius=p.trap?1.6:def.spread||1.46;
        const amplitude=typeof width==='function'?width(p.s):width;
        if(Math.abs(x-p.x)>radius||Math.abs(p.x)>amplitude+1.6||!cross&&Math.abs(relativeEnd)>1.65)continue;
        if(p.trap?(driver.air||0)>.55:Math.abs(height-(.95+(driver.air||0)))>(def.spread?1.8:1.26))continue;
        if(impact(driver,p.owner,p.kind,p.s,p.x)){projectiles.splice(i,1);break;}
      }
    }
    for(let i=effects.length-1;i>=0;i--){effects[i].age+=dt;if(effects[i].age>.48)effects.splice(i,1);}
  }
  return {boxes,projectiles,effects,step,use,boxLane,aiUse,get time(){return time;}};
}
