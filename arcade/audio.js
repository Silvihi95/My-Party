import {clamp} from './core.js';
const melodies=[[0,7,9,12,9,7,4,2],[0,2,7,4,9,7,2,4],[0,7,12,3,7,10,5,7],[0,4,7,11,9,7,4,2]];
const calls={
  mario:[['triangle',618,820,.13],['sine',806,449,.22]],
  luigi:[['sine',481,630,.19],['triangle',628,354,.27]],
  motte:[['triangle',283,143,.12],['triangle',321,169,.11]],
  knusper:[['sine',1100,1550,.075],['sine',1380,980,.09],['sine',1060,1470,.08]],
  pio:[['triangle',372,541,.12],['sine',492,314,.19]],
  dotty:[['square',440,277,.105],['triangle',404,251,.135]],
  flitz:[['sine',810,1220,.095],['triangle',1015,893,.12]],
  tilda:[['sine',211,169,.27]],
  rost:[['triangle',612,427,.12],['triangle',670,425,.10],['sine',553,360,.17]],
  bruno:[['triangle',144,88,.31]],
  pixel:[['triangle',473,396,.092],['triangle',467,357,.093],['sine',450,417,.15]]
};

export function sound(volume,style=0){
  let context, master, engine, engineGain, timer, tick=0, voiceBus, speaking, voiceJob,lastAnimal=-Infinity;
  let surface='', snowNoise, scrape, wind;
  const voiceCache=new Map();
  if(!volume)return {fx(){},animal(){},speed(){},pause(){},speak(){},stopSpeaking(){},close(){}};
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    context=new Audio();void context.resume().catch(()=>{});
    master=context.createGain();master.gain.value=volume*.42;master.connect(context.destination);
    voiceBus=context.createGain();voiceBus.gain.value=volume*.86;voiceBus.connect(context.destination);
    engine=context.createOscillator();engine.type='triangle';engine.frequency.value=38;
    engineGain=context.createGain();engineGain.gain.value=0;engine.connect(engineGain).connect(master);engine.start();
  }catch{return {fx(){},animal(){},speed(){},pause(){},speak(){},stopSpeaking(){},close(){}};}
  function note(frequency,start,length,loudness,type='sine',end=frequency){
    const o=context.createOscillator(),gain=context.createGain();o.type=type;
    o.frequency.setValueAtTime(frequency,start);o.frequency.exponentialRampToValueAtTime(end,start+length);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(loudness,start+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,start+length);o.connect(gain).connect(master);o.start(start);o.stop(start+length+.015);
  }
  const music=()=>{
    if(context.state!=='running')return;
    const now=context.currentTime, step=melodies[style%melodies.length][tick%8], root=style===1?146.83:130.81;
    note(root*2**(step/12),now,.28,surface==='snow'?.048:.085,'triangle');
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

  function snowSurface(value){
    if(surface===value||context.state==='closed')return;
    surface=value;
    if(value!=='snow'){
      if(snowNoise){snowNoise.stop();snowNoise.disconnect();scrape.gain.disconnect();wind.gain.disconnect();snowNoise=null;}
      return;
    }
    const buffer=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
    const samples=buffer.getChannelData(0);
    let smooth=0;
    for(let i=0;i<samples.length;i++){
      const sample=Math.random()*2-1;
      smooth=smooth*.89+sample*.11;samples[i]=sample*.43+smooth*.57;
    }
    snowNoise=context.createBufferSource();snowNoise.buffer=buffer;snowNoise.loop=true;
    const channel=(type,frequency)=>{
      const filter=context.createBiquadFilter(),gain=context.createGain();
      filter.type=type;filter.frequency.value=frequency;gain.gain.value=0;
      snowNoise.connect(filter).connect(gain).connect(master);
      return {filter,gain};
    };
    scrape=channel('bandpass',1180);wind=channel('lowpass',333);
    engineGain.gain.setTargetAtTime(0,context.currentTime,.14);snowNoise.start();
  }
  function snow(speed,carve,air,weather){
    if(!snowNoise||context.state==='closed')return;
    const now=context.currentTime, pace=clamp(speed,0,1.3);
    scrape.filter.frequency.setTargetAtTime(910+pace*570+carve*1200,now,.12);
    scrape.gain.gain.setTargetAtTime(air?0:pace*(.20+carve*.43),now,.09);
    wind.filter.frequency.setTargetAtTime(290+pace*350,now,.19);
    wind.gain.gain.setTargetAtTime(.17+pace*.55+weather*.24,now,.22);
  }
  return {speak,stopSpeaking,surface:snowSurface,snow,
    animal(id){
      const call=calls[id],now=context.currentTime;
      if(!call||context.state!=='running'||now-lastAnimal<3.6)return;
      lastAnimal=now;
      let start=now;
      for(const [type,from,to,length] of call){
        note(from,start,length,type==='square'?.077:.15,type,to);
        if(type==='triangle')note(from*1.95,start+.007,length*.74,.043,'sine',to*1.8);
        start+=length*.92;
      }
    },
    speed(ratio){if(context.state==='closed')return; const now=context.currentTime;
      if(surface==='snow'){if(!ratio)snow(0,0,false,0);return;}
      engine.frequency.setTargetAtTime(35+clamp(ratio,0,1.3)*100,now,.1);engineGain.gain.setTargetAtTime(Math.min(.105,ratio*.12),now,.15);},
    fx(id){
      if(context.state==='closed')return;
      const now=context.currentTime;
      if(id==='snow-count'){note(383,now,.12,.17,'sine');return;}
      if(id==='snow-jump'){note(127,now,.24,.14,'sine',215);return;}
      if(id==='snow-land'){note(88,now,.13,.16,'triangle',49);return;}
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
    close(){clearInterval(timer);stopSpeaking();snowSurface('');if(context.state!=='closed')void context.close().catch(()=>{});}
  };
}
