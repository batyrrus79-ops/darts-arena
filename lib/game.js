import {applySeries, DEFAULT_MODE, initialScore, isMode} from './modes.js';

export function operate(s, id, action, now = Date.now()) {
 s.players ||= {}; s.queue ||= []; s.matches ||= [];
 s.rooms = (s.rooms ?? []).filter(room=>room.expires>now);
 s.queue = s.queue.map(entry => typeof entry === 'string' ? {id:entry, mode:DEFAULT_MODE} : entry)
  .filter(entry => s.players[entry.id]?.seen > now-20000);
 s.matches = s.matches.filter(m => m.updated > now-7*86400000);
 const p=s.players[id];
 if(action.type==='register') {
  const name=String(action.name||'').trim().slice(0,24);
  if(name.length<2) throw Error('Введите имя: от 2 до 24 символов');
  s.players[id]={...p,name,seen:now}; return;
 }
 if(!p) { if(action.type==='poll') return; throw Error('Сначала создайте профиль'); }
 p.seen=now;
 let m=s.matches.find(m=>m.ids.includes(id)&&!m.closed?.includes(id));
 if(['search','create-room','join-room'].includes(action.type)) {
  if(m && !m.finished) throw Error('Сначала завершите текущий матч');
  const mode = action.mode ?? DEFAULT_MODE;
  if(action.type!=='join-room'&&!isMode(mode)) throw Error('Выберите режим дуэли');
  if(action.type==='join-room'){
   const room=s.rooms.find(room=>room.code===String(action.code??'').trim().toUpperCase());
   if(!room)throw Error('Код не найден или истёк');
   if(room.host===id)throw Error('Передайте этот код другу');
   s.matches.push(newMatch([room.host,id],room.mode,now));
   s.rooms=s.rooms.filter(entry=>entry!==room);
  }
  if(m) (m.closed ||= []).push(id);
  s.queue=s.queue.filter(entry=>entry.id!==id);
  s.rooms=s.rooms.filter(room=>room.host!==id);
  if(action.type==='search')s.queue.push({id,mode});
  if(action.type==='create-room'){
   let code;
   const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
   do {
    code=Array.from(crypto.getRandomValues(new Uint8Array(8)),byte=>alphabet[byte&31]).join('');
   } while(s.rooms.some(room=>room.code===code));
   s.rooms.push({code,host:id,mode,expires:now+15*60000});
  }
 }
 if(action.type==='cancel'){
  s.queue=s.queue.filter(entry=>entry.id!==id);
  s.rooms=s.rooms.filter(room=>room.host!==id);
 }
 if(action.type==='ready') { if(!m||m.finished)throw Error('Матч не найден'); if(!m.ready.includes(id))m.ready.push(id); m.updated=now; }
 if(action.type==='submit') {
  if(!m||m.finished||m.ready.length!==2||m.ids[m.turn]!==id)throw Error('Сейчас ход соперника');
  if(action.expected!==m.scores[id].length)throw Error('Серия уже записана. Обновите счёт');
  applySeries(m,id,action.darts); m.turn=1-m.turn; m.updated=now;
 }
 if(action.type==='rematch') {
  if(!m?.finished)throw Error('Сначала завершите матч');
  if(m.closed?.length||m.ids.some(x=>s.queue.some(entry=>entry.id===x)))throw Error('Соперник уже ищет другую игру');
  m.replay ||= []; if(!m.replay.includes(id))m.replay.push(id);
  if(m.replay.length===2){
   m.closed=[...m.ids];
   s.matches.push(newMatch([...m.ids], m.mode ?? DEFAULT_MODE, now));
  }
 }
 if(action.type==='resign') { if(m&&!m.finished){m.finished=true;m.winner=m.ids.find(x=>x!==id);m.reason='resign';m.updated=now;} }
 if(action.type==='close'&&m) {if(!m.finished)throw Error('Матч ещё идёт');(m.closed ||= []).push(id);}
 const awaiting = new Map();
 for (const entry of s.queue) {
  const other = awaiting.get(entry.mode);
  if (other) {
   s.matches.push(newMatch([other.id, entry.id], entry.mode, now));
   awaiting.delete(entry.mode);
  } else {
   awaiting.set(entry.mode, entry);
  }
 }
 s.queue = [...awaiting.values()];
}
function newMatch(ids,mode,now) {
 return {id:crypto.randomUUID(),mode,ids,ready:[],turn:Math.random()<.5?0:1,
  scores:Object.fromEntries(ids.map(id=>[id,[]])),updated:now,finished:false};
}
export function total(rows){return rows.flat().reduce((a,b)=>a+b,0)}
function points(match,id) {
 const mode = match.mode ?? DEFAULT_MODE;
 return match.points?.[id] ?? (mode === DEFAULT_MODE ? total(match.scores[id]) : initialScore(mode));
}
export function view(s,id,now=Date.now()){
 const p=s.players?.[id]; if(!p)return {profile:null};
 const all=s.matches||[];const m=all.find(m=>m.ids.includes(id)&&!m.closed?.includes(id));
 const room=s.rooms?.find(room=>room.host===id&&room.expires>now);
 const publicId = player => player === id ? 'self' : 'opponent';
 return {room:room?{code:room.code,mode:room.mode}:null,history:all.filter(m=>m.finished&&m.ids.includes(id)).slice(-20).reverse().map(m=>({id:m.id,date:m.updated,mode:m.mode??DEFAULT_MODE,opponent:s.players[m.ids.find(x=>x!==id)]?.name||'Игрок',score:points(m,id),other:points(m,m.ids.find(x=>x!==id)),result:m.winner===null?'Ничья':m.winner===id?'Победа':'Поражение'})),profile:{name:p.name},online:Object.values(s.players).filter(p=>p.seen>now-20000).length,searching:s.queue.some(entry=>(entry.id??entry)===id),searchMode:s.queue.find(entry=>(entry.id??entry)===id)?.mode,stats:{played:all.filter(m=>m.finished&&m.ids.includes(id)).length,wins:all.filter(m=>m.finished&&m.winner===id).length},match:m?{id:m.id,mode:m.mode??DEFAULT_MODE,you:publicId(id),players:m.ids.map(x=>({id:publicId(x),name:s.players[x]?.name||'Игрок',online:s.players[x]?.seen>now-20000,ready:m.ready.includes(x),scores:m.scores[x],points:points(m,x),marks:m.marks?.[x]??{}})),turn:publicId(m.ids[m.turn]),finished:m.finished,winner:m.winner==null?m.winner:publicId(m.winner),reason:m.reason,replay:m.replay?.includes(id)||false,opponentLeft:m.closed?.some(x=>x!==id)||false}:null};
}
