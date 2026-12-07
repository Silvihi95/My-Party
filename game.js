
const firebaseConfig = {
  apiKey: "AIzaSyCFbhWWxdt4l_Wi3nT7zXmcow6hQR-c81U",
  authDomain: "my-hits-5dd73.firebaseapp.com",
  databaseURL: "https://my-hits-5dd73-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "my-hits-5dd73",
  storageBucket: "my-hits-5dd73.firebasestorage.app",
  messagingSenderId: "657094772055",
  appId: "1:657094772055:web:2e6aee2fc10b8f50b32a12"
};
let firebaseApp = null;
function initFirebaseIfNeeded() {
  if (!firebaseApp) firebaseApp = firebase.initializeApp(firebaseConfig);
  return firebase.database();
}

let mode=null, isMultiplayer=false, roomCode=null, db=null;
let pendingMarker=0, pendingCardActive=false;
let draftPlacementIndex=null, draftPlacementMarker=null, placementSending=false;
let myPlayerIndex=null, lastSnapshotData=null;
let stealMode=false, stealingPlayerIndex=null, stealPendingIndex=null;
let SONGS=[], accessToken=null;
const redirectUri = window.location.href.split('?')[0].split('#')[0];
let players=[], winTarget=10, deck=[], currentTurn=0, pendingSong=null, pendingIndex=null;

function saveSpotifyToken(token, refreshToken) {
  window.localStorage.setItem('spotify_access_token', token);
  window.localStorage.setItem('spotify_token_time', Date.now());
  if(refreshToken) window.localStorage.setItem('spotify_refresh_token', refreshToken);
}

function loadSpotifyToken() {
  const token = window.localStorage.getItem('spotify_access_token');
  const tokenTime = parseInt(window.localStorage.getItem('spotify_token_time') || '0');
  const tokenAge = (Date.now() - tokenTime) / 1000 / 3600;
  if(token && tokenAge < 1) return token;
  return null;
}

async function refreshSpotifyToken() {
  const refreshToken = window.localStorage.getItem('spotify_refresh_token');
  if(!refreshToken) return false;
  try {
    const body = new URLSearchParams({
      client_id: getActiveClientId(),
      grant_type: 'refresh_token',
      refresh_token: refreshToken
    });
    const r = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });
    const d = await r.json();
    if(d.access_token) {
      saveSpotifyToken(d.access_token, d.refresh_token || refreshToken);
      return true;
    }
  } catch(e) {}
  return false;
}

function generatePlaylistQR(url) {
  const container = document.getElementById('playlistQRCode');
  const qrContainer = document.getElementById('playlistQRContainer');
  if(!container || !qrContainer) return;
  container.innerHTML = '';
  qrContainer.style.display = 'block';
  setTimeout(() => {
    new QRCode(container, {
      text: url,
      width: 200,
      height: 200,
      colorDark: '#000000',
      colorLight: '#ffffff'
    });
  }, 100);
}

function generateRoomQR(code) {
  const container = document.getElementById('roomQRCode');
  container.innerHTML = '';
  const joinUrl = window.location.href.split('?')[0].split('#')[0] + '?room=' + code;
  new QRCode(container, {
    text: joinUrl,
    width: 200,
    height: 200,
    colorDark: '#000000',
    colorLight: '#ffffff'
  });
  document.getElementById('roomCodeDisplay').textContent = code;
  document.getElementById('roomQRContainer').classList.remove('hidden-section');
}

function saveCurrentPlaylist() {
  const url = document.getElementById('playlistInput').value.trim();
  if(!url) { alert('Bitte erst einen Link eingeben!'); return; }
  let history = JSON.parse(window.localStorage.getItem('playlist_history') || '[]');
  history = history.filter(p => p.url !== url);
  const name = prompt('Wie heißt diese Playlist?', 'Meine Playlist');
  if(!name) return;
  history.unshift({url, name: name || 'Playlist'});
  history = history.slice(0, 10);
  window.localStorage.setItem('playlist_history', JSON.stringify(history));
  renderPlaylistHistory();
  const s = document.getElementById('playlistStatus');
  s.innerText = '✓ Playlist gespeichert!';
  s.style.color = '#2ec4b6';
}

function renderPlaylistHistory() {
  const history = JSON.parse(window.localStorage.getItem('playlist_history') || '[]');
  const container = document.getElementById('playlistHistoryContainer');
  if(!container) return;
  container.innerHTML = '';
  if(history.length === 0) return;
  const label = document.createElement('label');
  label.textContent = 'Gespeicherte Playlisten:';
  container.appendChild(label);
  history.forEach((item, idx) => {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'display: flex; gap: 6px; margin-bottom: 6px; align-items: center;';
    
    const btn = document.createElement('button');
    btn.className = 'secondary';
    btn.style.cssText = 'flex: 1; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;';
    btn.textContent = item.name || 'Unbenannt';
    btn.title = item.url;
    btn.onclick = () => {
      document.getElementById('playlistInput').value = item.url;
      loadPlaylist();
    };
    
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'danger';
    deleteBtn.textContent = '✕';
    deleteBtn.style.cssText = 'padding: 10px 12px; flex-shrink: 0;';
    deleteBtn.onclick = (e) => {
      e.stopPropagation();
      let h = JSON.parse(window.localStorage.getItem('playlist_history') || '[]');
      h = h.filter((_, i) => i !== idx);
      window.localStorage.setItem('playlist_history', JSON.stringify(h));
      renderPlaylistHistory();
    };
    
    wrapper.appendChild(btn);
    wrapper.appendChild(deleteBtn);
    container.appendChild(wrapper);
  });
}

function cancelPlaylist() {
  document.getElementById('playlistInput').value = '';
  document.getElementById('playlistStatus').textContent = '✓ Verbunden! Füge einen anderen Playlist-Link ein.';
  document.getElementById('playlistStatus').style.color = '#2ec4b6';
}

function abortGame() {
  if (mode === 'companion') { alert('Das Spiel kann nur am Hauptgerät beendet werden.'); return; }
  if (!confirm('Spiel wirklich abbrechen und neue Playlist laden?')) return;
  disableTableMode();
  clearStealAutoTimer();
  if (mode === 'host' && db && roomCode) {
    db.ref('rooms/' + roomCode).remove().catch(console.error);
    db.ref('rooms/' + roomCode + '/requests').off();
  }
  players=[]; deck=[]; pendingSong=null; pendingIndex=null; pendingCardActive=false;
  stealMode=false; stealingPlayerIndex=null; stealPendingIndex=null;
  currentTurn=0; SONGS=[];
  destroyCurrentController();
  document.getElementById('game').classList.add('hidden-section');
  document.getElementById('winnerBox').classList.add('hidden-section');
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('apiSetup').classList.remove('hidden-section');
  document.getElementById('playlistInput').value = '';
  document.getElementById('playlistStatus').textContent = '✓ Verbunden! Füge einen anderen Playlist-Link ein.';
  document.getElementById('playlistStatus').style.color = '#2ec4b6';
  if (accessToken) {
    document.getElementById('loginArea').classList.add('hidden-section');
    document.getElementById('playlistArea').classList.remove('hidden-section');
  } else {
    document.getElementById('loginArea').classList.remove('hidden-section');
    document.getElementById('playlistArea').classList.add('hidden-section');
  }
}

function goBackToPlaylist() {
  players=[]; deck=[]; SONGS=[];
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('apiSetup').classList.remove('hidden-section');
  document.getElementById('playlistInput').value = '';
  document.getElementById('playlistStatus').textContent = '✓ Verbunden! Füge den Playlist-Link ein.';
  document.getElementById('playlistStatus').style.color = '#2ec4b6';
  renderPlaylistHistory();
}

