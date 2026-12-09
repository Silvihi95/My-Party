import {test} from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';
import {escapes, party} from '../adventure/catalog.js';
import {rooms} from '../adventure/rooms.js';
import {initialState, parseState, inventory, progress, switchPanel, validates} from '../adventure/escape-state.js';

test('Escape-Raumdaten haben zwei Szenen, gültige Fundzonen und keine Klartext-Lösungsliste', async () => {
  assert.deepEqual(Object.keys(rooms), escapes.map(([id]) => id));
  assert.equal(party.length, 7);
  for (const [id, room] of Object.entries(rooms)) {
    assert.equal(room.zones.length, 2);
    assert.deepEqual([...new Set(room.steps.map(step => step.zone))], [0, 1]);
    assert.ok(room.steps.length >= 5);
    assert.ok(new Set(room.steps.map(step => step.type)).size >= 4);
    for (const step of room.steps) {
      assert.equal(step.evidence.length, 2);
      assert.equal(step.hints.length, 2);
      assert.match(step.hash, /^[a-f0-9]{64}$/);
      assert.equal('answer' in step, false);
      for (const [x,y] of [step.point, ...step.evidence.map(item => [item.x,item.y])]) {
        assert.ok(x > 0 && x < 100 && y > 0 && y < 100);
      }
    }
    for (const suffix of ['', '-inner']) {
      await access(new URL('../assets/adventure/' + id + suffix + '.jpg', import.meta.url));
    }
  }
});

test('Fortsetzung, Inventar, Fundpflicht, Abschluss und Zeit bleiben konsistent', async () => {
  for (const [id, room] of Object.entries(rooms)) {
    let state = initialState(id, 1000);
    assert.deepEqual(parseState(id, JSON.stringify(state)), state);
    assert.equal(parseState(id, null), null);
    assert.equal(parseState(id, {...state, finished: 1001}), null);
    assert.deepEqual(inventory(room, state), []);
    for (const [index, puzzle] of room.steps.entries()) {
      assert.equal(state.step, index);
      assert.equal(await validates(id, state, 'unbekannt'), false);
      state = {...state, seen: 3, hints: 2};
      assert.equal(await validates(id, state, 'unbekannt'), false);
      for (const item of puzzle.evidence.filter(item => item.item)) {
        assert.ok(inventory(room, state).includes(item.item));
      }
      state = progress(id, state, 1500);
      assert.ok(inventory(room, state).includes(puzzle.reward));
      assert.equal(state.seen, 0);
      assert.equal(state.hints, 0);
      assert.deepEqual(parseState(id, state), state);
    }
    assert.equal(state.finished - state.started, 500);
  }
});

test('Schaltfeld dreht genau das gewählte Feld und orthogonale Nachbarn um', () => {
  const dark = Array(9).fill(0);
  assert.deepEqual(switchPanel(dark, 0), [1,1,0,1,0,0,0,0,0]);
  assert.deepEqual(switchPanel(dark, 4), [0,1,0,1,1,1,0,1,0]);
  assert.deepEqual(switchPanel(switchPanel(dark, 4), 4), dark);
});
