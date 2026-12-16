import * as firebase from '../../vendor/firebase.js';
import {identity, isEmulator, normalizeCode, randomCode, roomCodePattern} from '../../js/room-store.js';

const {get, getDatabase, onValue, ref, remove, set} = firebase;
const database = getDatabase();
const active = ref(database, '.info/connected');
const seats = [1, 2, 3, 4, 5];


export function roomURL(code) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set('raum', code);
  if (isEmulator) url.searchParams.set('emulator', '1');
  return url.href;
}

function waitForConnection() {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      stop();
      reject(new Error('Firebase ist gerade nicht erreichbar.'));
    }, 8000);
    const stop = onValue(active, snapshot => {
      if (!snapshot.val()) return;
      clearTimeout(timeout);
      stop();
      resolve();
    });
  });
}

function room(code, host) {
  const base = ref(database, 'eclipseRooms/' + code);
  const state = ref(database, 'eclipseRooms/' + code + '/state');
  return {
    code,
    host,
    listen(next, error) {
      return onValue(state, snapshot => next(snapshot.val()), error);
    },
    monitor(next) {
      return onValue(active, snapshot => next(snapshot.val() === true));
    },
    async read() {
      return (await get(state)).val();
    },
    write(rev, payload) {
      return set(state, {rev, payload});
    },
    close() {
      return remove(base);
    }
  };
}

export async function createRoom(payload) {
  await waitForConnection();
  const uid = await identity();
  const code = randomCode();
  const path = 'eclipseRooms/' + code;
  await set(ref(database, path), {
    meta: {host: uid},
    state: {rev: 0, payload}
  });
  return room(code, true);
}

export async function joinRoom(input) {
  const code = normalizeCode(input);
  if (!roomCodePattern.test(code)) throw new Error('Der Raumcode hat zwölf Zeichen.');
  await waitForConnection();
  const uid = await identity();
  const path = 'eclipseRooms/' + code;
  const meta = (await get(ref(database, path + '/meta'))).val();
  if (!meta) throw new Error('Dieser Raum wurde geschlossen oder existiert nicht.');
  const session = room(code, meta.host === uid);
  if (session.host) return session;

  const members = (await get(ref(database, path + '/seats'))).val() || {};
  if (seats.some(seat => members[seat] === uid)) return session;
  for (const seat of seats) {
    if (members[seat]) continue;
    try {
      await set(ref(database, path + '/seats/' + seat), uid);
      return session;
    } catch (error) {
      if (!/permission.denied/i.test(error.code || '')) throw error;
      // Ein anderer Gast kann denselben Platz während des Beitritts belegen.
      const current = (await get(ref(database, path + '/seats'))).val() || {};
      if (seats.some(index => current[index] === uid)) return session;
    }
  }
  throw new Error('In diesem Raum ist kein Platz mehr frei.');
}
