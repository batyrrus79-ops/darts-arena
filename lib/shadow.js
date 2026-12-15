import {operate, view} from './game.js';
import {cricketTargets, dartValue, roundTarget, x01Turn} from './modes.js';

export function startShadow(mode, name) {
 const state = {};
 operate(state, 'human', {type:'register', name});
 operate(state, 'shadow', {type:'register', name:'Тень'});
 for (const player of ['human', 'shadow']) operate(state, player, {type:'search', mode});
 for (const player of ['human', 'shadow']) operate(state, player, {type:'ready'});
 return state;
}

export function shadowView(state) {
 return view(state, 'human').match;
}

export function playShadowTurn(state, random = Math.random) {
 const match = state.matches[0];
 const player = 'shadow';
 if (match.finished || match.ids[match.turn] !== player) return state;

 const mode = match.mode;
 const round = match.scores[player].length;
 const darts = [];
 const x01 = mode === 'x301' || mode === 'x501';
 const start = match.points?.shadow ?? (mode === 'x301' ? 301 : 501);
 for (let i = 0; i < 3; i++) {
  const roll = random();
  let dart = 0;
  if (mode === 'sector20') {
   dart = roll < .30 ? 0 : roll < .72 ? 20 : roll < .86 ? 40 : 60;
  } else if (mode === 'bob') {
   if (roll < .27) dart = 200 + roundTarget(round);
  } else if (mode === 'round') {
   const target = roundTarget(round);
   if (roll >= .30) dart = (roll < .72 ? 100 : roll < .86 || target === 25 ? 200 : 300) + target;
  } else if (mode === 'cricket') {
   const target = cricketTargets.find(sector =>
    (match.marks?.shadow?.[sector] ?? 0) +
     darts.filter(d => d % 100 === sector).reduce((sum,d)=>sum+Math.floor(d/100),0) < 3
   ) ?? cricketTargets.find(sector => (match.marks?.human?.[sector] ?? 0) < 3);
   if (target && roll >= .30) dart = (roll < .72 ? 100 : roll < .86 || target === 25 ? 200 : 300) + target;
  } else if (x01) {
   const remaining = start - darts.reduce((sum,d)=>sum+dartValue(d),0);
   if (remaining <= 50) {
    if (roll >= .40) dart = checkoutDart(remaining);
   } else if (roll >= .25) {
    dart = roll < .55 ? 105 : roll < .85 || remaining <= 61 ? 120 : 320;
   }
  } else if (roll >= .20) {
   dart = roll < .40 ? 105 : roll < .72 ? 120 : roll < .85 ? 220 : 320;
  }
  darts.push(dart);
  if (x01 && x01Turn(start,darts).terminal) break;
 }
 const next = structuredClone(state);
 operate(next, player, {type:'submit', darts, expected:round});
 return next;
}

function checkoutDart(remaining) {
 if (remaining === 50) return 225;
 if (remaining <= 40 && remaining % 2 === 0) return 200 + remaining / 2;
 return 100 + Math.max(1, remaining - 40);
}
