(function () {
  const storage = {
    read(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    write(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
  };
  const id = () => globalThis.crypto?.randomUUID?.() ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
  const clean = value => String(value ?? '').normalize('NFKC').trim().toLocaleLowerCase('de-DE')
    .replace(/ß/g, 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function shuffle(values) {
    const copy = [...values];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function fresh(key, values, identify = value => JSON.stringify(value)) {
    const seen = new Map(storage.read('partySeen/' + key, []).map((value,index)=>[value,index]));
    return shuffle(values).sort((a, b) => (seen.get(identify(a)) ?? -1) - (seen.get(identify(b)) ?? -1));
  }
  function mark(key, value) {
    const old = storage.read('partySeen/' + key, []).filter(entry => entry !== value);
    storage.write('partySeen/' + key, [...old, value].slice(-950));
  }
  function record(key, value) {
    const storageKey = 'partyLog/' + key;
    if (localStorage.getItem(storageKey) !== null) return false;
    storage.write(storageKey, {...value, key, time: value.time || new Date().toISOString()});
    return true;
  }
  function log() {
    const items = Object.keys(localStorage).filter(key => key.startsWith('partyLog/'))
      .map(key => storage.read(key, null)).filter(Boolean);
    const legacy = [
      ...storage.read('partyResults', []).map(item => ({...item, game: item.id})),
      ...storage.read('partyStats', [])
    ];
    const legacyKeys = new Set();
    for (const [index, item] of legacy.entries()) {
      if (!item.game || !Array.isArray(item.scores)) continue;
      const signature = JSON.stringify([item.game, item.date, item.scores]);
      if (legacyKeys.has(signature)) continue;
      legacyKeys.add(signature);
      items.push({...item, key: 'alt-' + index, time: item.date, names: ['Team 1', 'Team 2'], kind: 'team'});
    }
    return items.sort((a, b) => String(b.time).localeCompare(String(a.time)));
  }
  function reset() {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('partyLog/') || ['partyStats', 'partyResults'].includes(key)) localStorage.removeItem(key);
    }
    storage.write('partyStatsReset', Date.now());
  }
  window.PartyCore = {storage, id, clean, shuffle, fresh, mark, record, log, reset};

  const tones = {win: [523, 659, 784, 1047], right: [659, 880], wrong: [300, 220], tick: [740], end: [440, 220]};
  let audio;
  function volume() { return storage.read('partyVolume', localStorage.getItem('partySound') === 'on' ? 45 : 0); }
  function sound(type) {
    const level = Number(volume()) / 100;
    if (!level) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      tones[type].forEach((hz, index) => {
        const osc = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + index * 0.12;
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.19 * level, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.17);
        osc.connect(gain); gain.connect(audio.destination);
        osc.start(start); osc.stop(start + 0.18);
      });
    } catch { /* Audio ist optional. */ }
  }
  document.addEventListener('pointerdown', () => {
    if (!volume()) return;
    try {
      audio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch { /* Audiowiedergabe ist in diesem Browser nicht verfügbar. */ }
  }, {passive: true});
  function celebrate() {
    sound('win');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) return;
    const colors = ['#ffde59', '#65e4cc', '#f4b1d5'];
    for (let i = 0; i < 36; i++) {
      const piece = document.createElement('span');
      piece.textContent = '✦';
      piece.setAttribute('aria-hidden', 'true');
      piece.style.cssText = 'position:fixed;pointer-events:none;z-index:9999;top:-20px;font-size:20px';
      piece.style.left = Math.random() * 98 + 'vw';
      piece.style.color = colors[i % colors.length];
      document.body.append(piece);
      piece.animate([{transform:'translateY(0)'}, {transform:'translateY(105vh) rotate(540deg)'}],
        {duration:1200 + Math.random() * 1100}).onfinish = () => piece.remove();
    }
  }
  window.PartyFX = {sound, celebrate, volume};
})();
