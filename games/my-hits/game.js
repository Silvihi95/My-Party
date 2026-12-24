
let pendingMarker=0, pendingCardActive=false, draftPlacementIndex=null;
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
  if (window.qrcode) {
    const qr=window.qrcode(0,'M');
    qr.addData(url); qr.make();
    const image=document.createElement('img');
    image.alt='Playlist-QR-Code'; image.width=200; image.height=200;
    image.src=qr.createDataURL(5,20);
    container.append(image);
  }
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
  s.style.color = '#E8C8A1';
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
  document.getElementById('playlistStatus').style.color = '#E8C8A1';
}

function abortGame() {
  if (!confirm('Spiel abbrechen und eine neue Playlist laden?')) return;
  disableTableMode();
  HitRoom.reset();
  players=[]; deck=[]; pendingSong=null; pendingIndex=null; pendingCardActive=false;
  currentTurn=0; SONGS=[];
  destroyCurrentController();
  localFiles.clear();
  document.getElementById('game').classList.add('hidden-section');
  document.getElementById('winnerBox').classList.add('hidden-section');
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('apiSetup').classList.remove('hidden-section');
  document.getElementById('playlistInput').value = '';
  document.getElementById('playlistStatus').textContent = '✓ Verbunden! Füge einen anderen Playlist-Link ein.';
  document.getElementById('playlistStatus').style.color = '#E8C8A1';
  if (accessToken) {
    document.getElementById('loginArea').classList.add('hidden-section');
    document.getElementById('playlistArea').classList.remove('hidden-section');
  } else {
    document.getElementById('loginArea').classList.remove('hidden-section');
    document.getElementById('playlistArea').classList.add('hidden-section');
  }
}

function goBackToPlaylist() {
  localFiles.clear();
  players=[]; deck=[]; SONGS=[];
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('apiSetup').classList.remove('hidden-section');
  document.getElementById('playlistInput').value = '';
  document.getElementById('playlistStatus').textContent = '✓ Verbunden! Füge den Playlist-Link ein.';
  document.getElementById('playlistStatus').style.color = '#E8C8A1';
  renderPlaylistHistory();
}

function normalizeGuess(value) { return PartyCore.clean(value).replace(/ /g,''); }
function artistMatches(guess, artist) {
  const value = normalizeGuess(guess);
  return Boolean(value) && [artist,...artist.split(/,| feat\. | featuring /i)].some(part=>normalizeGuess(part)===value);
}
function titleMatches(guess,title) {
  const value = normalizeGuess(guess);
  const original = title.replace(/\s+(?:[-–]\s+|\()(?:(?:\d{4}\s+)?remaster(?:ed)?(?:\s+\d{4})?|album version|single version)\)?$/i,'');
  return Boolean(value) && [title,original].some(part=>normalizeGuess(part)===value);
}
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
    Party.finish(players.map(p=>p.timeline.length), players.map(p=>p.name), players.length === 2 ? 'team' : 'player');
    return true;
  }
  return false;
}

