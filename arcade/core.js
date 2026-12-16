export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const mod=(a,n)=>((a%n)+n)%n;
export const approach=(a,b,rate,dt)=>lerp(a,b,1-Math.exp(-rate*dt));
export const timeText=time=>Number.isFinite(time)?`${Math.floor(time/60)}:${(time%60).toFixed(2).padStart(5,'0')}`:'–';
export function random(seed=1){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};}
export function saved(key,fallback){try{return JSON.parse(localStorage.getItem('my-party.arcade.'+key))??fallback;}catch{return fallback;}}
export function store(key,value){try{localStorage.setItem('my-party.arcade.'+key,JSON.stringify(value));}catch{/* Das Spiel bleibt nutzbar. */}}
export function record(key,value,high=false){
  const previous=saved(key,null);
  if(!Number.isFinite(value)||Number.isFinite(previous)&&(high?value<=previous:value>=previous)) return false;
  store(key,value);return true;
}
export function fixed(callback,h=1/120){let remainder=0;return dt=>{remainder+=Math.min(.075,Math.max(0,dt));while(remainder>=h){callback(h);remainder-=h;}};}
export const keyboards=[['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftRight','Enter','Slash','Period','Comma'],['KeyA','KeyD','KeyW','KeyS','ShiftLeft','Space','KeyQ','KeyZ','KeyX'],['KeyJ','KeyL','KeyI','KeyK','KeyU','KeyO','KeyP','KeyN','KeyM'],['KeyF','KeyH','KeyT','KeyG','KeyR','KeyY','KeyV','KeyB','KeyC']];
const names=['links','rechts','gas','bremse','aktion','sprung','extra','item','zurueck'];
export function controls({motion,automaticGas=false,joystick=false, sensitivity=1}={}){
  const keys=new Set(), held=new Map(), sticks=new Map(), listeners=new AbortController();
  function key(event,down){
    if(event.target instanceof HTMLElement&&['INPUT','SELECT','TEXTAREA'].includes(event.target.tagName))return;
    if(!keyboards.some(map=>map.includes(event.code)))return;
    if(down) keys.add(event.code);else keys.delete(event.code);
    if(!['BUTTON','A','SUMMARY'].includes(event.target?.tagName)||event.code.startsWith('Arrow'))event.preventDefault();
  }
  const options={signal:listeners.signal};
  addEventListener('keydown',e=>key(e,true),options);addEventListener('keyup',e=>key(e,false),options);
  const reset=()=>{motion?.reset();keys.clear();for(const b of held.values())delete b.dataset.held;held.clear();for(const stick of sticks.values())stick.reset();};
  addEventListener('blur',reset,options);
  const padDown=(button,value)=>Math.max(button?.pressed?1:0,button?.value||0,value||0);
  let tilt=0;
  return {
    step(dt){tilt=motion?.steer(dt)||0;},
    values(player){
      const touch=action=>[...held.values()].some(b=>+b.dataset.player===player&&b.dataset.command===action)?1:0;
      const digital=index=>Math.max(touch(names[index]),Number(keys.has(keyboards[player][index])));
      const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean);
      const pad=pads[player], axis=pad?.axes[0]||0, vertical=pad?.axes[1]||0;
      const analog=(v)=>Math.abs(v)>.15?v:0;
      const steer=clamp(digital(1)-digital(0)+analog(axis)+padDown(pad?.buttons[15])-padDown(pad?.buttons[14]),-1,1);
      const brake=Math.max(digital(3),padDown(pad?.buttons[6]),padDown(pad?.buttons[13]),Math.max(0,analog(vertical)));
      const auto=player===0&&automaticGas&&brake<.08?1:0;
      const stick=sticks.get(player);
      return {steer:clamp((stick?.active?stick.value:steer||(player===0?tilt:0))*sensitivity,-1,1),
        gas:Math.max(auto,digital(2),padDown(pad?.buttons[7]),padDown(pad?.buttons[12]),Math.max(0,-analog(vertical))),brake,
        action:Math.max(digital(4),padDown(pad?.buttons[2])),jump:Math.max(digital(5),padDown(pad?.buttons[0])),extra:Math.max(digital(6),padDown(pad?.buttons[1])),
        item:Math.max(digital(7),padDown(pad?.buttons[5])),backItem:Math.max(digital(8),padDown(pad?.buttons[4]))};
    },reset,
    buttons(tile,player,layout){
      const row=document.createElement('div');row.className='touch';
      for(const group of layout){
        const box=document.createElement('div');
        if(joystick&&group.some(([command])=>command==='links')){
          const previous=sticks.get(player);previous?.reset();
          const pad=document.createElement('div'),knob=document.createElement('span');
          pad.className='kart-stick';pad.setAttribute('role','slider');pad.setAttribute('aria-label',`Lenkung, Person ${player+1}`);pad.setAttribute('aria-valuemin','-100');pad.setAttribute('aria-valuemax','100');pad.setAttribute('aria-valuenow','0');pad.tabIndex=0;pad.append(knob);
          const stick={active:false,value:0,pointer:null,origin:null,reset(){this.active=false;this.value=0;this.pointer=null;this.origin=null;knob.style.transform='translate(0,0)';pad.setAttribute('aria-valuenow','0');}};
          function set(v){stick.value=clamp(v,-1,1);knob.style.transform=`translateX(${stick.value*29}%)`;pad.setAttribute('aria-valuenow',String(Math.round(stick.value*100)));}
          function move(e){const r=pad.getBoundingClientRect();const raw=clamp((e.clientX-stick.origin)/(r.width*.36),-1,1);set(Math.sign(raw)*Math.pow(Math.max(0,(Math.abs(raw)-.06)/.94),1.25));}
          pad.onpointerdown=e=>{if(stick.active)return;stick.active=true;stick.pointer=e.pointerId;stick.origin=e.clientX;if(e.isTrusted)pad.setPointerCapture(e.pointerId);move(e);e.preventDefault();};
          pad.onpointermove=e=>{if(stick.pointer===e.pointerId)move(e);};
          const release=e=>{if(stick.pointer===e.pointerId)stick.reset();};
          pad.onpointerup=release;pad.onpointercancel=release;pad.onlostpointercapture=release;
          pad.onkeydown=e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();stick.active=true;set(e.key==='Home'?-1:e.key==='End'?1:stick.value+(e.key==='ArrowLeft'?-.2:.2));}};
          pad.onkeyup=()=>stick.reset();pad.onblur=()=>stick.reset();
          sticks.set(player,stick);box.append(pad);
        }
        for(const [command,label,text] of group){
          if(joystick&&['links','rechts'].includes(command))continue;
          const button=document.createElement('button');button.type='button';button.textContent=text;button.title=label;
          button.setAttribute('aria-label',`${label}, Person ${player+1}`);button.dataset.player=player;button.dataset.command=command;
          const release=e=>{held.delete(e.pointerId);if (![...held.values()].includes(button))delete button.dataset.held;};
          button.onpointerdown=e=>{if(e.isTrusted)button.setPointerCapture(e.pointerId);held.set(e.pointerId,button);button.dataset.held='';e.preventDefault();};
          button.onpointerup=release;button.onpointercancel=release;button.onlostpointercapture=release;box.append(button);
        }row.append(box);
      }row.dataset.player=player;tile.append(row);
    },close(){reset();motion?.close();listeners.abort();}
  };
}
export function hud(field,count){
  const layers=document.createElement('div');layers.className='layers';layers.dataset.players=count;
  layers.style.gridTemplateColumns=`repeat(${count>2?2:1},1fr)`;
  layers.style.gridTemplateRows=`repeat(${count>1?2:1},1fr)`;
  const tiles=Array.from({length:count},()=>{
    const tile=document.createElement('div'), scores=document.createElement('div'), banner=document.createElement('div');
    tile.className='tile';scores.className='hud';banner.className='banner';
    const bits=Array.from({length:3},()=>scores.appendChild(document.createElement('span')));
    tile.append(scores,banner);layers.append(tile);
    return {element:tile,show(values,message=''){bits.forEach((bit,i)=>{const text=values[i]||'';if(bit.textContent!==text)bit.textContent=text;bit.hidden=!text;});if(banner.textContent!==message)banner.textContent=message;}};
  });field.append(layers);return tiles;
}
