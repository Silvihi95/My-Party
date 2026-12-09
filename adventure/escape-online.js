import {escapeReference, get, onValue, set, transact, identity, randomCode, roomCodePattern, normalizeCode} from '../js/room-store.js';
import {initialState, parseState} from './escape-state.js';

const root = (code, key) => escapeReference(code + '/' + key);
export async function createEscape(id) {
  const code = randomCode();
  const host = await identity();
  await set(escapeReference(code), {host, room: id, state: initialState(id)});
  return code;
}
export async function connectEscape(rawCode, id, onState, onError) {
  const code = normalizeCode(rawCode);
  if (!roomCodePattern.test(code)) throw new Error('Der Raumcode hat zwölf Zeichen.');
  const uid = await identity();
  if ((await get(root(code, 'room'))).val() !== id) throw new Error('Der Raumcode ist unbekannt oder gehört zu einem anderen Escape Room. Nutze den Einladungslink.');
  try {
    await get(root(code, 'state'));
  } catch {
    let joined = false;
    for (let slot = 1; slot <= 5 && !joined; slot++) {
      try { await set(root(code, 'slots/' + slot), uid); joined = true; } catch { /* Belegten Platz überspringen. */ }
    }
    if (!joined) throw new Error('Der Raum ist voll, nicht erreichbar oder existiert nicht.');
  }
  const stateRef = root(code, 'state');
  const stop = onValue(stateRef, snapshot => {
    const state = parseState(id, snapshot.val());
    if (state) onState(state);
    else onError('Der gespeicherte Spielstand ist ungültig.');
  }, () => onError('Die Verbindung konnte nicht gehalten werden.'));
  return {
    code, stop,
    async change(before, update) {
      // Die erste Transaktionsausführung kann bei leerem Cache null erhalten.
      // Der vorhandene Stand wird beim Verbinden über onValue eingelesen.
      const result = await transact(stateRef, value => {
        const current = parseState(id, value);
        if (!current || current.step !== before.step) return;
        return update(current);
      }, {applyLocally: false});
      return result.committed;
    }
  };
}
