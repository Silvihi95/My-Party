import {party, escapes} from './catalog.js';
const {storage, clean} = PartyCore;
const key = 'partyAdventureNight/v1';
const panel = document.getElementById('night');
const all = [
  ...Object.entries(PartyCatalog.games).map(([id, [title]]) => [title, '../games/' + id + '/index.html']),
  ...party.map(([id, title]) => [title, 'play.html?game=' + id]),
  ...escapes.map(([id, title]) => [title, 'escape.html?room=' + id])
];
let night = storage.read(key, null);

function make(tag, text, parent = panel) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
function save() { storage.write(key, night); render(); }
function setup() {
  const form = make('form', '');
  form.className = 'stack';
  const label = make('label', 'Teamnamen, durch Kommas getrennt', form);
  const names = make('input', '', label);
  names.value = 'Team 1, Team 2';
  names.maxLength = 180;
  const list = make('ol', '', form);
  const select = make('select', '', make('label', 'Spiel zur Spielfolge hinzufügen', form));
  const queue = [];
  select.replaceChildren(...all.map(([title], index) => new Option(title, String(index))));
  const add = make('button', 'Hinzufügen', form);
  add.type = 'button';
  add.onclick = () => {
    const index = Number(select.value);
    queue.push(index);
    const line = make('li', all[index][0] + ' ', list);
    const remove = make('button', 'Entfernen', line);
    remove.type = 'button';
    remove.className = 'outline';
    remove.onclick = () => {
      queue.splice(Array.from(list.children).indexOf(line), 1);
      line.remove();
      add.disabled = false;
    };
    add.disabled = queue.length >= 12;
  };
  make('button', 'Partyabend starten', form);
  const feedback = make('p', '', form);
  feedback.setAttribute('role', 'status');
  form.onsubmit = event => {
    event.preventDefault();
    const teams = names.value.split(',').map(name => name.trim()).filter(Boolean);
    if (teams.length < 2 || teams.length > 4 || new Set(teams.map(clean)).size !== teams.length || teams.some(name => name.length > 40 || !clean(name))) {
      feedback.textContent = 'Gib zwei bis vier unterschiedliche Namen mit höchstens 40 Zeichen ein.';
      return;
    }
    if (!queue.length) {
      feedback.textContent = 'Füge mindestens ein Spiel hinzu.';
      return;
    }
    night = {teams, queue: queue.map(index => all[index]), points: teams.map(() => 0), history: []};
    save();
  };
}
function render() {
  panel.replaceChildren();
  if (!night) return setup();
  const next = night.queue[night.history.length];
  const standing = night.teams.map((team, i) => ({team, score: night.points[i]})).sort((a,b) => b.score - a.score);
  make('h2', next ? 'Zwischenstand' : 'Siegerehrung');
  const list = make('ul', '');
  standing.forEach(({team, score}) => make('li', team + ' · ' + score + ' Punkte', list));
  if (!next) {
    const winners = standing.filter(item => item.score === standing[0].score).map(item => item.team);
    make('p', (winners.length > 1 ? 'Geteilter Sieg · ' : 'Gewinnerteam · ') + winners.join(' und '));
    const reset = make('button', 'Neuen Partyabend planen');
    reset.onclick = () => { night = null; save(); };
    return;
  }
  make('h3', next[0] + ' · Spiel ' + (night.history.length + 1) + ' von ' + night.queue.length);
  const link = make('a', 'Spiel öffnen ↗');
  link.href = next[1];
  link.target = '_blank';
  link.rel = 'noopener';
  const form = make('form', '');
  form.className = 'stack';
  make('p', 'Markiere nach dem Spielen alle Teams auf Platz 1. Ein Sieg bringt zwei Punkte, ein geteilter Sieg einen Punkt pro markiertem Team.', form);
  const flags = night.teams.map(team => {
    const label = make('label', team, form);
    label.className = 'check';
    const box = document.createElement('input');
    box.type = 'checkbox';
    label.prepend(box);
    return box;
  });
  const result = make('button', 'Ergebnis werten', form);
  result.disabled = true;
  form.onchange = () => { result.disabled = flags.every(flag => !flag.checked); };
  form.onsubmit = event => {
    event.preventDefault();
    const total = flags.filter(flag => flag.checked).length;
    if (!total) return;
    night.points = night.points.map((points, i) => points + (flags[i].checked ? (total === 1 ? 2 : 1) : 0));
    night.history.push(next[0]);
    save();
    if (night.history.length === night.queue.length) PartyFX.celebrate();
  };
}
render();
