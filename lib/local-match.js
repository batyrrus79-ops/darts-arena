import {applySeries, initialScore} from './modes.js';

export function startLocalMatch(mode, names) {
 const ids = names.map((_, index) => String(index));
 return {
  id: crypto.randomUUID(),
  ids,
  names,
  mode,
  turn: 0,
  finished: false,
  winner: null,
  eligible: ids,
  scores: Object.fromEntries(ids.map(id => [id, []])),
  points: Object.fromEntries(ids.map(id => [id, initialScore(mode)])),
 };
}

export function localMatchView(match) {
 const player = match.ids[match.turn];
 return {
  ...match,
  you: player,
  turn: player,
  players: match.ids.map(id => ({
   id,
   name: match.names[Number(id)],
   scores: match.scores[id],
   points: match.points[id],
   marks: match.marks?.[id] ?? {},
   ready: true,
  })),
 };
}

export function playLocalSeries(match, darts) {
 if (match.finished) return match;
 const next = structuredClone(match);
 applySeries(next, next.ids[next.turn], darts);
 if (!next.finished) {
  do {
   next.turn = (next.turn + 1) % next.ids.length;
  } while (!next.eligible.includes(next.ids[next.turn]));
 }
 return next;
}
