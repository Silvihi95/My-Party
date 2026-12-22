import {arcadeGames} from './catalog.js';
import {controls,saved,store} from './core.js';
import {sound} from './audio.js';
import {commentaryDeck,commentator} from './commentary.js';
import {motionSettings,motionSteering} from './motion.js';
const loaders={kart:()=>import('./kart.js'),ski:()=>import('./ski.js'),snowboard:()=>import('./snowboard.js'),
  adventure:()=>import('./adventure-race.js'),winterrace:()=>import('./winter-race.js'),minigolf:()=>import('./minigolf.js'),bowling:()=>import('./bowling.js'),airhockey:()=>import('./airhockey.js')};
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search).get('game');
const id=Object.hasOwn(arcadeGames,query)?query:'kart';
const game=arcadeGames[id],deck=commentaryDeck(id);
document.title=game.title+' · My-Party';
document.documentElement.style.setProperty('--accent',game.accent);
$('art').style.setProperty('--art',`url('../assets/arcade/${game.image||id+'.webp'}')`);
$('title').textContent=game.title;$('category').textContent=game.kind;$('tagline').textContent=game.tag;
const status=text=>$('status').textContent=text;
const settings=$('setup'), field=$('field'), options={};
let module,live,input,audio,comment,motion,showcase,paused=false,raf,last,afterResult,contextPause=false;
const racing=['kart','ski','snowboard','winterrace','adventure'].includes(id);
const manualWinter=['ski','snowboard','winterrace'].includes(id);
if(racing)document.body.classList.add('racing');
if(racing)document.body.classList.add('kart-refresh');
const preferences=saved(id+'.settings',{});
if(manualWinter&&preferences.controlsVersion!==2)delete preferences.autoGas;
const saveSettings=config=>store(id+'.settings',manualWinter?{...config,controlsVersion:2}:config);
function addSetting({name,label,values,initial,when}){
  const container=document.createElement('label'), select=document.createElement('select');container.className='setting';
  container.append(document.createTextNode(label),select);select.name=name;select.id='option-'+name;
  for(const [value,text] of values){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}
  const preferred=values.some(([value])=>String(value)===preferences[name])?preferences[name]:initial;
  if(preferred!=null)select.value=preferred;
  settings.append(container);options[name]={container,select,when};
}
const values=()=>Object.fromEntries(Object.entries(options).map(([name,value])=>[name,value.select.value]));
function refresh(){const config=values();for(const option of Object.values(options))option.container.hidden=Boolean(option.when&&!option.when(config));}
settings.addEventListener('change',()=>{refresh();showcase?.update();});settings.addEventListener('submit',e=>e.preventDefault());
function loop(stamp){if(!live)return;const dt=Math.max(0,Math.min(.075,(stamp-last)/1000));last=stamp;if(!paused){input.step(dt);live.frame(dt);if(!paused)comment.tick(dt);}raf=requestAnimationFrame(loop);}
function toggle(value){
  if(!live||$('results').open)return;
  paused=value;$('pause').textContent=value?'Fortsetzen':'Pause';$('pause').setAttribute('aria-pressed',String(value));
  input.reset();if(value)comment.pause();audio.pause(value);live.pause?.(value);
  if(!value&&module.setupMenu)field.querySelector('canvas')?.focus({preventScroll:true});
}
function close(){cancelAnimationFrame(raf);live?.dispose();live=null;input?.close();comment?.close();audio?.close();field.replaceChildren();$('actions').replaceChildren();}
function menu(){if($('results').open)$('results').close();close();$('game').hidden=true;$('menu').hidden=false;showcase?.open();$('start').focus();}
function end(title,rows,{label='Ergebnis',next,button='Nächste Runde',won=true,player,outcome}={}){
  if($('results').open)return;
  paused=true;input.reset();audio.speed(0);comment.finish(won,player,outcome);audio.fx('finish');
  $('result-title').textContent=title;$('result-label').textContent=label;$('rank').replaceChildren();
  for(const row of rows){const li=document.createElement('li');li.textContent=row;$('rank').append(li);}
  $('next').textContent=next?button:'Noch einmal';afterResult=next?()=>{paused=false;comment.round();next();comment.attach();}:start;$('results').showModal();
}
function start(){
  close();showcase?.close();$('prompt').textContent='';status('');
  const config=values();saveSettings(config);
  try{
    $('menu').hidden=true;$('game').hidden=false;$('event-title').textContent=game.title;
    motion=null;
    $('motion-action').hidden=true;$('motion-status').hidden=true;
    $('game').dataset.autoGas=String(racing&&config.autoGas==='1');
    $('game').dataset.tilt='off';
    if(config.steering==='tilt'){
      motion=motionSteering({sensitivity:+config.sensitivity,deadzone:+config.deadzone,announce:showMotion});
      void motion.enable();
    }
    input=controls({motion,automaticGas:racing&&config.autoGas==='1',joystick:racing&&config.touchStyle!=='arrows',sensitivity:racing?Number(config.touchSensitivity||1):1});audio=sound(Number(config.volume),module.music);
    comment=commentator(id,field,$('result-comment'),audio,config.speech==='1',deck);paused=false;contextPause=false;
    voiceButton(config.speech==='1');
    $('pause').textContent='Pause';$('pause').setAttribute('aria-pressed','false');
    live=module.create({config,field,comment,actions:$('actions'),input,audio,end,
      heading:text=>$('event-title').textContent=text,prompt:text=>{if($('prompt').textContent!==text)$('prompt').textContent=text;},
      interrupted:()=>{contextPause=true;toggle(true);$('prompt').textContent='Die Grafikverbindung wurde unterbrochen. Bitte das Spiel neu starten.';}});
    if(module.setupMenu)field.querySelector('canvas')?.focus({preventScroll:true});
    comment.attach();last=performance.now();raf=requestAnimationFrame(loop);
  }catch(error){menu();status(error?.message||'Das Spiel konnte nicht gestartet werden.');}
}
const motionMessage={
  permission:'Sensorfreigabe abfragen. Die Tasten sind bereits benutzbar.',
  waiting:'Warte auf einen Neigungswert. Halte das Gerät in der Spielposition.',
  denied:'Sensorzugriff abgelehnt. Lenke per Touch oder Gamepad.',
  unsupported:'Bewegungssensoren fehlen. Lenke per Touch oder Gamepad.',
  missing:'Keine Sensordaten. Lenke per Touch oder Gamepad.'
};
function showMotion(state){
  $('game').dataset.tilt=state;
  $('motion-status').hidden=state==='ready';
  $('motion-status').textContent=motionMessage[state]||'';
  const action=$('motion-action');
  action.hidden=state==='permission'||state==='waiting'||state==='unsupported';
  action.textContent=state==='ready'?'Kalibrieren':'Sensor erneut prüfen';
  action.setAttribute('aria-label',state==='ready'?'Neigungslenkung kalibrieren':'Bewegungssensor erneut prüfen');
}
$('motion-action').onclick=()=>{
  if(motion?.center()){
    $('motion-action').textContent='Zentriert';
    const action=$('motion-action');
    setTimeout(()=>{if($('game').dataset.tilt==='ready')action.textContent='Kalibrieren';},1000);
  }else void motion?.enable();
};
function voiceButton(on){
  $('voice').setAttribute('aria-pressed',String(on));
  $('voice').textContent=on?'Stimmen an':'Stimmen aus';
}
$('voice').onclick=()=>{
  const enabled=$('voice').getAttribute('aria-pressed')!=='true';
  voiceButton(enabled);options.speech.select.value=enabled?'1':'0';saveSettings(values());comment.voice(enabled);
};
$('start').onclick=start;$('back').onclick=menu;$('pause').onclick=()=>{if(!contextPause)toggle(!paused);};
$('end').onclick=menu;$('next').onclick=()=>{$('results').close();afterResult();};
$('results').addEventListener('cancel',e=>{e.preventDefault();menu();});
addEventListener('visibilitychange',()=>{if(document.hidden&&live)toggle(true);});
addEventListener('pagehide',event=>{if(!event.persisted){close();showcase?.close();}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
try{
  module=await loaders[id]();
  for(const option of [...module.settings,...(racing?motionSettings:[]),
    ...(racing?[ {name:'autoGas',label:'Beschleunigung',values:[['0','Manuell'],['1','Automatisch · Person 1']],initial:!manualWinter&&matchMedia('(pointer:coarse)').matches?'1':'0'}]:[]),
    ...(racing?[{name:'touchSensitivity',label:'Lenkgefühl',values:[['0.72','Sanft'],['1','Normal'],['1.25','Direkt']],initial:'1'}]:[]),
    ...(racing&&id!=='kart'?[{name:'touchStyle',label:'Touch-Lenkung',values:[['stick','Analog-Joystick'],['arrows','Pfeile']]}]:[]),
    {name:'quality',label:'Grafikqualität',values:[['low','Sparsam'],['medium','Ausgewogen'],['high','Hoch']],initial:'medium'},
    {name:'speech',label:'Gesprochene Kommentare',values:[['1','An'],['0','Aus']],initial:'1'},
    {name:'volume',label:'Lautstärke',values:[['0','Aus'],['0.3','Leise'],['0.65','Mittel'],['1','Laut']],initial:'0.3'}])addSetting(option);
  for(const line of module.help){const p=document.createElement('p');p.textContent=line;$('help').append(p);}
  refresh();status('');$('start').disabled=false;
  if(module.setupMenu){
    showcase=module.setupMenu({art:$('art'),menu:$('menu'),form:settings,options,values});
  }else if(module.showcase){
    const selection=options[module.showcase.setting].select;
    showcase=module.showcase.mount($('art'),selection,values);
    showcase.open();
  }
}catch{status('Dieses Spiel konnte nicht geladen werden. Öffne es erneut mit einer Internetverbindung.');}
