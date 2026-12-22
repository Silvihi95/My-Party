import {test} from 'node:test';
import assert from 'node:assert/strict';
import {circuits,trackFor} from '../arcade/kart-track.js';
import {controlsAI,drive,driverAt,raceOrder} from '../arcade/kart-physics.js';
import {athletes,conditions,pistes,riderAI,riderAt,winterRoute,winterStep} from '../arcade/winter-physics.js';
import {holes} from '../arcade/golf-courses.js';
import {golfBall,golfStep,strikeGolf} from '../arcade/golf-physics.js';
import {bowlingFrames,bowlingMarks,bowlingStep,pinRack,rollBall} from '../arcade/bowling-physics.js';
import {attack,hockeyAt,hockeyStep,malletGoal,rink} from '../arcade/hockey-physics.js';
const dt=1/120;
const clear={steer:0,gas:0,brake:0,action:0,jump:0,extra:0};

test('My-Kart: sechs geschlossene Rundkurse, Computerwertung, Kit-Unterschiede und vollständige Dreirundenrennen',()=>{
  assert.equal(circuits.length,6);
  for(const circuit of circuits){
    const track=trackFor(circuit);
    assert.deepEqual(track.at(0),track.at(track.length));
    const results=[0,2].map(level=>{
      const d=driverAt(0,0,null);let now=0;
      while(d.progress<track.length*3&&now<180){drive(d,controlsAI(d,track,level,now),track,dt);now+=dt;}
      assert.ok(d.progress>=track.length*3,circuit.name);
      return now;
    });
    assert.ok(results[0]>results[1],circuit.name);
  }
  const t=trackFor(circuits[0]), quick=driverAt(0,0,0), other=driverAt(1,1,1);
  for(let i=0;i<120;i++){drive(quick,{...clear,gas:1},t,dt);drive(other,{...clear,gas:1},t,dt);}
  assert.ok(quick.speed>other.speed);
  quick.speed=30;
  for(let i=0;i<100;i++)drive(quick,{...clear,gas:1,action:1,steer:.6},t,dt);
  drive(quick,{...clear,gas:1},t,dt);assert.ok(quick.boost>0);
  const speedBefore=quick.speed;for(let i=0;i<60;i++)drive(quick,{...clear,brake:1},t,dt);
  assert.ok(quick.speed<speedBefore);
  assert.ok(raceOrder({finished:17},{finished:0,progress:300})<0);
});

test('Wintersport: neun Pisten-/Disziplinkombinationen, Zeitstrafen und unterschiedliches Fahrgefühl',()=>{
  for(const piste of pistes)for(const mode of ['slalom','giant','downhill']){
    const route=winterRoute(piste,mode),d=riderAt(0,athletes[0],false,false);let time=0;
    while(d.s<route.length&&time<110){winterStep(d,riderAI(d,route,2,time),route,conditions[1],dt);time+=dt;}
    assert.ok(d.s>=route.length&&d.gate===route.gates.length);
    assert.equal(d.penalty,d.misses*(mode==='slalom'?3:4));
    assert.ok(d.misses<route.gates.length/2,`${piste.name} ${mode}`);
  }
  const a=riderAt(0,athletes[0],true,false),b=riderAt(0,athletes[0],true,true);
  a.speed=b.speed=16;
  for(let i=0;i<40;i++){winterStep(a,{...clear,steer:1},winterRoute(pistes[0],'downhill'),conditions[1],dt);winterStep(b,{...clear,steer:1},winterRoute(pistes[0],'free',true),conditions[1],dt);}
  assert.ok(a.lateral>b.lateral+1);
});

test('My-Snowboard: Kicker, saubere Grabs, Rail, Kombo und verpatzte Landung',()=>{
  const route=winterRoute(pistes[0],'park',true),d=riderAt(0,athletes[0],true,true);d.speed=16;d.s=92;d.side=-4;
  for(let i=0;i<200;i++)winterStep(d,{...clear,action:1},route,conditions[1],dt);
  assert.ok(d.score>=100&&d.combo===1);
  d.s=152;d.side=4;d.vy=d.air=0;
  for(let i=0;i<244;i++)winterStep(d,{...clear,action:1},route,conditions[1],dt);
  assert.ok(d.score>150&&d.combo>=2);
  d.air=.05;d.vy=-6;d.spin=90;d.grab=.4;
  for(let i=0;i<5;i++)winterStep(d,clear,route,conditions[1],dt);
  assert.equal(d.combo,0);
  assert.match(d.lastTrick,/verpatzt/);
});

test('Winterrennen: Abkürzungen und markierte Boosts belohnen die passende Spur',()=>{
  for(const piste of pistes){
    const route=winterRoute(piste,'downhill',true),cut=route.shortcut;
    route.boosts=route.boostPositions;
    const make=side=>{
      const rider=riderAt(0,athletes[0],true,false);
      Object.assign(rider,{side,s:cut.start+7,speed:30});return rider;
    };
    const inside=make(cut.side),outside=make(0),events=[];
    for(let i=0;i<75;i++){
      winterStep(inside,clear,route,conditions[1],dt,event=>events.push(event));
      winterStep(outside,clear,route,conditions[1],dt);
    }
    assert.ok(inside.s>outside.s+1&&events.includes('shortcut'),piste.name);
    const pad=route.boosts[0],boost=riderAt(0,athletes[0],true,true);
    Object.assign(boost,{s:pad.s-.12,side:pad.side,speed:27});
    winterStep(boost,clear,route,conditions[1],dt,event=>events.push(event));
    assert.ok(boost.boost>1&&events.includes('boost'));
  }
});

