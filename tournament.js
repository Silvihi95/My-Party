import {advance, award, eligible, formats, newTournament, normalizeTournament, winnerOf} from './js/championship.js';
import {button, el, field, link} from './js/ui.js';

const {storage, shuffle} = PartyCore;
const key = 'partyTournament';
const root = document.querySelector('#play');
let tournament = normalizeTournament(storage.read(key,null));
function save(value) { tournament=value; storage.write(key,tournament); render(); }
function continueTournament() {
  let current = normalizeTournament(storage.read(key,null));
  if (!current) return;
  if (current.pending) {
    current = advance(current,current.pending.winner,current.pending.scores);
  }
  if (current.i >= current.games.length && winnerOf(current.points) === -1) {
    current = {...current,games:[...current.games,['flash','Blitzduell · Entscheidungsduell']]};
  }
  if (current.i >= current.games.length && !current.completedAt) current.completedAt=Date.now();
  tournament=current;
  storage.write(key,current);
}
function start() {
  el('h2','Zwei Teams vorbereiten',root);
  el('p','Ein Sieg bringt zwei Turnierpunkte. Bei Unentschieden erhalten beide Teams einen Punkt.',root);
  const fields = el('div','',root,{class:'split'});
  const names = [0,1].map(i=>field(fields,'Team '+(i+1),'text','Team '+(i+1)));
  names.forEach(input=>{input.maxLength=40;});
  const getNames = () => names.map((input,i)=>input.value.trim()||'Team '+(i+1));
  const actions=el('div','',root,{class:'actions'});
  const candidates=eligible();
  for (const [size,name] of formats) button(name+' · '+size+' Spiele',()=>
    save(newTournament(getNames(),shuffle(candidates).slice(0,size))),actions);
  const details=el('details','',root);
  el('summary','Individuelle Spielauswahl',details);
  const box=el('fieldset','',details);
  el('legend','Geeignete Teamspiele',box);
  const checks=candidates.map(([game,name])=>el('input','',el('label',name,box),{type:'checkbox',value:game}));
  const order=el('input','',el('label','Reihenfolge auslosen',box),{type:'checkbox',checked:''});
  const status=el('p','',details,{role:'status'});
  button('Auswahl starten',()=>{
    const chosen=candidates.filter(([game])=>checks.some(check=>check.value===game&&check.checked));
    if (!chosen.length) {status.textContent='Wählt mindestens ein Spiel.';return;}
    save(newTournament(getNames(),order.checked?shuffle(chosen):chosen));
  },details);
  el('p','Wer ist der Imposter?, Party-Chaos und Gleich gedacht! laufen als Gruppenspiele außerhalb der Meisterschaft.',root,{class:'muted'});
}
function manual() {
  const box=el('details','',root);
  el('summary','Ergebnis manuell erfassen',box);
  for (const [i,name] of tournament.names.entries()) button('Sieg für '+name,()=>record(i),box);
  button('Unentschieden',()=>record(-1),box);
  button('Spiel überspringen',()=>record(-2),box,{class:'secondary'});
}
function record(winner) {
  tournament=advance(tournament,winner);
  if (tournament.i>=tournament.games.length) tournament.completedAt=Date.now();
  save(tournament);
}
function render() {
  root.replaceChildren();
  if (!tournament) {start();return;}
  const badges=el('div','',root,{class:'badges'});
  tournament.names.forEach((name,i)=>el('span',name+' · '+tournament.points[i]+' Punkte',badges,{class:'badge'}));
  if (tournament.history.length) {
    el('h2','Zwischenwertung',root);
    const history=el('ol','',root);
    for (const result of tournament.history) {
      const resultText=result.winner===-2?'übersprungen':result.winner===-1?'unentschieden':tournament.names[result.winner]+' gewinnt';
      el('li',result.game+' · '+resultText+(result.scores?' · '+result.scores.join(' : '):''),history);
    }
  }
  if (tournament.i>=tournament.games.length) {
    const winner=winnerOf(tournament.points);
    el('h2','🏆 '+tournament.names[winner]+' gewinnt die Meisterschaft!',root,{class:'podium'});
    if (tournament.completedAt>=storage.read('partyStatsReset',0)&&award(tournament)) PartyFX.celebrate();
  } else {
    const [game,name]=tournament.games[tournament.i];
    el('h2','Spiel '+(tournament.i+1)+' von '+tournament.games.length+' · '+name,root);
    link('Spiel öffnen →','games/'+game+'/index.html?duel='+encodeURIComponent(tournament.token),root);
    manual();
  }
  const actions=el('div','',root,{class:'actions'});
  button('Meisterschaft zurücksetzen',()=>{if(confirm('Gespeicherten Turnierstand löschen?'))save(null);},actions,{class:'secondary'});
}
continueTournament();render();
window.addEventListener('storage',event=>{
  if (event.key!==key) return;
  const previous=tournament?.token;
  tournament=normalizeTournament(storage.read(key,null));
  if (tournament?.pending) continueTournament();
  if (previous!==tournament?.token || !tournament) render();
});
