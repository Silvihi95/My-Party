import {approach,clamp} from './core.js';

const rad=Math.PI/180;
const waitForSensor=1800;

// Project the gravity vector onto the right edge of the displayed screen.
export function screenTilt(beta,gamma,angle){
  if(!Number.isFinite(beta)||!Number.isFinite(gamma))return null;
  const x=Math.cos(beta*rad)*Math.sin(gamma*rad);
  const y=-Math.sin(beta*rad);
  return Math.asin(clamp(x*Math.cos(angle*rad)+y*Math.sin(angle*rad),-1,1))/rad;
}

export function steerForTilt(tilt,center,sensitivity,deadzone){
  const delta=tilt-center;
  const amount=clamp((Math.abs(delta)-deadzone)*sensitivity/(28-deadzone),0,1);
  return Math.sign(delta)*Math.pow(amount,1.27);
}

export const motionSettings=[
  {name:'steering',label:'Lenkung',values:[['manual','Touch / Tastatur / Gamepad'],['tilt','Smartphone neigen']]},
  {name:'sensitivity',label:'Neigungs-Empfindlichkeit',values:[['0.65','Ruhig'],['0.82','Sanft'],['1','Normal'],['1.22','Direkt'],['1.5','Sehr direkt']],initial:'1',when:c=>c.steering==='tilt'},
  {name:'deadzone',label:'Totzone um die Mitte',values:[['2','2° · Klein'],['4','4° · Normal'],['7','7° · Breit'],['10','10° · Sehr breit']],initial:'4',when:c=>c.steering==='tilt'}
];

export function motionSteering({sensitivity,deadzone,announce,env=window}){
  let listeners,timer,state='off',lastTilt=null,center=null,value=0,lastAngle=null,request=0,invalid=0;
  const angle=()=>env.screen?.orientation?.angle??env.orientation??0;
  function show(next){
    if(state!==next){state=next;announce(next);}
  }
  function stopWaiting(){env.clearTimeout(timer);timer=undefined;}
  function fallback(reason){
    stopWaiting();listeners?.abort();lastTilt=null;center=null;value=0;
    show(reason);
  }
  function waiting(){
    stopWaiting();show('waiting');
    timer=env.setTimeout(()=>fallback('missing'),waitForSensor);
  }
  function sample(event){
    const currentAngle=angle(), tilt=screenTilt(event.beta,event.gamma,currentAngle);
    if(tilt===null){if(state==='ready'&&++invalid>=4)fallback('missing');return;}
    invalid=0;
    if(lastAngle!==currentAngle){lastAngle=currentAngle;center=null;value=0;}
    lastTilt=tilt;
    if(center===null)center=tilt;
    stopWaiting();show('ready');
  }
  function rotated(){
    if(lastAngle===angle())return;
    lastAngle=null;lastTilt=null;center=null;value=0;
    waiting();
  }
  return {
    async enable(){
      const pending=++request;
      if(!env.isSecureContext||!env.DeviceOrientationEvent){fallback('unsupported');return;}
      listeners?.abort();stopWaiting();show('permission');
      try{
        const type=env.DeviceOrientationEvent;
        if(typeof type.requestPermission==='function'){
          const result=await type.requestPermission();
          if(pending!==request)return;
          if(result!=='granted'){fallback('denied');return;}
        }
      }catch{if(pending===request)fallback('denied');return;}
      if(pending!==request)return;
      lastTilt=null;lastAngle=null;center=null;value=0;invalid=0;
      listeners=new AbortController();
      const options={signal:listeners.signal};
      env.addEventListener('deviceorientation',sample,options);
      env.addEventListener('orientationchange',rotated,options);
      env.screen?.orientation?.addEventListener?.('change',rotated,options);
      waiting();
    },
    center(){if(lastTilt!==null){center=lastTilt;value=0;return true;}return false;},
    steer(dt){
      if(state!=='ready')return 0;
      const target=steerForTilt(lastTilt,center,sensitivity,deadzone);
      value=approach(value,target,13,dt);
      return value;
    },
    reset(){value=0;},
    close(){request++;listeners?.abort();stopWaiting();state='off';}
  };
}
