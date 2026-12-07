import {el, select} from './js/ui.js';
const {storage, clean, log, reset}=PartyCore;
const root=document.querySelector('#stats');
const $=id=>document.getElementById(id);
const gameTitle=key=>PartyCatalog.games[key]?.[0] || key;
let gameFilter='all';
function resultsFor(scores) {
  const highest=Math.max(...scores);
  const leaders=scores.filter(score=>Math.abs(score-highest)<1e-8).length;
  return scores.map(score=>Math.abs(score-highest)<1e-8?(leaders===1?'wins':'ties'):'losses');
}
function table(container,headers,rows,empty) {
  if (!rows.length) {el('p',empty,container);return;}
  const table=el('table','',el('div','',container,{class:'table-scroll'}),{class:'data-table'});
  const header=el('tr','',el('thead','',table));
  headers.forEach(caption=>el('th',caption,header,{scope:'col'}));
  const body=el('tbody','',table);
  for (const values of rows) {
    const row=el('tr','',body);
    values.forEach(value=>el('td',String(value),row));
  }
}
function aggregate(target,name,status,cup) {
  const key=clean(name);
  if (!key) return;
  const row=target.get(key)||{name,plays:0,wins:0,ties:0,losses:0,cups:0};
  if (cup) row.cups+=Number(status==='wins');
  else {row.plays++;row[status]++;}
  target.set(key,row);
}
function ranking(data) {
  return [...data.values()].sort((a,b)=>b.cups-a.cups||b.wins-a.wins||b.ties-a.ties||a.name.localeCompare(b.name,'de'))
    .map(x=>[x.name,x.plays,x.wins,x.losses,x.ties,x.cups,(x.plays?Math.round(100*x.wins/x.plays):0)+' %']);
}
function render() {
  root.replaceChildren();
  const all=log();
  const totals=el('section','',root,{class:'panel'});
  el('h2','Übersicht',totals);
  const selector=select(totals,'Alle Ergebnisse oder einzelnes Spiel',
    [['all','Alle Spiele'],...Object.entries(PartyCatalog.games).map(([id,info])=>[id,info[0]])],gameFilter);
  selector.onchange=()=>{gameFilter=selector.value;render();};
  const items=all.filter(item=>item.game===gameFilter||gameFilter==='all');
  const games=new Map(), people=new Map(), teams=new Map(), history=[];
  let matches=0,cups=0,draws=0;
  for (const entry of items) {
    if (!Array.isArray(entry.names)||!Array.isArray(entry.scores)||!entry.scores.every(Number.isFinite)||!entry.scores.length) continue;
    const scores=entry.scores;
    const outcomes=resultsFor(scores);
    const cup=entry.kind==='cup';
    if (cup) cups++;
    else {
      matches++; draws+=Number(outcomes.includes('ties'));
      const row=games.get(entry.game)||{matches:0,draws:0};
      row.matches++; row.draws+=Number(outcomes.includes('ties')); games.set(entry.game,row);
    }
    entry.names.forEach((name,i)=>aggregate(entry.kind==='player'?people:teams,name,outcomes[i],cup));
    for (const player of entry.players||[]) aggregate(people,player.name,outcomes[player.team],cup);
    const date=Date.parse(entry.time);
    history.push([Number.isFinite(date)?new Date(date).toLocaleString('de-DE'):'Älterer Eintrag',
      gameTitle(entry.game),entry.names.map((name,i)=>name+' '+(entry.game==='my-drinks' ? -scores[i]+' Strafpunkte' : Number(scores[i]).toLocaleString('de-DE',{maximumFractionDigits:2}))).join(' · ')]);
  }
  el('p',matches+' Partien · '+draws+' Unentschieden · '+cups+' Meisterschaften',totals);
  table(totals,['Spiel','Partien','Entschieden','Unentschieden'],[...games].map(([key,row])=>[gameTitle(key),row.matches,row.matches-row.draws,row.draws]),'Noch keine Spielergebnisse.');
  const columns=['Name','Partien','Siege','Niederlagen','Unentschieden','Meisterschaften','Siegquote'];
  const rankings=el('section','',root,{class:'panel'});
  el('h2','Team-Bestenliste',rankings);
  table(rankings,columns,ranking(teams),'Noch keine Teamstatistiken.');
  el('h2','Spieler-Bestenliste',rankings);
  table(rankings,columns,ranking(people),'Noch keine Spielerstatistiken.');
  const section=el('section','',root,{class:'panel'});
  el('h2','Spielverlauf',section);
  table(section,['Datum','Spiel','Endstand'],history,'Noch keine Ergebnisse gespeichert.');
}
function setVolume(value) {
  const level=Number(value)||0;
  storage.write('partyVolume',level);
  if (level) storage.write('partyLastVolume',level);
  $('volume').value=level; $('volume-value').textContent=level+' %';
  $('mute').textContent=level?'Stummschalten':'Ton einschalten';
}
$('volume').oninput=event=>setVolume(event.target.value);
$('mute').onclick=()=>setVolume(PartyFX.volume()?0:storage.read('partyLastVolume',45));
$('preview').onclick=()=>PartyFX.sound('win');
$('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,results:log()},null,2)],{type:'application/json'}));
  const anchor=document.createElement('a');
  anchor.href=url;anchor.download='my-party-statistiken.json';anchor.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
$('reset').onclick=()=>{if(confirm('Alle lokal gespeicherten Statistiken und den Spielverlauf löschen?')){reset();render();}};
setVolume(PartyFX.volume());render();
window.addEventListener('storage',render);
