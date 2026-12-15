export const DEFAULT_MODE = 'sector20';
export const cricketTargets = [20, 19, 18, 17, 16, 15, 25];

export const modes = {
 sector20: {title:'Сектор 20', rounds:10, rules:'10 серий по три дротика. Сектор 20 приносит 20, 40 или 60 очков. Побеждает игрок с большей суммой.'},
 x301: {title:'X01 · 301', start:301, rules:'Счёт начинается с 301. Вычитайте очки за попадания. Попадите ровно в ноль последним дротиком в удвоение. Перебор, остаток 1 или ноль без удвоения отменяют всю серию.'},
 x501: {title:'X01 · 501', start:501, rules:'Счёт начинается с 501. Вычитайте очки за попадания. Попадите ровно в ноль последним дротиком в удвоение. Перебор, остаток 1 или ноль без удвоения отменяют всю серию.'},
 cricket: {title:'Крикет', rules:'Закройте 15–20 и Bull тремя отметками на каждой цели. Лишние отметки приносят очки, пока цель открыта у соперника. Для победы закройте все цели и наберите не меньше очков, чем соперник.'},
 round: {title:'Большой раунд', rounds:21, rules:'По три дротика в каждый сектор по порядку от 1 до 20, затем в центр. Удвоения и утроения умножают очки. Другие сектора дают 0.'},
 score: {title:'Набор очков', rounds:10, rules:'10 серий по три дротика по всей мишени. Побеждает игрок с большей суммой.'},
 bob: {title:'Bob’s 27', start:27, rounds:21, rules:'Начните с 27. По три дротика в D1–D20, затем в центральный Bull. Каждое попадание прибавляет стоимость цели, а серия без попаданий вычитает её один раз. Если после серии счёт 0 или ниже, соперник получает ответную серию. При выбывании обоих в одном раунде побеждает игрок с большим счётом.'},
};

export function isMode(mode) {
 return typeof mode === 'string' && Object.hasOwn(modes, mode);
}

export function dartValue(dart) {
 return (dart % 100) * Math.floor(dart / 100);
}

export function validDart(mode, dart) {
 if (mode === DEFAULT_MODE) return [0, 20, 40, 60].includes(dart);
 if (dart === 0 || dart === 125 || dart === 225) return true;
 return Number.isInteger(dart) && dart % 100 >= 1 && dart % 100 <= 20 && dart >= 101 && dart <= 320;
}

export function roundTarget(round) {
 return round === 20 ? 25 : round + 1;
}

export function x01Turn(start, darts) {
 let remaining = start;
 for (const [index, dart] of darts.entries()) {
  remaining -= dartValue(dart);
  const checkout = remaining === 0 && Math.floor(dart / 100) === 2;
  if (remaining <= 1) {
   return {score: checkout ? 0 : start, terminal: index + 1, bust: !checkout};
  }
 }
 return {score: remaining, terminal: null, bust: false};
}

export function initialScore(mode) {
 return modes[mode].start ?? 0;
}

export function sharedCricketMarks(opponents) {
 return Object.fromEntries(cricketTargets.map(sector => [
  sector, Math.min(...opponents.map(marks => marks[sector] ?? 0)),
 ]));
}

export function cricketSeries(currentMarks, opponentMarks, darts) {
 const marks = {...currentMarks};
 let points = 0;
 for (const dart of darts) {
  const sector = dart % 100;
  if (!cricketTargets.includes(sector)) continue;
  const hits = (marks[sector] ?? 0) + Math.floor(dart / 100);
  marks[sector] = Math.min(3, hits);
  if ((opponentMarks[sector] ?? 0) < 3) points += Math.max(0, hits - 3) * sector;
 }
 return {marks, points};
}

export function applySeries(match, player, darts) {
 const mode = match.mode ?? DEFAULT_MODE;
 const opponents = match.ids.filter(id => id !== player);
 const round = match.scores[player].length;
 const scores = match.points ??= Object.fromEntries(match.ids.map(id => [
  id, mode === DEFAULT_MODE ? match.scores[id].flat().reduce((a,b)=>a+b,0) : initialScore(mode),
 ]));
 const x01 = mode === 'x301' || mode === 'x501';
 if (!Array.isArray(darts) || darts.length < 1 || darts.length > 3 || !darts.every(dart => validDart(mode, dart))) {
  throw Error('Проверьте введённые броски');
 }
 if (x01) {
  const result = x01Turn(scores[player], darts);
  if (darts.length !== (result.terminal ?? 3)) throw Error('Проверьте количество бросков в серии');
  scores[player] = result.score;
  if (result.score === 0) finish(match, player);
 } else {
  if (darts.length !== 3) throw Error('Введите три броска');
  if (mode === 'cricket') {
   const marks = match.marks ??= Object.fromEntries(match.ids.map(id => [id, {}]));
   const series = cricketSeries(marks[player], sharedCricketMarks(opponents.map(id => marks[id])), darts);
   marks[player] = series.marks;
   scores[player] += series.points;
   if (cricketTargets.every(sector => marks[player][sector] === 3) && opponents.every(id => scores[player] >= scores[id])) finish(match, player);
  } else if (mode === 'bob') {
   const target = roundTarget(round);
   const hits = darts.filter(dart => dart === 200 + target).length;
   scores[player] += 2 * target * (hits || -1);
  } else if (mode === 'round') {
   scores[player] += darts.filter(dart => dart % 100 === roundTarget(round)).reduce((sum, dart) => sum + dartValue(dart), 0);
  } else {
   scores[player] += darts.reduce((sum, dart) => sum + (mode === DEFAULT_MODE ? dart : dartValue(dart)), 0);
  }
 }
 match.scores[player].push(darts);
 const roundPlayers = match.eligible ?? match.ids;
 if (modes[mode].rounds && roundPlayers.every(id => match.scores[id].length === round + 1)) {
  const survivors = mode === 'bob' ? roundPlayers.filter(id => scores[id] > 0) : roundPlayers;
  if (round + 1 === modes[mode].rounds || survivors.length <= 1) {
   const finalists = survivors.length ? survivors : roundPlayers;
   const best = Math.max(...finalists.map(id => scores[id]));
   const leaders = finalists.filter(id => scores[id] === best);
   finish(match, leaders.length === 1 ? leaders[0] : null);
  } else if (match.eligible) {
   match.eligible = survivors;
  }
 }
}

function finish(match, winner) {
 match.finished = true;
 match.winner = winner;
}
