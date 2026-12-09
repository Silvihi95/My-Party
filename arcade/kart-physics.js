import {approach,clamp,mod} from './core.js';
export const karts=[
  {name:'Falke · wendig',driver:'Nika',color:0xe65946,helmet:0xfadcb2,power:27,top:53,turn:2.08,grip:5.7},
  {name:'Komet · schnell',driver:'Tariq',color:0x477fdb,helmet:0xf0f7df,power:23,top:62,turn:1.73,grip:4.7},
  {name:'Büffel · stabil',driver:'Sami',color:0xeab647,helmet:0x3a4757,power:25,top:56,turn:1.87,grip:7.1},
  {name:'Manta · driftfreudig',driver:'Juno',color:0x53b9a2,helmet:0xfce6a8,power:26,top:55,turn:2.2,grip:4.5}
];
export const items=['Turbo','Schild','Impuls'];
export const controlsAI=(driver,track,difficulty,elapsed)=>{
  const curve=track.at(driver.progress+driver.speed*.29);
  const turn=track.at(driver.progress).turn;
  const targetOffset=Math.sin(elapsed*.8+driver.index*2.35)*(difficulty===0?2.45:1.35)+driver.lane*.22;
  const turnRate=driver.kart.turn*(.52+Math.min(1,driver.speed/29)*.48);
  const steer=(turn*driver.speed*.72+(targetOffset-driver.offset)*.18-driver.heading*2.85)/turnRate;
  const limit=driver.kart.top*[.64,.78,.92][difficulty]/(1+Math.abs(curve.turn)*9);
  return {steer:clamp(steer,-1,1),gas:driver.speed<limit?1:.13,brake:driver.speed>limit*1.12?.40:0,
    action:driver.charge<.9&&Math.abs(curve.turn)>.013&&driver.speed>24?1:0,jump:Number(Boolean(driver.item)&&Math.abs(turn)<.014)};
};
export function driverAt(index,choice,player){
  const side=index%2?1:-1;const lane=side*(index<2?2.4:3.1);
  return {index,player,kart:karts[choice],lane,offset:lane,progress:-2.2-Math.floor(index/2)*4.1,
    speed:0,heading:0,slip:0,charge:0,drift:false,item:null,boost:0,shield:0,hit:0,lap:0,lapStart:0,laps:[],finished:0,jumpHeld:false};
}
export function drive(driver,input,track,dt,assist){
  const t=track.at(driver.progress),speed=driver.speed;
  const off=Math.abs(driver.offset)>t.width;
  const drifting=Boolean(input.action&&Math.abs(input.steer)>.09&&speed>15);
  if(drifting)driver.charge=clamp(driver.charge+dt*(.31+Math.abs(input.steer)*.57),0,1);
  if(driver.drift&&!drifting){if(driver.charge>.24)driver.boost=Math.max(driver.boost,.38+driver.charge*1.15);driver.charge=0;}
  driver.drift=drifting;
  const driveSpeed=driver.kart.top*(off?.61:1)*(driver.boost>0?1.31:1)*(driver.hit>0?.77:1);
  const acceleration=input.gas*driver.kart.power+Number(driver.boost>0)*21-input.brake*47-(speed>0?2.5+.0033*speed*speed:0)-(off?speed*.40:0);
  driver.speed=clamp(speed+acceleration*dt,0,Math.max(driveSpeed,speed-dt*(off?17:12)));
  const guide=assist?(-driver.offset*.041-driver.heading*.63+t.turn*speed*.21):0;
  const rotation=input.steer*driver.kart.turn*(.52+Math.min(1,speed/29)*.48)*(drifting?.91:1)+guide;
  const forward=Math.cos(driver.heading)*driver.speed;
  driver.heading=clamp(driver.heading+(rotation*Math.min(1,speed/5)-t.turn*forward*.72)*dt,-1.15,1.15);
  driver.slip=approach(driver.slip,Math.sin(driver.heading)*driver.speed*(drifting?1.37:1),drifting?2.2:driver.kart.grip,dt);
  driver.offset+=driver.slip*dt;
  driver.progress+=Math.max(0,forward)*dt;
  if(Math.abs(driver.offset)>t.width+1.18){
    driver.offset=Math.sign(driver.offset)*(t.width+1.18);
    if(Math.sign(driver.heading)===Math.sign(driver.offset)){driver.speed*=.965;driver.heading*=.87;driver.slip*=-.27;if(driver.hit<=.08)driver.hit=.27;}
  }
  driver.boost=Math.max(0,driver.boost-dt);driver.shield=Math.max(0,driver.shield-dt);driver.hit=Math.max(0,driver.hit-dt);
}
export function useItem(driver,racers,track){
  const item=driver.item;if(!item)return false;
  driver.item=null;
  if(item==='Turbo')driver.boost=1.65;
  if(item==='Schild')driver.shield=4.8;
  if(item==='Impuls')for(const other of racers){
    const delta=mod(other.progress-driver.progress+track.length*.5,track.length)-track.length*.5;
    if(other!==driver&&Math.abs(delta)<19&&Math.abs(other.offset-driver.offset)<8&&!other.shield){other.speed*=.7;other.hit=.8;}
  }
  return true;
}
export function raceOrder(a,b){return a.finished&&b.finished?a.finished-b.finished:a.finished?-1:b.finished?1:b.progress-a.progress;}
