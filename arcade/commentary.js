import {lines,voiced,voiceFor} from './comment-lines.js';

const urgency={start:4,win:5,loss:5,hit:3,tagged:3,crash:3,fall:3,water:3,limit:3,animalTrick:3,animalLap:2,animalGate:2,gutter:3,score:3,save:3,conceded:3,strike:3,spare:3,hole:3,trick:3,rail:3};

export function commentaryDeck(game,random=Math.random){
  const used=new Map();let recent=[];
  return (event,animal)=>{
    const group=lines[game]?.[event];if(!group?.length)return;
    let played=used.get(event)||new Set();
    let choices=group.map((text,index)=>({text,index})).filter(({text,index})=>!played.has(index)&&!recent.includes(text));
    if(!choices.length){played=new Set();choices=group.map((text,index)=>({text,index})).filter(({text})=>!recent.includes(text));}
    if(!choices.length)choices=group.map((text,index)=>({text,index})).filter(({text})=>text!==recent.at(-1));
    const voicedEntry=played.size===0&&voiced[game].includes(event)&&choices.find(({index})=>index===0);
    const pick=(voicedEntry&&random()<.66?voicedEntry:choices[Math.min(choices.length-1,Math.floor(random()*choices.length))])||{text:group[0],index:0};
    played.add(pick.index);used.set(event,played);recent=[...recent.slice(-8),pick.text];
    if(pick.index===0&&voiced[game].includes(event)){
      return {text:pick.text,speaker:voiceFor(game,event).name,file:`${game}-${event}.mp3`};
    }
    return {text:pick.text.replaceAll('{name}',animal?.name||'Die Tierfigur'),speaker:voiceFor(game,event).name};
  };
}

export function commentator(game,field,outcome,audio,enabled,next=commentaryDeck(game)){
  const note=document.createElement('aside'),name=document.createElement('b'),quote=document.createElement('span');
  note.className='arcade-comment';note.setAttribute('role','status');note.hidden=true;note.append(name,quote);field.append(note);
  const lastEvent=new Map();
  let time=0,nextAt=0,hideAt=0,queued=null;
  const subject=player=>Number.isInteger(player)?` · Person ${player+1}`:'';
  function read(line){
    if(enabled&&line.file)audio.speak(new URL('../assets/arcade-voices/'+line.file,import.meta.url));
  }
  function reset(){
    queued=null;note.hidden=true;outcome.hidden=true;outcome.textContent='';audio.stopSpeaking();
  }
  return {
    attach(){if(note.parentNode!==field)field.append(note);},
    react(event,player,animal){
      if(!lines[game]?.[event]||time-(lastEvent.get(event)??-Infinity)<12)return;
      const power=urgency[event]||1,deadline=time+(power>=3?4.7:2.8);
      if(queued&&queued.deadline>time&&queued.power>=power)return;
      queued={event,player,animal,power,deadline};
    },
    tick(dt){
      time+=dt;
      if(time>=hideAt)note.hidden=true;
      if(!queued)return;
      if(time>queued.deadline){queued=null;return;}
      if(time<nextAt)return;
      const {event,player,animal,power}=queued;queued=null;
      const line=next(event,animal);if(!line)return;
      lastEvent.set(event,time);hideAt=time+(line.file&&enabled?5.55:line.text.length>77?4.5:3.85);nextAt=time+(power>=3?6.2:7.3);
      name.textContent=line.speaker+subject(player);quote.textContent=line.text;note.hidden=false;read(line);
    },
    finish(win,player,event){
      reset();const line=next(event||(win?'win':'loss'));
      if(line){outcome.textContent=`${line.speaker}${subject(player)} · ${line.text}`;outcome.hidden=false;read(line);}
    },
    round(){reset();nextAt=time;},
    pause(){reset();nextAt=time+.4;},
    voice(value){enabled=value;if(!value)audio.stopSpeaking();},
    close(){reset();note.remove();}
  };
}
