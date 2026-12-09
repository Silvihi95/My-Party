const {fresh, mark, clean, shuffle, id} = PartyCore;
const bank = PartyDecks;
const integer = value => /^\d+$/.test(value || '') ? Number(value) : -1;
const decimal = value => {
  const input = String(value ?? '').trim().replace(',', '.');
  return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(input) && Math.abs(Number(input)) <= 1e15 ? Number(input) : NaN;
};
const format = value => Number(value).toLocaleString('de-DE', {maximumFractionDigits: 6});

function choose(key, items, identify = value => JSON.stringify(value)) {
  const value = fresh('room/' + key, items, identify)[0];
  mark('room/' + key, identify(value));
  return value;
}
function display(fact) {
  return `${fact[1]} · ${format(fact[2])}${fact[3] === 'Jahr' ? '' : ' ' + fact[3]}`;
}
function turnByTeam(roster, round) {
  const team = round % 2;
  const players = Object.keys(roster).filter(uid => roster[uid].team === team);
  return players[Math.floor(round / 2) % players.length] || Object.keys(roster)[round % Object.keys(roster).length];
}
function packet(input, prompt, options) {
  return {input, prompt, ...(options?.length ? {options} : {})};
}
function stage(state, phase, seconds = 0, expected = state.expected) {
  return {...state, phase, step: id(), expected, deadline: seconds ? Date.now() + seconds * 1000 : 0};
}
export function makeRound(state, roster, index) {
  const {game} = state;
  const keys = Object.keys(roster);
  const everybody = Object.fromEntries(keys.map(uid => [uid, true]));
  const lead = turnByTeam(roster, index);
  const team = roster[lead]?.team;
  const teammates = Object.fromEntries(keys.filter(uid => uid !== lead && roster[uid].team === team).map(uid => [uid, true]));
  const roles = {};
  let data, privateData = {}, expected = everybody, seconds = 0, phase = 'answer';
  switch (game) {
    case 'my-guess': {
      const [category, question, target, unit, source] = choose(game, bank.estimate, row => row[1]);
      data = {...packet('number', question), category, unit};
      privateData = {target, unit, source};
      break;
    }
    case 'my-quiz': {
      const [category, question, correct, wrong, level, source] = choose(game, bank.quiz, row => row[1]);
      const options = shuffle([correct, ...wrong]);
      data = {...packet('choice', question, options), category, level};
      privateData = {correct: options.indexOf(correct), source: source || '', correctText: correct};
      break;
    }
    case 'my-higher': {
      const comparable = bank.higher.filter(row => bank.higher.some(other => other !== row && other[0] === row[0] && other[3] === row[3]));
      const first = choose(game, comparable, row => row[1]);
      const second = choose(game + '/' + first[0] + '/' + first[3],
        bank.higher.filter(row => row[0] === first[0] && row[3] === first[3] && row[1] !== first[1]), row => row[1]);
      data = {...packet('choice', second[1] + ' im Vergleich zu ' + display(first), ['Höher', 'Niedriger', 'Gleich']), category: first[0]};
      privateData = {correct: second[2] > first[2] ? 0 : second[2] < first[2] ? 1 : 2, correctText: display(second)};
      break;
    }
    case 'match':
      data = packet('text', choose(game, bank.match));
      break;
    case 'top': {
      const [prompt, list] = choose(game, bank.top, row => row[0]);
      data = {...packet('list', prompt), category: 'Redaktionelle Rangliste', limit: 5};
      privateData = {list};
      break;
    }
    case 'city': {
      const letter = choose('city-letter', 'ABCDEFGHIKLMNOPRSTW');
      const categories = fresh('room/city', bank.city).slice(0, 5);
      categories.forEach(category => mark('room/city', JSON.stringify(category)));
      data = {...packet('city', 'Buchstabe ' + letter), categories, letter};
      seconds = 60;
      break;
    }
    case 'lie': {
      const [prompt, correctText, source] = choose(game, bank.lie, row => row[0]);
      data = packet('lie', prompt);
      privateData = {correctText, source: source || ''};
      break;
    }
    case 'my-imposter': {
      const imposter = shuffle(keys)[0];
      const word = choose(game, bank.imposter, row => row[1])[1];
      for (const uid of keys) roles[uid] = {text: uid === imposter ? 'Du bist der Imposter.' : 'Geheimer Begriff: ' + word};
      data = {...packet('waiting', 'Gebt reihum einen Hinweis. Beginnt bei ' + roster[lead].name + '.'), lead};
      privateData = {imposter, word};
      phase = 'prepare';
      break;
    }
    case 'my-words':
    case 'draw':
    case 'mime': {
      const card = choose(game, game === 'my-words' ? bank.taboo : bank[game], row => game === 'my-words' ? row[1] : row);
      const word = game === 'my-words' ? card[1] : card;
      roles[lead] = {text: word, ...(game === 'my-words' ? {forbidden: card[2]} : {})};
      const verb = game === 'draw' ? 'zeichne' : game === 'mime' ? 'spiele den Begriff vor' : 'erkläre den Begriff ohne die Tabuwörter';
      data = {...packet('text', roster[lead].name + ', ' + verb + '. Dein Team rät.'), lead, team};
      privateData = {word};
      expected = teammates;
      phase = 'prepare';
      break;
    }
    case 'bomb':
      data = {...packet('bomb', choose(game, bank.bomb)), lead, carrier: lead};
      privateData = {order: [...keys.slice(keys.indexOf(lead)), ...keys.slice(0, keys.indexOf(lead))]};
      expected = {[lead]: true};
      phase = 'prepare';
      break;
    case 'my-drinks': {
      const [category, task] = choose(game, bank.chaos, row => row.join('/'));
      const secret = category === 'Geheime Mission';
      const poll = category === 'Wer würde eher?';
      const other = keys[(keys.indexOf(lead) + 1) % keys.length];
      const next = category === 'Duell' ? roster[lead].name + ' gegen ' + roster[other].name + ' · ' + task
        : poll ? 'Wer würde eher ' + task + '?' : secret ? roster[lead].name + ' erhält eine geheime Mission.' : task;
      data = {...packet(poll ? 'player' : 'task', next), category, lead, other};
      if (secret) roles[lead] = {text: task};
      privateData = {task};
      expected = poll ? everybody : Object.fromEntries(keys.filter(uid => category === 'Kategorien-Battle' || uid === lead ||
        (category === 'Duell' && uid === other)).map(uid => [uid, true]));
      phase = category === '5-Sekunden-Challenge' ? 'prepare' : 'answer';
      break;
    }
    default:
      throw new Error('Das Spiel benötigt den gemeinsamen Bildschirm.');
  }
  return {state: stage({...state, index, roster, expected, data, round: id()}, phase, seconds, expected), privateData, roles};
}

