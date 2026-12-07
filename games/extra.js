const root = document.querySelector('#play');
const core = PartyCore, bank = PartyDecks;
let timer, flashStop, round, scores, names, turn;
const rounds = mode === 'top' ? 5 : 10;
const decks = {};

function clear() {
  clearTimeout(timer);
  clearInterval(timer);
  flashStop?.();
  flashStop = null;
  root.replaceChildren();
}
function el(tag, text = '', parent = root) {
  const element = document.createElement(tag); element.textContent = text; parent.append(element); return element;
}
function btn(text, action, parent = root) {
  const button = el('button', text, parent);
  button.type = 'button'; button.onclick = action; return button;
}
function field(name, type = 'text', parent = root) {
  const input = el('input', '', el('label',name,parent));
  input.type = type; input.maxLength = 120; return input;
}
function board() {
  el('p', `${names[0]} ${scores[0]} : ${scores[1]} ${names[1]} · Runde ${round+1}/${rounds}`);
}
function next() {
  round++; turn = 1 - turn;
  if (round < rounds) { play(); return; }
  clear();
  Party.finish(scores,names);
  el('h2', scores[0] === scores[1] ? 'Unentschieden!' : names[scores[0] > scores[1] ? 0 : 1] + ' gewinnt!');
  el('p', scores.join(' : '));
  btn('Neu starten',setup);
}
function award(team, points = 1) { scores[team] += points; next(); }
function countdown(seconds, done) {
  const clock = el('h2', seconds + ' s');
  const end = Date.now() + seconds * 1000;
  let previous = seconds;
  timer = setInterval(() => {
    const left = Math.max(0,Math.ceil((end-Date.now())/1000));
    if (left === previous) return;
    previous=left;
    clock.textContent=left + ' s';
    if (left && left<=3) PartyFX.sound('tick');
    if (!left) { clearInterval(timer); PartyFX.sound('end'); done(); }
  }, 100);
}
function card() {
  const item = decks[mode][round];
  core.mark(mode, JSON.stringify(item));
  return item;
}

