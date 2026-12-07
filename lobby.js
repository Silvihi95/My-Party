import {Room, identity, isEmulator, normalizeCode, randomCode, roomCodePattern} from './js/room-store.js';
import {accepted, judge, makeRound, startPrepared, teamAverages} from './js/rounds.js';
import {advance, award, eligible, formats, newTournament, winnerOf} from './js/championship.js';
import {canvas} from './js/drawing.js';
import {button, el, field, link, select} from './js/ui.js';

const {games, fair} = PartyCatalog;
const {storage, id, shuffle, record} = PartyCore;
const $ = name => document.getElementById(name);
const entry = $('entry'), play = $('play'), head = $('header'), rosterPanel = $('roster');
const query = new URLSearchParams(location.search);
const saveKey = 'partyRoomSession' + (isEmulator ? '/demo' : '');
const activeInputs = ['answer', 'vote', 'guess'];
let room, uid, meta, state, playerRole, ownAnswer, clockOffset = 0, connected = false;
let members = {}, presence = {}, teams = {}, blocked = {}, busy = false;
let playerScope, stopScope = [], lastRender, art, stopFlash, tickAt, lastFeedback;
let receipts = {}, revealSeen = '', revealAt = 0;
const automatic = new Set(['my-quiz','my-guess','my-higher','match','top','lie','my-imposter']);
const defaultSeconds = game => ({'my-quiz':30,'my-guess':30,'my-higher':15,match:30,top:60,lie:45,'my-imposter':30,city:60}[game] || 60);
function timed(next) {
  if (activeInputs.includes(next.phase) && automatic.has(next.game)) {
    const seconds = next.timerSeconds ?? defaultSeconds(next.game);
    next.deadline = seconds ? Date.now() + clockOffset + seconds * 1000 : 0;
  }
  return next;
}
let pendingPrevious = '', hitTab, hitChannel, hitMatch;
const gameList = Object.entries(games).map(([key, info]) => [key, info[0]]);
const saved = storage.read(saveKey, null);

