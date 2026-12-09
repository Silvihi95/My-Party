import assert from "node:assert/strict";

import {test, before, after} from 'node:test';
import {readFile} from 'node:fs/promises';
import {initializeTestEnvironment, assertFails, assertSucceeds} from '@firebase/rules-unit-testing';
import {ref, set, get, update, serverTimestamp} from 'firebase/database';

let env;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const base = 'partyRooms/' + Array.from(crypto.getRandomValues(new Uint8Array(12)), n=>alphabet[n&31]).join('');
const step = '11111111-1111-4111-8111-111111111111';
const round = '22222222-2222-4222-8222-222222222222';
const player = {name:'Alex',ready:true};
const state = {rev:0,game:'my-imposter',phase:'answer',teams:['Team 1','Team 2'],
  round,step,deadline:0,expected:{alice:true,bob:true},data:{lead:'alice'}};
const issue = (db,value) => set(db, {value, at:serverTimestamp()});
const user = who => env.authenticatedContext(who).database();
const path = (db,name) => ref(db,base+'/'+name);
const current = db => path(db,'state');

before(async () => {
  env = await initializeTestEnvironment({projectId:'demo-my-party',
    database:{host:'127.0.0.1',port:9000,rules:await readFile(new URL('../database.rules.json',import.meta.url),'utf8')}});
});
after(async () => {
  if (!env) return;
  try { await env.withSecurityRulesDisabled(context=>set(ref(context.database(),base),null)); }
  finally { await env.cleanup(); }
});

test('Zugangsregeln, Rollen, Stimmen, Zeitgrenze, Gastgeber und Raumverwaltung', async () => {
  const host=user('host'), alice=user('alice'), bob=user('bob'), visitor=user('visitor');
  const anon=env.unauthenticatedContext().database();
  await assertFails(get(ref(anon,'partyRooms')));
  await assertFails(get(ref(visitor,'partyRooms')));
  await assertFails(get(ref(anon,'rooms/1234')));
  await assertFails(set(ref(anon,'rooms/1234'),{room:true}));
  await assertSucceeds(set(path(host,'meta'),{host:'host',closed:false,locked:false,created:serverTimestamp()}));
  await assertSucceeds(set(path(host,'members/host'),{name:'Gastgeber',ready:false}));
  await assertSucceeds(set(path(alice,'members/alice'),player));
  await assertSucceeds(set(path(bob,'members/bob'),{name:'Bo',ready:true}));
  await assertFails(set(path(visitor,'members/bob'),{name:'Gast',ready:false}));
  await assertFails(set(path(alice,'members/alice'),{name:'x'.repeat(41),ready:true}));
  await assertFails(set(path(alice,'teams/alice'),0));
  await assertSucceeds(set(path(host,'teams/alice'),0));
  await assertSucceeds(set(path(host,'teams/bob'),1));
  await assertSucceeds(set(path(host,'meta/locked'),true));
  await assertFails(set(path(visitor,'members/visitor'),{name:'Gast',ready:false}));
  await assertSucceeds(set(path(bob,'members/bob'),{name:'Bo',ready:false}));
  await assertSucceeds(set(current(host),state));
  await assertFails(get(current(visitor)));
  await assertFails(get(ref(alice,base)));
  await assertSucceeds(get(current(alice)));
  await assertFails(set(current(alice),{...state,rev:1,phase:'reveal'}));
  await assertFails(set(current(host),{...state,rev:2}));
  await assertSucceeds(update(ref(host,base),{
    ['roles/'+round+'/alice']:{text:'Taschenlampe'},['roles/'+round+'/bob']:{text:'Imposter'},
    ['secrets/'+round]:{imposter:'bob'}
  }));
  await assertFails(get(path(alice,'secrets/'+round)));
  await assertFails(get(path(alice,'roles/'+round)));
  await assertFails(get(path(bob,'roles/'+round+'/alice')));
  await assertSucceeds(get(path(alice,'roles/'+round+'/alice')));
  await assertFails(set(path(bob,'roles/'+round+'/bob'),{text:'anders'}));
  const own=path(alice,'entries/'+step+'/alice'), other=path(bob,'entries/'+step+'/bob');
  await assertSucceeds(issue(own,'bob'));
  await assertFails(issue(own,'alice'));
  await assertFails(issue(path(visitor,'entries/'+step+'/visitor'),'alice'));
  await assertFails(issue(path(alice,'entries/'+step+'/bob'),'alice'));
  await assertFails(get(path(bob,'entries/'+step+'/alice')));
  await assertFails(get(path(host,'entries/'+step)));
  await assertSucceeds(get(own));
  await assertSucceeds(issue(other,'alice'));
  await assertSucceeds(set(current(host),{...state,rev:1,phase:'judge'}));
  await assertSucceeds(get(path(host,'entries/'+step)));
  await assertFails(get(path(bob,'entries/'+step)));
  await assertFails(get(path(bob,'entries/'+step+'/alice')));
  await assertSucceeds(set(current(host),{...state,rev:2,phase:'answer',step:round,deadline:Date.now()-1}));
  await assertFails(issue(path(alice,'entries/'+round+'/alice'),'bob'));
  await assertFails(issue(path(bob,'entries/'+step+'/bob'),'alice'));
  await assertSucceeds(set(current(host),{...state,rev:3,game:'draw',phase:'answer',deadline:Date.now()+60000}));
  const art = 'art/' + round;
  await assertSucceeds(set(path(alice,art),'[[15,15,4,50,45,5]]'));
  await assertSucceeds(get(path(bob,art)));
  await assertFails(set(path(bob,art),'[]'));
  await assertFails(get(path(visitor,art)));
  await assertFails(set(path(alice,art),'x'.repeat(22001)));
  const conn = '33333333-3333-4333-8333-333333333333';
  await assertSucceeds(set(path(alice,'presence/alice/'+conn),true));
  await assertFails(set(path(alice,'presence/bob/'+conn),true));
  await assertSucceeds(set(path(host,'blocked/bob'),true));
  await assertFails(get(current(bob)));
  await assertFails(set(path(bob,'members/bob'),{name:'Bo',ready:false}));
  await assertSucceeds(set(path(host,'blocked/bob'),null));
  await assertSucceeds(get(current(bob)));
  await assertSucceeds(set(path(host,'meta/closed'),true));
  await assertFails(get(current(alice)));
  await assertSucceeds(get(path(host,'meta')));
  await assertFails(set(path(host,'meta/closed'),false));
});