function perform() {
  const word = card();
  el('h2',names[turn] + ' ist dran');
  el('p','Nur die erklärende Person schaut auf den Begriff.');
  btn('Begriff anzeigen', () => {
    clear(); board(); el('h2',word);
    btn('Runde starten', async () => {
      clear(); board();
      if (mode === 'draw') {
        const {canvas} = await import('../js/drawing.js');
        const pad = canvas(root,true);
        btn('Zeichnung löschen',pad.clear);
      } else el('h2','Nur mit Gesten erklären!');
      countdown(60,() => {clear();board();el('h2','Zeit abgelaufen');btn('Weiter',next);});
      btn('Erraten!',() => {PartyFX.sound('right');award(turn);});
      btn('Nicht erraten',() => {PartyFX.sound('wrong');next();});
    });
  });
}
function bomb() {
  const subject = card();
  el('h2',subject);
  el('p','Nennt neue Begriffe aus der Kategorie. Startet die Bombe und reicht das Gerät reihum weiter.');
  btn('Bombe starten',() => {
    clear(); board(); el('h2',subject); el('p','💣 Die Bombe tickt.');
    timer=setTimeout(() => {
      clear(); board(); PartyFX.sound('end');
      el('h2','Zeit vorbei!');
      el('p','Welches Team hatte die Bombe?');
      names.forEach((name,i)=>btn(name,()=>award(1-i)));
    },8000+Math.random()*22000);
  });
}
function match() {
  const question = card();
  el('h2',question);
  el('p','Beide Teams geben verdeckt eine Antwort ein.');
  const fields = names.map(name=>field(name,'password'));
  btn('Auflösen',() => {
    const answers=fields.map(input=>input.value.trim());
    if (answers.some(value=>!value)) { fields[answers.findIndex(value=>!value)].focus(); return; }
    const same=core.clean(answers[0])===core.clean(answers[1]);
    clear(); board(); el('h2',answers.join(' / '));
    el('p',same?'Gleich gedacht!':'Unterschiedliche Antworten');
    btn('Gleichwertig · beide +1',() => {scores=scores.map(value=>value+1);PartyFX.sound('right');next();});
    btn('Nicht gleich · weiter',next);
  });
}
function city() {
  const letter = decks.letters[round];
  const topics = core.fresh(mode,bank.city).slice(0,5);
  topics.forEach(topic=>core.mark(mode,JSON.stringify(topic)));
  el('h2','Buchstabe ' + letter);
  el('p',topics.join(' · '));
  el('p','Schreibt auf Papier. Pro gültiger Einzelantwort 10 Punkte, pro doppelter Antwort 5.');
  btn('60 Sekunden starten',() => {
    clear(); board(); el('h2',letter+' · '+topics.join(' · '));
    countdown(60,() => {
      clear(); board(); el('h2','Auswerten');
      const fields=names.map(name=>field(name+' Punkte','number'));
      fields.forEach(input=>{input.min=0;input.max=50;input.step=5;input.value=0;});
      btn('Punkte übernehmen',() => {
        if (!fields.every(input=>input.reportValidity())) return;
        fields.forEach((input,i)=>{scores[i]+=Number(input.value);});
        next();
      });
    });
  });
}
function lie() {
  const [question,correct,source] = card();
  const decoys=[];
  function collect() {
    clear();board();el('h2',question);
    el('p',names[decoys.length] + ' erfindet eine Antwort. Alle anderen schauen weg.');
    const answer=field('Deine erfundene Antwort','password');
    btn('Verbergen',() => {
      const value=answer.value.trim();
      if (!core.clean(value) || core.clean(value)===core.clean(correct)) {
        answer.setCustomValidity('Bitte eine andere erfundene Antwort eingeben.');
        answer.reportValidity(); return;
      }
      decoys.push(value);
      if (decoys.length===2) vote(0);
      else collect();
    });
    answer.oninput=()=>answer.setCustomValidity('');
  }
  function vote(team) {
    clear();board();el('h2',question);
    el('p',names[team] + ' wählt die wahre Antwort.');
    const other=1-team;
    for (const [label,server] of core.shuffle([[correct,team],[decoys[other],other]])) {
      btn(label,() => {
        scores[server]++;
        if (team===0) { vote(1);return; }
        clear();board();el('h2','Richtig: ' + correct);
        if (source) {const link=el('a','Quelle zur Lösung');link.href=source;link.rel='noopener';link.target='_blank';}
        btn('Weiter',next);
      });
    }
  }
  collect();
}
function topRound() {
  const [question,answers]=card(), found=new Set();
  let attempts=0;
  el('h2',question);
  el('p','Redaktionell erstellte Rangliste');
  const status=el('p'), input=field('Euer Tipp');
  function update() {status.textContent=names[(turn+attempts)%2]+' ist dran · '+found.size+'/10 gefunden';}
  const submit=btn('Antwort prüfen',() => {
    if (!input.value.trim()) {input.focus();return;}
    const index=answers.findIndex(answer=>core.clean(answer)===core.clean(input.value));
    if (index>=0&&!found.has(index)) {
      found.add(index); scores[(turn+attempts)%2]+=10-index;
      el('p',answers[index]+' · '+(10-index)+' Punkte'); PartyFX.sound('right');
    } else {el('p','Dieser Tipp zählt nicht.');PartyFX.sound('wrong');}
    attempts++; input.value=''; update();
    if (attempts>=10||found.size===10) {
      input.disabled=submit.disabled=true;
      el('p','Rangliste: '+answers.join(' · '));
      btn('Weiter',next);
    } else input.focus();
  });
  input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();submit.click();}};
  update();
}
function play() {
  clear(); board();
  if (mode === 'draw' || mode === 'mime') perform();
  if (mode === 'flash') flashStop = PartyFlash.run(root,names,winner=>btn('Weiter',()=>award(winner)),round);
  if (mode === 'bomb') bomb();
  if (mode === 'match') match();
  if (mode === 'city') city();
  if (mode === 'lie') lie();
  if (mode === 'top') topRound();
}
function setup() {
  clear();
  el('h2','Spiel vorbereiten');
  const fields=Party.names(['Team 1','Team 2']).map((name,i)=>{
    const input=field('Team '+(i+1)); input.value=name; input.readOnly=Party.active;return input;
  });
  btn('Los geht’s',()=>{
    names=fields.map((input,i)=>input.value.trim()||'Team '+(i+1));
    Party.begin();round=0;turn=0;scores=[0,0];
    if (bank[mode]) decks[mode]=core.fresh(mode,bank[mode]);
    decks.letters=core.shuffle('ABCDEFGHIKLMNOPRSTW');
    play();
  });
}
setup();
