import {objectsOf} from './explore-data.js';
import {signatures} from './explore-locks.js';

export function knownEvents(episode) {
  return new Map([...objectsOf(episode), ...episode.recipes].map(object => [object.id, object]));
}
export function ready(action, progress) {
  return (action.needs || []).every(id => Boolean(progress[id]));
}
export function openScenes(episode, progress) {
  const reachable = new Set([0]);
  for (const index of reachable) {
    for (const object of episode.sources[index].objects) {
      if (object.kind === 'door' && (!object.needs || progress[object.needs])) reachable.add(object.to);
    }
  }
  return reachable;
}

export function heldItems(episode, progress) {
  return [...knownEvents(episode).values()].filter(event => event.item && progress[event.id])
    .map(event => ({id:event.id, name:event.item}));
}
export function connectedRoute(path, tile, size) {
  const last = path.at(-1);
  return last === undefined || Math.abs(last % size - tile % size) +
    Math.abs(Math.floor(last / size) - Math.floor(tile / size)) === 1;
}
export function toggleNeighbors(values, tile) {
  return values.map((value, index) => tile === index || connectedRoute([tile], index, 3) ? 1 - value : value);
}
export function readProgress(episode, raw) {
  if (!raw || typeof raw !== 'object' || !Number.isSafeInteger(raw.started) || raw.started < 1) return null;
  const state = {started:raw.started};
  for (const [id] of knownEvents(episode)) {
    if (Number.isSafeInteger(raw[id]) && raw[id] >= state.started) state[id] = raw[id];
  }
  return state;
}
export async function fingerprint(room, device, value) {
  const bytes = new TextEncoder().encode(JSON.stringify([room,device,value]));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2,'0')).join('');
}
export async function unlock(room, action, value, progress) {
  return !progress[action.id] && ready(action, progress) &&
    (action.type === 'socket' ? value === action.use : await fingerprint(room, action.id, value) === signatures[room]?.[action.id]);
}
