import assert from 'node:assert/strict';
import {test} from 'node:test';

const data=new Map();
globalThis.localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value)),removeItem:key=>data.delete(key)};
globalThis.window=globalThis;
globalThis.document={addEventListener(){}};
await import('../js/core.js');
await import('../js/catalog.js');
await import('../data/decks.js');
const {makeRound,accepted,judge,startPrepared,teamAverages}=await import('../js/rounds.js');
const {advance,newTournament,winnerOf}=await import('../js/championship.js');
const roster={zero:{name:'Alex',team:0},one:{name:'Bo',team:1},two:{name:'Kim',team:0}};
const asEntries=values=>Object.fromEntries(Object.entries(values).map(([uid,value])=>[uid,{value}]));

test('Inhaltsmengen, eindeutige Titel, Quizantworten und Tabuwörter',()=>{
  const counts={estimate:504,quiz:505,higher:300,draw:308,mime:308,match:208,bomb:150,city:100,imposter:300,taboo:300,chaos:306,lie:200,top:14};
  const titles={estimate:1,quiz:1,higher:1,imposter:1,taboo:1,lie:0,top:0};
  for (const [deck,count] of Object.entries(counts)) {
    assert.equal(PartyDecks[deck].length,count,deck);
    const keys=PartyDecks[deck].map(value=>typeof value==='string'?value:titles[deck]===undefined?value.join('|'):value[titles[deck]]);
    assert.equal(new Set(keys.map(PartyCore.clean)).size,count,deck);
  }
  for (const [,question,answer,options,level] of PartyDecks.quiz) {
    assert.equal(new Set([answer,...options].map(PartyCore.clean)).size,4,question);
    assert.ok(level>=1&&level<=5);
  }
  for (const [,word,forbidden] of PartyDecks.taboo) assert.equal(new Set(forbidden.map(PartyCore.clean)).size,5,word);
  for (const [,places] of PartyDecks.top) assert.equal(new Set(places.map(PartyCore.clean)).size,10);
});

test('Controller erzeugen vollständige Runden und keine öffentlichen Lösungen',()=>{
  for (const game of Object.keys(PartyCatalog.games).filter(id=>!['flash','my-hits'].includes(id))) {
    for(let i=0;i<36;i++){
      const packet=makeRound({game},roster,i);
      assert.deepEqual(JSON.parse(JSON.stringify(packet)),packet,game+' enthält nicht speicherbare Werte');
      assert.ok(packet.state.round && packet.state.step && packet.state.data.prompt,game);
      assert.ok(!('correct' in packet.state.data) && !('imposter' in packet.state.data) && !('word' in packet.state.data),game);
      if (packet.state.phase==='prepare') assert.ok(startPrepared(packet.state).phase!=='prepare');
    }
  }
});

test('Zahlen, gleiche Abweichung, Teamdurchschnitt, Daumenregel für Grenzwerte',()=>{
  const state={game:'my-guess',data:{input:'number'},roster,expected:{zero:true,one:true,two:true}};
  assert.equal(accepted(state,'zero','-1,5'),true);
  assert.equal(accepted(state,'zero','1e9'),false);
  assert.equal(accepted(state,'zero','Infinity'),false);
  const result=judge(state,{target:1,unit:'m'},asEntries({zero:'0,5',one:'1,5',two:'3'}));
  assert.deepEqual(result.points,{zero:1,one:1,two:0});
  assert.deepEqual(teamAverages(roster,result.points),[0.5,1]);
});

test('Imposter-Abstimmung, Ausschluss eigener Lüge, Stadt-Wertung und Tippverfügbarkeit',()=>{
  const expected={zero:true,one:true,two:true};
  const vote={game:'my-imposter',roster,expected,collecting:'vote',data:{input:'player'}};
  const decision=judge(vote,{imposter:'one',word:'Lampe'},asEntries({zero:'one',one:'zero',two:'one'}));
  assert.equal(decision.next.phase,'guess');
  assert.deepEqual(decision.next.expected,{one:true});
  assert.equal(judge({...decision.next,collecting:'guess'},decision.nextPrivate,asEntries({one:'Lampe'})).points.one,1);
  const lies=judge({game:'lie',roster,expected,collecting:'answer',data:{input:'lie'}},
    {correctText:'Kerze'},asEntries({zero:'Tisch',one:'Stuhl',two:'Lampe'}));
  const myIndex=lies.nextPrivate.options.findIndex(x=>x.author==='zero');
  const correct=lies.nextPrivate.options.findIndex(x=>x.author==='');
  const lieResult=judge({...lies.next,collecting:'vote'},lies.nextPrivate,asEntries({zero:String(myIndex),one:String(correct),two:String(myIndex)}));
  assert.deepEqual(lieResult.points,{zero:1,one:1,two:0});
  const city={game:'city',roster,expected,data:{input:'city',letter:'B',categories:['Stadt']}};
  const cityResult=judge(city,{},asEntries({zero:'["Berlin"]',one:'["Berlin"]',two:'["Bern"]'}));
  assert.deepEqual(cityResult.points,{zero:5,one:5,two:10});
});

test('Turnier vergibt 2/1 Punkte und ergänzt ein Entscheidungsduell',()=>{
  const initial=newTournament(['A','B'],[['draw','Kritzel-Duell'],['city','Stadt, Land, Chaos']]);
  const first=advance(initial,-1,[0,0]);
  assert.deepEqual(first.points,[1,1]);
  const second=advance(first,-1,[2,2]);
  assert.equal(second.games.at(-1)[0],'flash');
  assert.deepEqual(advance(second,0,[4,0]).points,[4,2]);
  assert.equal(winnerOf([1.3,1.300000000000001]),-1);
  assert.ok(!PartyCatalog.fair.includes('my-imposter'));
});
