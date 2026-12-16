import test from 'node:test';
import assert from 'node:assert/strict';
import {puzzle} from '../arcade/adventure-race.js';
import {arcadeGames} from '../arcade/catalog.js';
import {circuits,kartWorld,trackFor} from '../arcade/kart-track.js';
import {pistes,winterRoute,riderAt,riderAI,winterStep,athletes,conditions} from '../arcade/winter-physics.js';
test('Expedition puzzles have one correct selectable answer',()=>{for(let seed=1;seed<200;seed++)for(let station=0;station<3;station++){const p=puzzle(seed,station);assert.equal(p.choices.filter(x=>x===p.answer).length,1);assert.equal(new Set(p.choices).size,p.choices.length);}});
test('Both equipment types finish a shared downhill route',()=>{for(const piste of pistes){const route=winterRoute(piste,'downhill',false);route.gates=[];for(const board of [false,true]){const d=riderAt(0,athletes[0],false,board);let t=0;while(d.s<route.length&&t<120){winterStep(d,riderAI(d,route,1,t),route,conditions[1],1/120);t+=1/120;}assert.ok(d.s>=route.length);}}});
test('New race entries and all kart worlds build',()=>{assert.equal(arcadeGames.adventure.players,4);assert.equal(arcadeGames.winterrace.players,4);for(const [i,c] of circuits.entries()){const world=kartWorld(c,trackFor(c),'low',i);assert.ok(world.children.length>15);}});
