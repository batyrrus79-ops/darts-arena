import assert from 'node:assert/strict';
import {startLocalMatch,playLocalSeries} from '../lib/local-match.js';
import {modes,x01Turn} from '../lib/modes.js';
import {startShadow,playShadowTurn,shadowView} from '../lib/shadow.js';
import {operate} from '../lib/game.js';
for(const mode of Object.keys(modes)){
 for(const count of [2,3]){
  let s=startLocalMatch(mode,['А','Б','В'].slice(0,count));
  for(let i=0;i<80&&!s.finished;i++){
   const j=s.scores[s.turn].length;
   const hit=mode==='x301'?[[320,320,320],[320,111,225]][j]:mode==='x501'?[[320,320,320],[320,320,320],[320,119,0],[211,220]][j]:mode==='cricket'?[[320,319,318],[317,316,315],[225,125,0]][j]:mode==='sector20'?[60,40,20]:mode==='score'?[320,320,320]:mode==='round'?j===20?[225,125,0]:[301+j,201+j,101+j]:[0,0,0];
   s=playLocalSeries(s,hit)
  }
  assert(s.finished);assert.equal(s.winner,mode.startsWith('x')||mode==='cricket'?'0':null);
  if(mode==='round')assert.equal(s.points[0],1335);
  if(mode==='sector20')assert.equal(s.points[0],1200);
  if(mode==='score')assert.equal(s.points[0],1800);
 }
 let sh=startShadow(mode,'Тест');
 if(shadowView(sh).you===shadowView(sh).turn)operate(sh,'human',{type:'submit',expected:0,darts:[0,0,0]});
 sh=playShadowTurn(sh);assert.equal(shadowView(sh).turn,shadowView(sh).you);
 console.log('PASS',mode,'2 and 3 players + shadow');
}
assert.equal(x01Turn(61,[320]).score,61);
assert.equal(x01Turn(60,[320]).score,60);