function message(text) { $('status').textContent = text; }
function friendly(error) {
  if (/permission.denied|permission_denied/i.test(error?.message || '')) return 'Zugriff verweigert. Der Raum ist geschlossen, gesperrt oder die Runde ist bereits beendet.';
  return error?.message || 'Verbindung fehlgeschlagen.';
}
function gateButton(control) {
  if (!control.disabled) {
    control.disabled = true;
    control.dataset.roomPending = 'true';
  }
}
async function run(action) {
  if (busy) return;
  busy = true;
  play.querySelectorAll('[data-room-action]').forEach(gateButton);
  try { await action(); } catch (error) { message(friendly(error)); }
  finally {
    busy = false;
    play.querySelectorAll('[data-room-pending]').forEach(control => {
      control.disabled = false;
      delete control.dataset.roomPending;
    });
  }
}
const host = () => meta?.host === uid;
const online = uid => Boolean(Object.keys(presence[uid] || {}).length);
const invitations = () => {
  const url = new URL('lobby.html', location.href);
  url.searchParams.set('room', room.code);
  if (isEmulator) url.searchParams.set('emulator', '1');
  return url.href;
};
function saveSession(name) {
  storage.write(saveKey, {code: room.code, name});
  const url = new URL(location.href);
  url.searchParams.set('room', room.code);
  url.searchParams.delete('code');
  history.replaceState(null, '', url.href);
}
async function exit() {
  const url = new URL('lobby.html', location.href);
  if (isEmulator) url.searchParams.set('emulator', '1');
  localStorage.removeItem(saveKey);
  hitChannel?.close();
  try {
    if (room) await Promise.race([room.exit(),new Promise(resolve=>setTimeout(resolve,750))]);
  }
  finally { location.href = url.href; }
}
async function enter(create) {
  const name = $('name').value.trim().slice(0, 40);
  if (!name) throw new Error('Bitte gib einen Spielernamen ein.');
  const code = create ? randomCode() : normalizeCode($('code').value);
  if (!roomCodePattern.test(code)) throw new Error('Der Raumcode hat zwölf Zeichen. Beispiel: 4M79 QB83 YW6V.');
  const next = new Room(code, uid);
  if (create) await next.create(name);
  else await next.join(name);
  room = next;
  saveSession(name);
  $('room').hidden = false;
  entry.hidden = true;
  setupHeader();
  const fail = error => message(friendly(error));
  room.listen('meta', value => {
    meta = value;
    if (value?.closed) {
      localStorage.removeItem(saveKey);
      message('Der Raum wurde geschlossen.');
      play.replaceChildren(); rosterPanel.hidden = true;
      return;
    }
    if (host()) listenBlocked();
    render(true);
  }, fail);
  room.listen('blocked/' + uid, value => {
    if (!value) return;
    localStorage.removeItem(saveKey);
    message('Du wurdest aus dem Raum entfernt.');
    play.replaceChildren(); rosterPanel.hidden = true;
  });
  room.listen('members', value => { members = value || {}; drawRoster(); }, fail);
  room.listen('presence', value => { presence = value || {}; drawRoster(); }, fail);
  room.listen('teams', value => { teams = value || {}; drawRoster(); }, fail);
  room.listen('state', value => {
    state = value;
    if (!state) return;
    scopeListeners();
    render();
    persistResult();
  }, fail);
  room.monitorTime(value => { clockOffset = value; });
  room.monitorConnection(value => {
    connected = value;
    message(value ? 'Verbunden.' : 'Verbindung unterbrochen. Die Lobby verbindet sich automatisch erneut.');
    drawRoster();
  }, fail);
  setInterval(updateClock, 200);
}
let blockedListener;
function listenBlocked() {
  if (blockedListener) return;
  blockedListener = room.listen('blocked', value => { blocked = value || {}; drawRoster(); });
}
function setupHeader() {
  head.replaceChildren();
  const invite = el('details', '', head, {class: 'panel'});
  el('summary', 'Einladung und Raumcode', invite);
  invite.open = !query.get('room');
  el('p', room.code.match(/.{4}/g).join(' '), invite, {class: 'invite-code'});
  const url = invitations();
  link('Einladungslink öffnen', url, invite);
  const actions = el('div', '', invite, {class:'actions'});
  button('Link kopieren', () => run(async () => {
    if (!navigator.clipboard) throw new Error('Zum Kopieren den Einladungslink gedrückt halten.');
    await navigator.clipboard.writeText(url);
    message('Einladungslink kopiert.');
  }), actions);
  button('Raum verlassen', () => run(exit), actions, {class:'secondary'});
  const qr = window.qrcode?.(0, 'M');
  if (qr) {
    qr.addData(url); qr.make();
    el('img', '', invite, {src: qr.createDataURL(5, 20), alt:'QR-Code für den Raumeintritt', class:'qr', width:'180', height:'180'});
  }
}
function drawRoster() {
  if (!room || meta?.closed || rosterPanel.hidden) return;
  if (rosterPanel.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;
  rosterPanel.replaceChildren();
  el('h2', 'Spieler im Raum', rosterPanel);
  const actions = el('div', '', rosterPanel, {class:'actions'});
  const me = members[uid];
  if (!host() && me) button(me.ready ? 'Bereitschaft aufheben' : 'Ich bin bereit',
    () => run(() => room.set('members/' + uid, {...me, ready: !me.ready})), actions);
  if (me) button('Namen ändern', () => run(async () => {
    const name = prompt('Dein Spielername', me.name)?.trim().slice(0, 40);
    if (!name) return;
    await room.set('members/' + uid, {...me, name});
    saveSession(name);
  }), actions, {class:'secondary'});
  if (host()) {
    button(meta.locked ? 'Raum für neue Gäste öffnen' : 'Beitritt sperren',
      () => run(() => room.set('meta/locked', !meta.locked)), actions, {class:'secondary'});
    button('Raum schließen', () => run(async () => {
      if (confirm('Raum für alle schließen?')) {
        await room.set('meta/closed', true);
        await exit();
      }
    }), actions, {class:'danger'});
  }
  const list = el('ul', '', rosterPanel);
  for (const [member, profile] of Object.entries(members)) {
    if (blocked[member]) continue;
    const role = member === meta?.host ? 'Gastgeber' : profile.ready ? 'bereit' : 'wartet';
    const team = teams[member];
    const row = el('li', profile.name + ' · ' + (online(member) ? 'online' : 'offline') + ' · ' + role +
      (team === 0 || team === 1 ? ' · ' + (state?.teams?.[team] || 'Team ' + (team + 1)) : ''), list);
    if (!host() || member === uid) continue;
    const actions = el('div', '', row, {class:'actions'});
    const assignment = select(actions, 'Team für ' + profile.name,
      [['auto','Automatisch'],['0',state?.teams?.[0] || 'Team 1'],['1',state?.teams?.[1] || 'Team 2']], team ?? 'auto');
    assignment.addEventListener('change', () => run(() => room.set('teams/' + member,
      assignment.value === 'auto' ? null : Number(assignment.value))));
    button('Entfernen', () => run(async () => {
      if (confirm(profile.name + ' aus dem Raum entfernen?')) await room.set('blocked/' + member, true);
    }), actions, {class:'danger'});
  }
  if (host() && Object.keys(blocked).length) {
    const banned = el('details', '', rosterPanel);
    el('summary', 'Entfernte Spieler', banned);
    for (const member of Object.keys(blocked)) button((members[member]?.name || 'Gast') + ' wieder zulassen',
      () => run(() => room.set('blocked/' + member, null)), banned);
  }
}
function scopeListeners() {
  const scope = [state.round, state.step].join('/');
  if (scope === playerScope) return;
  stopScope.forEach(off => off());
  stopScope = [];
  if (playerScope?.split('/')[0] !== state.round) playerRole = null;
  ownAnswer = null;
  receipts = {};
  if (state.step && host()) stopScope.push(room.listen('receipts/' + state.step, value => { receipts = value || {}; }, error => message(friendly(error))));
  playerScope = scope;
  if (state.round && !host()) {
    stopScope.push(room.listen('roles/' + state.round + '/' + uid, value => {
      playerRole = value;
      const slot = $('private-role');
      if (slot) showRole(slot);
      syncLieOptions();
    }));
  }
  if (state.step && !host()) {
    stopScope.push(room.listen('entries/' + state.step + '/' + uid, value => {
      ownAnswer = value;
      if (value) {
        room.set('receipts/' + state.step + '/' + uid, true).catch(() => {});
        const controls = $('answer-form');
        if (controls) controls.replaceWith(el('p', 'Antwort abgegeben.'));
      }
    }));
  }
}
function showRole(slot) {
  slot.replaceChildren();
  if (!playerRole || ['reveal','finished'].includes(state.phase)) return;
  el('p', playerRole.text, slot, {class:'badge'});
  if (playerRole.forbidden?.length) el('p', 'Tabuwörter: ' + playerRole.forbidden.join(' · '), slot);
}
function getRoster() {
  const candidates = Object.entries(members).filter(([uid, profile]) => uid !== meta.host && online(uid) && profile.ready && !blocked[uid]);
  if (candidates.length > 32) throw new Error('Maximal 32 bereite Controller pro Partie. Sperre den Zutritt für weitere Spieler.');
  const counts = [0, 0], roster = {};
  for (const [uid] of candidates) if (teams[uid] === 0 || teams[uid] === 1) counts[teams[uid]]++;
  for (const [uid, profile] of candidates) {
    const assigned = teams[uid];
    const team = assigned ?? (counts[0] <= counts[1] ? 0 : 1);
    if (assigned == null) counts[team]++;
    roster[uid] = {name: profile.name, team};
  }
  return roster;
}
const oldCleanup = (before, extra) => {
  if (before.step) { extra['entries/' + before.step] = null; extra['receipts/' + before.step] = null; }
  if (before.round) {
    for (const former of Object.keys(before.roster || {})) extra['roles/' + before.round + '/' + former] = null;
    extra['secrets/' + before.round] = null;
    extra['art/' + before.round] = null;
  }
};
async function begin(game, total, names, tournament = null, timerSeconds = null) {
  const before = state;
  const group = tournament?.roster || getRoster();
  const size = Object.keys(group).length;
  const needsControllers = tournament && !tournament.roster
    ? tournament.games.some(([game]) => !['flash','my-hits'].includes(game)) : !['flash','my-hits'].includes(game);
  if (needsControllers && size < (game === 'my-imposter' ? 3 : 2)) {
    throw new Error('Bitte warte auf ' + (game === 'my-imposter' ? 'mindestens drei' : 'mindestens zwei') + ' bereite Smartphones.');
  }
  if (needsControllers && (tournament || fair.includes(game)) && new Set(Object.values(group).map(player => player.team)).size < 2)
    throw new Error('Für dieses Spiel müssen beide Teams besetzt sein.');
  if (tournament && !tournament.roster && size) tournament = {...tournament, roster:group};
  const initial = {rev: before.rev, game, teams: names, matchId: id(), index: 0, total, timerSeconds: timerSeconds ?? tournament?.timerSeconds ?? defaultSeconds(game), scores: [0, 0],
    playerScores: Object.fromEntries(Object.keys(group).map(uid => [uid, 0])), roster: group,
    ...(tournament ? {tournament} : {})};
  const cleanup = {};
  oldCleanup(before, cleanup);
  if (game === 'flash' || game === 'my-hits') {
    await room.transition(before, {...initial, phase: game === 'flash' ? 'screen' : 'hit-wait', step: id(), deadline: 0}, cleanup);
    return;
  }
  await installRound(before, initial, group, 0, cleanup);
}
async function installRound(before, initial, group, index, cleanup = {}) {
  const generated = makeRound(initial, group, index);
  if (generated.state.chaosRules) generated.state.chaosRules = generated.state.chaosRules.filter(rule => rule.until > index);
  if (generated.state.deadline) generated.state.deadline += clockOffset;
  cleanup['secrets/' + generated.state.round] = generated.privateData;
  for (const [player, role] of Object.entries(generated.roles)) cleanup['roles/' + generated.state.round + '/' + player] = role;
  await room.transition(before, timed(generated.state), cleanup);
}
async function prepare() {
  const before = state;
  const next = startPrepared(before);
  const extra = {};
  if (next.deadline) next.deadline += clockOffset;
  if (before.game === 'bomb') {
    const secret = await room.read('secrets/' + before.round);
    extra['secrets/' + before.round] = {...secret, explode: next.deadline};
    next.deadline = 0;
  }
  await room.transition(before, timed(next), extra);
}
async function lock() {
  const before = state;
  if (!activeInputs.includes(before.phase)) return;
  await room.transition(before, {...before, phase: 'judge', collecting: before.phase});
}
async function review(action) {
  const before = state;
  const [secret, entries] = await Promise.all([room.read('secrets/' + before.round), room.read('entries/' + before.step)]);
  if (before.game === 'bomb' && secret.explode <= Date.now() + clockOffset) action = {...action, expired:true};
  const result = judge(before, secret || {}, entries, action);
  if (result.next) {
    const extra = {['secrets/' + before.round]: result.nextPrivate};
    if (before.game === 'lie' && result.next.phase === 'vote') {
      result.nextPrivate.options.forEach((option,index) => {
        if (option.author) extra['roles/' + before.round + '/' + option.author] = {text:'Deine eigene Antwort ist von der Wahl ausgeschlossen.', excluded:index};
      });
    }
    await room.transition(before, timed(result.next), extra);
    const old = 'entries/' + before.step;
    await room.set(old, null).catch(() => {});
    await room.set('receipts/' + before.step, null).catch(() => {});
    return;
  }
  const points = [0,1].map(i => result.teamPoints?.[i] ?? teamAverages(before.roster, result.points)[i]);
  const scores = before.scores.map((value, i) => value + points[i]);
  const playerScores = {...before.playerScores};
  for (const [participant, value] of Object.entries(result.points)) playerScores[participant] = (playerScores[participant] || 0) + value;
  const summary = {...result, teamPoints: points};
  await room.transition(before, {...before, phase:'reveal', summary, scores, playerScores, deadline:0, revealUntil: Date.now() + clockOffset + 6000});
}
async function scoreScreen(winner) {
  const before = state;
  const scores = before.scores.map((score, i) => score + Number(i === winner));
  await room.transition(before, {...before, scores, phase:'reveal', summary:{message:before.teams[winner] + ' gewinnt die Runde.'}});
}
async function nextRound() {
  const before = state;
  const next = before.index + 1;
  if (next >= before.total) { await finishMatch(); return; }
  if (before.game === 'flash') {
    await room.transition(before, {...before, phase:'screen', index:next, summary:null, step:id()});
    return;
  }
  const cleanup = {};
  oldCleanup(before, cleanup);
  await installRound(before, {...before, summary:null, collecting:null}, before.roster, next, cleanup);
}
function tournamentData(savedTournament) {
  if (!savedTournament) return null;
  return {...savedTournament, history: savedTournament.history || []};
}
async function finishMatch(scores = state.scores) {
  const before = state;
  const next = {...before, scores, phase:'finished', finishedAt: Date.now() + clockOffset};
  if (before.tournament) next.tournament = advance(tournamentData(before.tournament), winnerOf(scores), scores);
  await room.transition(before, next);
}
function saveScore(state) {
  if (state.finishedAt < storage.read('partyStatsReset', 0)) return false;
  const solo = ['my-imposter','my-drinks','match'].includes(state.game);
  const roster = Object.entries(state.roster || {});
  const kind = solo ? 'player' : 'team';
  const names = solo ? roster.map(([, p]) => p.name) : state.teams;
  const scores = solo ? roster.map(([uid]) => state.playerScores?.[uid] || 0) : state.scores;
  const players = !solo ? roster.map(([uid, p]) => ({name:p.name, team:p.team, score:state.playerScores?.[uid] || 0})) : [];
  return record('room/' + room.code + '/' + state.matchId, {game:state.game, names, scores, kind, players,
    time:new Date(state.finishedAt).toISOString()});
}
function persistResult() {
  if (!state || state.phase !== 'finished') return;
  const changed = saveScore(state);
  if (state.tournament && state.finishedAt >= storage.read('partyStatsReset', 0)) award(tournamentData(state.tournament), room.code + '/' + state.tournament.id);
  if (changed) PartyFX.celebrate();
}
function screenButton(parent, text, callback, attributes) {
  const control = button(text, () => run(callback), parent, {...attributes, 'data-room-action':''});
  if (busy) gateButton(control);
  return control;
}
function formatPoints(number) { return Number(number).toLocaleString('de-DE', {maximumFractionDigits:2}); }
function drawScoreboard(parent) {
  const panel = el('div', '', parent, {class:'badges score'});
  if (state.game === 'my-drinks' || state.game === 'my-imposter' || state.game === 'match') {
    for (const [participant, player] of Object.entries(state.roster || {})) {
      const points = state.playerScores?.[participant] || 0;
      el('span', player.name + ' · ' + (state.game === 'my-drinks' ? -points + ' Strafpunkte' : points), panel, {class:'badge'});
    }
    return;
  }
  state.teams.forEach((name, i) => {
    const tokens = state.game === 'my-hits' && Number.isFinite(state.tokens?.[i]) ? ' · ' + state.tokens[i] + ' Token' : '';
    el('span', name + ' · ' + formatPoints(state.scores?.[i] || 0) + tokens, panel, {class:'badge'});
  });
}
function setupGame() {
  const teams = el('div', '', play, {class:'split'});
  const names = [0,1].map(i => field(teams,'Name für Team ' + (i + 1),'text',state.teams?.[i] || 'Team ' + (i + 1)));
  names.forEach(input => {input.maxLength = 40;});
  const getNames = () => names.map((element, i) => element.value.trim() || 'Team ' + (i + 1));
  const selectGame = select(play, 'Spiel', gameList, state.game);
  const rounds = select(play, 'Runden pro Partie', [[4,'4'],[6,'6'],[10,'10']], 4);
  const timer = select(play, 'Zeitlimit (automatische Fragerunden)', [['auto','Je nach Spiel'],[15,'15 Sekunden'],[30,'30 Sekunden'],[60,'60 Sekunden'],[0,'Ohne Zeitlimit']], 'auto');
  const timerValue = () => timer.value === 'auto' ? null : Number(timer.value);
  const actions = el('div', '', play, {class:'actions'});
  screenButton(actions, 'Spiel starten', () => begin(selectGame.value, Number(rounds.value), getNames(), null, timerValue()));
  link('Lokales Spiel öffnen', 'games/' + selectGame.value + '/index.html', actions);
  selectGame.addEventListener('change', () => {actions.lastElementChild.href = 'games/' + selectGame.value + '/index.html';});
  const tournament = el('details', '', play);
  el('summary', 'Party-Meisterschaft starten', tournament);
  let length = select(tournament,'Format',[...formats.map(([n, name]) => [n, name + ' · ' + n + ' Spiele']), ['custom','Individuelle Auswahl']]);
  const choices = el('fieldset', '', tournament);
  el('legend', 'Spiele auswählen', choices);
  const options = eligible().map(([game, label]) => {
    const input = el('input', '', el('label', label, choices), {type:'checkbox', value:game});
    return input;
  });
  choices.hidden = true;
  length.onchange = () => { choices.hidden = length.value !== 'custom'; };
  screenButton(tournament, 'Meisterschaft starten', () => {
    const pool = length.value === 'custom' ? eligible().filter(([game]) => options.some(o => o.value === game && o.checked))
      : eligible();
    const order = shuffle(pool).slice(0, length.value === 'custom' ? undefined : Number(length.value));
    if (!order.length) throw new Error('Wähle mindestens ein Spiel.');
    const cup = {...newTournament(getNames(), order), timerSeconds: timerValue()};
    return begin(order[0][0], 4, cup.names, cup);
  });
}
function displayTournament(parent, raw) {
  if (!raw) return;
  const cup = tournamentData(raw);
  const box = el('details', '', parent, {class:'panel'});
  box.open = state.phase === 'finished';
  el('summary', 'Meisterschaft · ' + cup.names.map((name, i) => name + ' ' + cup.points[i]).join(' : '), box);
  const list = el('ol', '', box);
  for (const result of cup.history) {
    el('li', result.game + ' · ' + (result.winner === -1 ? 'unentschieden' : result.winner === -2 ? 'übersprungen' : cup.names[result.winner]), list);
  }
  if (cup.i === cup.games.length) el('h2', '🏆 ' + cup.names[winnerOf(cup.points)] + ' gewinnt die Meisterschaft!', box, {class:'podium'});
  else el('p', 'Nächstes Spiel: ' + cup.games[cup.i][1], box);
}
function resultView() {
  drawScoreboard(play);
  if (state.summary?.message) el('h3', state.summary.message, play);
  if (state.summary?.details?.length) {
    const list = el('ul','',play);
    for (const [name,text] of state.summary.details) el('li', name + ' · ' + text, list);
  }
  if (state.summary?.source) link('Quelle zur Lösung', state.summary.source, play);
  if (state.phase === 'reveal' && lastFeedback !== state.step) {
    lastFeedback = state.step;
    if (state.game === 'bomb') PartyFX.sound('end');
    else if (!host() && state.summary?.points && Object.hasOwn(state.summary.points, uid)) PartyFX.sound(state.summary.points[uid] > 0 ? 'right' : 'wrong');
  }
  if (state.phase === 'finished') {
    const winner = winnerOf(state.scores);
    const standalone = ['my-imposter','my-drinks','match'].includes(state.game);
    el('h2', standalone ? 'Partie beendet' : winner === -1 ? 'Unentschieden' : '🏆 ' + state.teams[winner] + ' gewinnt!',
      play, {class:'podium'});
  }
  displayTournament(play,state.tournament);
  if (state.phase === 'reveal' && automatic.has(state.game)) el('p','',play,{id:'reveal-clock',class:'badge'});
  if (!host()) { el('p','Warte auf die nächste Runde.',play); return; }
  const buttons = el('div','',play,{class:'actions'});
  if (state.phase === 'reveal' && state.game === 'my-hits') {
    el('p','Nächsten Song im Hit-Duell-Fenster starten.',buttons);
    button('Hit-Duell-Fenster öffnen',openHit,buttons);
    screenButton(buttons,'Partie abschließen',()=>finishMatch());
  } else if (state.phase === 'reveal') {
    screenButton(buttons, state.index + 1 >= state.total ? 'Partie abschließen' : 'Nächste Runde', nextRound);
  } else {
    const cup = tournamentData(state.tournament);
    if (cup && cup.i < cup.games.length) screenButton(buttons, cup.games[cup.i][1] + ' starten',
      () => begin(cup.games[cup.i][0], 4, cup.names, cup));
    screenButton(buttons, 'Zur Spielauswahl', resetGame, {class:'secondary'});
  }
}
async function resetGame() {
  const before = state;
  if (before.phase !== 'finished' && !confirm('Laufende Partie abbrechen?')) return;
  await room.transition(before, {rev:before.rev, teams:before.teams, game:before.game, phase:'idle'});
  const changes = {};
  oldCleanup(before, changes);
  if (Object.keys(changes).length) await room.patch(changes);
}
function render(force = false) {
  if (!state || meta?.closed || rosterPanel.hidden) return;
  const key = state.rev + '/' + Boolean(host());
  if (!force && lastRender === key) return;
  lastRender = key;
  art?.close();
  art = null;
  stopFlash?.();
  stopFlash = null;
  play.replaceChildren();
  el('h2', games[state.game][0], play);
  if (state.phase === 'idle') {
    if (host()) setupGame();
    else el('p', 'Warte auf die Spielauswahl. Markiere dich unten als bereit.', play);
    drawRoster();
    return;
  }
  if (['reveal','finished'].includes(state.phase)) { resultView(); return; }
  drawScoreboard(play);
  if (state.game === 'flash') { flashView(); return; }
  if (state.game === 'my-hits' && host()) { hitHostView(); return; }
  const data = state.data || {};
  if (state.game === 'my-hits' && state.phase === 'hit-wait') {
    el('p','Der Gastgeber bereitet die Spotify-Wiedergabe vor.',play);
    return;
  }
  const position = state.game === 'my-hits' ? 'Song ' + data.marker : 'Runde ' + (state.index + 1) + (state.total ? ' / ' + state.total : '');
  el('p', position, play, {class:'muted'});
  if (data.category) el('p', data.category + (data.level ? ' · Stufe ' + data.level + '/5' : ''), play, {class:'muted'});
  el('h3', data.prompt || 'Warte auf den Gastgeber.', play);
  if (data.unit) el('p','Einheit: ' + data.unit,play);
  if (data.history?.length) el('p', 'Schon genannt: ' + data.history.join(' · '), play);
  if (data.carrier) el('p', state.roster[data.carrier].name + ' ist dran.', play);
  if (state.chaosRules?.length) {
    const list = el('ul','',play);
    state.chaosRules.forEach(rule => el('li',rule.text,list));
  }
  const roleSlot = el('div','',play,{id:'private-role'});
  showRole(roleSlot);
  if (state.game === 'draw' && state.phase === 'answer') drawArt(play);
  if (state.deadline || state.game === 'bomb' || state.pausedRemaining) el('p','',play,{id:'countdown',class:'badge'});
  if (host()) {
    hostRoundView();
    if (state.tournament) displayTournament(play,state.tournament);
  } else controllerView();
  updateClock();
}
function flashView() {
  el('p','Die Reaktion wird für beide Teams auf dem gemeinsamen iPad gemessen.',play);
  if (!host()) return;
  const panel = el('div','',play);
  screenButton(panel, 'Runde starten', () => {
    panel.replaceChildren();
    stopFlash = PartyFlash.run(panel, state.teams, winner =>
      screenButton(panel, 'Rundenergebnis übernehmen', () => scoreScreen(winner)), state.index);
  });
  screenButton(play, 'Partie abbrechen', resetGame, {class:'secondary'});
}
function drawArt(parent) {
  const current = state.round;
  const drawer = uid === state.data.lead && !host();
  const surface = canvas(parent, drawer, value => {
    if (state.round !== current || state.phase !== 'answer') return;
    room.set('art/' + current, value).catch(error => message(friendly(error)));
  });
  const unsubscribe = room.listen('art/' + current, value => surface.show(value));
  art = {close() { unsubscribe(); surface.close(); }};
  if (drawer) button('Zeichnung löschen', surface.clear, parent, {class:'secondary'});
}
function syncLieOptions() {
  if (state?.data?.input !== 'lie-vote') return;
  document.querySelectorAll('#answer-form [data-option]').forEach(option => {
    option.disabled = Number(option.dataset.option) === playerRole?.excluded;
  });
}
function controllerView() {
  if (state.phase === 'prepare') {
    el('p', 'Warte auf den gemeinsamen Start.', play);
    return;
  }
  if (!activeInputs.includes(state.phase) || !state.expected?.[uid]) {
    el('p', state.phase === 'judge' ? 'Die Runde wird ausgewertet.' : 'Du schaust in diesem Zug zu.', play);
    return;
  }
  if (ownAnswer) { el('p','Antwort abgegeben.',play); return; }
  const form = el('form','',play,{id:'answer-form'});
  const step = state.step;
  const send = async val => {
    if (state.step !== step || !accepted(state, uid, val)) throw new Error('Bitte gib eine gültige Antwort ein.');
    await room.submit(state, val);
    await room.set('receipts/' + step + '/' + uid, true).catch(() => {});
    if (state.step === step) form.replaceWith(el('p','Antwort abgegeben.'));
  };
  const submit = value => run(() => send(value));
  const data = state.data;
  if (['choice','lie-vote','player','task'].includes(data.input)) {
    const actions = el('div','',form,{class:'actions'});
    const values = data.input === 'player'
      ? Object.entries(state.roster).filter(([id]) => state.game !== 'my-imposter' || id !== uid).map(([id,p])=>[id,p.name])
      : data.input === 'task' ? [['done','Geschafft'],['failed','Verloren'],['skip','Aussetzen']]
      : data.options.map((value,i)=>[String(i),value]);
    for (const [value,name] of values) button(name, () => submit(value), actions, {'data-option':value});
    syncLieOptions();
    return;
  }
  let read;
  if (data.input === 'city') {
    const fields = data.categories.map(label => field(form,label));
    fields.forEach(input => {input.maxLength=60;});
    read = () => JSON.stringify(fields.map(input => input.value.trim()));
  } else if (data.input === 'hit') {
    const places = data.years.map((year,index) => [index, index ? data.years[index-1] + ' bis ' + year : 'Vor ' + year]);
    places.push([data.years.length,'Nach ' + data.years.at(-1)]);
    const place = select(form,'Zeitstrahl-Lücke',places);
    const artist = field(form,'Interpret (optional)'), title = field(form,'Songtitel (optional)');
    artist.maxLength=title.maxLength=120;
    read = () => JSON.stringify([Number(place.value),artist.value.trim(),title.value.trim()]);
  } else if (data.input === 'list') {
    const input = el('textarea','',el('label','Bis zu fünf Tipps, je Zeile ein Tipp',form),{rows:'5',maxlength:'500'});
    read = () => input.value.trim();
  } else {
    const input = field(form,data.input === 'number' ? 'Deine Schätzung' : data.input === 'lie' ? 'Deine erfundene Antwort' : 'Deine Antwort');
    input.maxLength=120;
    input.autocomplete='off';
    if (data.input === 'number') input.inputMode='decimal';
    read = () => input.value.trim();
  }
  el('button','Verdeckt abgeben',form,{type:'submit'});
  form.onsubmit = event => {event.preventDefault(); submit(read());};
}
let judgeLoaded, judgingEntries;
function loadJudging() {
  const before = state;
  if (judgeLoaded === before.step) return;
  judgeLoaded = before.step;
  judgingEntries = null;
  room.read('entries/' + before.step).then(value => {
    if (state.step !== before.step || state.phase !== 'judge') return;
    judgingEntries = value || {};
    const panel = $('judgement');
    if (panel) judgePanel(panel);
  }).catch(error => { judgeLoaded = ''; message(friendly(error)); });
}
function judgePanel(panel) {
  panel.replaceChildren();
  if (judgingEntries === null || judgingEntries === undefined) { el('p','Eingaben werden geladen …',panel); return; }
  const before = state;
  const entries = Object.entries(judgingEntries);
  el('p', entries.length + ' versiegelte Eingaben vorliegend.',panel);
  if (before.game === 'city') {
    const invalid = [];
    for (const [uid, answer] of entries) {
      let words;
      try { words = JSON.parse(answer.value); } catch { continue; }
      if (!Array.isArray(words)) continue;
      for (const [index, text] of words.entries()) if (text && typeof text === 'string') {
        const input = el('input','',el('label',before.roster[uid].name + ' · ' + before.data.categories[index] + ' · ' + text,panel),{type:'checkbox'});
        invalid.push([uid + '/' + index,input]);
      }
    }
    if (invalid.length) el('p','Markiere thematisch ungültige Einträge. Den Anfangsbuchstaben prüft das Spiel.',panel);
    screenButton(panel,'Wertung veröffentlichen',()=>review({reject:invalid.filter(([,input])=>input.checked).map(([key])=>key)}));
  } else if (before.game === 'bomb') {
    el('p', entries[0]?.[1].value || 'Keine Eingabe.',panel);
    screenButton(panel,'Begriff akzeptieren',()=>review({}));
    screenButton(panel,'Ungültig oder Zeit abgelaufen',()=>review({expired:true}),{class:'secondary'});
  } else if (before.game === 'my-drinks' && before.data.input !== 'player') {
    const options = [['','Kein Strafpunkt'], ...Object.entries(before.roster).map(([id,p])=>[id,p.name])];
    const loser = select(panel,'Verlorene Challenge',options);
    for (const [id,entry] of entries) el('p',before.roster[id].name + ' · ' + ({done:'Geschafft',failed:'Verloren',skip:'Ausgesetzt'}[entry.value] || 'Ungültige Eingabe'),panel);
    screenButton(panel,'Auswerten',()=>review({loser:loser.value}));
    screenButton(panel,'Ohne Strafe aussetzen',()=>review({skip:true}),{class:'secondary'});
  } else if (['my-words','draw','mime'].includes(before.game)) {
    for (const [id,answer] of entries) el('p',before.roster[id].name + ' · ' + answer.value,panel);
    screenButton(panel,'Controller-Tipps werten',()=>review({}));
    screenButton(panel,'Mündlich erraten',()=>review({outcome:'hit'}),{class:'secondary'});
    screenButton(panel,'Nicht erraten',()=>review({outcome:'miss'}),{class:'secondary'});
    if (before.game === 'my-words') screenButton(panel,'Tabuwort gesprochen',()=>review({outcome:'taboo'}),{class:'secondary'});
  } else screenButton(panel,'Auswertung veröffentlichen',()=>review({}));
}
function hostRoundView() {
  const before = state;
  const panel = el('div','',play,{class:'actions'});
  if (state.phase === 'prepare') screenButton(panel, state.game === 'my-imposter' ? 'Geheime Abstimmung eröffnen' : 'Countdown starten', prepare);
  if (activeInputs.includes(state.phase)) {
    screenButton(panel, state.game === 'bomb' ? 'Begriff prüfen' : 'Eingaben schließen', lock);
    if (automatic.has(state.game)) {
      el('p','',panel,{id:'receipt-count'});
      if (state.deadline || state.pausedRemaining) screenButton(panel,state.pausedRemaining ? 'Timer fortsetzen' : 'Timer pausieren', () => room.transition(before, {...before, deadline: before.pausedRemaining ? Date.now()+clockOffset+before.pausedRemaining : 0, pausedRemaining: before.pausedRemaining ? null : Math.max(1,before.deadline-Date.now()-clockOffset)}), {class:'secondary'});
    }
    if (state.game === 'my-drinks' && ['Regelchaos','Verbotenes Wort'].includes(state.data.category)) {
      screenButton(panel,'Chaos-Regel aktivieren',async () => {
        const rule = state.data.category === 'Verbotenes Wort' ? state.roster[state.data.lead].name + ' sagt nicht „' + state.data.prompt + '“.' : state.data.prompt;
        const rules = (before.chaosRules || []).filter(r => r.text !== rule);
        await room.transition(before,{...before,chaosRules:[...rules,{text:rule,until:before.index+3}].slice(-3)});
      },{class:'secondary'});
    }
  }
  if (state.game === 'my-drinks' && state.chaosRules?.length) {
    const offender = select(panel,'Regelverstoß von',Object.entries(before.roster).map(([id,p])=>[id,p.name]));
    screenButton(panel,'+1 Strafpunkt',()=>room.transition(before,{...before,
      playerScores:{...before.playerScores,[offender.value]:(before.playerScores[offender.value] || 0)-1}}),{class:'secondary'});
  }
  if (state.phase === 'judge') {
    const judgeBox = el('div','',play,{id:'judgement'});
    loadJudging();
    judgePanel(judgeBox);
  }
  screenButton(panel, 'Partie abbrechen', resetGame, {class:'secondary'});
}
function updateClock() {
  if (!state || meta?.closed || !connected) return;
  const clock = $('countdown');
  if (automatic.has(state.game)) {
    const now = Date.now() + clockOffset;
    if (state.phase === 'reveal') {
      if (revealSeen !== state.step) { revealSeen = state.step; revealAt = state.revealUntil || now + 6000; }
      const remaining = Math.max(0, Math.ceil((revealAt-now)/1000));
      const label = $('reveal-clock'); if (label) label.textContent = 'Weiter in ' + remaining + ' s';
      if (host() && !busy && !remaining) void run(nextRound);
      return;
    }
    if (host() && state.phase === 'judge' && !busy) { void run(() => review({})); return; }
    if (activeInputs.includes(state.phase)) {
      const expected = Object.keys(state.expected || {});
      const count = expected.filter(id => receipts[id] === true).length;
      const label = $('receipt-count'); if (label) label.textContent = count + ' / ' + expected.length + ' Antworten abgegeben';
      if (state.pausedRemaining) { if (clock) clock.textContent = 'Timer pausiert'; return; }
      if (host() && !busy && expected.length && count === expected.length) { void run(lock); return; }
    }
  }
  if (state.game === 'bomb' && state.phase === 'answer' && host() && state.round) {
    const before = state;
    if (pendingPrevious !== before.round) {
      pendingPrevious = before.round;
      bombEnd = 0;
      room.read('secrets/' + before.round).then(secret => {if (state.round === before.round) bombEnd = secret?.explode || 0;});
    }
    if (bombEnd && bombEnd <= Date.now() + clockOffset && !busy) {
      void run(async () => { PartyFX.sound('end'); await lock(); await review({expired:true}); });
    }
  }
  if (state.game === 'bomb' && clock && state.phase === 'answer') clock.textContent = '💣 Die Bombe tickt';
  if (!state.deadline || !activeInputs.includes(state.phase)) return;
  const remaining = Math.max(0, Math.ceil((state.deadline - Date.now() - clockOffset) / 1000));
  if (clock) clock.textContent = remaining ? remaining + ' s' : 'Zeit abgelaufen';
  if (host() && remaining <= 5 && remaining > 0 && tickAt !== state.step + remaining) {
    tickAt = state.step + remaining; PartyFX.sound('tick');
  }
  if (!remaining && host() && !busy) void run(async () => {
    PartyFX.sound('end');
    await lock();
    if (state.game === 'my-drinks' && state.phase === 'judge') await review({});
  });
}
let bombEnd = 0;

function hitHostView() {
  el('p','Die Playlist und Wiedergabe bleiben im Hit-Duell-Fenster. Smartphone-Eingaben werden hier freigegeben.',play);
  button('Hit-Duell-Fenster öffnen', openHit, play);
  if (state.phase === 'answer') screenButton(play,'Song-Tipps schließen',lock);
  if (state.phase === 'judge') {
    const before = state;
    screenButton(play,'Smartphone-Tipp übernehmen',async () => {
      const entries = await room.read('entries/' + before.step);
      const first = Object.entries(entries || {}).filter(([uid, entry])=>accepted(before,uid,entry.value))
        .sort((a,b)=>a[1].at-b[1].at)[0];
      if (!first) throw new Error('Kein gültiger Tipp. Löse den Song am Hauptgerät auf.');
      sendHit({type:'placement',marker:before.data.marker,value:JSON.parse(first[1].value)});
      message('Tipp an das Hit-Duell-Fenster gesendet.');
    });
  }
  screenButton(play,'Partie abbrechen',resetGame,{class:'secondary'});
}
function sendHit(value) {
  hitChannel?.postMessage({...value, matchId:state.matchId});
  if (!hitChannel && hitTab && !hitTab.closed) hitTab.postMessage({...value,matchId:state.matchId},location.origin);
}
function openHit() {
  if (hitTab && !hitTab.closed && hitMatch === state.matchId) { hitTab.focus(); return; }
  const url = new URL('games/my-hits/index.html', location.href);
  url.searchParams.set('partyHit',state.matchId);
  storage.write('partyHitNames/' + state.matchId,state.teams);
  initHitConnection();
  hitMatch=state.matchId;
  hitTab = window.open(url.href,'my-party-hit-' + state.matchId);
  if (!hitTab) message('Der Browser hat das Hit-Duell-Fenster blockiert. Erlaube Pop-ups für My-Party.');
}
function initHitConnection() {
  hitChannel?.close();
  if ('BroadcastChannel' in window) {
    hitChannel = new BroadcastChannel('my-party-hit-' + state.matchId);
    hitChannel.onmessage = event => receiveHit(event.data);
  }
}
function receiveHit(data) {
  if (!host() || state.game !== 'my-hits' || state.phase === 'finished' || data?.matchId !== state.matchId) return;
  if (data.type === 'hello') { sendHit({type:'hello'}); return; }
  const before = state;
  const validScores = Array.isArray(data.scores) && data.scores.length === 2 && data.scores.every(Number.isFinite);
  const tokens = Array.isArray(data.tokens) && data.tokens.length === 2 && data.tokens.every(Number.isFinite) ? data.tokens : before.tokens || [3,3];
  const sync = async () => {
    if (data.type === 'song' && Array.isArray(data.years) && data.years.length && [0,1].includes(data.team)) {
      if (before.data?.marker === data.marker) return;
      const expected = Object.fromEntries(Object.entries(before.roster || {}).filter(([,p])=>p.team === data.team).map(([id])=>[id,true]));
      const next = {...before, phase:'answer', step:id(), deadline:0, expected, tokens, scores:validScores ? data.scores : before.scores,
        data:{input:'hit', prompt:before.teams[data.team] + ' ordnet den Song ein.', years:data.years, marker:data.marker}, summary:null};
      await room.transition(before,next);
      if (before.step) await room.set('entries/' + before.step,null).catch(() => {});
    } else if (data.type === 'resolve' && before.data?.marker === data.marker && before.phase !== 'reveal') {
      if (!validScores) return;
      const next = {...before, scores:data.scores, tokens, phase:'reveal', summary:{message:String(data.message).slice(0,400)}, deadline:0};
      await room.transition(before,next);
      if (data.finished) await finishMatch(data.scores);
    } else if (data.type === 'finish' && validScores) {
      await finishMatch(data.scores);
    }
  };
  if (busy) setTimeout(()=>receiveHit(data),180);
  else void run(sync);
}
window.addEventListener('message', event => {
  if (event.origin === location.origin && event.source === hitTab) receiveHit(event.data);
});
const initialCode = normalizeCode(query.get('room') || saved?.code || '');
$('code').value = initialCode;
$('name').value = saved?.name || '';
$('create').onclick = () => run(() => enter(true));
$('enter').onsubmit = event => {event.preventDefault(); void run(() => enter(false));};
try {
  uid = await identity();
  $('create').disabled = $('join').disabled = false;
  message('Bereit. Erstelle einen Raum oder tritt mit deinem Code bei.');
  if (saved?.code === initialCode && saved.name && roomCodePattern.test(initialCode)) await run(() => enter(false));
} catch (error) {
  message('Firebase-Anmeldung fehlgeschlagen. ' + friendly(error) + ' Lokale Spiele bleiben verfügbar.');
}
