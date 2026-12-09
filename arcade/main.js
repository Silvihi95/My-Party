import {arcadeGames} from './catalog.js';
import {controls,saved,store} from './core.js';
import {sound} from './audio.js';
const loaders={kart:()=>import('./kart.js'),ski:()=>import('./ski.js'),snowboard:()=>import('./snowboard.js'),
  minigolf:()=>import('./minigolf.js'),bowling:()=>import('./bowling.js'),airhockey:()=>import('./airhockey.js')};
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search).get('game');
const id=Object.hasOwn(arcadeGames,query)?query:'kart';
const game=arcadeGames[id];
document.title=game.title+' · My-Party';
document.documentElement.style.setProperty('--accent',game.accent);
$('art').style.setProperty('--art',`url('../assets/arcade/${id}.webp')`);
$('title').textContent=game.title;$('category').textContent=game.kind;$('tagline').textContent=game.tag;
const status=text=>$('status').textContent=text;
const settings=$('setup'), field=$('field'), options={};
let module,live,input,audio,paused=false,raf,last,afterResult,contextPause=false;
const preferences=saved(id+'.settings',{});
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
settings.addEventListener('change',refresh);settings.addEventListener('submit',e=>e.preventDefault());
function loop(stamp){if(!live)return;const dt=Math.max(0,Math.min(.075,(stamp-last)/1000));last=stamp;if(!paused)live.frame(dt);raf=requestAnimationFrame(loop);}
function toggle(value){
  if(!live||$('results').open)return;
  paused=value;$('pause').textContent=value?'Fortsetzen':'Pause';$('pause').setAttribute('aria-pressed',String(value));
  input.reset();audio.pause(value);live.pause?.(value);
}
function close(){cancelAnimationFrame(raf);live?.dispose();live=null;input?.close();audio?.close();field.replaceChildren();$('actions').replaceChildren();}
function menu(){if($('results').open)$('results').close();close();$('game').hidden=true;$('menu').hidden=false;$('start').focus();}
function end(title,rows,{label='Ergebnis',next,button='Nächste Runde'}={}){
  if($('results').open)return;
  paused=true;input.reset();audio.speed(0);audio.fx('finish');
  $('result-title').textContent=title;$('result-label').textContent=label;$('rank').replaceChildren();
  for(const row of rows){const li=document.createElement('li');li.textContent=row;$('rank').append(li);}
  $('next').textContent=next?button:'Noch einmal';afterResult=next?()=>{paused=false;next();}:start;$('results').showModal();
}
function start(){
  close();$('prompt').textContent='';status('');
  const config=values();store(id+'.settings',config);
  try{
    $('menu').hidden=true;$('game').hidden=false;$('event-title').textContent=game.title;
    input=controls();audio=sound(Number(config.volume),module.music);paused=false;contextPause=false;
    $('pause').textContent='Pause';$('pause').setAttribute('aria-pressed','false');
    live=module.create({config,field,actions:$('actions'),input,audio,end,
      heading:text=>$('event-title').textContent=text,prompt:text=>{if($('prompt').textContent!==text)$('prompt').textContent=text;},
      interrupted:()=>{contextPause=true;toggle(true);$('prompt').textContent='Die Grafikverbindung wurde unterbrochen. Bitte das Spiel neu starten.';}});
    last=performance.now();raf=requestAnimationFrame(loop);
  }catch(error){menu();status(error?.message||'Das Spiel konnte nicht gestartet werden.');}
}
$('start').onclick=start;$('back').onclick=menu;$('pause').onclick=()=>{if(!contextPause)toggle(!paused);};
$('end').onclick=menu;$('next').onclick=()=>{$('results').close();afterResult();};
$('results').addEventListener('cancel',e=>{e.preventDefault();menu();});
addEventListener('visibilitychange',()=>{if(document.hidden&&live)toggle(true);});
addEventListener('pagehide',event=>{if(!event.persisted)close();});
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{});
try{
  module=await loaders[id]();
  for(const option of [...module.settings,
    {name:'quality',label:'Grafikqualität',values:[['low','Sparsam'],['medium','Ausgewogen'],['high','Hoch']],initial:'medium'},
    {name:'volume',label:'Lautstärke',values:[['0','Aus'],['0.3','Leise'],['0.65','Mittel'],['1','Laut']],initial:'0.3'}])addSetting(option);
  for(const line of module.help){const p=document.createElement('p');p.textContent=line;$('help').append(p);}
  refresh();status('');$('start').disabled=false;
}catch{status('Dieses Spiel konnte nicht geladen werden. Öffne es erneut mit einer Internetverbindung.');}