test('Escape Rooms schützen gespeicherte Spielstände und vergeben höchstens fünf Gastplätze', async () => {
  const host = user('escape-host');
  const visitor = user('escape-visitor');
  const anon = env.unauthenticatedContext().database();
  const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => alphabet[n & 31]).join('');
  const key = 'escapeRooms/' + code;
  const path = (db, child = '') => ref(db, key + (child ? '/' + child : ''));
  const start = {version: 1, id: 'lab', step: 0, seen: 0, hints: 0, started: Date.now(), finished: 0};
  try {
    await assertFails(set(path(visitor), {host: 'escape-host', room: 'lab', state: start}));
    await assertFails(set(path(host), {host: 'escape-host', room: 'train', state: start}));
    await assertSucceeds(set(path(host), {host: 'escape-host', room: 'lab', state: start}));
    await assertFails(get(ref(visitor, 'escapeRooms')));
    await assertFails(get(path(visitor, 'state')));
    await assertFails(get(path(anon, 'room')));
    await assertFails(set(path(visitor, 'state'), {...start, seen: 3}));
    await assertFails(set(path(visitor, 'slots/6'), 'escape-visitor'));
    await assertFails(set(path(host, 'slots/1'), 'escape-host'));
    await assertSucceeds(set(path(visitor, 'slots/1'), 'escape-visitor'));
    await assertFails(set(path(visitor, 'slots/2'), 'escape-visitor'));
    await assertFails(set(path(user('escape-other'), 'slots/1'), 'escape-other'));
    await assertFails(get(path(visitor, 'slots')));
    await assertFails(get(path(visitor)));
    await assertSucceeds(get(path(visitor, 'state')));
    await assertFails(set(path(visitor, 'state'), {...start, step: 1}));
    await assertFails(set(path(visitor, 'state'), {...start, secret: 'unused'}));
    await assertFails(set(path(visitor, 'state/finished'), Date.now()));
    await assertFails(set(path(visitor, 'state'), null));
    await assertSucceeds(set(path(visitor, 'state'), {...start, seen: 3}));
    await assertSucceeds(set(path(host, 'state'), {...start, step: 1}));
    await assertFails(set(path(visitor, 'state'), start));
    for (let slot = 2; slot <= 5; slot++) {
      const uid = 'escape-guest-' + slot;
      await assertSucceeds(set(path(user(uid), 'slots/' + slot), uid));
    }
    await assertFails(get(path(user('escape-overflow'), 'state')));
  } finally {
    await env.withSecurityRulesDisabled(context => set(path(context.database()), null));
  }
});

test('Expeditionen trennen alte Räume, sichern Gastplätze und speichern Funde additiv', async () => {
  const host = user('expedition-host');
  const guest = user('expedition-guest');
  const visitor = user('expedition-visitor');
  const anon = env.unauthenticatedContext().database();
  const code = Array.from(crypto.getRandomValues(new Uint8Array(12)), n => alphabet[n & 31]).join('');
  const key = 'escapeExpeditions/' + code;
  const path = (db, child = '') => ref(db, key + (child ? '/' + child : ''));
  const envelope = {host:'expedition-host',room:'lab',progress:{started:serverTimestamp()}};
  try {
    await assertFails(set(path(visitor), envelope));
    await assertFails(set(path(host), {...envelope, progress:{...envelope.progress, finish:serverTimestamp()}}));
    await assertSucceeds(set(path(host),envelope));
    await assertFails(get(ref(visitor,'escapeExpeditions')));
    await assertFails(get(path(anon,'room')));
    await assertFails(get(path(visitor,'progress')));
    await assertFails(set(path(visitor,'progress/filter'),serverTimestamp()));
    await assertFails(set(path(guest,'slots/6'),'expedition-guest'));
    await assertSucceeds(set(path(guest,'slots/1'),'expedition-guest'));
    await assertFails(set(path(guest,'slots/2'),'expedition-guest'));
    await assertFails(set(path(visitor,'slots/1'),'expedition-visitor'));
    await assertSucceeds(get(path(guest,'progress')));
    await assertFails(set(path(guest,'progress/finish'),serverTimestamp()));
    await assertFails(set(path(guest,'progress/unknown'),serverTimestamp()));
    await assertFails(set(path(guest,'progress/filter'),100));
    await Promise.all([
      assertSucceeds(set(path(host,'progress/filter'),serverTimestamp())),
      assertSucceeds(set(path(guest,'progress/case'),serverTimestamp()))
    ]);
    const result = (await get(path(host,'progress'))).val();
    assert.ok(result.filter && result.case);
    await assertSucceeds(set(path(guest,'progress/optic'),serverTimestamp()));
    await assertFails(set(path(guest,'progress/filter'),null));
    await assertFails(set(path(guest,'progress'),null));
    await assertFails(set(path(guest,'progress/reader'),'manipuliert'));
    await assertSucceeds(set(path(guest,'progress/reader'),serverTimestamp()));
  } finally {
    await env.withSecurityRulesDisabled(context => set(path(context.database()),null));
  }
});