function isMyTurn() {
  return mode !== 'companion' ||
    (myPlayerIndex !== null && currentTurn === myPlayerIndex);
}
function normalizeGuess(s) { return(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'').trim(); }
function guessMatches(g,a) { const gn=normalizeGuess(g),an=normalizeGuess(a); if(!gn||!an)return false; return an.includes(gn)||gn.includes(an); }
function clearBonusGuessInputs() { const a=document.getElementById('artistGuessInput'),t=document.getElementById('titleGuessInput'); if(a)a.value=''; if(t)t.value=''; }
function shuffle(arr) { const a=[...arr]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
const winnerPhrases = [
  "Absolute Playlist-Legende!",
  "Diese Ohren hören Jahreszahlen wie ein Shazam auf zwei Beinen!",
  "Da hat wohl jemand ein musikalisches Näschen!",
  "Der Ballermann-Sommelier des Abends!",
  "Mehr Gefühl für Musik geht nicht!",
  "Zeit für die Krone der Musik-Königin bzw. des Musik-Königs!",
  "Diese Person sollte beruflich Playlists kuratieren!",
  "Ein Ohr wie ein Luchs - Respekt!",
  "Musikwissen auf Champions-League-Niveau!",
  "So klingt ein wahrer Hit-Experte!",
  "Die lebende Jukebox hat zugeschlagen!",
  "Wir verneigen uns vor der wahren Musik-Gottheit!",
  "Dieter Bohlen ruft gleich an und will dich als Jury-Mitglied!",
  "Niemand tippt Jahreszahlen so sexy wie du!",
  "Spotify sollte eigentlich DICH für dein Wissen bezahlen!",
  "Ein musikalisches Gedächtnis wie ein Elefant auf Tournee!"
];
const wrongPhrases = [
  "Knapp daneben ist auch vorbei!",
  "Das war wohl vor deiner Zeit...",
  "Autsch, das tat in den Ohren weh!",
  "Da hat dein innerer DJ wohl einen Aussetzer gehabt!",
  "Vielleicht beim nächsten Mal weniger raten?",
  "Das grenzt ja fast an musikalische Blasphemie!",
  "Nicht ganz... aber schönes Lied!",
  "Wow... das war nicht mal im selben Jahrzehnt.",
  "Dein Musikgeschmack in allen Ehren, aber dein Zeitgefühl ist im Urlaub.",
  "Setzen, Sechs! Das üben wir noch mal.",
  "Das war ein zielsicherer Griff ins musikalische Klo.",
  "Hast du da überhaupt schon gelebt?",
  "Eieiei, das gibt ordentlich Abzug in der B-Note.",
  "Warst du in dem Jahr eingefroren?",
  "Da hat dich dein Gehör aber dezent verarscht."
];
const correctPhrases = [
  "Spot on!",
  "Sauber eingefädelt!",
  "Da kennt sich jemand aus!",
  "Perfekt platziert!",
  "Ein echtes Musik-Genie am Werk!",
  "Wie aus dem Lehrbuch!",
  "Besser geht's nicht!",
  "Ding ding ding! 100 Punkte!",
  "Zielsicher wie ein Schweizer Uhrwerk!",
  "Eiskalt versenkt!",
  "Dein Musikradar funktioniert einwandfrei!",
  "Auf den Punkt genau! Stark.",
  "Da hat jemand seine Hausaufgaben gemacht!",
  "Ab in die Timeline damit!"
];
const closeToWinPhrases = [
  "Endspurt! Mach jetzt bloß keinen Fehler!",
  "Fast am Ziel! Riechst du schon den Sieg?",
  "Nur noch ein kleines bisschen...",
  "Die Spannung steigt, der Sieg ist zum Greifen nah!",
  "Die Konkurrenz schwitzt schon!",
  "Schon mal den Champagner kaltstellen?",
  "Der Thron ist schon in Sichtweite!",
  "Der Matchball liegt auf dem Tisch!",
  "Spürst du den Atem deiner Gegner im Nacken? Zieh durch!"
];
function randomPhrase(list) { return list[Math.floor(Math.random()*list.length)]; }
function randomWinnerPhrase() { return winnerPhrases[Math.floor(Math.random()*winnerPhrases.length)]; }
function checkWinner(idx) {
  if(players[idx] && players[idx].timeline.length >= winTarget){
    document.getElementById('game').classList.add('hidden-section');
    document.getElementById('winnerBox').classList.remove('hidden-section');
    disableTableMode();
    document.getElementById('winnerText').textContent=players[idx].name+' gewinnt mit '+players[idx].timeline.length+' Karten! '+randomWinnerPhrase()+' Prost! 🍻';
    return true;
  }
  return false;
}

function serializeState() {
  return {
    players, winTarget, currentTurn, deckCount:deck.length,
    hasPendingCard:pendingCardActive, pendingIndex, pendingMarker,
    stealMode:false, stealingPlayerIndex:null, stealPendingIndex:null, stealDeadline:null,
    npLabel:document.getElementById('npLabel').textContent,
    resultClass:document.getElementById('resultBanner').className,
    resultText:document.getElementById('resultBanner').textContent,
    revealDisabled:document.getElementById('revealBtn').disabled,
    nextTurnDisabled:document.getElementById('nextTurnBtn').disabled,
    winner:document.getElementById('winnerBox').classList.contains('hidden-section')?null:document.getElementById('winnerText').textContent,
    updatedAt:Date.now()
  };
}
function pushState() {
  refreshStealToggle();
  if (!isMultiplayer || mode !== 'host' || !db || !roomCode) return;

  db.ref('rooms/' + roomCode).update(serializeState());
}

// Jede Anfrage bekommt eine eigene Firebase-ID; der Host bearbeitet sie nacheinander.
let actionProcessing = Promise.resolve();
let stealRequestPending = false;
let activeStealRequestRef = null;
let stealRequestResetTimer = null;
let hostStealRequestsRef = null;
let companionDeviceId = null;
let pendingNameConfirmation = null;
const STEAL_WAIT_SECONDS = 10;
let stealDeadline = null;
let stealAutoTimer = null;
function clearStealAutoTimer() {
  if (stealAutoTimer !== null) clearTimeout(stealAutoTimer);
  stealAutoTimer = null;
  stealDeadline = null;
}
function autoRevealAfterStealWait() {
  if (mode === 'companion' || stealMode !== 'waiting' ||
      !pendingCardActive || pendingIndex === null || !stealDeadline ||
      Date.now() < stealDeadline) return;
  clearStealAutoTimer();
  stealMode = false;
  stealingPlayerIndex = null;
  stealPendingIndex = null;
  document.getElementById('stealPanel').classList.add('hidden-section');
  try {
    doReveal();
  } catch (error) {
    console.error('Automatische Auflösung fehlgeschlagen:', error);
    document.getElementById('stealEmergencyRevealBtn').classList.remove('hidden-section');
    document.getElementById('npLabel').textContent = 'Auflösung fehlgeschlagen – bitte auf dem Hauptgerät erneut auflösen.';
  }
}
function beginStealWait() {
  clearStealAutoTimer();
  stealDeadline = Date.now() + STEAL_WAIT_SECONDS * 1000;
  document.getElementById('stealEmergencyRevealBtn').classList.add('hidden-section');
  // Kurze technische Nachlaufzeit für Firebase; die Klau-Frist bleibt 10 Sekunden.
  stealAutoTimer = setTimeout(autoRevealAfterStealWait, STEAL_WAIT_SECONDS * 1000 + 1200);
}
function updateStealCountdown() {
  const el = document.getElementById('stealCountdown');
  if (!el) return;
  const deadline = mode === 'companion' ? (lastSnapshotData?.stealDeadline || null) : stealDeadline;
  const visible = stealMode === 'waiting' && deadline;
  el.classList.toggle('hidden-section', !visible);
  if (visible) {
    const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    el.textContent = '🃏 Noch ' + seconds + ' Sek. zum Klauen – danach automatische Auflösung';
  }
}
setInterval(() => {
  updateStealCountdown();
  // iOS kann setTimeout verzögern. Der regelmäßige Check ist eine zweite Sicherung.
  if (mode !== 'companion' && stealMode === 'waiting' &&
      stealDeadline && Date.now() >= stealDeadline + 1200) {
    autoRevealAfterStealWait();
  }
  const emergency = document.getElementById('stealEmergencyRevealBtn');
  if (emergency) emergency.classList.toggle('hidden-section',
    mode === 'companion' || !pendingCardActive || pendingIndex === null ||
    stealMode === 'placing' || !stealDeadline || Date.now() < stealDeadline + 2000);
}, 250);
document.getElementById('stealEmergencyRevealBtn').onclick = () => {
  if (mode === 'companion' || pendingIndex === null || !pendingCardActive) return;
  if (stealMode === 'waiting') autoRevealAfterStealWait();
  else if (stealMode !== 'placing') doReveal();
};

// Eigenständiger Klau-Kanal: kein Warten auf die normale Aktionswarteschlange.
function subscribeHostToStealRequests() {
  hostStealRequestsRef = db.ref('rooms/' + roomCode + '/stealRequests');
  hostStealRequestsRef.on('child_added', async snap => {
    const request = snap.val();
    if (!request || request.status !== 'pending' || mode !== 'host') return;
    const sender = Number(request.playerIndex);
    const respond = (status, reason) => snap.ref.update({status, reason: reason || '', handledAt: firebase.database.ServerValue.TIMESTAMP});
    try {
      if (!Number.isInteger(sender) || sender < 1 || sender >= players.length ||
          typeof request.deviceId !== 'string' ||
          request.turnMarker !== pendingMarker) {
        await respond('rejected', 'Ungültige oder veraltete Klau-Anfrage.'); return;
      }
      const slot = await db.ref('rooms/' + roomCode + '/playerSlots/' + sender).once('value');
      if (slot.val() !== request.deviceId) {
        await respond('rejected', 'Spielergerät konnte nicht bestätigt werden.'); return;
      }
      // Die Serverzeit der Anfrage entscheidet, nicht die Netzwerkverzögerung.
      if (stealMode !== 'waiting' || sender === currentTurn ||
          !players[sender] || players[sender].stealTokens <= 0 ||
          !stealDeadline || typeof request.timestamp !== 'number' ||
          request.timestamp > stealDeadline) {
        await respond('rejected', 'Klauzeit vorbei oder Klauen nicht mehr möglich.'); return;
      }
      startStealing(sender);
      await respond('accepted');
    } catch (error) {
      console.error('Direkte Klau-Anfrage fehlgeschlagen:', error);
      await respond('rejected', 'Verbindungsfehler auf dem Hauptgerät.').catch(console.error);
    }
  });
}
function requestStealDirectly() {
  if (mode !== 'companion' || !db || !roomCode || myPlayerIndex === null || !companionDeviceId) {
    return Promise.reject(new Error('Spielerverbindung fehlt.'));
  }
  if (activeStealRequestRef) activeStealRequestRef.off();
  const ref = db.ref('rooms/' + roomCode + '/stealRequests').push();
  activeStealRequestRef = ref;
  const request = {
    status: 'pending', playerIndex: myPlayerIndex, deviceId: companionDeviceId,
    turnMarker: lastSnapshotData?.pendingMarker,
    timestamp: firebase.database.ServerValue.TIMESTAMP
  };
  const pending = ref.set(request);
  ref.on('value', snap => {
    const value = snap.val();
    if (!value || value.status === 'pending') return;
    if (activeStealRequestRef === ref) {
      ref.off(); activeStealRequestRef = null;
      if (stealRequestResetTimer) clearTimeout(stealRequestResetTimer);
      if (value.status === 'rejected') {
        stealRequestPending = false;
        refreshStealToggle();
        alert('Klauen nicht möglich: ' + (value.reason || 'Anfrage abgelehnt.'));
      }
    }
  });
  return pending;
}

function subscribeHostToPlacement() {
  // Platzierungen laufen ebenfalls über die Aktionswarteschlange.
}

function subscribeHostToActions() {
  const requests = db.ref('rooms/' + roomCode + '/requests');
  requests.on('child_added', snapshot => {
    const requestRef = snapshot.ref;
    const val = snapshot.val();
    actionProcessing = actionProcessing.then(async () => {
      try {
        if (!val || !val.type || mode !== 'host') return;
        const sender = Number(val.playerIndex);
        if (!Number.isInteger(sender) || sender < 1 || sender >= players.length) return;
        const device = val.deviceId;
        if (typeof device !== 'string' || !device) return;
        const registered = await db.ref('rooms/' + roomCode + '/playerSlots/' + sender).once('value');
        if (registered.val() !== device) return;
        // Verspätete Aktionen aus einem vorherigen Song ignorieren.
        if (val.turnMarker !== pendingMarker) return;
        const index = Number(val.index);
        const validIndex = Number.isInteger(index) && index >= 0 &&
          index <= players[currentTurn].timeline.length;
        switch (val.type) {
          case 'setName': {
            const name = typeof val.name === 'string' ? val.name.trim().slice(0, 28) : '';
            if (!name || !players[sender]) return;
            players[sender].name = name;
            renderScoreboard();
            if (stealMode) {
              if (stealMode === 'waiting') renderStealPanelFromState();
              else renderStealPanelFromState();
            }
            pushState();
            break;
          }
          case 'placeCard':
            if (sender !== currentTurn || !pendingCardActive || pendingIndex !== null ||
                stealMode || !validIndex) return;
            pendingIndex = index;
            draftPlacementIndex = null;
            document.getElementById('npLabel').textContent =
              'Karte bestätigt von ' + players[sender].name + '.';
            renderTimeline();
            doReveal({artist: val.artistGuess, title: val.titleGuess});
            break;
          case 'startSteal':
            // Entscheidend ist der Server-Eingangszeitpunkt, nicht die
            // Verzögerung beim Prüfen der Spielerzuordnung.
            if (stealMode === 'waiting' && sender !== currentTurn &&
                players[sender].stealTokens > 0 &&
                typeof val.timestamp === 'number' &&
                stealDeadline && val.timestamp <= stealDeadline) {
              startStealing(sender);
            }
            break;
          case 'placeSteal':
            if (stealMode !== 'placing' || stealingPlayerIndex !== sender || !validIndex) return;
            stealPendingIndex = index;
            renderStealTimeline();
            pushState();
            break;
          case 'resolveSteal':
            if (stealMode === 'placing' && stealingPlayerIndex === sender &&
                stealPendingIndex !== null) resolveWithSteal();
            break;
          case 'cancelSteal':
            if (stealMode === 'placing' && stealingPlayerIndex === sender) cancelStealing();
            break;
          case 'noStealReveal':
            if (stealMode !== 'waiting' || sender !== currentTurn || pendingIndex === null) return;
            clearStealAutoTimer();
            stealMode = false;
            stealingPlayerIndex = null;
            stealPendingIndex = null;
            document.getElementById('stealPanel').classList.add('hidden-section');
            doReveal({artist: val.artistGuess, title: val.titleGuess});
            break;
          case 'reveal':
            if (sender === currentTurn && pendingCardActive && pendingIndex !== null &&
                !stealMode) doReveal({artist: val.artistGuess, title: val.titleGuess});
            break;
          case 'nextTurn':
            if (sender === currentTurn && !pendingCardActive &&
                !document.getElementById('nextTurnBtn').disabled) doNextTurn();
            break;
        }
      } finally {
        await requestRef.remove();
      }
    }).catch(error => console.error('Firebase-Aktion fehlgeschlagen:', error));
  });
}

function sendCompanionAction(type, extra = {}) {
  if (mode !== 'companion' || myPlayerIndex === null || !companionDeviceId) return;
  return db.ref('rooms/' + roomCode + '/requests').push({
    ...extra,
    type,
    playerIndex: myPlayerIndex,
    deviceId: companionDeviceId,
    timestamp: firebase.database.ServerValue.TIMESTAMP,
    turnMarker: lastSnapshotData ? lastSnapshotData.pendingMarker : null
  }).catch(error => {
    console.error('Senden fehlgeschlagen:', error);
    alert('Aktion konnte nicht gesendet werden. Bitte Verbindung prüfen.');
    throw error;
  });
}

function saveMyPlayerName() {
  if (mode !== 'companion' || myPlayerIndex === null) return;
  const input = document.getElementById('myPlayerNameInput');
  const status = document.getElementById('myIdentityStatus');
  const name = input.value.trim().slice(0, 28);
  if (!name) { status.textContent = 'Bitte gib einen Namen ein.'; return; }
  status.textContent = 'Speichere Namen...';
  pendingNameConfirmation = name;
  const request = sendCompanionAction('setName', { name });
  if (!request) { status.textContent = 'Verbindung noch nicht bereit.'; return; }
  request.then(ref => {
    if (!ref) { status.textContent = 'Speichern fehlgeschlagen.'; return; }
    if (!document.getElementById('myIdentityPanel').classList.contains('hidden-section')) {
      status.textContent = '✓ Name gesendet. Warte auf Bestätigung...';
    }
  });
}

document.getElementById('editMyNameBtn').onclick = () => {
  document.getElementById('identityCompact').classList.add('hidden-section');
  document.getElementById('myIdentityPanel').classList.remove('hidden-section');
  document.getElementById('myPlayerNameInput').focus();
};

document.getElementById('myPlayerNameInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') saveMyPlayerName();
});

