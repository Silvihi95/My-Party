import {rooms} from './rooms.js';

export function initialState(id, now = Date.now()) {
  return {version: 1, id, step: 0, seen: 0, hints: 0, started: now, finished: 0};
}
export function parseState(id, value) {
  try {
    const state = typeof value === 'string' ? JSON.parse(value) : value;
    const length = rooms[id].steps.length;
    return state.version === 1 && state.id === id &&
      Number.isInteger(state.step) && state.step >= 0 && state.step <= length &&
      Number.isInteger(state.seen) && state.seen >= 0 && state.seen <= 3 &&
      Number.isInteger(state.hints) && state.hints >= 0 && state.hints <= 2 &&
      Number.isSafeInteger(state.started) && state.started > 0 &&
      (state.step === length ? Number.isSafeInteger(state.finished) && state.finished >= state.started : state.finished === 0)
      ? state : null;
  } catch { return null; }
}
export function inventory(room, state) {
  const held = new Set();
  for (const [index, step] of room.steps.entries()) {
    if (index > state.step) break;
    step.evidence.forEach((item, bit) => {
      if (item.item && (index < state.step || state.seen & (1 << bit))) held.add(item.item);
    });
    if (index < state.step) held.add(step.reward);
  }
  return [...held];
}
export async function validates(id, state, value) {
  const puzzle = rooms[id].steps[state.step];
  if (!puzzle || state.seen !== (1 << puzzle.evidence.length) - 1) return false;
  const key = id + '/' + state.step + '/' + value;
  const message = new TextEncoder().encode(key.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, ' '));
  const digest = await crypto.subtle.digest('SHA-256', message);
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return hex === puzzle.hash;
}
export function progress(id, state, now = Date.now()) {
  const step = state.step + 1;
  return {...state, step, seen: 0, hints: 0, finished: step === rooms[id].steps.length ? Math.max(now, state.started) : 0};
}

export function switchPanel(values, selected) {
  return values.map((value, index) => {
    const distance = Math.abs(Math.floor(index / 3) - Math.floor(selected / 3)) + Math.abs(index % 3 - selected % 3);
    return distance <= 1 ? 1 - value : value;
  });
}
