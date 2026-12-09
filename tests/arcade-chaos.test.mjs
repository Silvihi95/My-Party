import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {circuits,trackFor} from '../arcade/kart-track.js';
import {athletes,conditions,pistes,riderAt,winterRoute,winterStep} from '../arcade/winter-physics.js';
import {chooseItem,flightHeight,itemTypes,raceItems} from '../arcade/race-items.js';
import {lines,voiced,voiceFor} from '../arcade/comment-lines.js';
import {commentaryDeck} from '../arcade/commentary.js';

const dt=1/120;
const racer=(s,x=0)=>({s,x,speed:30,item:null});
const game=(options={})=>raceItems({length:620,width:9,distance:r=>r.s,lane:r=>r.x,...options});
function evolve(system,racers,seconds,move=()=>{}){
  for(let i=0;i<Math.round(seconds/dt);i++){move();system.step(dt,racers);}
}

test('Kart: Boxen auf sechs Strecken, Abholung und Wiedererscheinen je Modus',()=>{
  for(const circuit of circuits){
    const track=trackFor(circuit),options={length:track.length,width:s=>track.at(s).width};
    const normal=game(options),chaos=game({...options,chaos:true});
    assert.ok(normal.boxes.length>15);
    assert.ok(chaos.boxes.length>=normal.boxes.length*2);
    for(const box of chaos.boxes)assert.ok(Math.abs(box.x)<track.at(box.s).width);
    assert.equal(game({...options,enabled:false}).boxes.length,0);
    for(const system of [normal,chaos]){
      const box=system.boxes[1],driver=racer(box.s,box.x);
      system.step(dt,[driver]);assert.ok(itemTypes[driver.item]);assert.equal(box.at-system.time,system===normal?7.3:4);
      driver.item=null;system.step(dt,[driver]);assert.equal(driver.item,null);
      evolve(system,[driver],(system===normal?7.3:4)+dt);
      assert.ok(driver.item);
    }
  }
});

test('Platzgewichtung begünstigt Aufhol-Items hinten und Defensive vorne',()=>{
  for(const style of ['kart','winter']){
    const count=(place,kind)=>Array.from({length:100},(_,i)=>chooseItem(style,place,6,(i+.5)/100))
      .filter(id=>itemTypes[id].kind===kind).length;
    assert.ok(count(5,'help')>=count(0,'help')*2);
    assert.ok(count(0,'guard')>=count(5,'guard')*2);
    for(const place of [0,2,5])assert.ok(count(place,'attack')>=20);
  }
});

test('Flugbahn und Treffer nach vorn und hinten, ohne Selbsttreffer oder Treffer auf der Nebenbahn',()=>{
  for(const [style,kind] of [['kart','ball'],['winter','snowball']])for(const direction of [1,-1]){
    const results=[];
    const system=game({style,onEvent:(name,data)=>results.push([name,data])});
    const owner=racer(190),target=racer(190+direction*15),outside=racer(target.s,5);
    owner.item=kind;assert.ok(system.use(owner,direction,[owner,target,outside]));
    const [shot]=system.projectiles;
    assert.equal(Math.sign(shot.velocity),direction);
    assert.ok(flightHeight(shot,shot.flight/2)>flightHeight(shot,0)+1.4);
    evolve(system,[owner,target,outside],1.6,()=>[owner,target,outside].forEach(r=>{r.s+=r.speed*dt;}));
    assert.deepEqual(results.map(([event])=>event),['throw','hit']);
    assert.equal(results[1][1].victim,target);
    assert.equal(owner.speed,30);assert.equal(outside.speed,30);
    assert.ok(target.speed<30);assert.equal(system.projectiles.length,0);
  }
});

