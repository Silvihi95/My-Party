(function () {
  const core = window.PartyCore;
  const {storage} = core;
  const game = location.pathname.split('/').slice(-2, -1)[0];
  const query = new URLSearchParams(location.search);
  const token = query.get('duel');
  const tournament = storage.read('partyTournament', null);
  const active = Boolean(token && tournament?.token === token && tournament.games[tournament.i]?.[0] === game);
  let session = token && active ? token : core.id();
  let finished = false;
  const names = fallback => active ? [...tournament.names] : fallback;
  function begin() {
    if (active) return;
    session = core.id();
    finished = false;
  }
  function finish(scores, participants = names(['Team 1', 'Team 2']), kind = 'team') {
    if (finished || scores.length < 1 || scores.length !== participants.length || !scores.every(Number.isFinite)) return;
    finished = true;
    const result = {game, scores: [...scores], names: [...participants], kind};
    if (!window.HitRoom?.active && core.record(session, result)) PartyFX.celebrate();
    if (!active || scores.length !== 2) return;
    const current = storage.read('partyTournament', null);
    if (current?.token !== token || current.i !== tournament.i || current.pending) return;
    current.pending = {scores, winner: Math.sign(scores[0] - scores[1]) === 0 ? -1 : scores[0] > scores[1] ? 0 : 1};
    storage.write('partyTournament', current);
    const link = document.createElement('a');
    link.href = '../../tournament.html';
    link.className = 'party-result-link';
    link.textContent = 'Zur Meisterschaft und Zwischenwertung →';
    document.body.append(link);
  }
  function showHelp() {
    const entry = PartyCatalog.games[game];
    if (!entry) return;
    const details = document.createElement('details');
    details.className = 'party-help';
    const summary = document.createElement('summary');
    summary.textContent = 'Wie funktioniert’s?';
    const objective = document.createElement('p'), rules = document.createElement('p');
    objective.textContent = entry[3];
    rules.textContent = entry[4];
    details.append(summary, objective, rules);
    document.body.prepend(details);
  }
  document.addEventListener('DOMContentLoaded', showHelp);
  window.Party = {active, names, finish, begin};
})();