export function startPrepared(state) {
  const {game, roster, data} = state;
  if (game === 'my-imposter') {
    const targets = Object.keys(roster);
    return stage({...state, data: {...data, input: 'player', targets}}, 'vote', 0);
  }
  if (game === 'bomb') {
    const duration = 14 + Math.floor(Math.random() * 19);
    return stage(state, 'answer', duration);
  }
  if (game === 'my-drinks') return stage(state, 'answer', 5);
  return stage(state, 'answer', 60);
}

export function accepted(state, uid, value) {
  if (typeof value !== 'string' || value.length > 500 || !value.trim() || !state.expected?.[uid]) return false;
  const data = state.data;
  switch (data.input) {
    case 'number': return Number.isFinite(decimal(value));
    case 'choice': return integer(value) >= 0 && integer(value) < (data.options?.length || 0);
    case 'player': return Boolean(state.roster?.[value]) && (state.game !== 'my-imposter' || uid !== value);
    case 'lie-vote': return integer(value) >= 0 && integer(value) < (data.options?.length || 0);
    case 'city': {
      try {
        const words = JSON.parse(value);
        return Array.isArray(words) && words.length === data.categories.length &&
          words.every(word => typeof word === 'string' && word.length <= 60);
      } catch { return false; }
    }
    case 'list': return value.split('\n').filter(word => word.trim()).length <= data.limit;
    case 'task': return ['done', 'failed', 'skip'].includes(value);
    case 'hit': {
      try {
        const entry = JSON.parse(value);
        return Array.isArray(entry) && entry.length === 3 && Number.isInteger(entry[0]) &&
          entry[0] >= 0 && entry[0] <= data.years.length &&
          entry.slice(1).every(text => typeof text === 'string' && text.length <= 120);
      } catch { return false; }
    }
    default: return value.length <= 120;
  }
}
function evaluateChoices(result, answers, correct) {
  for (const [uid, value] of Object.entries(answers)) result[uid] = Number(integer(value) === correct);
}
function tally(values) {
  return Object.values(values).reduce((counts, value) => ({...counts, [value]: (counts[value] || 0) + 1}), {});
}
function matching(result, answers) {
  const normalized = Object.fromEntries(Object.entries(answers).map(([uid, value]) => [uid, clean(value)]));
  const counts = tally(normalized);
  for (const [uid, value] of Object.entries(normalized)) result[uid] = Number(Boolean(value) && counts[value] > 1);
}
function matchKey(value) { return clean(value).replace(/^(der|die|das|ein|eine) /, ''); }