test('Schild hält einen Treffer auf, Trefferpause verhindert Folgetreffer, Schnee meidet hohe Sprünge',()=>{
  const results=[],system=game({style:'winter',chaos:true,onEvent:name=>results.push(name)});
  const owner=racer(150),victim=racer(152);victim.item='thermos';
  system.use(victim,1,[owner,victim]);assert.ok(victim.shield>0&&victim.gripTime>0);
  function shoot(){
    owner.item='snowball';victim.s=owner.s+5;
    system.use(owner,1,[owner,victim]);evolve(system,[owner,victim],.4);
  }
  shoot();assert.ok(results.includes('block'));assert.equal(victim.speed,30);assert.equal(victim.shield,0);
  evolve(system,[owner,victim],.25);victim.air=5;shoot();assert.equal(victim.speed,30);
  victim.air=0;shoot();assert.equal(victim.speed,30*itemTypes.snowball.slow);
  shoot();assert.equal(victim.speed,30*itemTypes.snowball.slow);
  assert.equal(results.filter(event=>event==='hit').length,1);
});

test('KI hält Fernwaffen bis ein Ziel erreichbar ist und zielt auch rückwärts',()=>{
  for(const direction of [1,-1]){
    const system=game(),computer=racer(210),target=racer(210+direction*85);
    computer.item='confetti';
    evolve(system,[computer,target],2,()=>system.aiUse(computer,[computer,target],.01,2));
    assert.equal(computer.item,'confetti');
    target.s=computer.s+direction*16;target.x=5;
    evolve(system,[computer,target],1,()=>system.aiUse(computer,[computer,target],.01,2));
    assert.equal(computer.item,'confetti');
    target.x=0;let shot;
    evolve(system,[computer,target],1,()=>{system.aiUse(computer,[computer,target],.01,2);shot??=system.projectiles[0];});
    assert.equal(computer.item,null);assert.equal(Math.sign(shot.velocity),direction);
  }
  const system=game(),computer=racer(210);computer.item='turbo';
  evolve(system,[computer],1.5,()=>system.aiUse(computer,[computer],.1,2));
  assert.equal(computer.item,'turbo');
  evolve(system,[computer],1.5,()=>system.aiUse(computer,[computer],.005,2));
  assert.ok(computer.boost>0);
});

test('Winterchaos auf jeder Piste, Tempovorteil und klassische Fahrt ohne Boxen',()=>{
  for(const piste of pistes)for(const board of [false,true]){
    const route=winterRoute(piste,board?'cross':'downhill',board);
    const options={style:'winter',length:route.length,width:route.width,distance:r=>r.s,lane:r=>r.side};
    const system=game({...options,chaos:true}),classic=game({...options,enabled:false});
    assert.ok(system.boxes.length>=50);assert.equal(classic.boxes.length,0);
    const a=riderAt(0,athletes[0],true,board),b=riderAt(0,athletes[0],true,board);
    assert.equal(classic.use(a,1,[a,b]),false);
    b.item='wax';system.use(b,1,[a,b]);assert.ok(b.gripTime>0);
    evolve(system,[],1,()=>[a,b].forEach(d=>winterStep(d,{steer:0,gas:1,brake:0},route,conditions[1],dt)));
    assert.ok(b.speed>a.speed+5);
  }
});

test('Decks ohne Textdubletten, kein Wiederholen vor fünf passenden Zeilen und vollständige Sprachdateien',async()=>{
  const folder=new URL('../assets/arcade-voices/',import.meta.url),expected=[],allLines=new Set();
  for(const [game,events] of Object.entries(lines)){
    assert.ok(Object.values(events).flat().length>=40);
    assert.equal(new Set(voiced[game].map(event=>voiceFor(game,event).name)).size,3);
    const read=commentaryDeck(game,()=>.05);
    for(const [event,entries] of Object.entries(events)){
      for(const line of entries){assert.ok(!allLines.has(line),line);allLines.add(line);}
      const choices=Array.from({length:entries.length+1},()=>read(event));
      assert.equal(new Set(choices.slice(0,entries.length).map(x=>x.text)).size,entries.length);
      assert.notEqual(choices.at(-2).text,choices.at(-1).text);
      if(!voiced[game].includes(event))continue;
      const filename=`${game}-${event}.mp3`;
      assert.equal(choices.find(line=>line.file===filename).text,entries[0]);expected.push(filename);
      const bytes=await readFile(new URL(filename,folder));
      assert.ok(bytes.length>2500&&bytes.length<27000);
    }
  }
  assert.deepEqual((await readdir(folder)).sort(),expected.sort());
});
