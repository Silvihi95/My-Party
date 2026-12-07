export function canvas(parent, interactive = false, change = () => {}) {
  const pad = document.createElement('canvas');
  pad.width = 800; pad.height = 400;
  pad.className = 'draw-pad';
  pad.setAttribute('aria-label', interactive ? 'Zeichenfläche für Stift, Finger oder Maus' : 'Geteilte Zeichnung');
  parent.append(pad);
  const ctx = pad.getContext('2d');
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#13234c';
  let strokes = [], stroke, pointer, count = 0, pending;
  function paint() {
    ctx.clearRect(0, 0, pad.width, pad.height);
    for (const line of strokes) {
      if (!Array.isArray(line)) continue;
      for (let i = 0; i + 2 < line.length; i += 3) {
        const [x,y,weight] = line.slice(i, i + 3);
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(weight)) continue;
        ctx.lineWidth = Math.max(1, Math.min(12, weight));
        ctx.beginPath();
        ctx.moveTo(i ? line[i-3] : x - .1, i ? line[i-2] : y);
        ctx.lineTo(x, y); ctx.stroke();
      }
    }
  }
  function queue() {
    if (pending) return;
    pending = setTimeout(() => { pending = 0; change(JSON.stringify(strokes)); }, 140);
  }
  function add(event) {
    if (count >= 1450) return;
    const rect = pad.getBoundingClientRect();
    const x = Math.round((event.clientX - rect.left) * pad.width / rect.width);
    const y = Math.round((event.clientY - rect.top) * pad.height / rect.height);
    const weight = event.pointerType === 'pen' ? Math.round(2 + event.pressure * 9) : 5;
    stroke.push(x, y, weight);
    count++;
    paint(); queue();
  }
  if (interactive) {
    pad.onpointerdown = event => {
      if (pointer !== undefined || event.button !== 0 || count >= 1450) return;
      pointer = event.pointerId;
      pad.setPointerCapture(pointer);
      stroke = [];
      strokes.push(stroke); add(event);
    };
    pad.onpointermove = event => { if (pointer === event.pointerId) add(event); };
    pad.onpointerup = pad.onpointercancel = event => { if (pointer === event.pointerId) pointer = undefined; };
  }
  return {
    show(value) {
      try {
        const incoming = JSON.parse(value || '[]');
        if (Array.isArray(incoming)) { strokes = incoming; count = strokes.reduce((n, line) => n + (line.length / 3), 0); paint(); }
      } catch { /* Alte oder ungültige Zeichenwerte werden ignoriert. */ }
    },
    clear() { strokes = []; count = 0; stroke = undefined; pointer = undefined; paint(); queue(); },
    close() { clearTimeout(pending); }
  };
}
