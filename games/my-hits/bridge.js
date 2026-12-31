(function () {
  const matchId = new URLSearchParams(location.search).get('partyHit') || sessionStorage.getItem('partyHitOAuth');
  const active = Boolean(matchId && /^[a-zA-Z0-9-]{16,40}$/.test(matchId));
  const storage = PartyCore.storage;
  const key = 'partyHitState/' + matchId;
  const channel = active && 'BroadcastChannel' in window ? new BroadcastChannel('my-party-hit-' + matchId) : null;
  let latest;
  function send(data) {
    if (!active) return;
    if (channel) channel.postMessage({...data, matchId});
    else if (window.opener) window.opener.postMessage({...data, matchId},location.origin);
  }
  function receive(data) {
    if (data?.matchId !== matchId) return;
    if (data.type === 'hello' && latest) send(latest);
    if (data.type === 'placement') window.applyHitPlacement?.(data.marker,data.value);
  }
  if (channel) channel.onmessage = event => receive(event.data);
  window.addEventListener('message', event => {
    if (event.origin === location.origin && event.source === window.opener) receive(event.data);
  });
  const result = () => players.map(player => player.timeline.length);
  function save() {
    if (!active || !players.length) return;
    storage.write(key, {players, deck, currentTurn, winTarget, pendingSong, pendingMarker,
      draftPlacementIndex, next:!document.getElementById('nextTurnBtn').disabled,
      table:document.body.classList.contains('table-mode')?seats:false, latest});
  }
  function song() {
    if (!active) return;
    latest = {type:'song', marker:pendingMarker, team:currentTurn, scores:result(), tokens:players.map(player=>player.tokens),
      years:players[currentTurn].timeline.map(card=>card.year).sort((a,b)=>a-b)};
    save(); send(latest);
  }
  function resolve(message, finished) {
    if (!active) return;
    latest = {type:'resolve', marker:pendingMarker, scores:result(), tokens:players.map(player=>player.tokens), message, finished};
    save(); send(latest);
  }
  function finish() {
    if (!active) return;
    latest = {type:'finish', scores:result()};
    save(); send(latest);
  }
  function restore() {
    if (!active) return;
    const saved=storage.read(key,null);
    if (!saved?.players?.length) return;
    latest=saved.latest;
    window.resumeHit(saved);
    send({type:'hello'});
    if (latest) send(latest);
  }
  function reset() {
    if (active) localStorage.removeItem(key);
    latest=null;
  }
  const names = fallback => active ? storage.read('partyHitNames/' + matchId, fallback) : fallback;
  window.HitRoom = {active, matchId, names, save, song, resolve, finish, restore, reset};
})();
