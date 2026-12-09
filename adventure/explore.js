import {escapes} from './catalog.js';
import {expeditions} from './explore-data.js';
import {heldItems, knownEvents, openScenes, readProgress, ready, unlock} from './explore-model.js';
import {compartment, evidence, instrument, socket, tactile, workbench} from './explore-detail.js';
import {atmosphere} from './explore-audio.js';
import {button,el,link} from '../js/ui.js';

const byId = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const id = query.get('room');
const campaign = escapes.find(item=>item[0]===id);
const episode = campaign && expeditions[id];
const {storage} = PartyCore;
const prompt = byId('inspect');
const stage = byId('stage');
const localKey = 'partyEscape/explore/' + id;
const draft = new Map();
const pending = new Set();
const asset = suffix => '../assets/adventure/' + id + suffix + '.jpg';
let state, connection, audio, dialog, selected, online = false, entering = false, scan = false;
let sceneIndex = 0;
let message = '';
let timer;

const available = () => heldItems(episode,state);
const names = () => knownEvents(episode);
const positionKey = () => 'partyEscape/position/' + id + '/' + (online ? (connection?.code || query.get('code') || 'online') : 'local');
const play = cue => audio?.play(cue);
const announce = value => {
  message = value;
  byId('game-status').textContent = value;
  const feedback = prompt.querySelector('[data-feedback]');
  if (feedback) feedback.textContent = value;
};

function restoredClassic(code) {
  const url = new URL('escape-classic.html',location.href);
  url.searchParams.set('room',id);
  if (query.get('emulator') === '1') url.searchParams.set('emulator','1');
  if (code) url.searchParams.set('code',code);
  return url.href;
}

function displayClock() {
  if (!state || byId('clock').hidden) return;
  const seconds = Math.max(0, Math.floor(((state.finish || Date.now()) - state.started) / 1000));
  byId('clock').value = Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0');
}

function toggleClock() {
  const clock = byId('clock');
  clock.hidden = !clock.hidden;
  byId('timer').setAttribute('aria-pressed',String(!clock.hidden));
  clearInterval(timer);
  if (!clock.hidden) {
    displayClock();
    timer = setInterval(displayClock,1000);
  }
}

function receive(value) {
  const next = readProgress(episode,value);
  if (!next) return;
  if (!state) {
    const stored = storage.read(positionKey(),0);
    sceneIndex = openScenes(episode,next).has(stored) ? stored : 0;
  }
  const hasChanged = state && Object.keys(next).some(key=>!state[key] && key!=='started');
  state = next;
  byId('briefing').hidden = true;
  byId('expedition-play').hidden = false;
  byId('episode-name').textContent = campaign[1];
  byId('invite').hidden = !online;
  drawScene(false);
  drawBag();
  displayClock();
  if (hasChanged && ['object','mix','journal'].includes(dialog?.kind) && prompt.open) drawDialog();
}

async function mark(event) {
  if (state[event] || pending.has(event)) return false;
  pending.add(event);
  try {
    if (connection) await connection.mark(event);
    else {
      const next = {...state,[event]:Math.max(Date.now(),state.started)};
      storage.write(localKey,next);
      receive(next);
    }
    return true;
  } finally { pending.delete(event); }
}

async function claim(action,value) {
  if (pending.has(action.id) || state[action.id]) return;
  try {
    if (action.kind === 'device' && !await unlock(id,action,value,state)) {
      play('blocked');
      announce('Der Mechanismus bleibt gesperrt.');
      return;
    }
    if (await mark(action.id)) {
      play('unlock');
      announce(action.id === 'finish' ? 'Abenteuer abgeschlossen.' : action.item ? 'Im Inventar · ' + action.item : 'Der Mechanismus rastet ein.');
    }
  } catch {
    announce('Der Fund konnte nicht gespeichert werden. Versuche es erneut.');
  }
}

function move(object) {
  if (object.needs && !state[object.needs]) {
    play('blocked');
    open({kind:'locked',object});
    return;
  }
  play('click');
  sceneIndex = object.to;
  storage.write(positionKey(),sceneIndex);
  audio?.move(sceneIndex);
  announce('');
  drawScene(true);
}

