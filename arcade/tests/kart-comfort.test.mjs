import test from 'node:test';
import assert from 'node:assert/strict';
import {circuits,trackFor,kartWorld} from '../arcade/kart-track.js';
import {driverAt,drive} from '../arcade/kart-physics.js';
const neutral={steer:0,gas:1,brake:0,action:0};
test('Komfort-Lenkung hält auf allen sechs Kursen die Straße; manuelle Eingaben bleiben wirksam',()=>{
 for(const c of circuits){const t=trackFor(c),d=driverAt(0,0,0);for(let n=0;n<120*90&&d.progress<t.length*3;n++){drive(d,neutral,t,1/120,'2');assert.ok(Math.abs(d.offset)<t.at(d.progress).width,c.name);}assert.ok(d.progress>=t.length*3,c.name);const before=d.heading;for(let n=0;n<20;n++)drive(d,{...neutral,steer:1},t,1/120,'2');assert.ok(d.heading>before+.04,c.name);}
});
test('Alle sechs überarbeiteten Szenen lassen sich konstruieren',()=>{for(const [i,c] of circuits.entries()){const scene=kartWorld(c,trackFor(c),'low',i);assert.ok(scene.children.length>10,c.name);}});