function golfSolution(hole){
  let frontier=[{...hole.tee,clock:0}];
  for(let shots=1;shots<=8;shots++){
    const candidates=new Map();
    for(const point of frontier){
      const straight=Math.atan2(hole.cup.x-point.x,hole.cup.z-point.z);
      const offsets=shots===1?[0,-.12,.12,-.26,.26,-.43,.43,-.65,.65,-.95,.95,-1.34,1.34]:[0,-.09,.09,-.24,.24,-.41,.41,-.70,.70,-1.1,1.1,-1.55,1.55];
      for(const offset of offsets)for(let power=.14;power<=1.02;power+=.073){
        const ball=golfBall(point);strikeGolf(ball,straight+offset,power);
        let t=point.clock;
        for(let i=0;i<900&&ball.state==='rolling';i++){t+=dt;golfStep(ball,hole,dt,t);}
        if(ball.state==='holed')return shots;
        if(ball.state!=='ready')continue;
        const token=Math.round(ball.x/.4)+':'+Math.round(ball.z/.44);
        if(!candidates.has(token))candidates.set(token,{x:ball.x,z:ball.z,clock:t+.19,dist:Math.hypot(ball.x-hole.cup.x,ball.z-hole.cup.z)});
      }
    }
    frontier=[...candidates.values()].sort((a,b)=>a.dist-b.dist).slice(0,12);
    if(!frontier.length)return Infinity;
  }
  return Infinity;
}

test('My-Minigolf: alle 18 Bahnen in höchstens acht simulierten Schlägen vollständig lösbar',()=>{
  assert.equal(holes.length,18);
  for(const hole of holes)assert.ok(golfSolution(hole)<=8,`Bahn ${hole.id+1}: ${hole.name}`);
});

test('My-Minigolf: Bande, Rampe, Loch und Wasser ändern den physischen Zustand',()=>{
  const basin=holes[2],water=golfBall({x:-2.8,z:6.4});strikeGolf(water,0,.2);golfStep(water,basin,dt,0);assert.equal(water.state,'water');
  const r=holes[5],ramp=golfBall({x:0,z:5.0});strikeGolf(ramp,0,.5);golfStep(ramp,r,dt,0);assert.ok(ramp.y>0);
  const rebound=golfBall({x:holes[0].width/2-.21,z:3});strikeGolf(rebound,Math.PI/2,.7);
  for(let i=0;i<12;i++)golfStep(rebound,holes[0],dt,i*dt);assert.ok(rebound.vx<0);
  const cup=golfBall({x:1.3,z:11.0});strikeGolf(cup,0,.12);for(let i=0;i<160;i++)golfStep(cup,holes[0],dt,i*dt);assert.equal(cup.state,'holed');
});

test('My-Bowling: perfekte Spiele, Spares, offene Frames und Bonuswürfe nach klassischen Regeln',()=>{
  assert.equal(bowlingFrames(Array(12).fill(10)).score,300);
  assert.equal(bowlingFrames(Array(21).fill(5)).score,150);
  assert.equal(bowlingFrames(Array.from({length:20},(_,i)=>i%2?0:9)).score,90);
  assert.deepEqual(bowlingFrames([...Array(18).fill(0),0,10,8]).frames.at(-1).balls,[0,10,8]);
  assert.equal(bowlingMarks(bowlingFrames([...Array(18).fill(0),0,10,8]).frames.at(-1)),'– / 8');
  assert.equal(bowlingFrames([...Array(18).fill(0),10,7]).finished,false);
  assert.equal(bowlingFrames([...Array(18).fill(0),10,7,3]).score,20);
});

test('My-Bowling: realistischer Gutter, ein wirksamer Drall und Pin-Kettenreaktion',()=>{
  function simulate(x,angle,strength,spin){const pins=pinRack(),ball=rollBall(x,angle,strength,spin);for(let i=0;i<400;i++)bowlingStep(ball,pins,dt);return {pins,ball};}
  assert.equal(simulate(0,0,.93,0).pins.filter(p=>!p.standing).length,10);
  const missed=simulate(1.0,.2,.9,0);assert.equal(missed.ball.gutter,1);assert.ok(missed.pins.every(p=>p.standing));
  const straight=rollBall(0,0,.9,0),hook=rollBall(0,0,.9,1);
  for(let i=0;i<110;i++){bowlingStep(straight,[],dt);bowlingStep(hook,[],dt);}
  assert.ok(hook.x>straight.x+.12&&hook.vx>0);
});

test('My-Airhockey: Toröffnung, Bande, zwei Anstöße und Seitenbegrenzung',()=>{
  for(const sign of [-1,1]){
    const open=hockeyAt();open.puck.z=sign*(rink.l-.34);open.puck.vz=sign*18;
    let goal=null;for(let n=0;n<12&&goal==null;n++)goal=hockeyStep(open,dt);assert.equal(goal,sign>0?0:1);
    const closed=hockeyAt();closed.puck.x=2.8;closed.puck.z=sign*(rink.l-.32);closed.puck.vz=sign*21;
    for(let n=0;n<12;n++)assert.equal(hockeyStep(closed,dt),null);assert.ok(closed.puck.vz*sign<0);
  }
  const match=hockeyAt();for(let i=0;i<200;i++){malletGoal(match.mallets[0],15,3,0,dt);malletGoal(match.mallets[1],-15,-3,1,dt);}
  assert.ok(match.mallets[0].z<=-rink.mallet&&match.mallets[1].z>=rink.mallet);
  const ai=attack({x:1,z:4,vx:0,vz:6},2,0);assert.ok(ai.x>0&&ai.z>4&&ai.cap>10);
});