function drawScene(transition) {
  const scene = episode.sources[sceneIndex];
  const focus = document.activeElement?.dataset.anchor;
  const title = byId('scene-title');
  title.textContent = scene.name;
  const latest = [...episode.chapters].reverse().find(([event]) => state[event]);
  byId('scene-line').textContent = state.finish ? episode.end : scene.text;
  const chapter = byId('chapter-line');
  chapter.hidden = !latest || Boolean(state.finish);
  chapter.textContent = latest?.[1] || '';
  byId('restart').hidden = !state.finish || online;
  const existing = stage.firstElementChild;
  const doorRevealed = sceneIndex === 0 && scene.objects.some(object =>
    object.kind === 'door' && object.needs && state[object.needs]);
  const picture = asset(doorRevealed ? '-revealed' : scene.suffix);
  const surface = existing?.dataset.picture === picture ? existing :
    el('figure','',undefined,{class:'expedition-scene','data-picture':picture,'data-effect':episode.effect});
  let interactions = surface.querySelector('.interactions');
  if (!interactions) {
    const image = el('img','',surface,{src:picture,alt:scene.name,width:'1200',height:'800',draggable:'false'});
    if (doorRevealed) image.addEventListener('error',() => { image.src = asset(scene.suffix); },{once:true});
    el('div','',surface,{class:'scene-weather','aria-hidden':'true'});
    interactions = el('div','',surface,{class:'interactions'});
  }
  surface.toggleAttribute('data-altered',Boolean(latest));
  surface.toggleAttribute('data-cleared',Boolean(state.finish));
  surface.toggleAttribute('data-scan',scan);
  interactions.replaceChildren();
  for (const [index,object] of scene.objects.entries()) {
    const [x,y,w,h] = object.area;
    const solved = object.kind === 'device' && state[object.id] || object.kind === 'stash' && object.needs && ready(object,state);
    const openDoor = object.kind === 'door' && object.needs && state[object.needs];
    if (solved || openDoor) {
      const change = el('div','',interactions,{class:openDoor ? 'open-door glow' : 'active-device glow','aria-hidden':'true'});
      change.style.cssText = `--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%`;
    }
    const hot = button('',() => object.kind === 'door' ? move(object) : examine(object),interactions,{
      class:'discovery', 'aria-label':object.name, 'data-anchor':String(index),
      'data-door':String(object.kind === 'door')});
    hot.style.cssText = `--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%`;
    el('span',object.name,hot,{class:'discovery-label','aria-hidden':'true'});
  }
  if (surface !== existing) {
    if (existing) surface.classList.add('arrive');
    stage.replaceChildren(surface);
  }
  if (transition) {
    surface.classList.add('arrive');
    title.focus();
  } else if (focus !== undefined && !prompt.open) {
    interactions.querySelector('[data-anchor="' + focus + '"]')?.focus({preventScroll:true});
  }
}

function choose(item) {
  selected = selected === item ? null : item;
  drawBag();
  if (prompt.open) drawDialog();
}

function drawBag() {
  const items = byId('items');
  const focus = document.activeElement?.dataset.item;
  items.replaceChildren();
  const bag = available();
  byId('combine').disabled = bag.length < 2;
  if (!bag.length) el('p','Leer',items,{class:'muted'});
  for (const item of bag) {
    const chip = button(item.name,() => choose(item.id),items,{
      class:'inventory-chip', 'aria-pressed':String(selected===item.id), draggable:'true', 'data-item':item.id});
    chip.ondragstart = event => {
      event.dataTransfer.setData('text/plain',item.id);
      event.dataTransfer.effectAllowed = 'copy';
    };
  }
  if (focus) items.querySelector('[data-item="' + focus + '"]')?.focus({preventScroll:true});
}

function examine(object) {
  open({kind:'object',object});
  if (object.kind === 'note' && !state[object.id]) {
    void mark(object.id).catch(() => announce('Die Notiz konnte nicht gespeichert werden.'));
  }
}

function open(view) {
  dialog = view;
  announce('');
  drawDialog();
  if (!prompt.open) prompt.showModal();
}

function help(object, local, parent) {
  const list = object.needs?.filter(key=>!state[key]) || [];
  const levels = list.length
    ? ['Untersuche die erreichbaren Bereiche und sieh noch einmal ins Inventar.', 'Hier fehlen: ' +
        list.map(key => names().get(key)?.item || names().get(key)?.name || 'eine Freigabe').join(' · ') + '.']
    : ['Vergleiche gelesene Unterlagen aus allen erreichbaren Räumen. Manche Angaben ergänzen sich.',
        object.type === 'socket' ? 'Untersuche die Form der Fassung und kombiniere bei Bedarf zwei Funde.'
          : 'Achte darauf, welche Zeichen im Mechanismus und in den Unterlagen dieselbe Funktion haben.'];
  const count = local.hint || 0;
  if (count) el('p',levels[count - 1],parent,{class:'detail-help'});
  if (count < levels.length) button(count ? 'Weiterer Hinweis' : 'Hinweis anzeigen',() => {
    local.hint = count + 1;
    drawDialog();
  },parent,{class:'outline'});
}

