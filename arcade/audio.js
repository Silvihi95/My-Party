import {clamp} from './core.js';
const melodies=[[0,7,9,12,9,7,4,2],[0,2,7,4,9,7,2,4],[0,7,12,3,7,10,5,7],[0,4,7,11,9,7,4,2]];
export function sound(volume,style=0){
  let context, master, engine, engineGain, timer, tick=0, voiceBus, speaking, voiceJob;
  const voiceCache=new Map();
  if(!volume)return {fx(){},speed(){},pause(){},speak(){},stopSpeaking(){},close(){}};
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    context=new Audio();void context.resume().catch(()=>{});
    master=context.createGain();master.gain.value=volume*.42;master.connect(context.destination);
    voiceBus=context.createGain();voiceBus.gain.value=volume*.86;voiceBus.connect(context.destination);
    engine=context.createOscillator();engine.type='triangle';engine.frequency.value=38;
    engineGain=context.createGain();engineGain.gain.value=0;engine.connect(engineGain).connect(master);engine.start();
  }catch{return {fx(){},speed(){},pause(){},speak(){},stopSpeaking(){},close(){}};}
  function note(frequency,start,length,loudness,type='sine',end=frequency){
    const o=context.createOscillator(),gain=context.createGain();o.type=type;
    o.frequency.setValueAtTime(frequency,start);o.frequency.exponentialRampToValueAtTime(end,start+length);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(loudness,start+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);o.connect(gain).connect(master);o.start(start);o.stop(start+length+.015);
  }
  const music=()=>{
    if(context.state!=='running')return;
    const now=context.currentTime, step=melodies[style%melodies.length][tick%8], root=style===1?146.83:130.81;
    note(root*2**(step/12),now,.28,.085,'triangle');
    if(tick%2===0)note(root/2*2**((tick%8<4?0:5)/12),now,.37,.09);
    if(tick%4===0)note(61,now,.14,.12,'sine',37);
    tick++;
  };
  timer=setInterval(music,style===1?265:220);
  function stopSpeaking(){
    voiceJob?.abort();voiceJob=null;
    if(speaking){const old=speaking;speaking=null;old.onended=null;try{old.stop();}catch{}old.disconnect();}
    if(context.state!=='closed')master.gain.setTargetAtTime(volume*.42,context.currentTime,.11);
  }
  async function speak(url){
    if(context.state==='closed'||speaking||voiceJob)return;
    const sourceKey=String(url),job=new AbortController();voiceJob=job;
    try{
      let clip=voiceCache.get(sourceKey);
      if(!clip){
        const response=await fetch(url,{signal:job.signal});if(!response.ok)return;
        clip=await context.decodeAudioData(await response.arrayBuffer());
        if(job.signal.aborted)return;
        if(voiceCache.size>=8)voiceCache.delete(voiceCache.keys().next().value);
        voiceCache.set(sourceKey,clip);
      }
      if(job.signal.aborted||context.state!=='running')return;
      const sample=context.createBufferSource();sample.buffer=clip;sample.connect(voiceBus);speaking=sample;
      master.gain.setTargetAtTime(volume*.185,context.currentTime,.07);
      sample.onended=()=>{if(speaking===sample)stopSpeaking();};sample.start();
    }catch{/* The same line stays visible when audio is unavailable. */}
    finally{if(voiceJob===job)voiceJob=null;}
  }

  return {speak,stopSpeaking,
    speed(ratio){if(context.state==='closed')return; const now=context.currentTime;engine.frequency.setTargetAtTime(35+clamp(ratio,0,1.3)*100,now,.1);engineGain.gain.setTargetAtTime(Math.min(.105,ratio*.12),now,.15);},
    fx(id){
      if(context.state==='closed')return;
      const now=context.currentTime;
      if(id==='throw'){note(255,now,.24,.18,'triangle',74);return;}
      if(id==='itemhit'){note(209,now,.11,.24,'triangle',80);note(518,now+.03,.17,.13,'sine',775);return;}
      if(id==='shield'){note(88,now,.26,.23,'sine',367);note(610,now+.08,.20,.14,'triangle',915);return;}
      if(id==='trap'){note(149,now,.16,.17,'triangle',50);return;}
      if(id==='finish'){[330,415,494,660].forEach((f,i)=>note(f,now+i*.10,.27,.25,'triangle'));return;}
      if(id==='point'||id==='pickup'){note(480,now,.20,.25,'sine',840);return;}
      if(id==='boost'||id==='shot'){note(152,now,.21,.23,'triangle',id==='boost'?480:80);return;}
      if(id==='start'){note(640,now,.22,.21,'triangle');return;}
      note(id==='pin'?160:118,now,.11,.21,'triangle',50);
    },pause(on){if(context.state==='closed')return;void (on?context.suspend():context.resume()).catch(()=>{});},
    close(){clearInterval(timer);stopSpeaking();if(context.state!=='closed')void context.close().catch(()=>{});}
  };
}
