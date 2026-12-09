import {test} from 'node:test';
import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import {escapes} from '../adventure/catalog.js';
import {expeditions,objectsOf} from '../adventure/explore-data.js';
import {connectedRoute,heldItems,knownEvents,readProgress,ready,toggleNeighbors,unlock} from '../adventure/explore-model.js';
import {signatures} from '../adventure/explore-locks.js';

test('Alle fünf Abenteuer sind als vollständiger erreichbarer Schauplatz- und Fundgraph verbunden', async () => {
  assert.deepEqual(Object.keys(expeditions).sort(),escapes.map(entry=>entry[0]).sort());
  for (const [id,episode] of Object.entries(expeditions)) {
    assert.equal(episode.sources.length,3,id);
    const events = knownEvents(episode);
    assert.equal(events.size,objectsOf(episode).length + episode.recipes.length,id);
    const reached = new Set([0]);
    const progress = {started:10};
    let previous;
    do {
      previous = reached.size + Object.keys(progress).length;
      for (const index of reached) {
        for (const object of episode.sources[index].objects) {
          assert.ok(object.area.every(value=>typeof value==='number' && value>0 && value<=100));
          if (object.kind==='door') {
            assert.ok(episode.sources[object.to]);
            if (object.needs) assert.ok(events.has(object.needs));
            if (!object.needs || progress[object.needs]) reached.add(object.to);
          } else if (ready(object,progress)) {
            progress[object.id]=20;
          }
        }
      }
      for (const recipe of episode.recipes) {
        assert.equal(recipe.needs.length,2);
        for (const piece of recipe.needs) assert.ok(events.get(piece)?.item);
        if (ready(recipe,progress)) progress[recipe.id]=20;
      }
    } while (previous !== reached.size + Object.keys(progress).length);
    assert.equal(reached.size,3,id);
    assert.equal(Object.keys(progress).length,events.size + 1,id);
    assert.equal(progress.finish,20,id);
    assert.deepEqual(readProgress(episode,progress),progress);
    assert.deepEqual(new Set(heldItems(episode,progress).map(item=>item.id)),
      new Set([...events.values()].filter(action=>action.item).map(action=>action.id)));
    for (const object of events.values()) {
      for (const dependency of object.needs || []) assert.ok(events.has(dependency));
      if (object.type === 'socket') {
        assert.ok(object.needs.includes(object.use));
        assert.ok(events.get(object.use)?.item);
        assert.equal(await unlock(id,object,object.use,{...progress,[object.id]:undefined}),true);
        assert.equal(await unlock(id,object,'fremd',{...progress,[object.id]:undefined}),false);
      } else if (object.kind === 'device') {
        assert.match(signatures[id][object.id],/^[a-f0-9]{64}$/);
      }
    }
    for (const suffix of ['', '-inner', '-annex', '-instrument', '-revealed']) {
      await access(new URL('../assets/adventure/' + id + suffix + '.jpg',import.meta.url));
    }
  }
});

test('Rasterwege erlauben keine Diagonalen oder Zeilenumbrüche und das Schaltfeld bleibt umkehrbar', () => {
  assert.equal(connectedRoute([2],3,3),false);
  assert.equal(connectedRoute([2],5,3),true);
  assert.equal(connectedRoute([0],4,3),false);
  const old = [0,1,1,1,0,1,0,1,0];
  assert.deepEqual(toggleNeighbors(toggleNeighbors(old,4),4),old);
});

test('Frühere Spielstände behalten ihre URL-Kompatibilität und den alten Auth-Datenpfad', async () => {
  const carrier = await readFile(new URL('../adventure/escape-classic.html',import.meta.url),'utf8');
  assert.match(carrier,/src="escape.js"/);
  const rules = JSON.parse(await readFile(new URL('../database.rules.json',import.meta.url),'utf8'));
  assert.ok(rules.rules.escapeRooms.$code.state);
  assert.ok(rules.rules.escapeExpeditions.$code.progress);
});