const DEFAULT_CLIENT_ID='6758375bc1774c9d92bc7f67a78bf011';
function getActiveClientId() { return window.localStorage.getItem('custom_client_id')||DEFAULT_CLIENT_ID; }
function saveCustomClientId() {
  const value=document.getElementById('customClientIdInput').value.trim(), status=document.getElementById('customClientIdStatus');
  if (value && !/^[a-f0-9]{32}$/i.test(value)) {status.textContent='Die Spotify-Client-ID hat 32 Hexadezimalzeichen.';return;}
  if ((value || DEFAULT_CLIENT_ID)!==getActiveClientId()) {
    for (const key of ['spotify_access_token','spotify_token_time','spotify_refresh_token']) localStorage.removeItem(key);
    accessToken=null;
  }
  if (value) localStorage.setItem('custom_client_id',value); else localStorage.removeItem('custom_client_id');
  status.textContent=value?'Client-ID gespeichert. Jetzt mit Spotify anmelden.':'Standard-Client wiederhergestellt.';
}
function randomCredential() {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from(crypto.getRandomValues(new Uint8Array(64)), byte => alphabet[byte & 63]).join('');
}
async function loginSpotify() {
  try {
    const verifier = randomCredential(), state = randomCredential(), clientId = getActiveClientId();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const challenge = btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    PartyCore.storage.write('partySpotifyOAuth', {verifier, state, clientId, search:location.search, started:Date.now()});
    if (HitRoom.active) sessionStorage.setItem('partyHitOAuth',HitRoom.matchId);
    const params = new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:redirectUri,
      scope:'user-read-private playlist-read-private playlist-read-collaborative',code_challenge_method:'S256',code_challenge:challenge,state});
    location.href='https://accounts.spotify.com/authorize?' + params;
  } catch {
    alert('Spotify benötigt einen sicheren HTTPS-Ursprung oder localhost.');
  }
}
function spotifyReady() {
  document.getElementById('loginArea').classList.add('hidden-section');
  document.getElementById('playlistArea').classList.remove('hidden-section');
  document.getElementById('playlistStatus').textContent='Verbunden. Füge den Playlist-Link ein.';
  renderPlaylistHistory();
}
async function exchangeToken(code, state) {
  const request = PartyCore.storage.read('partySpotifyOAuth',null);
  if (!request || state !== request.state || Date.now()-request.started>15*60*1000) {
    alert('Spotify-Anmeldung abgelaufen oder ungültig. Bitte neu starten.');
    return;
  }
  localStorage.removeItem('partySpotifyOAuth');
  history.replaceState(null,'',redirectUri + request.search);
  sessionStorage.removeItem('partyHitOAuth');
  const body = new URLSearchParams({client_id:request.clientId,grant_type:'authorization_code',code,
    redirect_uri:redirectUri,code_verifier:request.verifier});
  try {
    const response = await fetch('https://accounts.spotify.com/api/token',{method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
    const result = await response.json();
    if (!response.ok || !result.access_token) throw new Error(result.error_description || 'Spotify hat die Anmeldung abgelehnt.');
    accessToken = result.access_token;
    saveSpotifyToken(accessToken,result.refresh_token);
    spotifyReady();
  } catch (error) { alert('Spotify-Anmeldung fehlgeschlagen: ' + error.message); }
}
async function loadPlaylist() {
  const input = document.getElementById('playlistInput').value.trim(), status = document.getElementById('playlistStatus');
  let playlist;
  try {
    const url = new URL(input);
    if (url.protocol === 'https:' && url.hostname === 'open.spotify.com') playlist = url.pathname.match(/\/playlist\/([a-zA-Z0-9]{22})(?:\/|$)/)?.[1];
  } catch { /* Die Meldung folgt unten. */ }
  if (!playlist) { status.textContent='Bitte einen gültigen open.spotify.com-Playlist-Link eingeben.'; return; }
  status.textContent='Playlist wird geladen …';
  try {
    if (!loadSpotifyToken()) {
      if (!await refreshSpotifyToken()) throw new Error('Zugriff abgelaufen. Bitte Spotify neu verbinden.');
      accessToken = loadSpotifyToken();
    }
    const root = 'https://api.spotify.com/v1/playlists/' + playlist;
    let url = root + '/items?limit=50', done = false;
    const songs = new Map();
    for (let pages=0; url && pages<20; pages++) {
      if (new URL(url).origin !== 'https://api.spotify.com') throw new Error('Ungültiger Spotify-Weiterleitungslink.');
      let response = await fetch(url,{headers:{Authorization:'Bearer '+accessToken}});
      if (pages===0 && response.status===404) response = await fetch(root+'/tracks?limit=50',{headers:{Authorization:'Bearer '+accessToken}});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || 'HTTP ' + response.status);
      for (const entry of data.items || []) {
        const track = entry?.item || entry?.track;
        const year = Number(track?.album?.release_date?.slice(0,4));
        if (track?.type === 'episode' || track?.is_local || !track?.id || !Number.isInteger(year) || year < 1890 || !track.name) continue;
        songs.set(track.id,{id:track.id,title:track.name,artist:track.artists?.map(artist=>artist.name).join(', ') || 'Unbekannt',year,duration:track.duration_ms});
      }
      url = data.next;
      done = !url;
    }
    SONGS=[...songs.values()];
    if (SONGS.length<7) throw new Error('Für zwei Teams sind mindestens sieben unterschiedliche Songs mit Albumjahr nötig.');
    status.textContent=SONGS.length + ' Lieder geladen.' + (done ? '' : ' Die ersten 1.000 Playlist-Einträge wurden gelesen.');
    generatePlaylistQR(input);
    setupReady();
  } catch (error) { status.textContent='Playlist konnte nicht geladen werden: ' + error.message; }
}
function setupReady() {
  document.getElementById('apiSetup').classList.add('hidden-section');
  document.getElementById('setup').classList.remove('hidden-section');
}
// Keep file handles in this tab. The room snapshot only contains song metadata.
const localFiles=new Map();
const fileInput=document.getElementById('localFiles');
fileInput.onchange=()=>{
  const files=Array.from(fileInput.files);
  fileInput.value='';
  const status=document.getElementById('fileStatus');
  if(!files.length)return;
  const songs=files.map((file,index)=>{
    const match=file.name.match(/^(\d{4})\s+[-–]\s+(.+?)\s+[-–]\s+(.+)\.[^.]+$/);
    if(!match||Number(match[1])<1890)return null;
    return {id:'local-'+index,local:true,year:Number(match[1]),artist:match[2].trim(),title:match[3].trim()};
  });
  if(songs.includes(null)){
    status.textContent='Bitte alle Dateien nach dem Muster „1998 - Interpret - Titel.mp3“ benennen.';
    return;
  }
  if(songs.length<7){status.textContent='Bitte mindestens sieben Dateien auswählen.';return;}
  localFiles.clear();
  songs.forEach((song,i)=>localFiles.set(song.id,files[i]));
  SONGS=songs;
  status.textContent='';
  setupReady();
};
function usePractice() {
  SONGS = [
    [1958,'Johnny B. Goode','Chuck Berry','Gitarrenklassiker über einen jungen Musiker aus Louisiana.'],
    [1964,'A Hard Day’s Night','The Beatles','Titelstück zu einem Schwarzweißfilm der vier Liverpooler.'],
    [1967,'Respect','Aretha Franklin','Soulklassiker mit einer buchstabierten Forderung.'],
    [1971,'Imagine','John Lennon','Klavierballade über eine Welt ohne Grenzen.'],
    [1974,'Waterloo','ABBA','Eurovision-Sieger aus Schweden mit einer historischen Schlacht im Titel.'],
    [1975,'Bohemian Rhapsody','Queen','Mehrteiliger Rocksong mit einem Opernabschnitt.'],
    [1977,'Dreams','Fleetwood Mac','Stevie Nicks singt auf dem Album Rumours.'],
    [1978,'Le Freak','Chic','Disco-Hit, dessen Refrain „Freak out!“ enthält.'],
    [1982,'Billie Jean','Michael Jackson','Bekannter Basslauf und eine umstrittene Vaterschaft im Text.'],
    [1984,'Purple Rain','Prince','Farbiges Wetter im Titel eines Film-Soundtracks.'],
    [1985,'Take On Me','a-ha','Ein norwegischer Synthpop-Hit mit gezeichnetem Musikvideo.'],
    [1987,'Never Gonna Give You Up','Rick Astley','Bekannt als Überraschungsziel vieler Internetlinks.'],
    [1991,'Smells Like Teen Spirit','Nirvana','Grunge-Hit vom Album Nevermind.'],
    [1995,'Wonderwall','Oasis','Akustisch geprägter Britpop-Hit der Gallagher-Brüder.'],
    [1996,'Wannabe','Spice Girls','Der Song beginnt mit „Yo, I’ll tell you what I want“. Das Übungsjahr folgt der Erstveröffentlichung.'],
    [1999,'…Baby One More Time','Britney Spears','Popdebüt mit einem Schulflur im Video. Das Übungsjahr folgt dem Album.'],
    [2000,'Beautiful Day','U2','Irischer Rock und ein schöner Tag im Refrain.'],
    [2003,'Crazy in Love','Beyoncé','Solo-Hit mit Bläser-Sample und einem Gastpart von Jay-Z.'],
    [2006,'Crazy','Gnarls Barkley','Soul-Hit von CeeLo Green und Danger Mouse.'],
    [2008,'Poker Face','Lady Gaga','Pop-Hit mit einem Kartenspiel im Titel.'],
    [2010,'Rolling in the Deep','Adele','Erste Single aus 21 erscheint im November. Das Übungsjahr folgt der Erstsingle.'],
    [2013,'Get Lucky','Daft Punk','Roboterduo mit Pharrell Williams und Nile Rodgers.'],
    [2014,'Shake It Off','Taylor Swift','Song über das Abschütteln von Kritik.'],
    [2016,'Formation','Beyoncé','Lemonade-Single, beim Super Bowl 50 aufgeführt.'],
    [2019,'bad guy','Billie Eilish','Ein minimalistischer Pop-Hit mit einem gesprochenen „duh“.'],
    [2020,'Blinding Lights','The Weeknd','Synthpop aus After Hours. Das Übungsjahr folgt dem Album.'],
    [2022,'As It Was','Harry Styles','Erste Single aus Harry’s House.'],
    [2023,'Flowers','Miley Cyrus','Popsong über das Schenken von Blumen an sich selbst.']
  ].map(([year,title,artist,hint])=>({year,title,artist,hint}));
  setupReady();
}

document.addEventListener('DOMContentLoaded',()=>{
  const h=document.getElementById('redirectUriHint'); if(h)h.textContent=redirectUri;
  const s=window.localStorage.getItem('custom_client_id'),i=document.getElementById('customClientIdInput'); if(s&&i)i.value=s;
  
  const query = new URLSearchParams(location.search);
  if (query.get('code')) void exchangeToken(query.get('code'),query.get('state'));
  else if (query.get('error')) alert('Spotify-Anmeldung wurde abgebrochen.');
  else if (loadSpotifyToken()) { accessToken=loadSpotifyToken(); spotifyReady(); }
  else if (localStorage.getItem('spotify_refresh_token')) void refreshSpotifyToken().then(ok=>{
    if(ok){accessToken=loadSpotifyToken();spotifyReady();}
  });
  if (HitRoom.active || Party.active) {
    document.getElementById('addPlayerBtn').hidden=true;
    playerInputs.querySelectorAll('input').forEach(input=>{input.readOnly=true;});
    playerInputs.querySelectorAll('button').forEach(button=>{button.hidden=true;});
  }
  HitRoom.restore();
});

const playerInputs=document.getElementById('playerInputs');
function addPlayerRow(name){ const row=document.createElement('div'); row.className='playerRow'; const inp=document.createElement('input'); inp.type='text'; inp.placeholder='Spielername'; inp.value=name||''; const rm=document.createElement('button'); rm.textContent='X'; rm.className='danger'; rm.onclick=()=>row.remove(); row.appendChild(inp); row.appendChild(rm); playerInputs.appendChild(row); }
HitRoom.names(Party.names(['Spieler 1','Spieler 2'])).forEach(addPlayerRow);
document.getElementById('addPlayerBtn').onclick=()=>addPlayerRow('');

document.getElementById('startBtn').onclick=async()=>{
  const names=HitRoom.names(Party.names([...playerInputs.querySelectorAll('input')].map(i=>i.value.trim()).filter(Boolean)));
  if(document.getElementById('tableToggle').checked && names.length !== 2){alert('Der Tischmodus benötigt genau zwei Teams.');return;}
  if(names.length<1){alert('Mindestens einen Spieler!');return;}
  if(SONGS.length<names.length+5){alert('Zu wenige Lieder!');return;}
  Party.begin();
  HitRoom.reset();
  document.getElementById('drawBtn').disabled=false;
  document.getElementById('nextTurnBtn').disabled=true;
  document.getElementById('swapBtn').disabled=true;
  deck=shuffle([...SONGS]);
  players=names.map(n=>({name:n,timeline:[deck.pop()],tokens:3}));
  winTarget=Math.min(parseInt(document.getElementById('winTarget').value)||10,SONGS.length);
  currentTurn=0;
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('game').classList.remove('hidden-section');
  if(document.getElementById('tableToggle').checked) enableTableMode();
  renderScoreboard(); renderTimeline(); updateDeckCount(); prepareNextSong(); HitRoom.save();
};

let spotifyIFrameAPIReady=null, currentController=null, spotifyLoading=false;
let preparedSong=null, playerReady=false, playing=false, wantsPlay=false, generation=0;
let playbackNote='', preview=false, ended=false, buffering=false;
const playHint=document.getElementById('playHint');

function syncPlayButton(){
  const b=document.getElementById('drawBtn');
  const waiting=!pendingCardActive && !document.getElementById('nextTurnBtn').disabled;
  b.disabled=waiting || (pendingCardActive && Boolean(pendingSong?.hint));
  const label=!pendingCardActive?'▶ Song starten':playing||wantsPlay?'⏸ Pause':ended?'▶ Erneut abspielen':'▶ Abspielen';
  if(b.textContent!==label)b.textContent=label;
  b.classList.toggle('hit-start',!b.disabled&&!pendingCardActive);
  b.classList.toggle('hit-playing',playing);
  b.classList.toggle('hit-record',pendingCardActive&&!pendingSong?.hint);
  if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
  const note=playbackNote || (preview?'Spotify-Vorschau · ungefähr 30 Sekunden':
    pendingSong&&!pendingSong.local&&!pendingSong.hint?'Spotify entscheidet, ob der Player den ganzen Titel oder eine Vorschau abspielt.':'');
  const text=[note,buffering?'Wird geladen …':ended?'Wiedergabe beendet.':pendingCardActive?'Wähle eine Position im Zeitstrahl.':'Tippe auf Play, um den nächsten Song zu starten.'].filter(Boolean).join(' ');
  if(playHint.textContent!==text)playHint.textContent=text;
}

function stopPlayback(finished=false){
  playing=false;
  wantsPlay=false;
  buffering=false;
  ended=finished;
  syncPlayButton();
}
function playbackError(version,message){
  if(version!==generation)return;
  playbackNote=message;
  stopPlayback();
}
function playReady(version){
  if(version!==generation||!playerReady||!currentController||!wantsPlay)return;
  const message='Wiedergabe blockiert. Bitte erneut auf Abspielen tippen.';
  try {
    const result=currentController.play();
    result?.catch(()=>playbackError(version,message));
  }catch{playbackError(version,message);}
}

window.onSpotifyIframeApiReady=API=>{
  spotifyIFrameAPIReady=API;
  spotifyLoading=false;
  if(preparedSong&&!preparedSong.local&&!preparedSong.hint&&!currentController)createSpotifyController(preparedSong,generation);
};
function createSpotifyController(song,version){
  if(!spotifyIFrameAPIReady){
    if(spotifyLoading)return;
    spotifyLoading=true;
    const script=document.createElement('script');
    script.src='https://open.spotify.com/embed/iframe-api/v1';
    script.onerror=()=>{
      spotifyLoading=false;
      script.remove();
      if(preparedSong&&!preparedSong.local&&!preparedSong.hint)playbackError(generation,'Spotify nicht erreichbar. Erneut auf Abspielen tippen.');
    };
    document.head.append(script);
    return;
  }
  const target=document.getElementById('spotifyEmbedTarget');
  if(!target)return;
  const uri='spotify:track:'+song.id;
  spotifyIFrameAPIReady.createController(target,{uri,width:300,height:80},controller=>{
    if(version!==generation){controller.destroy();return;}
    currentController=controller;
    let lastPosition=0;
    controller.addListener('error',()=>{
      if(pendingCardActive)playbackError(version,'Spotify konnte den Titel nicht abspielen. Prüfe den Player oder tausche die Karte.');
    });
    controller.addListener('ready',()=>{
      if(version!==generation||playerReady)return;
      playerReady=true;
      playReady(version);
    });
    controller.addListener('playback_update',({data})=>{
      if(version!==generation||!pendingCardActive||!data||data.playingURI&&data.playingURI!==uri)return;
      const {isPaused,isBuffering,position,duration}=data;
      if(ended&&!wantsPlay&&isPaused)return;
      const short=duration>=28000&&duration<=32000;
      const nearEnd=duration>0&&position>=duration-500;
      const reset=playing&&isPaused&&position===0;
      // Some embeds report the full duration but reset the cursor at the end of a preview.
      const endpoint=reset?lastPosition:position;
      const previewEnd=wantsPlay&&isPaused&&endpoint>=28000&&endpoint<=32000&&song.duration>35000;
      if(Number.isFinite(position))lastPosition=position;
      preview=Boolean(short&&(!song.duration||song.duration>35000)||previewEnd);
      if(isPaused&&!isBuffering){
        if(!playing&&wantsPlay&&position===0&&!nearEnd&&!previewEnd)return;
        stopPlayback(nearEnd||previewEnd||reset);
      }else if(!wantsPlay){
        if(!isPaused)controller.pause();
      }else{
        buffering=Boolean(isBuffering);
        playing=!isPaused&&!buffering;
        if(playing)playbackNote='';
        syncPlayButton();
      }
    });
  });
}

function createLocalController(song,version){
  const file=localFiles.get(song.id);
  if(!file){
    playbackError(version,'Datei fehlt nach dem Neuladen. Bitte die lokale Auswahl erneut laden.');
    return;
  }
  const url=URL.createObjectURL(file);
  const audio=new Audio(url);
  audio.preload='metadata';
  const listen=(name,action)=>audio.addEventListener(name,()=>{
    if(version===generation&&pendingCardActive)action();
  });
  listen('playing',()=>{
    if(!wantsPlay){audio.pause();return;}
    playing=true;buffering=false;syncPlayButton();
  });
  listen('waiting',()=>{buffering=true;playing=false;syncPlayButton();});
  listen('pause',()=>stopPlayback(audio.ended));
  listen('ended',()=>stopPlayback(true));
  listen('error',()=>playbackError(version,'Diese Datei kann der Browser nicht abspielen. Bitte tausche die Karte.'));
  playerReady=true;
  currentController={
    play:()=>audio.play(),pause:()=>audio.pause(),
    destroy(){audio.pause();audio.removeAttribute('src');audio.load();URL.revokeObjectURL(url);}
  };
}

function destroyCurrentController(){
  generation++;
  preparedSong=null;
  playerReady=false;
  playing=false;
  wantsPlay=false;
  buffering=false;
  ended=false;
  preview=false;
  playbackNote='';
  if(currentController){
    try{currentController.destroy();}catch{}
    currentController=null;
  }
}
function prepareSong(song){
  destroyCurrentController();
  preparedSong=song||null;
  const area=document.getElementById('embedArea');
  area.replaceChildren();
  if(!song||song.hint)return;
  if(song.local){createLocalController(song,generation);return;}
  area.innerHTML='<div class="hit-hidden-player" aria-hidden="true"><div id="spotifyEmbedTarget"></div></div>';
  createSpotifyController(song,generation);
}
function prepareNextSong(){prepareSong(deck[deck.length-1]);syncPlayButton();}
function playPending(){
  if(!pendingCardActive||pendingSong?.hint)return;
  if(playing||wantsPlay){
    stopPlayback();
    currentController?.pause();
    return;
  }
  if(preparedSong!==pendingSong||(!currentController&&!spotifyLoading&&!spotifyIFrameAPIReady))prepareSong(pendingSong);
  if(!currentController&&pendingSong.local)return;
  playbackNote='';
  ended=false;
  wantsPlay=true;
  buffering=true;
  syncPlayButton();
  playReady(generation);
}

function updateDeckCount(){ document.getElementById('deckCount').textContent='Noch '+deck.length+' Songs im Stapel'; }

function renderScoreboard(){
  const sb=document.getElementById('scoreboard'); sb.innerHTML='';
  players.forEach((p,idx)=>{ const b=document.createElement('div'); b.className='playerBadge'+(idx===currentTurn?' active':''); b.textContent=p.name+' · '+p.timeline.length+'/'+winTarget+' · 🪙 '+(p.tokens??0); sb.appendChild(b); });
}

function showPendingSong(){
  if(preparedSong!==pendingSong)prepareSong(pendingSong);
  if(pendingSong.hint)document.getElementById('embedArea').textContent=pendingSong.hint;
  syncPlayButton();
}
function drawSong(){
  if(deck.length===0){finishExhausted();return;}
  pendingSong=deck.pop();pendingIndex=null;pendingCardActive=true;pendingMarker++;draftPlacementIndex=null;
  updateDeckCount();clearBonusGuessInputs();
  document.getElementById('npLabel').textContent=players[currentTurn].name+(pendingSong.hint?' ist dran – Übungshinweis':' ist dran – Song hören und einordnen');
  document.getElementById('resultBanner').className='';
  document.getElementById('swapBtn').disabled=players[currentTurn].tokens<=0||deck.length===0;
  document.getElementById('revealBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=true;
  showPendingSong();playPending();addPendingCardToTimeline();HitRoom.song();
}
const drawButton=document.getElementById('drawBtn');
drawButton.textContent='▶ Song starten';
drawButton.onclick=()=>{if(pendingCardActive)playPending();else drawSong();};
document.getElementById('swapBtn').onclick=()=>{if(!pendingCardActive||pendingIndex!==null||!players[currentTurn]||players[currentTurn].tokens<=0)return;if(!deck.length){alert('Keine weiteren Songs!');return;}players[currentTurn].tokens--;renderScoreboard();drawSong();};

function canChoosePlacement() { return pendingCardActive && pendingIndex === null; }

function updatePlacementConfirm() {
  const area = document.getElementById('placementConfirmArea');
  const btn = document.getElementById('confirmPlacementBtn');
  const hint = document.getElementById('placementHint');
  const canChoose = canChoosePlacement();
  area.classList.toggle('hidden-section', !canChoose);
  btn.disabled = !canChoose || draftPlacementIndex === null;
  btn.textContent = '✅ Bestätigen & Auflösen';
  btn.classList.toggle('hit-confirm', !btn.disabled);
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
  const slot=document.createElement('button');
  slot.type='button';
  slot.className='slot'; slot.dataset.index=index;
  const line=document.createElement('div'); line.className='dropline';
  const selectable = canChoosePlacement();
  line.textContent = selectable ? '＋' : '';
  slot.setAttribute('aria-label', 'Karte an Position ' + (index + 1) + ' platzieren');
  if (!selectable) {
    slot.disabled = true;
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
  pendingIndex=index;
  draftPlacementIndex=null;
  document.getElementById('npLabel').textContent='Karte bestätigt!';
  document.getElementById('revealBtn').disabled=true;
  renderTimeline();
  doReveal();
};

function makeCardEl(card) {
  const tile = document.createElement('div');
  tile.className = 'card';
  for (const [type,value] of Object.entries({year:card.year,title:card.title,artist:card.artist})) {
    const item = document.createElement('div');
    item.className = type;
    item.textContent = value;
    tile.append(item);
  }
  return tile;
}
function makePendingCardEl(){
  const tile=document.createElement('div');
  tile.className='card hidden pending'; tile.id='pendingCard';
  return tile;
}
function addPendingCardToTimeline(){ pendingIndex=null; draftPlacementIndex=null; renderTimeline(); }

function showGoldDust(){
  const target=document.querySelector('.tableSide.active')||document.getElementById('resultBanner');
  const dust=document.createElement('span');
  dust.className='gold-dust';
  dust.setAttribute('aria-hidden','true');
  dust.addEventListener('animationend',()=>dust.remove(),{once:true});
  target.append(dust);
}
function doReveal(remoteGuesses){
  if(pendingIndex==null){alert('Wähle erst einen Platz!');return;}
  const sorted=[...players[currentTurn].timeline].sort((a,b)=>a.year-b.year).map(c=>c.year);
  const lower=pendingIndex>0?sorted[pendingIndex-1]:-Infinity, upper=pendingIndex<sorted.length?sorted[pendingIndex]:Infinity;
  const correct=pendingSong.year>=lower&&pendingSong.year<=upper;
  const ag=remoteGuesses?(remoteGuesses.artist||''):document.getElementById('artistGuessInput').value;
  const tg=remoteGuesses?(remoteGuesses.title||''):document.getElementById('titleGuessInput').value;
  const ac=artistMatches(ag,pendingSong.artist), tc=titleMatches(tg,pendingSong.title);
  destroyCurrentController();
  document.getElementById('embedArea').replaceChildren();
  const banner=document.getElementById('resultBanner');
  let bm=''; if(ac&&tc) bm=' 🎯 Interpret & Titel richtig!'; else if(ac||tc) bm=' 🎯 Ein Bonus-Tipp richtig!';
  if(ac&&tc){ players[currentTurn].tokens=(players[currentTurn].tokens??0)+1; bm+=' · +1 Token'; }
  if(correct){
    players[currentTurn].timeline.push(pendingSong);
    const cardsNeeded = winTarget - players[currentTurn].timeline.length;
    const phrase = randomPhrase(cardsNeeded === 1 || cardsNeeded === 2 ? closeToWinPhrases : correctPhrases);
    banner.className='show ok'; banner.textContent='Richtig! "'+pendingSong.title+'" – '+pendingSong.artist+' · '+pendingSong.year+'. '+phrase+bm;
  } else {
    banner.className='show bad'; banner.textContent='Falsch! "'+pendingSong.title+'" – '+pendingSong.artist+' · '+pendingSong.year+'. Karte abgeworfen. '+randomPhrase(wrongPhrases)+bm;
  }
  if(correct&&!matchMedia('(prefers-reduced-motion: reduce)').matches)showGoldDust();
  pendingSong=null; pendingIndex=null; pendingCardActive=false; draftPlacementIndex=null;  clearBonusGuessInputs();
  renderScoreboard(); renderTimeline();
  document.getElementById('revealBtn').disabled=true;
  document.getElementById('swapBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=false;
  prepareNextSong();
  PartyFX.sound(correct ? 'right' : 'wrong');
  const won=checkWinner(currentTurn); if(won)destroyCurrentController(); HitRoom.resolve(banner.textContent, won);
  if(!won && document.body.classList.contains('table-mode')) {
    clearTimeout(tableAdvanceTimer);
    tableAdvanceTimer=setTimeout(()=>{
      tableAdvanceTimer=null;
      if(document.body.classList.contains('table-mode') && !pendingCardActive && !document.getElementById('nextTurnBtn').disabled) doNextTurn();
    },6000);
  }
}

function doNextTurn(){
  currentTurn=(currentTurn+1)%players.length;
  draftPlacementIndex=null; 
  pendingSong=null; pendingIndex=null; pendingCardActive=false; draftPlacementIndex=null; 
  document.getElementById('npLabel').textContent=players[currentTurn].name+' ist dran.';
  document.getElementById('resultBanner').className='';
  document.getElementById('drawBtn').disabled=false;
  document.getElementById('swapBtn').disabled=true;
  document.getElementById('nextTurnBtn').disabled=true;
  renderScoreboard(); renderTimeline(); if(preparedSong!==deck[deck.length-1])prepareNextSong();else syncPlayButton(); HitRoom.save();
}
document.getElementById('nextTurnBtn').onclick=doNextTurn;

// Tischmodus: eine Spiellogik, zwei Bedienoberflächen.
let tableObserver = null;
let tableAdvanceTimer = null;
const tableToggle = document.getElementById('tableToggle');
function disableTableMode(){
  clearTimeout(tableAdvanceTimer); tableAdvanceTimer=null;
  if(tableObserver) tableObserver.disconnect();
  tableObserver=null;
  document.getElementById('tableBoard')?.remove();
  document.body.classList.remove('table-mode');
}
function enableTableMode(){
  disableTableMode();
  
  document.body.classList.add('table-mode');
  const board=document.createElement('div'); board.id='tableBoard';
  [1,0].forEach(idx=>{
    const side=document.createElement('section'); side.className='tableSide'+(idx===1?' opposite':''); side.dataset.team=idx;
    side.innerHTML=`<div class="tableHeader"><span class="tableName"></span><span class="tableStatus"></span><button class="tableExit" type="button">✕ Beenden</button></div><div class="tableScroll"></div><div class="tableResult" role="status"></div><div class="tableActions"></div><details class="tableBonus"><summary>Bonus: Interpret & Titel</summary><input aria-label="Interpret" placeholder="Interpret"><input aria-label="Songtitel" placeholder="Songtitel"></details>`;
    side.querySelector('.tableExit').onclick=abortGame;
    const inputs=side.querySelectorAll('input');
    inputs.forEach((input,i)=>input.addEventListener('input',()=>{if(currentTurn===idx)document.getElementById(i===0?'artistGuessInput':'titleGuessInput').value=input.value;}));
    const actions=side.querySelector('.tableActions');
    [['play','▶ Abspielen'],['swapBtn','Tauschen'],['confirmPlacementBtn','Bestätigen']].forEach(([id,label])=>{
      const b=document.createElement('button'); b.type='button'; b.dataset.action=id; b.textContent=label;
      b.onclick=()=>{if(currentTurn!==idx||b.disabled)return;if(id==='play'){drawButton.click();}else document.getElementById(id).click();}; actions.append(b);
    });
    board.append(side);
  });
  document.getElementById('game').append(board);
  tableObserver=new MutationObserver(renderTableMode);
  ['scoreboard','timeline','controls','resultBanner','npLabel','deckCount','playHint'].forEach(id=>tableObserver.observe(document.getElementById(id),{subtree:true,childList:true,attributes:true,characterData:true}));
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
    if(active&&pendingSong)side.querySelector('.tableStatus').textContent+=' · '+(pendingSong.hint||playHint.textContent);
    const message=side.querySelector('.tableResult');
    message.textContent=result.classList.contains('show')?result.textContent:'';
    message.className='tableResult'+(result.classList.contains('show')?' visible '+(result.classList.contains('ok')?'ok':'bad'):'');
    side.querySelectorAll('[data-action]').forEach(b=>{
      const id=b.dataset.action;
      if(id==='play'){
        b.classList.toggle('hit-playing',active&&playing);
        b.classList.toggle('hit-record',active&&drawButton.classList.contains('hit-record'));
        b.textContent=active?drawButton.textContent:'▶ Abspielen';
        b.disabled=!active||drawButton.disabled;
        b.classList.toggle('hit-start',!b.disabled&&!pendingCardActive);
      }else{
        b.disabled=!active||document.getElementById(id).disabled;
        b.classList.toggle('hit-confirm',id==='confirmPlacementBtn'&&!b.disabled);
      }
    });
    side.querySelectorAll('input').forEach((input,i)=>{input.disabled=!active||!pendingCardActive;const value=active?document.getElementById(i===0?'artistGuessInput':'titleGuessInput').value:'';if(input.value!==value)input.value=value;});
  });
}


function finishExhausted() {
  destroyCurrentController();
  const scores = players.map(player=>player.timeline.length);
  const best = Math.max(...scores);
  const winners = players.filter((player, index)=>scores[index]===best).map(player=>player.name);
  document.getElementById('game').classList.add('hidden-section');
  document.getElementById('winnerBox').classList.remove('hidden-section');
  document.getElementById('winnerText').textContent='Songs aufgebraucht. ' + (winners.length>1 ? 'Unentschieden: ' : 'Sieg für ') + winners.join(' · ') + '.';
  disableTableMode();
  Party.finish(scores,players.map(player=>player.name),players.length===2?'team':'player');
  HitRoom.finish();
}
window.applyHitPlacement = (marker, value) => {
  if (!canChoosePlacement() || marker !== pendingMarker || !Array.isArray(value)) return;
  const [index,artist,title]=value;
  if (!Number.isInteger(index) || index<0 || index>players[currentTurn].timeline.length) return;
  pendingIndex=index; draftPlacementIndex=null;
  doReveal({artist,title});
};
window.resumeHit = saved => {
  ({players, deck, currentTurn, winTarget, pendingSong, pendingMarker, draftPlacementIndex} = saved);
  pendingCardActive=Boolean(pendingSong);
  document.getElementById('apiSetup').classList.add('hidden-section');
  document.getElementById('setup').classList.add('hidden-section');
  document.getElementById('game').classList.remove('hidden-section');
  document.getElementById('drawBtn').disabled=pendingCardActive || saved.next;
  document.getElementById('swapBtn').disabled=!pendingCardActive || !deck.length || players[currentTurn].tokens<=0;
  document.getElementById('nextTurnBtn').disabled=!saved.next;
  if (pendingCardActive) showPendingSong(); else prepareNextSong();
  const result=document.getElementById('resultBanner');
  if (saved.latest?.type==='resolve' && saved.next) { result.textContent=saved.latest.message; result.className='show'; }
  if (saved.table) enableTableMode();
  renderScoreboard(); renderTimeline(); updateDeckCount();
  if (saved.latest?.finished) {destroyCurrentController();checkWinner(currentTurn);}
  else if (saved.latest?.type==='finish') finishExhausted();
};

const bonusButton=document.getElementById('bonusToggleBtn');
bonusButton.onclick=()=>{
  const area=document.getElementById('bonusGuessArea');
  const open=area.classList.toggle('hidden-section')===false;
  bonusButton.setAttribute('aria-expanded',String(open));
  if(open)document.getElementById('artistGuessInput').focus();
};
