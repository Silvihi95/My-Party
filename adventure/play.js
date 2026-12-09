import {party, escapes} from './catalog.js';
import {rankings, personal, anonymous, alibis, stories, seeds} from './prompts.js';

const byId = id => document.getElementById(id);
const game = new URLSearchParams(location.search).get('game');
const entry = party.find(item => item[0] === game);
const {storage, fresh, mark, shuffle, clean} = PartyCore;
const stage = byId('stage');
let count = 0;
let players = [];
let pictureTeams = [];
let pictureScores = [];
let roundPlayed = 0;
let activePack = '';
let packs = storage.read('partyAdventurePacks/' + game, []);
const make = (tag, text, parent = stage) => {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
};
const clear = title => {
  stage.replaceChildren();
  if (title) make('h2', title);
};
const button = (text, action, parent = stage) => {
  const node = make('button', text, parent);
  node.type = 'button';
  node.onclick = action;
  return node;
};
function controls() {
  const node = make('div', '');
  node.className = 'controls';
  return node;
}
function input(label, submit, options = {}) {
  const form = make('form', '');
  form.className = 'stack';
  const fieldLabel = make('label', label, form);
  const field = make('input', '', fieldLabel);
  field.required = true;
  field.maxLength = options.max || 160;
  field.type = options.private ? 'password' : 'text';
  field.autocomplete = 'off';
  const send = make('button', options.button || 'Bestätigen', form);
  send.type = 'submit';
  form.onsubmit = event => {
    event.preventDefault();
    const value = field.value.trim();
    if (value) submit(value);
  };
  return field;
}
function nextCard(deck) {
  const pack = packs.find(item => item.name === activePack);
  const bank = pack ? pack.lines : deck;
  const key = 'adventure/' + game + '/' + activePack;
  const identify = value => typeof value === 'string' ? value : value[0];
  const value = fresh(key, bank, identify)[0];
  mark(key, identify(value));
  return value;
}
function result(title, points, details = []) {
  roundPlayed++;
  count += points;
  if (game === 'picture' && pictureTeams.length) {
    const team = (roundPlayed - 1) % pictureTeams.length;
    pictureScores[team] += points;
    details.push(pictureTeams[team] + ': +' + points + ' Punkte');
    if (roundPlayed === pictureTeams.length * 3) {
      const highest = Math.max(...pictureScores);
      const winners = pictureTeams.filter((_, i) => pictureScores[i] === highest);
      details.push((winners.length > 1 ? 'Geteilter Sieg · ' : 'Gewinnerteam · ') + winners.join(' und '));
      title = 'Siegerehrung';
    }
  }
  clear(title);
  details.forEach(detail => make('p', detail));
  byId('score').textContent = pictureTeams.length
    ? pictureTeams.map((team, i) => team + ': ' + pictureScores[i]).join(' · ')
    : 'Runden: ' + roundPlayed + ' · Punkte: ' + count;
  if (points) PartyFX.celebrate();
  if (title === 'Siegerehrung') button('Neue Partie', () => {
    roundPlayed = 0;
    count = 0;
    byId('score').textContent = '';
    setup();
  });
  else button('Nächste Runde', startRound);
}
function handoff(name, action) {
  clear('Gerät weitergeben');
  make('p', name + ' übernimmt. Alle anderen schauen weg.');
  button('Bereit', action);
}
function ranking() {
  const [theme, ...items] = nextCard(rankings);
  const queue = shuffle(items);
  const positions = Array(5).fill(null);
  function reveal() {
    clear(theme);
    const item = queue.shift();
    make('p', 'Wohin gehört „' + item + '“?');
    const slots = make('ol', '');
    positions.forEach((value, i) => {
      const row = make('li', '', slots);
      const slot = button(value || 'Hier einordnen', () => {
        positions[i] = item;
        if (queue.length) reveal();
        else result('Deine Rangliste steht', 0, positions.map((placed, index) => (index + 1) + '. ' + placed));
      }, row);
      slot.disabled = Boolean(value);
    });
  }
  reveal();
}
function know() {
  const question = nextCard(personal);
  const target = roundPlayed % players.length;
  const predictor = (target + 1) % players.length;
  handoff(players[target], () => {
    clear(question);
    input('Deine geheime Antwort', answer => handoff(players[predictor], () => {
      clear(question);
      input('Was hat ' + players[target] + ' geantwortet?', guess => {
        const summary = [players[target] + ': ' + answer, players[predictor] + ': ' + guess];
        if (clean(answer) === clean(guess)) return result('Treffer!', 1, summary);
        clear('Stimmen die Antworten sinngemäß überein?');
        summary.forEach(line => make('p', line));
        button('Ja', () => result('Treffer!', 1, summary), controls());
        button('Nein', () => result('Knapp daneben', 0, summary));
      }, {private: true});
    }), {private: true});
  });
}
function thought() {
  let words = [nextCard(seeds)];
  let turn = 0;
  const pair = [players[roundPlayed % players.length], players[(roundPlayed + 1) % players.length]];
  function step() {
    const values = [];
    function ask(index) {
      handoff(pair[index], () => {
        clear(words.join(' + '));
        make('p', 'Finde ein Wort, das zu allen sichtbaren Begriffen passt.');
        input('Deine Assoziation', answer => {
          values.push(answer);
          if (!index) return ask(1);
          if (clean(values[0]) === clean(values[1])) return result('Gleich gedacht!', 1, values);
          turn++;
          if (turn >= 5) return result('Fünf Annäherungen geschafft', 0, values);
          clear('Eure beiden Wörter');
          make('p', values.join(' + '));
          words = values;
          button('Damit weiterspielen', step);
        }, {private: true, max: 45});
      });
    }
    ask(0);
  }
  step();
}
function alibi() {
  const [scene,...questions] = nextCard(alibis);
  const answers = [[], []];
  const first = roundPlayed % players.length;
  const second = (first + 1) % players.length;
  clear('Das Alibi vorbereiten');
  make('p', scene);
  make('p', players[first] + ' und ' + players[second] + ' sprechen ihr Alibi ab. Das Ermittlerteam hört dabei weg und erhält anschließend das Gerät.');
  button('Verhöre beginnen', () => interview(0, 0));
  function interview(who, index) {
    const name = players[who ? second : first];
    if (who === 2) {
      clear('Die Verhöre vergleichen');
      questions.forEach((question, i) => {
        make('h3', question);
        make('p', players[first] + ': ' + answers[0][i] + ' · ' + players[second] + ': ' + answers[1][i]);
      });
      const row = controls();
      for (let points = 0; points <= questions.length; points++) {
        button(String(points), () => result('Ermittlungen abgeschlossen', points, [points + ' Widersprüche gefunden.']), row);
      }
      make('p', 'Wie viele Widersprüche hat das Ermittlerteam gefunden?');
      return;
    }
    const show = () => {
      clear(name + ' · Verhör');
      input(questions[index], answer => {
        answers[who].push(answer);
        if (index + 1 === questions.length) interview(who + 1, 0);
        else interview(who, index + 1);
      }, {private: true});
    };
    if (index) show();
    else handoff(name, show);
  }
}
function writer() {
  const question = nextCard(anonymous);
  const detective = roundPlayed % players.length;
  const authors = players.map((name, i) => ({name, i})).filter(item => item.i !== detective);
  const responses = [];
  function collect(index) {
    const author = authors[index];
    if (!author) return assign(shuffle(responses), []);
    handoff(author.name, () => {
      clear(question);
      input('Deine anonyme Antwort', text => {
        responses.push({...author, text});
        collect(index + 1);
      }, {private: true});
    });
  }
  function assign(queue, guesses) {
    if (!queue.length) {
      const total = guesses.filter(({response, guess}) => response.i === guess).length;
      return result(total + ' von ' + authors.length + ' richtig', total,
        guesses.map(({response, guess}) => '„' + response.text + '“ · von ' + response.name + ' · Tipp: ' + players[guess]));
    }
    clear(players[detective] + ' ermittelt');
    make('p', '„' + queue[0].text + '“');
    const row = controls();
    for (const author of authors.filter(item => !guesses.some(guess => guess.guess === item.i))) {
      button(author.name, () => assign(queue.slice(1), [...guesses, {response: queue[0], guess: author.i}]), row);
    }
  }
  collect(0);
}
function blackStories() {
  const [title, premise, solution] = nextCard(stories);
  clear(title);
  make('p', premise);
  make('p', 'Eine Person leitet und liest die Auflösung diskret. Alle anderen stellen Fragen, die mit Ja, Nein oder „spielt keine Rolle“ beantwortet werden können.');
  const dialog = make('dialog', '');
  make('h3', 'Nur für die Spielleitung', dialog);
  make('p', solution, dialog);
  button('Schließen', () => dialog.close(), dialog);
  button('Auflösung für Spielleitung', () => dialog.showModal());
  button('Fall auflösen', () => result('Fall abgeschlossen', 0, [solution]));
}
const crops = [
  ['lab', 18, 55], ['tomb', 69, 33], ['light', 37, 74], ['train', 61, 43], ['library', 75, 58],
  ['lab', 74, 42], ['tomb', 15, 72], ['light', 75, 29], ['train', 27, 65], ['library', 39, 39]
];
const searches = [
  ['train', 'Wo steht die Tischlampe, deren Licht sich im Zugfenster spiegelt?', [4]],
  ['library', 'Finde die Kugel, auf der man ganze Kontinente drehen könnte.', [5]],
  ['tomb', 'Suche den Eingang, der hinter der bemalten Wand in die Dunkelheit führt.', [5]],
  ['light', 'Finde den Dreh- und Angelpunkt der Wendeltreppe, rechts vom Messinginstrument.', [5]],
  ['lab', 'Beginne am Regal mit den Proben an der Rückwand. Folge ihm zum Feld unmittelbar rechts.', [1,2]],
  ['library', 'Finde erst das große gerahmte Bild und dann den Schreibtisch im unteren linken Bildbereich.', [1,6]],
  ['tomb', 'Finde erst das große Bild an der Rückwand und dann die beleuchtete Statue links in der Mitte.', [1,3]]
];
function picture() {
  const closeups = crops.map(item => [item.join('/'), 'crop', ...item]);
  const objects = searches.map(item => [item[1], 'object', ...item]);
  const [, type, room, x, y] = nextCard([...closeups, ...objects]);
  const title = escapes.find(item => item[0] === room)[1];
  const source = '../assets/adventure/' + room + '.jpg';
  clear(type === 'crop' ? 'Wo ist dieses Detail?' : 'Visuelle Spurensuche');
  if (pictureTeams.length) make('p', pictureTeams[roundPlayed % pictureTeams.length] + ' ist an der Reihe.');
  let targets;
  if (type === 'crop') {
    const sample = make('div', '');
    sample.className = 'crop';
    sample.setAttribute('role', 'img');
    sample.setAttribute('aria-label', 'Gesuchter Bildausschnitt');
    sample.style.backgroundImage = 'url(' + source + ')';
    sample.style.backgroundPosition = x + '% ' + y + '%';
    const col = Math.floor((.12 + .76 * x / 100) * 3);
    const row = Math.floor((.12 + .76 * y / 100) * 3);
    targets = [row * 3 + col];
  } else {
    make('p', x);
    targets = [...y];
  }
  const scene = make('figure', '');
  scene.className = 'scene';
  const img = make('img', '', scene);
  img.src = source;
  img.alt = title;
  const note = make('p', type === 'crop' ? 'Tippe auf das passende Bildfeld.' : 'Wähle die gesuchten Felder in der angegebenen Reihenfolge.');
  note.setAttribute('role', 'status');
  let attempts = 0;
  let current = 0;
  const buttons = [];
  for (let index = 0; index < 9; index++) {
    const target = button(String(index + 1), () => {
      if (index === targets[current]) {
        current++;
        if (current === targets.length) return result('Detail gefunden!', Math.max(1, 3 - attempts));
        buttons.forEach((key, j) => { key.disabled = j === index; });
        note.textContent = 'Richtig. Suche jetzt das nächste Detail.';
      } else {
        attempts++;
        target.disabled = true;
        note.textContent = 'Suche in einem anderen Feld weiter.';
      }
    }, scene);
    target.className = 'hotspot';
    target.style.left = (index % 3 + .5) * 100 / 3 + '%';
    target.style.top = (Math.floor(index / 3) + .5) * 100 / 3 + '%';
    target.setAttribute('aria-label', 'Bildfeld ' + (index + 1));
    buttons.push(target);
  }
}
function pictureSetup() {
  make('p', 'Spielt allein, gemeinsam oder als Duell mit bis zu vier Teams.');
  const field = make('label', 'Modus');
  const choice = make('select', '', field);
  choice.setAttribute('aria-label', 'Modus');
  choice.replaceChildren(new Option('Eine gemeinsame Runde', '0'),
    ...[2,3,4].map(teams => new Option(teams + ' Teams', String(teams))));
  button('Erste Runde', () => {
    pictureTeams = Array.from({length: Number(choice.value)}, (_, i) => 'Team ' + (i + 1));
    pictureScores = pictureTeams.map(() => 0);
    startRound();
  });
}
const games = {ranking, know, thought, alibi, writer, stories: blackStories, picture};
function startRound() { games[game](); }
function setup() {
  clear('Spiel starten');
  const min = entry[4];
  if (game === 'picture') return pictureSetup();
  if (['ranking', 'stories'].includes(game)) return button('Erste Runde', startRound);
  const form = make('form', '');
  form.className = 'stack';
  const label = make('label', 'Namen, durch Kommas getrennt', form);
  const names = make('input', '', label);
  names.value = Array.from({length: min}, (_, i) => 'Person ' + (i + 1)).join(', ');
  names.maxLength = 480;
  const feedback = make('p', '', form);
  make('button', 'Erste Runde', form);
  form.onsubmit = event => {
    event.preventDefault();
    players = names.value.split(',').map(name => name.trim()).filter(Boolean);
    if (players.length < min || players.length > entry[5] || new Set(players.map(clean)).size !== players.length ||
        players.some(name => name.length > 40 || !clean(name))) {
      feedback.textContent = 'Gib ' + min + ' bis ' + entry[5] + ' unterschiedliche Namen mit höchstens 40 Zeichen ein.';
      return;
    }
    startRound();
  };
}
function configurePack() {
  const choice = byId('pack-choice');
  const name = byId('pack-name');
  const lines = byId('pack-lines');
  const status = byId('pack-status');
  function selectPack() {
    activePack = choice.value;
    const pack = packs.find(item => item.name === activePack);
    name.value = pack?.name || '';
    lines.value = pack?.lines.join('\n') || '';
  }
  function refresh() {
    choice.replaceChildren(new Option('Standardpaket', ''), ...packs.map(pack => new Option(pack.name, pack.name)));
    choice.value = activePack;
    selectPack();
  }
  byId('custom').hidden = false;
  byId('pack-form').onsubmit = event => {
    event.preventDefault();
    const title = name.value.trim();
    const prompts = [...new Set(lines.value.split('\n').map(line => line.trim()).filter(Boolean))].slice(0, 150);
    if (!title || !prompts.length) return;
    packs = [...packs.filter(pack => pack.name !== title), {name: title, lines: prompts}];
    activePack = title;
    storage.write('partyAdventurePacks/' + game, packs);
    refresh();
    status.textContent = 'Paket gespeichert. Es gilt ab der nächsten Runde.';
  };
  byId('remove-pack').onclick = () => {
    if (!activePack) return;
    packs = packs.filter(pack => pack.name !== activePack);
    storage.write('partyAdventurePacks/' + game, packs);
    activePack = '';
    refresh();
    status.textContent = 'Paket gelöscht.';
  };
  choice.onchange = selectPack;
  refresh();
}
if (entry) {
  byId('title').textContent = document.title = entry[1] + ' · My-Party';
  byId('title').textContent = entry[1];
  byId('intro').textContent = entry[2];
  if (['know', 'writer', 'thought'].includes(game)) configurePack();
  setup();
} else {
  byId('title').textContent = 'Spiel nicht gefunden';
  make('p', 'Wähle ein Spiel aus der Spieleübersicht.');
}
