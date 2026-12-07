export const formats = [[3, 'Schnellduell'], [5, 'Standardduell'], [7, 'Marathon'], [10, 'XXL-Duell']];
export function eligible() { return PartyCatalog.fair.map(game => [game, PartyCatalog.games[game][0]]); }
export function newTournament(names, games) {
  return {id: PartyCore.id(), names, games, i: 0, points: [0, 0], history: [], token: PartyCore.id()};
}
export function normalizeTournament(tournament) {
  if (!tournament || !Array.isArray(tournament.names) || !Array.isArray(tournament.games) ||
      !Array.isArray(tournament.points) || !Number.isInteger(tournament.i)) return null;
  return {...tournament, id: tournament.id || tournament.token || PartyCore.id(),
    token: tournament.token || PartyCore.id(), history: tournament.history || []};
}
export function advance(tournament, winner, scores) {
  const {names, games, i, points, history} = tournament;
  if (!games[i] || ![-2, -1, 0, 1].includes(winner)) return tournament;
  const next = {...tournament, i: i + 1, token: PartyCore.id(),
    points: points.map((point, index) => point + (winner === -1 ? 1 : Number(winner === index) * 2)),
    history: [...history, {game: games[i][1], winner, ...(scores ? {scores} : {})}]};
  delete next.pending;
  if (next.i === games.length && next.points[0] === next.points[1]) {
    next.games = [...games, ['flash', 'Blitzduell · Entscheidungsduell']];
  }
  return next;
}
export function winnerOf(scores) {
  return Math.abs(scores[0] - scores[1]) < 1e-8 ? -1 : scores[0] > scores[1] ? 0 : 1;
}
export function award(tournament, key = tournament.id) {
  if (tournament.i < tournament.games.length || tournament.points[0] === tournament.points[1]) return false;
  const players = Object.values(tournament.roster || {}).map(({name,team})=>({name,team}));
  return PartyCore.record('cup/' + key, {game: 'Party-Meisterschaft', kind: 'cup', names: tournament.names,
    scores: tournament.points, players});
}