async function joinRoom() {
  const c = document.getElementById('joinCodeInput').value.trim();

  if (!/^[0-9]{4}$/.test(c)) {
    document.getElementById('joinStatus').textContent =
      'Bitte 4-stelligen Code eingeben.';
    return;
  }

  roomCode = c;
  mode = 'companion';
  isMultiplayer = true;
  db = initFirebaseIfNeeded();

  const roomRef = db.ref('rooms/' + roomCode);
  const deviceKey = 'my_hits_device_id_' + roomCode;
  let deviceId = localStorage.getItem(deviceKey);

  if (!deviceId) {
  deviceId = window.crypto.randomUUID();
    localStorage.setItem(deviceKey, deviceId);
  }

  document.getElementById('joinStatus').textContent = 'Verbinde...';

  try {
    const roomSnapshot = await roomRef.once('value');
const roomData = roomSnapshot.val();

if (!roomData || !Array.isArray(roomData.players)) {
  throw new Error('Spielraum nicht gefunden oder noch nicht bereit.');
}

const maxPlayers = Math.min(roomData.players.length, 4);
    const result = await roomRef.child('playerSlots').transaction(slots => {
     if (slots === null || typeof slots !== 'object') {
  slots = {};
}

      const existing = Object.keys(slots).find(
        key => slots[key] === deviceId
      );

      if (existing !== undefined) return slots;

      for (let i = 1; i < maxPlayers; i++) {
        if (!slots[i]) {
          slots[i] = deviceId;
          return slots;
        }
      }

      return;
    });

    if (!result.committed) {
      document.getElementById('joinStatus').textContent =
        'Raum nicht bereit oder alle Spielerplätze belegt.';
      return;
    }

    const slots = result.snapshot.val();

    myPlayerIndex = Number(
      Object.keys(slots).find(key => slots[key] === deviceId)
    );

    if (
  !Number.isInteger(myPlayerIndex) ||
  myPlayerIndex < 1 ||
  myPlayerIndex >= maxPlayers
) {
      throw new Error('Spielerplatz konnte nicht zugewiesen werden.');
    }

    companionDeviceId = deviceId;
    document.getElementById('myIdentityPanel').classList.remove('hidden-section');
    document.getElementById('identityCompact').classList.add('hidden-section');
    document.getElementById('myIdentityTitle').textContent =
      '📱 Du bist Spieler ' + (myPlayerIndex + 1);
    document.getElementById('myPlayerNameInput').value =
      localStorage.getItem('my_hits_name_' + roomCode) || roomData.players[myPlayerIndex].name || '';
    document.getElementById('myIdentityStatus').textContent =
      'Dieser Spielerplatz gehört jetzt zu diesem Gerät. Bitte gib deinen Namen ein.';

    ['joinPanel', 'apiSetup', 'setup'].forEach(id =>
      document.getElementById(id).classList.add('hidden-section')
    );

    document.getElementById('game').classList.remove('hidden-section');
    document.getElementById('drawBtn').style.display = 'none';
    document.getElementById('swapBtn').style.display = 'none';

    document.getElementById('roleBanner').textContent =
      'Mitspieler-Handy · Spieler ' + (myPlayerIndex + 1);

    document.getElementById('npLabel').textContent =
      'Warte auf Haupt-Handy...';

    roomRef.on('value', snap => {
      const data = snap.val();
      if (data) renderFromSnapshot(data);
    });

  } catch (error) {
    document.getElementById('joinStatus').textContent =
      'Verbindung fehlgeschlagen: ' + error.message;
  }
}
function renderFromSnapshot(data) {
  lastSnapshotData=data;
  players=data.players||[]; winTarget=data.winTarget||10; currentTurn=data.currentTurn||0;
  deck=new Array(data.deckCount||0); pendingCardActive=!!data.hasPendingCard;
  pendingIndex=data.pendingIndex==null?null:data.pendingIndex;
  if (draftPlacementMarker !== data.pendingMarker || pendingIndex !== null || !pendingCardActive) {
    draftPlacementIndex = null;
    placementSending = false;
    draftPlacementMarker = data.pendingMarker;
  }
  stealMode=false;
  stealDeadline=null;
  stealingPlayerIndex=null;
  stealPendingIndex=null;

if (mode === 'companion') {
  document.getElementById('playerPickPanel').classList.add('hidden-section');

  if (myPlayerIndex !== null && players[myPlayerIndex]) {
    document.getElementById('roleBanner').textContent =
      '📱 Spieler ' + (myPlayerIndex + 1) +
      ' · ' + players[myPlayerIndex].name +
      ' · Raum ' + roomCode;
  }
}

  if (mode === 'companion' && myPlayerIndex !== null && players[myPlayerIndex]) {
    const status = document.getElementById('myIdentityStatus');
    const input = document.getElementById('myPlayerNameInput');
    if (input.value.trim() === players[myPlayerIndex].name) {
      status.textContent = '✓ Du spielst als ' + players[myPlayerIndex].name +
        ' (Spieler ' + (myPlayerIndex + 1) + ').';
      // Erst nach Bestätigung vom Host zuklappen, nicht nur nach dem Senden.
      if (pendingNameConfirmation === players[myPlayerIndex].name ||
          localStorage.getItem('my_hits_name_' + roomCode) === players[myPlayerIndex].name) {
        localStorage.setItem('my_hits_name_' + roomCode, players[myPlayerIndex].name);
        pendingNameConfirmation = null;
        document.getElementById('myIdentityPanel').classList.add('hidden-section');
        document.getElementById('identityCompact').classList.remove('hidden-section');
        document.getElementById('identityCompactText').textContent =
          '✓ ' + players[myPlayerIndex].name + ' · Spieler ' + (myPlayerIndex + 1);
      }
    }
  }
  renderScoreboard(); renderTimeline(); updateDeckCount();

  const ea=document.getElementById('embedArea');
  if(pendingCardActive){
    if(ea.dataset.marker!==String(data.pendingMarker)){
      ea.dataset.marker=String(data.pendingMarker);
      ea.innerHTML='<div class="embedWrap"><div class="embedOverlay">🎵</div></div>';
      clearBonusGuessInputs();
    }
  } else { ea.innerHTML=''; ea.dataset.marker=''; }

  document.getElementById('npLabel').textContent=data.npLabel||'Bereit?';
  document.getElementById('revealBtn').disabled=!!data.revealDisabled;
  document.getElementById('nextTurnBtn').disabled=!!data.nextTurnDisabled;

  const wb=document.getElementById('waitTurnBanner');
  if(mode==='companion'&&myPlayerIndex!==null&&!isMyTurn()){
    wb.classList.remove('hidden-section');
    wb.textContent=(players[currentTurn]?players[currentTurn].name:'')+' ist gerade dran.';
    document.getElementById('revealBtn').disabled=true;
    document.getElementById('nextTurnBtn').disabled=true;
  } else { wb.classList.add('hidden-section'); }

  const banner=document.getElementById('resultBanner');
  banner.className=data.resultClass||''; banner.textContent=data.resultText||'';

  if(false){ renderStealPanelFromState(); }
  else { document.getElementById('stealPanel').classList.add('hidden-section'); }
  refreshStealToggle();
  if (mode === 'companion') {
    document.getElementById('noStealRevealBtn').disabled =
      !isMyTurn() || stealMode !== 'waiting';
    document.getElementById('stealCancelBtn').disabled =
      stealingPlayerIndex !== myPlayerIndex || stealMode !== 'placing';
    document.getElementById('stealReadyBtn').disabled =
      stealingPlayerIndex !== myPlayerIndex || stealPendingIndex === null;
  }

  if(data.winner){
    document.getElementById('game').classList.add('hidden-section');
    document.getElementById('winnerBox').classList.remove('hidden-section');
    document.getElementById('winnerText').textContent=data.winner;
  }
}

