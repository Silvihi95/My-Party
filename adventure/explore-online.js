import {expeditionReference, escapeReference, get, onValue, set, serverTimestamp,
  identity, randomCode, roomCodePattern, normalizeCode} from '../js/room-store.js';

const ref = (code, key) => expeditionReference(key ? code + '/' + key : code);
export async function beginExpedition(room, codeInput, observe, legacy, failed) {
  const code = codeInput === null ? randomCode() : normalizeCode(codeInput);
  if (!roomCodePattern.test(code)) throw new Error('Der Raumcode hat zwölf Zeichen.');
  const uid = await identity();
  if (codeInput === null) {
    await set(ref(code), {host:uid, room, progress:{started:serverTimestamp()}});
  } else {
    const target = (await get(ref(code, 'room'))).val();
    if (target === null && (await get(escapeReference(code + '/room'))).val() === room) {
      legacy(code);
      return null;
    }
    if (target !== room) throw new Error('Dieser Code gehört nicht zu diesem Abenteuer.');
    const joined = await get(ref(code,'progress')).then(() => true, () => false);
    if (!joined) {
      let admitted = false;
      for (let slot = 1; slot <= 5 && !admitted; slot++) {
        try {
          await set(ref(code,'slots/' + slot), uid);
          admitted = true;
        } catch { /* Belegten Gastplatz überspringen. */ }
      }
      if (!admitted) throw new Error('Alle fünf Gastplätze dieses Raums sind belegt.');
    }
  }
  const stop = onValue(ref(code,'progress'), snapshot => observe(snapshot.val()), failed);
  return {
    code,
    stop,
    async mark(event) {
      const field = ref(code,'progress/' + event);
      try {
        await set(field, serverTimestamp());
      } catch (error) {
        if (!(await get(field)).exists()) throw error;
      }
    }
  };
}
