import * as firebase from '../vendor/firebase.js';
import {firebaseConfig} from './firebase-config.js';

const emulator = ['localhost', '127.0.0.1'].includes(location.hostname) &&
  (new URLSearchParams(location.search).get('emulator') === '1' || /\/adventure\/escape(?:-classic)?\.html$/.test(location.pathname));
const project = emulator ? {apiKey: 'demo-key', authDomain: 'demo-my-party.firebaseapp.com', projectId: 'demo-my-party',
  databaseURL: 'https://demo-my-party-default-rtdb.firebaseio.com'} : firebaseConfig;
const app = firebase.initializeApp(project);
const auth = firebase.getAuth(app);
const database = firebase.getDatabase(app);
if (emulator) {
  firebase.connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true});
  firebase.connectDatabaseEmulator(database, '127.0.0.1', 9000);
}
export const isEmulator = emulator;
export async function identity() {
  await auth.authStateReady();
  return (auth.currentUser || (await firebase.signInAnonymously(auth)).user).uid;
}
const {ref, onValue, set, get, update, remove, onDisconnect, serverTimestamp} = firebase;
export const roomCodePattern = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{12}$/;
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), byte => alphabet[byte & 31]).join('');
}
export function normalizeCode(code) { return code.toUpperCase().replace(/[\s-]/g, ''); }

export class Room {
  constructor(code, uid) {
    this.code = code;
    this.uid = uid;
    this.base = ref(database, 'partyRooms/' + code);
    this.listeners = new Set();
    this.connectionId = PartyCore.id();
  }
  path(path) { return ref(database, '/partyRooms/' + this.code + (path ? '/' + path : '')); }
  async read(path) { return (await get(this.path(path))).val(); }
  listen(path, next, error = () => {}) {
    const off = onValue(this.path(path), snap => next(snap.val()), error);
    const cancel = () => { off(); this.listeners.delete(cancel); };
    this.listeners.add(cancel);
    return cancel;
  }
  set(path, data) { return set(this.path(path), data); }
  patch(changes) { return update(this.base, changes); }
  async create(name) {
    await this.set('meta', {host: this.uid, closed: false, locked: false, created: serverTimestamp()});
    await this.join(name);
    await this.set('state', {rev: 0, game: 'my-quiz', phase: 'idle', teams: ['Team 1', 'Team 2']});
  }
  async join(name) {
    const path = 'members/' + this.uid;
    const previous = await this.read(path).catch(() => null);
    await this.set(path, {name, ready: Boolean(previous?.ready)});
  }
  monitorConnection(next, error) {
    this.presence = this.path('presence/' + this.uid + '/' + this.connectionId);
    this.connectionListener = onValue(ref(database, '.info/connected'), async snapshot => {
      if (!snapshot.val()) { next(false); return; }
      try {
        await onDisconnect(this.presence).remove();
        await set(this.presence, true);
        next(true);
      } catch (reason) { error(reason); }
    }, error);
  }
  monitorTime(next) { this.clockListener = onValue(ref(database, '.info/serverTimeOffset'), snapshot => next(Number(snapshot.val()) || 0)); }
  async exit() {
    this.connectionListener?.();
    this.clockListener?.();
    for (const off of this.listeners) off();
    if (this.presence) {
      await remove(this.presence);
      await onDisconnect(this.presence).cancel();
    }
  }
  transition(before, state, extra = {}) {
    const fields = {...extra, state: {...state, rev: before.rev + 1}};
    return this.patch(fields);
  }
  submit(state, value) {
    return this.set('entries/' + state.step + '/' + this.uid, {value, at: serverTimestamp()});
  }
}

export function escapeReference(path) {
  return ref(database, 'escapeRooms/' + path);
}

export {get, onValue, set, serverTimestamp};
export const transact = firebase.runTransaction;

export function expeditionReference(path) {
  return ref(database, 'escapeExpeditions/' + path);
}
