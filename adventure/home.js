import {arcadeGames} from '../arcade/catalog.js';
import {groups, party, escapes} from './catalog.js';
const classic = [
  ['my-hits',[3],1,12,25,'Musik','🎧'],
  ['my-guess',[1,2],1,12,15,'Wissen','🎯'],
  ['my-quiz',[1,2],1,12,20,'Wissen','🧠'],
  ['my-higher',[1,2],1,12,12,'Wissen','↕'],
  ['top',[0,2],2,12,15,'Wissen','🏅'],
  ['my-words',[0],2,12,15,'Kreativ','💬'],
  ['draw',[0,1],2,12,15,'Kreativ','🎨'],
  ['mime',[0,1],2,12,15,'Kreativ','🎭'],
  ['bomb',[0,1],2,12,10,'Duell','💣'],
  ['flash',[0,1],2,12,8,'Duell','⚡'],
  ['city',[0,1,2],2,12,20,'Kreativ','✏️'],
  ['my-imposter',[0,4],3,12,20,'Kreativ','🎩'],
  ['my-drinks',[0],2,12,20,'Kreativ','🎉'],
  ['lie',[0],3,12,20,'Kreativ','🤥'],
  ['match',[0,1],2,12,10,'Kreativ','💭']
].map(([id, categories, min, max, duration, type, icon]) => {
  const [title,, color, description] = PartyCatalog.games[id];
  return {title, description, color, categories, min, max, duration, type, icon, image: 'assets/adventure/cover-' + id + '.jpg', href: 'games/' + id + '/index.html', classic: true};
});
const additions = party.map(([id,title,description,categories,min,max,duration,type], i) =>
  ({title, description, categories, min, max, duration, type, icon: ['📋','💌','🧩','🗣️','✉️','🌘','🔎'][i],
    href: 'adventure/play.html?game=' + id, image: 'assets/adventure/cover-' + id + '.jpg', color: ['#aa5539','#983465','#5a518c','#716030','#925335','#394261','#305f69'][i]}));
const rooms = escapes.map(([id,title,description,from,duration,difficulty]) =>
  ({title, description, categories: [5], min: 1, max: 6, from, duration, difficulty, type: 'Rätsel',
    image: 'assets/adventure/cover-' + id + '.jpg', href: 'adventure/escape.html?room=' + id}));
const mystery = {title: 'My-Mystery', description: 'Entdecke zwölf Kriminalfälle und drei Spielmodi auf der eigenständigen Plattform.',
  categories: [4], min: 1, max: 20, type: 'Rätsel', icon: '🔍', color: '#79482f', image: 'assets/adventure/cover-mystery.jpg', href: 'adventure/mystery.html'};
const arcade = Object.entries(arcadeGames).map(([id, game]) => ({title: game.title, description: game.detail,
  categories: [6], min: 1, max: game.players, duration: game.minutes, type: 'Sport',
  image: `assets/arcade/${game.image||id+'.webp'}`, href: `arcade/index.html?game=${id}`}));
const karaoke = {title: "My-Karaoke", description: "Sing weiter! · Karaoke mit Notenbalken · Blind Karaoke. Eigene Songs importieren und Gesangsduelle starten.", categories: [0,1,3], min: 1, max: 4, duration: 10, type: "Musik", icon: "🎤", color: "#793f9b", image: "assets/adventure/cover-karaoke.jpg", href: "games/my-karaoke/index.html"};
const eclipse = {title: 'Projekt ECLIPSE', description: 'Erkunde einen abgeschotteten Forschungskomplex. Löse die Mission allein oder gemeinsam im Online-Team.',
  categories: [1,5], min: 1, max: 6, duration: 45, type: 'Rätsel',
  image: 'games/my-eclipse/intro-lab.jpg', href: 'games/my-eclipse/index.html'};
const games = [karaoke, ...classic, ...additions, mystery, eclipse, ...rooms, ...arcade];
const byId = id => document.getElementById(id);
if (['localhost', '127.0.0.1'].includes(location.hostname)) byId('lobby-link').search = 'emulator=1';
let category = -1;
const tabs = ['Alle Spiele', ...groups].map((title, index) => {
  const tab = document.createElement('button');
  tab.textContent = title;
  tab.onclick = () => { category = index - 1; render(); };
  byId('categories').append(tab);
  return tab;
});
byId('arcade-link').addEventListener('click', () => {
  for (const filter of document.querySelectorAll('.filters select')) filter.value = '';
  category = groups.indexOf('Arcade & Sport');
  render();
});
function card(game) {
  const node = document.createElement('article');
  node.className = game.classic ? 'card game' : 'card';
  const link = document.createElement('a');
  link.href = game.href;
  if (game === eclipse && ['localhost', '127.0.0.1'].includes(location.hostname)) link.search = 'emulator=1';
  const cover = document.createElement('div');
  cover.className = 'cover';
  cover.setAttribute('aria-hidden', 'true');
  if (game.image) {
    const img = new Image();
    img.src = game.image;
    img.loading = 'lazy';
    img.alt = '';
    cover.append(img);
  } else {
    cover.style.setProperty('--cover', game.color);
    cover.textContent = game.icon;
  }
  const body = document.createElement('div');
  body.className = 'card-body';
  const title = document.createElement('h3');
  title.textContent = game.title;
  const desc = document.createElement('p');
  desc.textContent = game.description;
  const meta = document.createElement('small');
  meta.textContent = game === mystery ? '1–20 Personen · 12 Fälle · 3 Spielmodi' : game.min ? [game.min + '–' + game.max + ' Personen', (game.from ? game.from + '–' : 'ca. ') + game.duration + ' Min.', game.difficulty || game.type].join(' · ') : '12 Fälle · 3 Spielmodi';
  body.append(meta, title, desc);
  link.append(cover, body);
  node.append(link);
  return node;
}
function render() {
  const players = Number(byId('players').value);
  const duration = Number(byId('duration').value);
  const type = byId('type').value;
  const visible = games.filter(game => (category === -1 || game.categories.includes(category)) &&
    (!players || game.min <= players && players <= game.max) &&
    (!duration || game.duration <= duration) && (!type || game.type === type));
  tabs.forEach((tab, index) => tab.setAttribute('aria-pressed', index - 1 === category));
  byId('count').textContent = visible.length === 1 ? '1 Spiel' : visible.length + ' Spiele';
  byId('games').replaceChildren(...visible.map(card));
  if (!visible.length) byId('games').textContent = 'Zu diesen Filtern gibt es keine Spiele.';
}
for (const filter of document.querySelectorAll('.filters select')) filter.addEventListener('change', render);
render();
