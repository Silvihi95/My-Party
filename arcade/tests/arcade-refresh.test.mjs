import test from 'node:test';
import assert from 'node:assert/strict';
import {T} from '../world.js';
import {skier,world} from '../winter.js';
import {pistes,winterRoute,conditions,athletes,riderAt,winterStep} from '../winter-physics.js';
import {animals} from '../animals.js';
test('Winter athletes build and animate with skis or snowboard',()=>{
 for(const board of [false,true])for(const animal of animals){const scene=new T.Scene();const m=skier(scene,{kit:{...athletes[0],animal}},board);m.animate(1/60,{speed:20,lean:.5,air:.3});scene.updateMatrixWorld(true);assert.ok(m.body.children.length>15);m.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));}
});
test('All winter slopes construct with finite terrain geometry',()=>{
 for(const piste of pistes)for(const board of [false,true]){const {scene}=world(winterRoute(piste,'downhill',board),conditions[1],board,'low');assert.ok(scene.children.length>15);scene.traverse(o=>{if(o.geometry?.attributes.position)assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));});}
});
test('Winter steering changes direction without leaving the course',()=>{
 for(const board of [false,true]){const route=winterRoute(pistes[0],'downhill',board),d=riderAt(0,athletes[0],true,board);d.speed=20;let old=d.side;for(let i=0;i<60;i++)winterStep(d,{steer:1,gas:1,brake:0},route,conditions[1],1/120);assert.ok(d.side>old);old=d.side;for(let i=0;i<120;i++)winterStep(d,{steer:-1,gas:1,brake:0},route,conditions[1],1/120);assert.ok(d.side<old);assert.ok(Math.abs(d.side)<=route.width);}
});
