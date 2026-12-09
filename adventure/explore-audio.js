const profiles = {
  lab:{low:57, cutoff:390, wash:.07, accent:142, echo:0.23},
  tomb:{low:42, cutoff:240, wash:.055, accent:192, echo:0.48},
  light:{low:36, cutoff:850, wash:.17, accent:86, echo:0.33},
  train:{low:46, cutoff:510, wash:.10, accent:102, echo:0.17},
  library:{low:55, cutoff:680, wash:.045, accent:244, echo:0.39}
};

export function atmosphere(id) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  const profile = profiles[id];
  const context = new Audio();
  const master = context.createGain();
  master.gain.value = .62;
  master.connect(context.destination);

  const buffer = context.createBuffer(1, context.sampleRate * 5, context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i=0;i<channel.length;i++) channel[i] = Math.random() * 2 - 1;
  const air = context.createBufferSource();
  const damp = context.createBiquadFilter();
  const volume = context.createGain();
  air.buffer = buffer;
  air.loop = true;
  damp.type = 'lowpass';
  damp.frequency.value = profile.cutoff;
  volume.gain.value = profile.wash;
  air.connect(damp).connect(volume).connect(master);
  air.start();

  const low = context.createOscillator();
  const rumble = context.createGain();
  low.type = id === 'train' ? 'triangle' : 'sine';
  low.frequency.value = profile.low;
  rumble.gain.value = .026;
  low.connect(rumble).connect(master);
  low.start();

  const tremolo = context.createOscillator();
  const swing = context.createGain();
  tremolo.frequency.value = id === 'train' ? 1.65 : id === 'light' ? .26 : .13;
  swing.gain.value = profile.wash * .27;
  tremolo.connect(swing).connect(volume.gain);
  tremolo.start();
  context.resume().catch(() => {});

  function tone(hz, seconds, gain, delay = 0, shape = 'sine') {
    const clock = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = shape;
    oscillator.frequency.setValueAtTime(hz, clock);
    oscillator.frequency.exponentialRampToValueAtTime(hz * .65, clock + seconds);
    envelope.gain.setValueAtTime(Math.max(.001,gain), clock);
    envelope.gain.exponentialRampToValueAtTime(.0001, clock + seconds);
    oscillator.connect(envelope).connect(master);
    oscillator.start(clock);
    oscillator.stop(clock + seconds);
  }
  return {
    move(zone) {
      damp.frequency.setTargetAtTime(profile.cutoff * (zone === 2 ? 1.45 : zone === 1 ? .74 : 1),context.currentTime,.28);
      tone(profile.accent * .7,.38,.085,0,'triangle');
      tone(profile.accent * .54,.35,.055,.15,'triangle');
    },
    play(cue) {
      if (cue === 'drawer') {
        tone(profile.accent * .73,.22,.115,0,'triangle');
        tone(profile.accent * .45,.28,.075,.09,'triangle');
      } else if (cue === 'page') {
        tone(profile.accent * 2,.15,.035,0,'triangle');
      } else if (cue === 'unlock') {
        tone(profile.accent,.35,.13,0,'triangle');
        tone(profile.accent * 1.5,.65,.065,.09);
        tone(profile.accent * 1.75,profile.echo + .27,.035,.23);
      } else tone(cue === 'blocked' ? 58 : profile.accent * 1.4,.15,.075,0,'triangle');
    },
    close() { context.close().catch(() => {}); }
  };
}