function pickMyPlayer(idx) {
  myPlayerIndex=idx;
  window.localStorage.setItem('my_player_index_'+roomCode,String(idx));
  document.getElementById('playerPickPanel').classList.add('hidden-section');
  if(lastSnapshotData)renderFromSnapshot(lastSnapshotData);
}

const DEFAULT_CLIENT_ID = '6758375bc1774c9d92bc7f67a78bf011';
function getActiveClientId() { return window.localStorage.getItem('custom_client_id')||DEFAULT_CLIENT_ID; }
function saveCustomClientId() { const v=document.getElementById('customClientIdInput').value.trim(),s=document.getElementById('customClientIdStatus'); if(!v){window.localStorage.removeItem('custom_client_id');s.textContent='Zurückgesetzt.';return;} window.localStorage.setItem('custom_client_id',v); s.textContent='✓ Gespeichert!'; s.style.color='#2ec4b6'; }
function generateRandomString(l) { let t=''; const p='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~'; for(let i=0;i<l;i++)t+=p.charAt(Math.floor(Math.random()*p.length)); return t; }
async function generateCodeChallenge(v) { const d=await window.crypto.subtle.digest('SHA-256',new TextEncoder().encode(v)); return btoa(String.fromCharCode(...new Uint8Array(d))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
async function loginSpotify() { const cv=generateRandomString(64); window.localStorage.setItem('code_verifier',cv); const cc=await generateCodeChallenge(cv); const p=new URLSearchParams({client_id:getActiveClientId(),response_type:'code',redirect_uri:redirectUri,scope:'user-read-private playlist-read-private playlist-read-collaborative',code_challenge_method:'S256',show_dialog:'true',code_challenge:cc}); window.location.href='https://accounts.spotify.com/authorize?'+p.toString(); }

const urlParams=new URLSearchParams(window.location.search), code=urlParams.get('code'), roomParam=urlParams.get('room');
if(code){ document.getElementById('loginArea').classList.add('hidden-section'); document.getElementById('playlistArea').classList.remove('hidden-section'); document.getElementById('playlistStatus').innerText="Authentifiziere..."; exchangeToken(code); window.history.replaceState({},document.title,redirectUri); }
if(roomParam && /^[0-9]{4}$/.test(roomParam)){ 
  setTimeout(()=>{ 
    document.getElementById('joinCodeInput').value=roomParam; 
    joinRoom(); 
  }, 500); 
}

async function exchangeToken(code) {
  const body=new URLSearchParams({client_id:getActiveClientId(),grant_type:'authorization_code',code,redirect_uri:redirectUri,code_verifier:window.localStorage.getItem('code_verifier')});
  try {
    const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
    const d=await r.json();
    if(d.access_token){ 
      accessToken=d.access_token;
      saveSpotifyToken(d.access_token, d.refresh_token);
      document.getElementById('playlistStatus').innerText='✓ Verbunden! Füge den Playlist-Link ein.';
      document.getElementById('playlistStatus').style.color='#2ec4b6';
      renderPlaylistHistory();
    }
    else throw new Error("Token Error");
  } catch(e){ document.getElementById('playlistStatus').innerText='Fehler: '+e.message; document.getElementById('playlistStatus').style.color='#ff5757'; }
}

async function loadPlaylist() {
  const m=document.getElementById('playlistInput').value.match(/playlist\/([a-zA-Z0-9]+)/);
  if(!m){alert("Kein gültiger Link!");return;}
  
  const tokenTime = parseInt(window.localStorage.getItem('spotify_token_time') || '0');
  const tokenAge = (Date.now() - tokenTime) / 1000 / 60;
  if(tokenAge > 55) {
    const refreshed = await refreshSpotifyToken();
    if(!refreshed) { alert("Token abgelaufen. Bitte neu einloggen."); return; }
  }
  
  const s=document.getElementById('playlistStatus'); s.innerText="Lade..."; s.style.color="white";
  try {
    const r=await fetch('https://api.spotify.com/v1/playlists/'+m[1]+'/items?limit=100',{headers:{'Authorization':'Bearer '+accessToken}});
    const d=await r.json();
    if(d.error) throw new Error(d.error.message);
    SONGS=[];
    d.items.forEach(entry=>{ const t=entry&&entry.item; if(t&&t.id){ const y=t.album&&t.album.release_date?parseInt(t.album.release_date.split('-')[0]):2024; SONGS.push({title:t.name||"Unbekannt",artist:t.artists?t.artists.map(a=>a.name).join(', '):"Unbekannt",year:y,id:t.id}); } });
    if(SONGS.length<5) throw new Error("Zu wenige Lieder.");
    s.style.color="#2ec4b6"; s.innerText=SONGS.length+" Lieder geladen!";
    const playlistUrl = document.getElementById('playlistInput').value;
    generatePlaylistQR(playlistUrl);
    setTimeout(()=>{ document.getElementById('apiSetup').classList.add('hidden-section'); document.getElementById('setup').classList.remove('hidden-section'); },1500);
  } catch(e){ s.style.color="#ff5757"; s.innerText="Fehler: "+e.message; }
}

document.addEventListener('DOMContentLoaded',()=>{
  const h=document.getElementById('redirectUriHint'); if(h)h.textContent=redirectUri;
  const s=window.localStorage.getItem('custom_client_id'),i=document.getElementById('customClientIdInput'); if(s&&i)i.value=s;
  
  const savedToken = loadSpotifyToken();
  if(savedToken) {
    accessToken = savedToken;
    document.getElementById('loginArea').classList.add('hidden-section');
    document.getElementById('playlistArea').classList.remove('hidden-section');
    renderPlaylistHistory();
  }
});

const playerInputs=document.getElementById('playerInputs');
function addPlayerRow(name){ const row=document.createElement('div'); row.className='playerRow'; const inp=document.createElement('input'); inp.type='text'; inp.placeholder='Spielername'; inp.value=name||''; const rm=document.createElement('button'); rm.textContent='X'; rm.className='danger'; rm.onclick=()=>row.remove(); row.appendChild(inp); row.appendChild(rm); playerInputs.appendChild(row); }
addPlayerRow('Spieler 1'); addPlayerRow('Spieler 2');
document.getElementById('addPlayerBtn').onclick=()=>addPlayerRow('');

document.getElementById('startBtn').onclick=async()=>{
  const names=[...playerInputs.querySelectorAll('input')].map(i=>i.value.trim()).filter(Boolean);
  if(document.getElementById('tableToggle').checked && names.length !== 2){alert('Der Tischmodus benötigt genau zwei Teams.');return;}
  if(names.length<1){alert('Mindestens einen Spieler!');return;}
  if(document.getElementById('multiplayerToggle').checked && names.length < 2){
  alert('Für mehrere Handys brauchst du mindestens zwei Spieler!');
  return;
}
  if(document.getElementById('multiplayerToggle').checked && names.length > 4){
    alert('Für die Handy-Synchronisierung sind maximal vier Spieler möglich.'); return;
  }
  if(SONGS.length<names.length+5){alert('Zu wenige Lieder!');return;}
  deck=shuffle([...SONGS]);
  players=names.map(n=>({name:n,timeline:[deck.pop()],tokens:3}));
  winTarget=Math.min(parseInt(document.getElementById('winTarget').value)||10,SONGS.length);
  currentTurn=0;
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('joinPanel').classList.add('hidden-section');
  document.getElementById('game').classList.remove('hidden-section');
if(document.getElementById('multiplayerToggle').checked){
  mode = 'host';
  isMultiplayer = true;

  db = initFirebaseIfNeeded();
  let chosenCode = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    const candidate = String(Math.floor(1000 + Math.random() * 9000));
    const existing = await db.ref('rooms/' + candidate).once('value');
    if (!existing.exists()) { chosenCode = candidate; break; }
  }
  if (!chosenCode) { alert('Kein freier Spielcode gefunden. Bitte erneut versuchen.'); return; }
  roomCode = chosenCode;

 

  subscribeHostToPlacement();
  subscribeHostToActions();
  // Klauen ist deaktiviert: keine Klau-Anfragen abonnieren.

  document.getElementById('roleBanner').textContent =
    'Haupt-Handy · Code: ' + roomCode;

  generateRoomQR(roomCode);
}
  if(document.getElementById('tableToggle').checked) enableTableMode();
  renderScoreboard(); renderTimeline(); updateDeckCount(); pushState();
};

let spotifyIFrameAPIReady=null, currentController=null, pendingTrackIdForApi=null;
window.onSpotifyIframeApiReady=API=>{ spotifyIFrameAPIReady=API; if(pendingTrackIdForApi){createSpotifyController(pendingTrackIdForApi);pendingTrackIdForApi=null;} };
function createSpotifyController(trackId){ const t=document.getElementById('spotifyEmbedTarget'); if(!t)return; if(!spotifyIFrameAPIReady){pendingTrackIdForApi=trackId;return;} spotifyIFrameAPIReady.createController(t,{uri:'spotify:track:'+trackId},c=>{ if(!pendingCardActive || pendingSong?.id!==trackId){try{c.destroy();}catch(e){}return;} currentController=c; c.addListener('ready',()=>{if(currentController===c && pendingCardActive){try{c.play();}catch(e){}}}); c.addListener('playback_update',e=>{ const o=document.getElementById('overlay'); if(o)o.textContent=e.data.isPaused?'▶':'⏸'; }); }); }
function destroyCurrentController(){ pendingTrackIdForApi=null; if(currentController){try{currentController.destroy();}catch(e){}currentController=null;} }

function updateDeckCount(){ document.getElementById('deckCount').textContent='Noch '+deck.length+' Songs im Stapel'; }

function renderScoreboard(){
  const sb=document.getElementById('scoreboard'); sb.innerHTML='';
  players.forEach((p,idx)=>{ const b=document.createElement('div'); b.className='playerBadge'+(idx===currentTurn?' active':''); b.innerHTML=p.name+' <span class="count">'+p.timeline.length+'/'+winTarget+'</span> · 🪙 '+(p.tokens??0); sb.appendChild(b); });
}

function drawSong(){
  if(deck.length===0){alert('Keine Songs mehr!');return;}
  pendingSong=deck.pop(); pendingIndex=null; pendingCardActive=true; pendingMarker++;
  draftPlacementIndex=null; placementSending=false; draftPlacementMarker=pendingMarker;
  clearStealAutoTimer();
  stealMode=false; stealingPlayerIndex=null; stealPendingIndex=null;
  document.getElementById('stealPanel').classList.add('hidden-section');
  document.getElementById('stealResolveArea').classList.add('hidden-section');
  updateDeckCount(); clearBonusGuessInputs();
  document.getElementById('npLabel').textContent=players[currentTurn].name+' ist dran – Song laden...';
  document.getElementById('resultBanner').className='';
  document.getElementById('drawBtn').disabled=true;
  document.getElementById('swapBtn').disabled=players[currentTurn].tokens<=0 || deck.length===0;
  document.getElementById('revealBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=true;
  destroyCurrentController();
  const ea=document.getElementById('embedArea');
  ea.innerHTML='<div class="embedWrap"><div class="embedOverlay" id="overlay">▶</div><div id="spotifyEmbedTarget" style="border-radius:12px;overflow:hidden;"></div></div>';
  createSpotifyController(pendingSong.id);
  document.getElementById('overlay').onclick=()=>{ if(currentController)currentController.togglePlay(); else document.getElementById('overlay').textContent='…'; };
  addPendingCardToTimeline(); pushState();
}
document.getElementById('drawBtn').onclick=()=>drawSong();
document.getElementById('swapBtn').onclick=()=>{ if(!pendingCardActive || pendingIndex!==null || !players[currentTurn] || players[currentTurn].tokens<=0)return; if(deck.length===0){alert('Keine weiteren Songs!');return;} players[currentTurn].tokens--; renderScoreboard(); drawSong(); };

function canChoosePlacement() {
  if (!pendingCardActive || pendingIndex !== null || !!stealMode || placementSending) return false;
  if (!isMultiplayer) return true;
  if (mode === 'host') return currentTurn === 0;
  return mode === 'companion' && isMyTurn();
}

function updatePlacementConfirm() {
  const area = document.getElementById('placementConfirmArea');
  const btn = document.getElementById('confirmPlacementBtn');
  const hint = document.getElementById('placementHint');
  const canChoose = canChoosePlacement();
  area.classList.toggle('hidden-section', !canChoose && !placementSending);
  btn.disabled = !canChoose || draftPlacementIndex === null;
  btn.textContent = placementSending ? '⏳ Wird übertragen...' : '✅ Bestätigen & Auflösen';
  hint.textContent = draftPlacementIndex === null
    ? 'Wähle einen Platz im Zeitstrahl.'
    : 'Position gewählt. Du kannst sie bis zum Bestätigen noch ändern.';
}

function renderTimeline(){
  const tl=document.getElementById('timeline'); tl.innerHTML='';
  if (!players[currentTurn]) { updatePlacementConfirm(); return; }
  document.getElementById('timelineOwner').textContent='Zeitstrahl von '+players[currentTurn].name;
  const sorted=[...players[currentTurn].timeline].sort((a,b)=>a.year-b.year);
  const shownIndex = pendingIndex !== null ? pendingIndex : draftPlacementIndex;
  // Erst der anklickbare Slot, dann die gewählte Karte: keine Überlagerung.
  for (let i = 0; i <= sorted.length; i++) {
    tl.appendChild(makeSlot(i));
    if (pendingCardActive && shownIndex === i) tl.appendChild(makePendingCardEl());
    if (i < sorted.length) tl.appendChild(makeCardEl(sorted[i]));
  }
  if (pendingCardActive && shownIndex === null) {
    tl.insertBefore(makePendingCardEl(), tl.firstChild);
  }
  updatePlacementConfirm();
}

function makeSlot(index){
  const slot=document.createElement('div');
  slot.className='slot'; slot.dataset.index=index;
  const line=document.createElement('div'); line.className='dropline';
  const selectable = canChoosePlacement();
  line.textContent = selectable ? '＋' : '';
  line.setAttribute('aria-label', 'Karte an Position ' + (index + 1) + ' platzieren');
  if (!selectable) {
    slot.style.cursor = 'default';
    line.style.opacity = '0.25';
  }
  slot.appendChild(line);
  slot.onclick=()=>{
    if (!canChoosePlacement()) return;
    draftPlacementIndex=index;
    renderTimeline();
  };
  return slot;
}

document.getElementById('confirmPlacementBtn').onclick = () => {
  if (!canChoosePlacement() || draftPlacementIndex === null) return;
  const index = draftPlacementIndex;
  if (isMultiplayer && mode === 'companion') {
    placementSending = true;
    updatePlacementConfirm();
    const request = sendCompanionAction('placeCard', {index, artistGuess: document.getElementById('artistGuessInput').value, titleGuess: document.getElementById('titleGuessInput').value});
    if (request && typeof request.catch === 'function') {
      request.catch(() => { placementSending=false; updatePlacementConfirm(); });
    }
    return;
  }
  pendingIndex=index;
  draftPlacementIndex=null;
  document.getElementById('npLabel').textContent='Karte bestätigt!';
  document.getElementById('revealBtn').disabled=true;
  renderTimeline();
  doReveal();
};

function makeCardEl(card){ const el=document.createElement('div'); el.className='card'; el.innerHTML='<div class="year">'+card.year+'</div><div class="title">'+card.title+'</div><div class="artist">'+card.artist+'</div>'; return el; }
function makePendingCardEl(){ const el=document.createElement('div'); el.className='card hidden pending'; el.id='pendingCard'; return el; }
function addPendingCardToTimeline(){ pendingIndex=null; draftPlacementIndex=null; placementSending=false; renderTimeline(); }

function refreshStealToggle() {
  // Ohne Klauen bleibt die Spielsteuerung ausschließlich bei Bestätigen & Auflösen.
  for (const id of ['stealPanel', 'stealToggleBtn', 'stealCountdown', 'stealEmergencyRevealBtn']) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden-section');
  }
}

function openStealPanel(){
  if(players.length<=1){doReveal();return;}
  stealMode='waiting'; stealingPlayerIndex=null; stealPendingIndex=null;
  beginStealWait();
  document.getElementById('stealPanel').classList.add('hidden-section');
  const activeName=players[currentTurn].name;
  document.getElementById('activePlayerName').textContent=activeName;
  document.getElementById('activePlayerName2').textContent=activeName;
  document.getElementById('stealPlacementArea').classList.add('hidden-section');
  document.getElementById('stealResolveArea').classList.add('hidden-section');
  document.getElementById('noStealArea').classList.remove('hidden-section');
  const bw=document.getElementById('stealPlayerButtons'); bw.innerHTML=''; bw.classList.remove('hidden-section');
  let hasStealOption=false;
  players.forEach((p,idx)=>{
    if(idx===currentTurn)return;
    const btn=document.createElement('button'); btn.className='steal';
    const hasTokens=p.stealTokens>0;
    if(hasTokens) hasStealOption=true;
    btn.textContent='🃏 '+p.name+' klaut! ('+p.stealTokens+')';
    btn.disabled=!hasTokens;
    btn.onclick=(i=>()=>startStealing(i))(idx);
    bw.appendChild(btn);
  });
  if(!hasStealOption){
    document.getElementById('stealPlayerButtons').classList.add('hidden-section');
    document.getElementById('noStealArea').classList.remove('hidden-section');
  }
  refreshStealToggle();
  pushState();
}

function startStealing(playerIdx) {
  if (mode === 'companion') {
    if (playerIdx !== myPlayerIndex) return;

    return requestStealDirectly();
  }

  if (
    stealMode !== 'waiting' ||
    playerIdx === currentTurn ||
    !players[playerIdx] ||
    players[playerIdx].stealTokens <= 0
  ) return;

  clearStealAutoTimer();
  stealMode = 'placing';
  stealingPlayerIndex = playerIdx;
  stealPendingIndex = null;

  document.getElementById('stealingPlayerName').textContent =
    players[playerIdx].name;

  document.getElementById('activePlayerName3').textContent =
    players[currentTurn].name;

  document.getElementById('stealPlayerButtons').classList.add('hidden-section');
  document.getElementById('noStealArea').classList.add('hidden-section');
  document.getElementById('stealPlacementArea').classList.remove('hidden-section');
  document.getElementById('stealReadyBtn').disabled = true;
  document.getElementById('stealReadyBtn').textContent =
    '✅ Fertig – beide auflösen! (jeder kann drücken)';
  document.getElementById('stealResolveArea').classList.remove('hidden-section');

  renderStealTimeline();
  document.getElementById('stealPanel').classList.remove('hidden-section');
  refreshStealToggle();
  pushState();
}

function renderStealTimeline(){
  const tl=document.getElementById('stealTimeline'); tl.innerHTML='';
  if(stealingPlayerIndex===null)return;
  const sorted=[...players[currentTurn].timeline].sort((a,b)=>a.year-b.year);
  if(stealPendingIndex===null) tl.appendChild(makeStealPendingCardEl());
  if(stealPendingIndex===0) tl.appendChild(makeStealPendingCardEl());
  tl.appendChild(makeStealSlot(0));
  sorted.forEach((card,i)=>{
    const el=document.createElement('div'); el.className='stealCard';
    el.innerHTML='<div class="year">'+card.year+'</div><div class="title">'+card.title+'</div><div class="artist">'+card.artist+'</div>';
    tl.appendChild(el);
    const si=i+1; if(stealPendingIndex===si)tl.appendChild(makeStealPendingCardEl()); tl.appendChild(makeStealSlot(si));
  });
  updateStealReadyBtn();
}

function updateStealReadyBtn(){
  const btn=document.getElementById('stealReadyBtn');
  if(stealPendingIndex===null){
    btn.disabled=true;
    return;
  }
  if(isMultiplayer){
    if(mode==='host'){
      btn.disabled=false;
    } else if(mode==='companion'){
      btn.disabled=(stealingPlayerIndex!==myPlayerIndex);
    }
  } else {
    btn.disabled=false;
  }
}

function makeStealSlot(index) {
  const slot = document.createElement('div');
  slot.className = 'stealSlot' +
    (stealPendingIndex === index ? ' selected' : '');

  slot.dataset.index = index;

  const line = document.createElement('div');
  line.className = 'dropline';
  line.textContent = 'Hier';
  slot.appendChild(line);

  slot.onclick = () => {
    if (stealMode !== 'placing') return;

    if (mode === 'companion') {
      if (stealingPlayerIndex !== myPlayerIndex) return;

      sendCompanionAction('placeSteal', {
        index: index
      });

      document.getElementById('npLabel').textContent =
        'Klau-Position wird übertragen...';

      return;
    }

    stealPendingIndex = index;
    renderStealTimeline();
    pushState();
  };

  return slot;
}

function renderStealPanelFromState(){
  const activeName=players[currentTurn]?players[currentTurn].name:'';
  document.getElementById('activePlayerName').textContent=activeName;
  document.getElementById('activePlayerName2').textContent=activeName;
  const bw=document.getElementById('stealPlayerButtons'); bw.innerHTML='';
  let hasStealOption=false;
  players.forEach((p,idx)=>{ 
    if(idx===currentTurn)return; 
    const hasTokens=p.stealTokens>0;
    if(hasTokens) hasStealOption=true;
    const btn=document.createElement('button'); 
    btn.className='steal'; 
    btn.textContent='🃏 '+p.name+' klaut! ('+p.stealTokens+')'; 
    btn.disabled = !hasTokens || (mode === 'companion' && idx !== myPlayerIndex);
    btn.onclick=(i=>()=>startStealing(i))(idx); 
    bw.appendChild(btn); 
  });
  if(!hasStealOption) bw.classList.add('hidden-section');
  if(stealMode==='placing'&&stealingPlayerIndex!==null){
    document.getElementById('stealingPlayerName').textContent=players[stealingPlayerIndex].name;
    document.getElementById('activePlayerName3').textContent=activeName;
    document.getElementById('stealPlayerButtons').classList.add('hidden-section');
    document.getElementById('noStealArea').classList.add('hidden-section');
    document.getElementById('stealPlacementArea').classList.remove('hidden-section');
    document.getElementById('stealResolveArea').classList.remove('hidden-section');
    renderStealTimeline();
  } else {
    document.getElementById('stealPlayerButtons').classList.remove('hidden-section');
    document.getElementById('noStealArea').classList.remove('hidden-section');
    document.getElementById('stealPlacementArea').classList.add('hidden-section');
    document.getElementById('stealResolveArea').classList.add('hidden-section');
  }
  refreshStealToggle();
}

function cancelStealing() {
  if (mode === 'companion') return;
  if (stealMode !== 'placing') return;
  stealMode = 'waiting';
  stealingPlayerIndex = null;
  stealPendingIndex = null;
  document.getElementById('stealPlacementArea').classList.add('hidden-section');
  document.getElementById('stealResolveArea').classList.add('hidden-section');
  document.getElementById('noStealArea').classList.remove('hidden-section');
  document.getElementById('stealPlayerButtons').classList.remove('hidden-section');
  beginStealWait();
  refreshStealToggle();
  pushState();
}

function resolveWithSteal(){
  if(pendingIndex==null||stealPendingIndex==null||stealingPlayerIndex==null)return;
  const aS=[...players[currentTurn].timeline].sort((a,b)=>a.year-b.year).map(c=>c.year);
  const aL=pendingIndex>0?aS[pendingIndex-1]:-Infinity, aU=pendingIndex<aS.length?aS[pendingIndex]:Infinity;
  const activeCorrect=pendingSong.year>=aL&&pendingSong.year<=aU;
  const sL=stealPendingIndex>0?aS[stealPendingIndex-1]:-Infinity, sU=stealPendingIndex<aS.length?aS[stealPendingIndex]:Infinity;
  const stealCorrect=pendingSong.year>=sL&&pendingSong.year<=sU;
  const banner=document.getElementById('resultBanner'), song=pendingSong, si=stealingPlayerIndex;
  const ag=document.getElementById('artistGuessInput').value, tg=document.getElementById('titleGuessInput').value;
  const ac=guessMatches(ag,song.artist), tc=guessMatches(tg,song.title);
  let bm=''; if(ac&&tc){ bm=' 🎯 Interpret & Titel richtig! (+1 Token)'; players[si].stealTokens++; } else if(ac||tc) bm=' 🎯 Einer richtig! (+0.5 Token)';
  if(document.getElementById('overlay'))document.getElementById('overlay').style.display='none';
  if(currentController){try{currentController.pause();}catch(e){}}

  if(activeCorrect&&stealCorrect){
    players[currentTurn].timeline.push(song);
    banner.className='show ok'; banner.textContent='Beide richtig! "'+song.title+'" ('+song.year+') – '+players[currentTurn].name+' behält (Heimvorteil).'+bm;
  } else if(activeCorrect&&!stealCorrect){
    players[currentTurn].timeline.push(song);
    banner.className='show ok'; banner.textContent=players[currentTurn].name+' richtig, '+players[si].name+' falsch! "'+song.title+'" ('+song.year+') bleibt bei '+players[currentTurn].name+'.'+bm;
  } else if(!activeCorrect&&stealCorrect){
    players[si].timeline.push(song);
    banner.className='show bad'; banner.textContent='🃏 Geklaut! '+players[currentTurn].name+' lag falsch, '+players[si].name+' richtig! "'+song.title+'" ('+song.year+') geht an '+players[si].name+'!';
  } else {
    banner.className='show bad'; banner.textContent='Beide falsch! "'+song.title+'" ist von '+song.year+'. Karte abgeworfen.';
  }

  pendingSong=null; pendingIndex=null; pendingCardActive=false; draftPlacementIndex=null; placementSending=false;
  stealMode=false; stealingPlayerIndex=null; stealPendingIndex=null;
  if(si!==null&&si!==undefined) players[si].stealTokens--;
  clearBonusGuessInputs();
  document.getElementById('stealPanel').classList.add('hidden-section');
  document.getElementById('stealResolveArea').classList.add('hidden-section');
  document.getElementById('stealPlayerButtons').classList.remove('hidden-section');
  renderScoreboard(); renderTimeline();
  document.getElementById('revealBtn').disabled=true;
  document.getElementById('swapBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=false;
  if(!checkWinner(currentTurn)&&stealCorrect&&!activeCorrect) checkWinner(si);
  pushState();
  if(isMultiplayer&&mode==='host') db.ref('rooms/'+roomCode+'/stealResolved').set(Date.now());
}

document.getElementById('stealReadyBtn').onclick=()=>{
  if(!isMultiplayer){
    resolveWithSteal();
  } else if(mode==='host'){
    resolveWithSteal();
  } else if(mode==='companion'&&stealingPlayerIndex===myPlayerIndex){
    document.getElementById('stealReadyBtn').disabled=true;
    document.getElementById('stealReadyBtn').textContent='✅ Wird aufgelöst...';
    sendCompanionAction('resolveSteal');
  }
};
document.getElementById('stealCancelBtn').onclick=()=>{
  if(isMultiplayer&&mode==='companion'){
    if (stealingPlayerIndex !== myPlayerIndex) return;
    sendCompanionAction('cancelSteal');
  } else { cancelStealing(); }
};
document.getElementById('noStealRevealBtn').onclick=()=>{
  if(isMultiplayer&&mode==='companion'){
    if (!isMyTurn() || stealMode !== 'waiting') return;
    sendCompanionAction('noStealReveal', {
      artistGuess: document.getElementById('artistGuessInput').value,
      titleGuess: document.getElementById('titleGuessInput').value
    });
  } else {
    clearStealAutoTimer();
    stealMode=false; stealingPlayerIndex=null; stealPendingIndex=null;
    document.getElementById('stealPanel').classList.add('hidden-section');
    doReveal();
  }
};

function doReveal(remoteGuesses){
  if(pendingIndex==null){if(mode!=='companion')alert('Wähle erst einen Platz!');return;}
  const sorted=[...players[currentTurn].timeline].sort((a,b)=>a.year-b.year).map(c=>c.year);
  const lower=pendingIndex>0?sorted[pendingIndex-1]:-Infinity, upper=pendingIndex<sorted.length?sorted[pendingIndex]:Infinity;
  const correct=pendingSong.year>=lower&&pendingSong.year<=upper;
  const ag=remoteGuesses?(remoteGuesses.artist||''):document.getElementById('artistGuessInput').value;
  const tg=remoteGuesses?(remoteGuesses.title||''):document.getElementById('titleGuessInput').value;
  const ac=guessMatches(ag,pendingSong.artist), tc=guessMatches(tg,pendingSong.title);
  if(document.getElementById('overlay'))document.getElementById('overlay').style.display='none';
  if(currentController){try{currentController.pause();}catch(e){}}
  const banner=document.getElementById('resultBanner');
  let bm=''; if(ac&&tc) bm=' 🎯 Interpret & Titel richtig!'; else if(ac||tc) bm=' 🎯 Ein Bonus-Tipp richtig!';
  if(ac&&tc){ players[currentTurn].tokens=(players[currentTurn].tokens??0)+1; bm+=' · +1 Token'; }
  if(correct){
    players[currentTurn].timeline.push(pendingSong);
    const cardsNeeded = winTarget - players[currentTurn].timeline.length;
    const phrase = randomPhrase(cardsNeeded === 1 || cardsNeeded === 2 ? closeToWinPhrases : correctPhrases);
    banner.className='show ok'; banner.textContent='Richtig! "'+pendingSong.title+'" ist von '+pendingSong.year+'. '+phrase+bm;
  } else {
    banner.className='show bad'; banner.textContent='Falsch! "'+pendingSong.title+'" ist von '+pendingSong.year+'. Karte abgeworfen. '+randomPhrase(wrongPhrases)+bm;
  }
  pendingSong=null; pendingIndex=null; pendingCardActive=false; draftPlacementIndex=null; placementSending=false; clearBonusGuessInputs();
  renderScoreboard(); renderTimeline();
  document.getElementById('revealBtn').disabled=true;
  document.getElementById('swapBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=false;
  const won=checkWinner(currentTurn); pushState();
  if(!won && document.body.classList.contains('table-mode')) {
    clearTimeout(tableAdvanceTimer);
    tableAdvanceTimer=setTimeout(()=>{
      tableAdvanceTimer=null;
      if(document.body.classList.contains('table-mode') && !pendingCardActive && !document.getElementById('nextTurnBtn').disabled) doNextTurn();
    },6000);
  }
}

document.getElementById('revealBtn').onclick=()=>{
  if(isMultiplayer&&mode==='companion'){ if(!isMyTurn())return; if(pendingIndex==null){alert('Wähle erst einen Platz!');return;} const ag=document.getElementById('artistGuessInput').value,tg=document.getElementById('titleGuessInput').value; document.getElementById('npLabel').textContent='Auflösung angefragt...'; sendCompanionAction('reveal',{artistGuess:ag,titleGuess:tg}); clearBonusGuessInputs(); }
  else { doReveal(); }
};

function doNextTurn(){
  clearStealAutoTimer();
  stealMode=false; stealingPlayerIndex=null; stealPendingIndex=null;
  document.getElementById('stealPanel').classList.add('hidden-section');
  document.getElementById('stealResolveArea').classList.add('hidden-section');
  document.getElementById('stealPlayerButtons').classList.remove('hidden-section');
  currentTurn=(currentTurn+1)%players.length;
  draftPlacementIndex=null; placementSending=false;
  pendingSong=null; pendingIndex=null; pendingCardActive=false; draftPlacementIndex=null; placementSending=false;
  destroyCurrentController();
  document.getElementById('embedArea').innerHTML='';
  document.getElementById('npLabel').textContent=players[currentTurn].name+' ist dran.';
  document.getElementById('resultBanner').className='';
  document.getElementById('drawBtn').disabled=false;
  document.getElementById('swapBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=true;
  renderScoreboard(); renderTimeline(); pushState();
}
document.getElementById('nextTurnBtn').onclick=()=>{ if(isMultiplayer&&mode==='companion'){if(!isMyTurn())return;sendCompanionAction('nextTurn');}else{doNextTurn();} };


// Tischmodus: eine Spiellogik, zwei Bedienoberflächen.
let tableObserver = null;
let tableAdvanceTimer = null;
const tableToggle = document.getElementById('tableToggle');
const multiToggle = document.getElementById('multiplayerToggle');
tableToggle.addEventListener('change', () => { if(tableToggle.checked) multiToggle.checked=false; });
multiToggle.addEventListener('change', () => { if(multiToggle.checked) tableToggle.checked=false; });
function disableTableMode(){
  clearTimeout(tableAdvanceTimer); tableAdvanceTimer=null;
  if(tableObserver) tableObserver.disconnect();
  tableObserver=null;
  document.getElementById('tableBoard')?.remove();
  document.body.classList.remove('table-mode');
}
function enableTableMode(){
  disableTableMode();
  mode=null; isMultiplayer=false;
  document.body.classList.add('table-mode');
  const board=document.createElement('div'); board.id='tableBoard';
  [1,0].forEach(idx=>{
    const side=document.createElement('section'); side.className='tableSide'+(idx===1?' opposite':''); side.dataset.team=idx;
    side.innerHTML=`<div class="tableHeader"><span class="tableName"></span><span class="tableStatus"></span><button class="tableExit" type="button">✕ Beenden</button></div><div class="tableScroll"></div><div class="tableResult" role="status"></div><div class="tableActions"></div><details class="tableBonus"><summary>Bonus: Interpret & Titel</summary><input aria-label="Interpret" placeholder="Interpret"><input aria-label="Songtitel" placeholder="Songtitel"></details>`;
    side.querySelector('.tableExit').onclick=abortGame;
    const inputs=side.querySelectorAll('input');
    inputs.forEach((input,i)=>input.addEventListener('input',()=>{if(currentTurn===idx)document.getElementById(i===0?'artistGuessInput':'titleGuessInput').value=input.value;}));
    const actions=side.querySelector('.tableActions');
    [['drawBtn','Song ziehen'],['play','▶ / ⏸'],['swapBtn','Tauschen'],['confirmPlacementBtn','Bestätigen']].forEach(([id,label])=>{
      const b=document.createElement('button'); b.type='button'; b.dataset.action=id; b.textContent=label;
      b.onclick=()=>{if(currentTurn!==idx||b.disabled)return;if(id==='play'){if(currentController)currentController.togglePlay();}else document.getElementById(id).click();}; actions.append(b);
    });
    board.append(side);
  });
  document.getElementById('game').append(board);
  tableObserver=new MutationObserver(renderTableMode);
  ['scoreboard','timeline','controls','resultBanner','npLabel','deckCount'].forEach(id=>tableObserver.observe(document.getElementById(id),{subtree:true,childList:true,attributes:true,characterData:true}));
  renderTableMode();
}
function renderTableMode(){
  const board=document.getElementById('tableBoard'); if(!board)return;
  board.querySelectorAll('.tableSide').forEach(side=>{
    const idx=Number(side.dataset.team), p=players[idx]; if(!p)return;
    const active=idx===currentTurn;
    side.classList.toggle('active',active);
    side.querySelector('.tableName').textContent=p.name+' · '+p.timeline.length+'/'+winTarget+' · 🪙 '+(p.tokens??0);
    side.querySelector('.tableStatus').textContent=(active?'Du bist dran':'Warte auf '+players[currentTurn].name)+' · '+deck.length+' Songs';
    const tl=side.querySelector('.tableScroll'), old=tl.scrollLeft; tl.replaceChildren();
    if(active){
      [...document.getElementById('timeline').children].forEach(el=>{
        const copy=el.cloneNode(true);
        if(el.classList.contains('slot'))copy.onclick=()=>{if(currentTurn===idx&&canChoosePlacement()){draftPlacementIndex=Number(el.dataset.index);renderTimeline();}};
        tl.append(copy);
      });
    }else [...p.timeline].sort((a,b)=>a.year-b.year).forEach(song=>tl.append(makeCardEl(song)));
    tl.scrollLeft=old;
    const result=document.getElementById('resultBanner');
    const message=side.querySelector('.tableResult');
    message.textContent=result.classList.contains('show')?result.textContent:'';
    message.className='tableResult'+(result.classList.contains('show')?' visible '+(result.classList.contains('ok')?'ok':'bad'):'');
    side.querySelectorAll('[data-action]').forEach(b=>{const id=b.dataset.action;b.disabled=!active||(id==='play'?!pendingCardActive:document.getElementById(id).disabled);});
    side.querySelectorAll('input').forEach((input,i)=>{input.disabled=!active||!pendingCardActive;const value=active?document.getElementById(i===0?'artistGuessInput':'titleGuessInput').value:'';if(input.value!==value)input.value=value;});
  });
}

