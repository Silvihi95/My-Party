import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {area,clamp,dist,makeAtlas,nearestLine} from '../arcade/schladming-data.js';
import {angle,athleteAt,checkpoints,climates,raceProgress,slide} from '../arcade/schladming-physics.js';
import {eventsFor,tourIds} from '../arcade/schladming-routes.js';
import {preparePistes} from '../arcade/schladming-pistes.js';
import {athletes} from '../arcade/winter-physics.js';
import {customize,designs,types} from '../arcade/winter-gear.js';

const dir=new URL('../assets/schladming/',import.meta.url);
const data=JSON.parse(await readFile(new URL('geografie.json',dir),'utf8'));
const buffer=await readFile(new URL('hoehen.bin',dir));
const atlas=makeAtlas(data,new Uint16Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/2));
const courses=eventsFor(atlas);
const dt=1/120;

test('Ausrüstung beeinflusst die manuellen Schwünge und den Widerstand im Tiefschnee',()=>{
  assert.equal(new Set(athletes.map(a=>a.id)).size,12);
  assert.equal(designs.board.length,15);
  assert.equal(designs.ski.length,10);
  assert.equal(designs.board[1][3],'cat');
  const hill={height:(x,z)=>1400-z*.28,surface:()=> 'pulver'};
  for(const sport of ['ski','board']){
    const riders=types[sport].map((_,model)=>{
      const kit=customize(athletes[6],{[sport]:{model,design:1}},sport==='board');
      const rider=athleteAt({x:0,z:0},sport==='board',kit);
      for(let i=0;i<360;i++)slide(rider,{gas:1},hill,climates.sun,dt);
      return rider;
    });
    assert.ok(riders[3].speed>riders[0].speed);
    for(const rider of riders)for(let i=0;i<48;i++)slide(rider,{steer:1},hill,climates.sun,dt);
    assert.ok(Math.abs(riders[2].yaw)>Math.abs(riders[0].yaw));
    for(const rider of riders)slide(rider,{jump:true},hill,climates.sun,dt);
    assert.ok(riders[1].dy>riders[0].dy);
  }
});

test('Die Abzweigung oberhalb der Hochalm weist in beide Richtungen',()=>{
  const cell={pisteSegments:[],signs:[],forks:[],poles:[]};
  preparePistes(atlas,()=>cell);
  const fork=cell.forks.find(f=>dist(f.x,f.z,-6364.5,2573.1)<1);
  assert.ok(fork);
  assert.deepEqual(fork.paths.map(p=>p.text.slice(0,4)).sort(),['←  1','→  2']);
  assert.ok(cell.poles.length>4000);
  assert.ok(cell.pisteSegments.every(segment=>segment.length<=12));
});

test('OpenStreetMap und Copernicus erfassen Hochalm, alle vier Skiberge und reale Liftverbindungen',()=>{
  assert.equal(buffer.byteLength,area.cols*area.rows*2);
  assert.ok(atlas.pistes.length>300&&atlas.lifts.length>=50);
  const hochalm=atlas.features.find(f=>f.id==='w197541353');
  assert.ok(hochalm.footprint.length>12);
  assert.ok(Math.abs(atlas.height(hochalm.x,hochalm.z)-1600)<19);
  assert.ok(atlas.features.some(f=>f.name==='Schladming'));
  const close=(first,second)=>atlas.stations.some(p=>p.lift.id===first&&atlas.stations.some(q=>
    q.lift.id===second&&dist(p.x,p.z,q.x,q.z)<100));
  assert.ok(close(38537124,51566461),'Reiteralm I und Hochwurzen 1 im Bereich Pichl');
  assert.ok(close(51735905,32679097),'Rohrmoos I und Planai West im Tal');
  assert.ok(close(1381047520,32654817),'Mitterhausalm I und Senderbahn');
  for(const name of ['Silver Jet','Preunegg Jet','Gasselhöhe II','Gipfelbahn Hochwurzen','Planaibahn II','Hauser Kaiblingbahn']){
    const lift=atlas.lifts.find(l=>l.name===name);
    assert.ok(lift?.path.length>800,name);
    assert.ok(atlas.height(...lift.path.points.at(-1))>atlas.height(...lift.path.points[0]));
  }
});

test('Manuelle Schwünge und Bremsen haben statt einer Pistenmittenkorrektur echten Einfluss',()=>{
  const hill={height:(x,z)=>1400-z*.28,surface:()=> 'piste'};
  const a=athleteAt({x:18,z:0,yaw:0},false),b=athleteAt({x:18,z:0,yaw:0},true);
  for(let i=0;i<120;i++)slide(a,{},hill,climates.sun,dt);
  assert.equal(a.x,18);assert.equal(a.z,0);
  for(let i=0;i<500;i++)for(const r of [a,b])slide(r,{gas:1},hill,climates.sun,dt);
  assert.equal(a.x,18);assert.ok(a.speed>11&&b.speed>10);
  for(let i=0;i<58;i++)for(const r of [a,b])slide(r,{steer:1,gas:1},hill,climates.sun,dt);
  assert.ok(a.x<17.7&&b.x<17.9&&a.x<b.x);
  assert.ok(Math.abs(a.yaw-b.yaw)>.14);
  for(let i=0;i<390;i++)slide(a,{brake:1},hill,climates.sun,dt);
  assert.equal(a.speed,0);
  const stopped=[a.x,a.z];
  for(let i=0;i<120;i++)slide(a,{},hill,climates.sun,dt);
  assert.deepEqual([a.x,a.z],stopped);
});

function finishCourse(route,board){
  const rider=athleteAt(route.at(1),board),gates=checkpoints(route);
  let progress={current:0,s:0}, nearest=1, time=0, fastest=0;
  while(time<480&&!progress.finished){
    const from=nearestLine(route,rider.x,rider.z,Math.max(0,nearest-32),nearest+85);
    nearest=from.s;
    const here=route.at(nearest),ahead=route.at(nearest+clamp(rider.speed*1.03,5.4,22));
    const far=route.at(nearest+clamp(rider.speed*1.45,14,39));
    const steer=clamp(-angle(rider.yaw,Math.atan2(ahead.x-rider.x,ahead.z-rider.z))*2,-1,1);
    const target=clamp(23.3-Math.abs(angle(here.yaw,far.yaw))*9.5-Math.sqrt(from.dist2)*.44,7.8,25);
    const brake=clamp((rider.speed-target)*.21,0,1);
    const previous=[rider.x,rider.z];
    slide(rider,{gas:brake?0:1,brake,steer},atlas,climates.sun,dt);
    progress=raceProgress(route,gates,progress.current,rider.x,rider.z,previous);
    fastest=Math.max(fastest,rider.speed*3.6);time+=dt;
  }
  assert.ok(progress.finished,route.id);
  return {time,fastest};
}

test('Alle sechs Abfahrten sind mit Ski und Board zwischen drei und acht Minuten fahrbar',()=>{
  assert.equal(new Set(courses.filter(c=>tourIds.includes(c.id)).map(c=>c.mountain)).size,4);
  for(const course of courses)for(const board of [false,true]){
    const {time,fastest}=finishCourse(course,board);
    assert.ok(time>=180&&time<=480,`${course.id} ${board?'Board':'Ski'} ${time.toFixed(1)} s`);
    assert.ok(fastest>=60&&fastest<=126);
  }
  const long=courses.find(c=>c.long);
  assert.ok(long.length>5400);
});