function renderObject(object, surface) {
  const crop = episode.sources[sceneIndex].suffix;
  const local = draft.get(object.id) || {};
  draft.set(object.id,local);
  surface.dataset.kind = object.kind;
  surface.style.setProperty('--detail',`url("${asset(object.kind === 'device' ? '-instrument' : crop)}")`);
  if (object.area) surface.style.setProperty('--crop',object.area[0] + '% ' + object.area[1] + '%');
  if (object.kind === 'note') {
    evidence(object.pages,surface,local,play);
  } else if (object.kind === 'stash') {
    if (ready(object,state)) compartment(object,surface,local,Boolean(state[object.id]),()=>claim(object),play);
    else {
      el('div','▰',surface,{class:'satisfied locked-symbol','aria-hidden':'true'});
      el('p','Die Sperre hält dieses Fach fest.',surface,{class:'engraving'});
      help(object,local,surface);
    }
  } else if (state[object.id]) {
    el('div','✓',surface,{class:'satisfied','aria-hidden':'true'});
    el('p',object.item ? 'Entnommen · ' + object.item : 'Der Mechanismus ist freigegeben.',surface,{class:'engraving'});
  } else {
    el('p',object.text,surface,{class:'engraving'});
    if (!ready(object,state)) {
      el('div','▰',surface,{class:'satisfied locked-symbol','aria-hidden':'true'});
      el('p','Die Sperre hält den Mechanismus noch fest.',surface,{class:'engraving'});
    } else if (object.type === 'socket') {
      socket(object,surface,available(),selected,choose,value=>claim(object,value));
    } else instrument(object,surface,local,value=>claim(object,value),play);
    help(object,local,surface);
  }
}

function renderJournal(surface) {
  const story = el('section','',surface,{class:'journal-story'});
  el('h3','Verlauf',story);
  el('p',episode.intro,story);
  for (const [event,entry] of episode.chapters) if (state[event]) el('p',entry,story);
  const notes = [...names().values()].filter(event => event.kind === 'note' && state[event.id]);
  if (!notes.length) el('p','Du hast noch keine Unterlagen untersucht.',story);
  for (const object of notes) {
    const entry = el('details','',story);
    el('summary',object.name,entry);
    evidence(object.pages,entry,{page:0},play);
  }
}

async function mix(items) {
  const match = episode.recipes.find(recipe=>recipe.needs.every(id=>items.includes(id)));
  if (!match || !ready(match,state)) {
    play('blocked');
    announce('Die beiden Stücke greifen nicht ineinander.');
    return;
  }
  if (state[match.id]) {
    announce('Diese Verbindung liegt bereits im Inventar.');
    return;
  }
  await claim(match);
}

function drawDialog() {
  const current = dialog;
  if (!current) return;
  const previous = document.activeElement;
  const previousLabel = prompt.contains(previous) ? (previous.getAttribute('aria-label') || previous.textContent) : null;
  prompt.replaceChildren();
  const title = current.object?.name ?? {mix:'Arbeitsfläche',journal:'Fundnotizen',invite:'Gemeinsam erkunden'}[current.kind];
  const top = el('header','',prompt,{class:'detail-head'});
  el('h2',title,top,{id:'inspect-title'});
  button('Schließen',() => prompt.close(),top,{class:'outline'});
  const surface = el('div','',prompt,{class:'detail-surface'});
  if (current.kind === 'object') renderObject(current.object,surface);
  else if (current.kind === 'locked') {
    surface.dataset.kind = 'locked';
    const [x,y] = current.object.area;
    surface.style.setProperty('--detail',`url("${asset(episode.sources[sceneIndex].suffix)}")`);
    surface.style.setProperty('--crop',x + '% ' + y + '%');
    el('p',current.object.locked,surface,{class:'engraving'});
  } else if (current.kind === 'mix') {
    surface.dataset.kind = 'workbench';
    workbench(surface,selected,current,available(),item => {
      if (item) choose(item);
      else drawDialog();
    },mix);
  } else if (current.kind === 'journal') renderJournal(surface);
  else if (current.kind === 'invite' && connection) {
    const url = new URL(location.href);
    const label = el('label','Einladungslink',surface);
    el('input','',label,{value:url.href,readonly:''});
    const code = window.qrcode(0,'M');
    code.addData(url.href);
    code.make();
    const tile = el('div','',surface,{class:'expedition-qr',role:'img','aria-label':'QR-Code für den gemeinsamen Raum'});
    tile.innerHTML = code.createSvgTag(4,12);
    button('Link kopieren',async () => {
      try { await navigator.clipboard.writeText(url.href); announce('Link kopiert.'); }
      catch { announce('Markiere den Einladungslink zum Kopieren.'); }
    },surface);
  }
  el('p',message,prompt,{'data-feedback':'','role':'status',class:'detail-feedback'});
  if (previousLabel) {
    Array.from(prompt.querySelectorAll('button')).find(key =>
      (key.getAttribute('aria-label') || key.textContent) === previousLabel && !key.disabled)?.focus({preventScroll:true});
  }
}