export function judge(state, secret, entries, action = {}) {
  const answers = Object.fromEntries(Object.entries(entries || {})
    .map(([uid, entry]) => [uid, entry.value])
    .filter(([uid, value]) => accepted(state, uid, value)));
  const points = Object.fromEntries(Object.keys(state.roster || {}).map(uid => [uid, 0]));
  const rows = Object.entries(answers).map(([uid, value]) => [state.roster[uid].name, value]);
  let message = '', teamPoints, next, nextPrivate, details = rows;
  const {game, data, collecting} = state;
  switch (game) {
    case 'my-guess': {
      const deviations = Object.fromEntries(Object.entries(answers).map(([uid, value]) => [uid, Math.abs(decimal(value) - secret.target)]));
      const best = Math.min(...Object.values(deviations));
      for (const [uid, difference] of Object.entries(deviations)) points[uid] = Number(difference === best);
      message = 'Lösung: ' + format(secret.target) + ' ' + (secret.unit || '');
      break;
    }
    case 'my-quiz':
    case 'my-higher':
      evaluateChoices(points, answers, secret.correct);
      message = 'Richtig: ' + secret.correctText;
      details = rows.map(([name, value]) => [name, data.options[integer(value)]]);
      break;
    case 'match':
      matching(points, answers);
      message = 'Gleiche Antworten geben jeweils einen Punkt.';
      break;
    case 'top': {
      const seen = [new Set(), new Set()];
      for (const [uid, value] of Object.entries(answers)) {
        const team = state.roster[uid].team;
        for (const word of value.split('\n')) {
          const index = secret.list.findIndex(item => matchKey(item) === matchKey(word));
          if (index >= 0 && !seen[team].has(index)) {
            seen[team].add(index);
            points[uid] += 10 - index;
          }
        }
      }
      teamPoints = seen.map(items => [...items].reduce((sum, index) => sum + 10 - index, 0));
      message = 'Redaktionelle Rangliste: ' + secret.list.join(' · ');
      break;
    }
    case 'city': {
      const players = Object.entries(answers).map(([uid, value]) => [uid, JSON.parse(value)]);
      for (let category = 0; category < data.categories.length; category++) {
        const valid = players.map(([uid, values]) => [uid, clean(values[category])])
          .filter(([uid, word]) => word.startsWith(clean(data.letter)) && !action.reject?.includes(uid + '/' + category));
        const count = tally(valid.map(([, word]) => word));
        for (const [uid, word] of valid) points[uid] += count[word] > 1 ? 5 : 10;
      }
      details = players.map(([uid, values]) => [state.roster[uid].name, values.map((value, i) => data.categories[i] + ' – ' + (value || '…')).join(' · ')]);
      message = 'Gültige Einzelantworten: 10 Punkte · Doppelte: 5 Punkte.';
      break;
    }
    case 'lie':
      if (collecting === 'answer') {
        const authors = shuffle(Object.keys(answers));
        const known = new Set([clean(secret.correctText)]);
        const options = [{text: secret.correctText, author: ''}];
        for (const uid of authors) {
          const key = clean(answers[uid]);
          if (!key || known.has(key)) continue;
          known.add(key);
          options.push({text: answers[uid], author: uid});
        }
        if (options.length === 1) {
          message = 'Keine zusätzliche Antwort. Richtig: ' + secret.correctText;
          details = [];
          break;
        }
        const ordered = shuffle(options);
        next = stage({...state, data: {...data, input: 'lie-vote', options: ordered.map(option => option.text)}}, 'vote', 0);
        nextPrivate = {...secret, options: ordered};
        break;
      }
      for (const [uid, value] of Object.entries(answers)) {
        const option = secret.options[integer(value)];
        if (!option || option.author === uid) continue;
        points[option.author || uid]++;
      }
      details = secret.options.map(option => [option.author ? state.roster[option.author].name : 'Wahrheit', option.text]);
      message = 'Richtig: ' + secret.correctText;
      break;
    case 'my-imposter':
      if (collecting === 'vote') {
        const counts = Object.entries(tally(Object.values(answers))).sort((a, b) => b[1] - a[1]);
        if (counts[0]?.[0] === secret.imposter && counts[0][1] > (counts[1]?.[1] || 0)) {
          next = stage({...state, data: {...data, input: 'text', prompt: 'Der Imposter hat einen letzten Tipp.'}}, 'guess', 0, {[secret.imposter]: true});
          nextPrivate = {...secret, votes: answers};
          break;
        }
        points[secret.imposter] = 1;
      } else {
        const won = matchKey(answers[secret.imposter]) === matchKey(secret.word);
        for (const uid of Object.keys(points)) points[uid] = Number(won ? uid === secret.imposter : uid !== secret.imposter);
      }
      message = `Imposter: ${state.roster[secret.imposter].name} · Begriff: ${secret.word}`;
      details = Object.entries(secret.votes || answers).map(([uid, target]) => [state.roster[uid].name, state.roster[target]?.name || target]);
      break;
    case 'my-words':
    case 'draw':
    case 'mime': {
      const won = Object.values(answers).some(value => matchKey(value) === matchKey(secret.word));
      const result = action.outcome === 'taboo' ? -1 : action.outcome === 'hit' || (!action.outcome && won) ? 1 : 0;
      teamPoints = [0, 0];
      teamPoints[data.team] = result;
      points[data.lead] = result;
      message = 'Gesucht: ' + secret.word;
      break;
    }
    case 'bomb': {
      const value = answers[data.carrier];
      const history = data.history || [];
      if (value && !action.expired && !history.some(word => clean(word) === clean(value))) {
        const carrier = secret.order[(secret.order.indexOf(data.carrier) + 1) % secret.order.length];
        next = {...stage({...state, data: {...data, carrier, history: [...history, value].slice(-50)}},
          'answer', 0, {[carrier]: true}), deadline: state.deadline};
        nextPrivate = secret;
        break;
      }
      if (value && !action.expired && !action.rejectBomb) {
        next = {...stage(state, 'answer', 0, state.expected), deadline: state.deadline};
        nextPrivate = secret;
        break;
      }
      const loser = state.roster[data.carrier].team;
      teamPoints = [Number(loser !== 0), Number(loser !== 1)];
      message = state.roster[data.carrier].name + ' hatte die Bombe.';
      break;
    }
    case 'my-drinks':
      if (data.input === 'player') {
        details = Object.entries(tally(Object.values(answers))).map(([uid, count]) => [state.roster[uid].name, String(count)]);
        message = 'Abstimmung ausgewertet.';
      } else {
        const timed = data.category === '5-Sekunden-Challenge';
        const competition = timed || ['Geheime Mission','Duell','Kategorien-Battle'].includes(data.category);
        const loser = action.loser;
        if (!action.skip && loser && Object.hasOwn(points, loser)) points[loser]--;
        else if (!action.skip && competition) {
          for (const [uid, value] of Object.entries(answers)) if (value === 'failed') points[uid]--;
          if (timed && !answers[data.lead]) points[data.lead]--;
        }
        message = data.category === 'Geheime Mission' ? 'Mission: ' + secret.task : 'Aufgabe beendet.';
        details = rows.map(([name, value]) => [name, {done: 'Geschafft', failed: 'Verloren', skip: 'Ausgesetzt'}[value]]);
      }
      break;
  }
  if (next) return {next, nextPrivate};
  return {points, teamPoints, message, details, source: secret.source || ''};
}
export function teamAverages(roster, points, eligible = roster) {
  return [0, 1].map(team => {
    const players = Object.keys(eligible).filter(uid => roster[uid]?.team === team);
    if (!players.length) return 0;
    return players.reduce((total, uid) => total + (points[uid] || 0), 0) / players.length;
  });
}
