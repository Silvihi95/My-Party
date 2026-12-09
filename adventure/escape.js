import {escapes} from './catalog.js';
import {rooms} from './rooms.js';
import {initialState, parseState, inventory, validates, progress, switchPanel} from './escape-state.js';

const byId = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const id = query.get('room');
const entry = escapes.find(room => room[0] === id);
const room = entry && rooms[id];
const {storage} = PartyCore;
const {sound, celebrate} = PartyFX;
const localKey = 'partyEscape/v1/' + id;
const picture = zone => '../assets/adventure/' + id + (zone ? '-inner' : '') + '.jpg';
let state, session, mode, notifiedWin = false, composer = [], busy = false, assist = false;
let tracks, interval;
const status = message => { byId('status').textContent = message; };
const make = (tag, text, parent) => {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
};
function button(text, fn, parent, style = '') {
  const node = make('button', text, parent);
  node.type = 'button';
  node.className = style;
  node.onclick = fn;
  return node;
}

function showDialog(title, body) {
  const dialog = byId('dialog');
  dialog.replaceChildren();
  make('h2', title, dialog);
  body(dialog);
  button('Schließen', () => dialog.close(), dialog);
  if (!dialog.open) dialog.showModal();
}
function updateClock() {
  if (!state || byId('clock').hidden) return;
  const seconds = Math.max(0, Math.floor(((state.finished || Date.now()) - state.started) / 1000));
  byId('clock').value = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
function receive(next) {
  if (state?.step !== next.step) { composer = []; assist = false; }
  state = next;
  byId('setup').hidden = true;
  byId('play').hidden = false;
  updateClock();
  render();
}
async function change(update) {
  if (session) return session.change(state, update);
  const next = update(state);
  storage.write(localKey, next);
  receive(next);
  return true;
}
function inspect(index) {
  const clue = room.steps[state.step].evidence[index];
  showDialog(clue.title, dialog => {
    make('p', clue.text, dialog);
    if (clue.item) make('p', 'Aufgenommen: ' + clue.item, dialog);
  });
  change(previous => ({...previous, seen: previous.seen | (1 << index)})).catch(() => status('Der Fund konnte nicht gespeichert werden. Öffne den Gegenstand erneut.'));
}
function notes() {
  showDialog('Fundnotizen', dialog => {
    let found = false;
    room.steps.forEach((step, index) => {
      if (index > state.step) return;
      step.evidence.forEach((clue, bit) => {
        if (index === state.step && !(state.seen & (1 << bit))) return;
        make('h3', clue.title, dialog);
        make('p', clue.text, dialog);
        found = true;
      });
    });
    if (!found) make('p', 'Untersuche Gegenstände in der Szene, um hier Notizen zu sammeln.', dialog);
  });
}
async function submit(value, feedback) {
  if (busy) return;
  const before = state;
  busy = true;
  try {
    if (!await validates(id, before, value)) {
      sound('wrong');
      feedback.textContent = 'Der Mechanismus reagiert nicht. Prüfe deine Funde und Eingabe.';
      return;
    }
    if (state.step !== before.step || !await change(current => progress(id, current))) {
      status('Der gemeinsame Raum wurde inzwischen aktualisiert.');
      return;
    }
    if (before.step < room.steps.length - 1) {
      sound('right');
      status('Erhalten: ' + room.steps[before.step].reward);
      byId('world').querySelector('h2')?.focus();
    }
  } catch {
    feedback.textContent = 'Speichern fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.';
  } finally { busy = false; }
}
function tokenPuzzle(step, panel, feedback) {
  const methods = {route: 'Markiere den Weg Feld für Feld.', symbol: 'Stelle die Symbolfolge ein.', sequence: 'Betätige die Schalter in der richtigen Reihenfolge.'};
  make('p', methods[step.type], panel);
  const tray = make('div', '', panel);
  tray.className = 'controls' + (step.type === 'route' ? ' route' : '');
  const display = make('p', '', panel);
  display.setAttribute('aria-live', 'polite');
  const controls = make('div', '', panel);
  controls.className = 'controls';
  const reset = button('Eingabe leeren', () => { composer = []; update(); }, controls, 'outline');
  const send = button('Probieren', () => submit(composer.join(' '), feedback), controls);
  const keys = step.options.map(value => button(value, () => { composer.push(value); update(); }, tray, 'outline'));
  function update() {
    display.textContent = composer.length ? composer.join(' → ') : 'Noch keine Eingabe';
    keys.forEach(key => { key.disabled = composer.length >= step.length; });
    reset.disabled = !composer.length;
    send.disabled = composer.length !== step.length;
  }
  update();
}
function visualPuzzle(step, panel, feedback) {
  const dials = step.type === 'dials';
  const bearings = ['Nord', 'Ost', 'Süd', 'West'];
  const arrows = ['↑', '→', '↓', '←'];
  const board = make('div', '', panel);
  board.className = 'controls ' + (dials ? 'dials' : 'route switch-panel');
  board.setAttribute('aria-label', dials ? 'Drehscheiben' : 'Leuchtfeld');
  make('p', dials ? 'Drehe die vier Scheiben einzeln im Uhrzeigersinn.' :
    'Schalte die Leuchten. Jede Taste beeinflusst ihr eigenes Feld und die unmittelbar benachbarten Felder.', panel);
  if (!composer.length) composer = [...step.initial];
  const cells = step.initial.map((_, index) => button('', () => {
    if (dials) composer[index] = (composer[index] + 1) % bearings.length;
    else composer = switchPanel(composer, index);
    update();
  }, board, 'outline'));
  const actions = make('div', '', panel);
  actions.className = 'controls';
  button('Zurücksetzen', () => { composer = [...step.initial]; update(); }, actions, 'outline');
  button('Ausrichtung prüfen', () => submit(composer.join(''), feedback), actions);
  function update() {
    cells.forEach((cell, index) => {
      const current = composer[index];
      cell.textContent = dials ? arrows[current] : current ? '●' : '○';
      cell.setAttribute('aria-label', dials ? 'Scheibe ' + (index + 1) + ' · ' + bearings[current] :
        'Feld ' + (index + 1) + ' · ' + (current ? 'an' : 'aus'));
      cell.dataset.lit = !dials && Boolean(current);
    });
  }
  update();
}
function combination(panel, held, feedback) {
  make('p', 'Wähle zwei Gegenstände aus dem Inventar, die sich hier kombinieren lassen.', panel);
  const row = make('div', '', panel);
  row.className = 'controls';
  const selectors = Array.from({length: 2}, (_, i) => {
    const label = make('label', 'Gegenstand ' + (i + 1), row);
    const select = make('select', '', label);
    select.replaceChildren(new Option('Auswählen', ''), ...held.map(item => new Option(item, item)));
    select.value = composer[i] || '';
    select.onchange = () => { composer[i] = select.value; };
    return select;
  });
  button('Kombinieren', () => {
    const selected = selectors.map(select => select.value);
    if (!selected.every(Boolean) || new Set(selected).size !== 2) {
      feedback.textContent = 'Wähle zwei verschiedene Funde.';
      return;
    }
    submit(selected.sort().join(' + '), feedback);
  }, row);
}
function inputPuzzle(step, panel, feedback) {
  const form = make('form', '', panel);
  form.className = 'controls';
  const number = step.type === 'number';
  const label = make('label', number ? 'Ziffern des Schlosses' : 'Entschlüsseltes Wort', form);
  const input = make('input', '', label);
  input.required = true;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.maxLength = number ? 8 : 24;
  if (number) { input.inputMode = 'numeric'; input.pattern = '[0-9]+'; }
  input.value = composer[0] || '';
  input.oninput = () => { composer[0] = input.value; };
  make('button', 'Probieren', form);
  form.onsubmit = event => { event.preventDefault(); submit(input.value.trim(), feedback); };
}
function render() {
  const world = byId('world');
  const panel = byId('puzzle');
  const bag = byId('inventory');
  const held = inventory(room, state);
  const step = room.steps[state.step];
  const wantedFocus = document.activeElement?.dataset.focus;
  world.replaceChildren();
  panel.replaceChildren();
  bag.replaceChildren();
  document.querySelectorAll('.escape-tools button').forEach(element => { element.disabled = false; });
  if (!step) {
    status('');
    make('h2', 'Entkommen!', panel);
    make('p', room.end, panel);
    if (!notifiedWin) { celebrate(); notifiedWin = true; }
    if (mode === 'local') button('Neue Partie', () => {
      notifiedWin = false;
      status('');
      const next = initialState(id);
      storage.write(localKey, next);
      receive(next);
    }, panel);
    else make('p', 'Alle verbundenen Geräte haben denselben Abschluss erreicht.', panel);
  } else {
    const heading = make('h2', room.zones[step.zone], world);
    heading.tabIndex = -1;
    make('p', 'Mechanismus ' + (state.step + 1) + ' von ' + room.steps.length, world).className = 'muted';
    const scene = make('figure', '', world);
    scene.className = 'scene';
    const img = make('img', '', scene);
    img.src = picture(step.zone);
    img.alt = room.zones[step.zone];
    step.evidence.forEach((clue, index) => {
      const pin = button(state.seen & (1 << index) ? '✓' : '+', () => inspect(index), scene, 'hotspot');
      pin.style.left = clue.x + '%';
      pin.style.top = clue.y + '%';
      pin.setAttribute('aria-label', clue.title + ' untersuchen');
      pin.setAttribute('aria-pressed', Boolean(state.seen & (1 << index)));
      pin.dataset.focus = 'clue-' + index;
      pin.title = clue.title;
    });
    const opener = button('◇', () => byId('puzzle').focus(), scene, 'hotspot mechanism');
    opener.setAttribute('aria-label', step.name + ' ansehen');
    opener.title = step.name;
    opener.style.left = step.point[0] + '%';
    opener.style.top = step.point[1] + '%';
    panel.tabIndex = -1;
    make('h3', step.name, panel);
    const feedback = make('p', '', panel);
    feedback.setAttribute('role', 'status');
    if (state.seen !== (1 << step.evidence.length) - 1) {
      make('p', 'Untersuche zuerst die markierten Funde in der Szene.', panel);
    } else if (['sequence','symbol','route'].includes(step.type)) tokenPuzzle(step, panel, feedback);
    else if (step.type === 'combine') combination(panel, held, feedback);
    else if (['panel','dials'].includes(step.type)) visualPuzzle(step, panel, feedback);
    else inputPuzzle(step, panel, feedback);
    if (assist || state.hints) step.hints.slice(0, state.hints).forEach(hint => make('p', hint, panel));
    if (state.hints < step.hints.length) {
      button(state.hints ? 'Genauerer Hinweis' : 'Erster Hinweis', () => {
        assist = true;
        change(current => ({...current, hints: Math.min(step.hints.length, current.hints + 1)}))
          .catch(() => status('Der Hinweis konnte nicht geladen werden.'));
      }, panel, 'outline');
    }
  }
  make('h3', 'Inventar', bag);
  if (held.length) {
    const list = make('ul', '', bag);
    held.forEach(item => make('li', item, list));
  } else make('p', 'Du hast noch keine Gegenstände gefunden.', bag);
  if (wantedFocus) world.querySelector('[data-focus="' + wantedFocus + '"]')?.focus();
}

function beginLocal() {
  mode = 'local';
  status('');
  const stored = parseState(id, storage.read(localKey, null));
  const next = stored || initialState(id);
  if (!stored) storage.write(localKey, next);
  receive(next);
}
async function beginOnline(create, provided) {
  if (busy) return;
  busy = true;
  try {
    status('Verbindung zum Escape Room wird aufgebaut …');
    const {createEscape, connectEscape} = await import('./escape-online.js');
    const code = create ? await createEscape(id) : provided;
    mode = 'online';
    session = await connectEscape(code, id, receive, status);
    const url = new URL(location.href);
    url.searchParams.set('code', session.code);
    history.replaceState(null, '', url);
    byId('link').value = url.href;
    byId('invite').hidden = false;
    status('Online verbunden · Raumcode ' + session.code);
  } catch (error) {
    status(error?.code ? 'Online-Verbindung fehlgeschlagen. Prüfe Netzwerk, Anmeldung und Raumfreigabe.' : (error.message || 'Online-Verbindung fehlgeschlagen.'));
  } finally { busy = false; }
}
function ambience() {
  const toggle = byId('audio');
  if (tracks) {
    tracks.close().catch(() => {});
    tracks = null;
  } else {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return status('Atmosphärischer Ton ist in diesem Browser nicht verfügbar.');
    tracks = new Audio();
    const base = {lab: 52, tomb: 49, light: 44, train: 65, library: 55}[id];
    for (const [ratio, level, wave] of [[1,.035,'sine'], [1.5,.015,'sine'], [2.01,.009,'triangle']]) {
      const osc = tracks.createOscillator(), gain = tracks.createGain();
      osc.frequency.value = base * ratio;
      osc.type = wave;
      gain.gain.value = level;
      osc.connect(gain).connect(tracks.destination);
      osc.start();
    }
    const noise = tracks.createBuffer(1, tracks.sampleRate * 3, tracks.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = tracks.createBufferSource(), filter = tracks.createBiquadFilter(), level = tracks.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = {lab: 130, tomb: 320, light: 540, train: 240, library: 180}[id];
    level.gain.value = id === 'light' ? .11 : .04;
    source.connect(filter).connect(level).connect(tracks.destination);
    source.start();
    tracks.resume().catch(() => status('Audio konnte nicht gestartet werden.'));
  }
  toggle.setAttribute('aria-pressed', Boolean(tracks));
  toggle.textContent = tracks ? 'Atmosphäre ausschalten' : 'Atmosphäre einschalten';
}
if (!room) {
  for (const [key,title,description,from,to,difficulty] of escapes) {
    const node = make('article', '', byId('room-list'));
    node.className = 'card card-body';
    const anchor = make('a', title, node);
    anchor.href = '?room=' + key;
    make('p', description, node);
    make('small', from + '–' + to + ' Min. · ' + difficulty, node);
  }
} else {
  byId('title').textContent = entry[1];
  byId('intro').textContent = room.intro;
  byId('setup').hidden = false;
  byId('solo').onclick = beginLocal;
  if (storage.read(localKey, null)) byId('solo').textContent = 'Lokalen Spielstand fortsetzen';
  byId('create').onclick = () => beginOnline(true);
  byId('join').onsubmit = event => { event.preventDefault(); beginOnline(false, byId('code').value); };
  byId('timer').onclick = () => {
    byId('clock').hidden = !byId('clock').hidden;
    byId('timer').textContent = byId('clock').hidden ? 'Timer anzeigen' : 'Timer ausblenden';
    byId('timer').setAttribute('aria-pressed', !byId('clock').hidden);
    clearInterval(interval);
    if (!byId('clock').hidden) { updateClock(); interval = setInterval(updateClock, 1000); }
  };
  byId('audio').onclick = ambience;
  byId('notes').onclick = notes;
  byId('copy').onclick = async () => {
    try { await navigator.clipboard.writeText(byId('link').value); status('Einladungslink kopiert.'); }
    catch { byId('link').select(); status('Kopiere den markierten Link.'); }
  };
  byId('show-qr').onclick = () => {
    const box = byId('qr');
    if (!box.firstChild) {
      const code = qrcode(0, 'M');
      code.addData(byId('link').value);
      code.make();
      box.innerHTML = code.createSvgTag(4, 12);
      box.firstElementChild.setAttribute('aria-label', 'QR-Code für den Escape Room');
    }
    box.hidden = !box.hidden;
  };
  if (query.get('code')) {
    byId('code').value = query.get('code');
    beginOnline(false, query.get('code'));
  }
}