function startLocal() {
  if (entering) return;
  online = false;
  const stored = readProgress(episode,storage.read(localKey,null));
  const next = stored || {started:Date.now()};
  if (!stored) storage.write(localKey,next);
  receive(next);
  byId('scene-title').focus();
}

async function startOnline(code) {
  if (entering) return;
  entering = true;
  byId('create').disabled = byId('solo').disabled = byId('code').disabled = true;
  byId('connection').textContent = 'Der Raum wird verbunden …';
  try {
    const {beginExpedition} = await import('./explore-online.js');
    online = true;
    connection = await beginExpedition(id,code,receive,old => { location.replace(restoredClassic(old)); },
      () => announce('Die Verbindung wurde unterbrochen.'));
    if (!connection) return;
    const url = new URL(location.href);
    url.searchParams.set('code',connection.code);
    history.replaceState(null,'',url);
  } catch (error) {
    online = false;
    byId('connection').textContent = error?.code ? 'Der Raum konnte nicht verbunden werden.' : error.message;
  } finally {
    entering = false;
    byId('create').disabled = byId('solo').disabled = byId('code').disabled = false;
  }
}

if (episode) {
  document.body.dataset.world = id;
  byId('title').textContent = campaign[1];
  byId('intro').textContent = episode.intro;
  byId('setup').hidden = false;
  if (storage.read(localKey,null)) byId('solo').textContent = 'Abenteuer fortsetzen';
  const classic = byId('classic');
  classic.hidden = !storage.read('partyEscape/v1/' + id,null);
  classic.href = restoredClassic();
  byId('solo').onclick = startLocal;
  byId('create').onclick = () => startOnline(null);
  byId('join').onsubmit = event => { event.preventDefault(); startOnline(byId('code').value); };
  byId('audio').onclick = () => {
    if (audio) { audio.close(); audio = null; }
    else {
      try { audio = atmosphere(id); audio?.move(sceneIndex); }
      catch { announce('Ton ist auf diesem Gerät nicht verfügbar.'); }
    }
    byId('audio').setAttribute('aria-pressed',String(Boolean(audio)));
  };
  byId('scan').onclick = () => {
    scan = !scan;
    byId('scan').setAttribute('aria-pressed',String(scan));
    stage.firstElementChild?.toggleAttribute('data-scan',scan);
  };
  byId('timer').onclick = toggleClock;
  byId('restart').onclick = () => {
    if (!state?.finish || online || !confirm('Den abgeschlossenen lokalen Durchlauf zurücksetzen?')) return;
    sceneIndex = 0;
    storage.write(positionKey(),0);
    selected = null;
    draft.clear();
    const next = {started:Date.now()};
    storage.write(localKey,next);
    announce('');
    receive(next);
  };
  byId('journal').onclick = () => open({kind:'journal'});
  byId('combine').onclick = () => open({kind:'mix',slots:[selected,null]});
  byId('invite').onclick = () => open({kind:'invite'});
  window.addEventListener('offline', () => { if (online) announce('Verbindung unterbrochen. Der gemeinsame Stand wird beim Wiederverbinden aktualisiert.'); });
  window.addEventListener('online', () => { if (online) announce('Verbindung wieder verfügbar.'); });
  prompt.onclose = () => { dialog = null; };
  if (query.get('code')) {
    byId('code').value = query.get('code');
    startOnline(query.get('code'));
  }
} else {
  for (const [key,title,description,from,to,difficulty] of escapes) {
    const item = el('article','',byId('room-list'),{class:'card card-body'});
    link(title,'?room=' + key,item);
    el('p',description,item);
    el('small',from + '–' + to + ' Min. · ' + difficulty,item);
  }
}
