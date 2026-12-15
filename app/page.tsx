'use client';
import {Guide} from './guide';
import {LibraryBig} from 'lucide-react';
import {Privacy} from './privacy';

import {useState,useEffect,useRef} from 'react';
import {Target,Swords,ArrowUpRight,ArrowRight,Activity,History,BookOpen,ChevronRight,Check,Undo2,X,Wifi,LoaderCircle,Trophy,Flag,User,Menu} from 'lucide-react';
import {operate, total} from '../lib/game.js';
import {modes, DEFAULT_MODE, dartValue, roundTarget, x01Turn} from '../lib/modes.js';
import {DartInput, dartLabel} from './dart-input';
import {RankReference} from './rank-reference';
import {CricketBoard} from './cricket-board';
import {localMatchView, playLocalSeries, startLocalMatch} from '../lib/local-match.js';
import {playShadowTurn, shadowView, startShadow} from '../lib/shadow.js';

const mobileOffline = process.env.NEXT_PUBLIC_ARENA_OFFLINE === 'true';
const mobileSaveKey = 'darts-arena-mobile-match-v1';

type Mode = keyof typeof modes;
const duelModes = [DEFAULT_MODE, 'x301', 'cricket', 'round', 'score', 'bob'] as const;
function modeTitle(mode: Mode) { return modes[mode]?.title ?? modes[DEFAULT_MODE].title; }

const labels=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
function Board(){const pt=(r:number,a:number)=>[200+r*Math.sin(a*Math.PI/180),200-r*Math.cos(a*Math.PI/180)];const path=(r:number,R:number,a:number,b:number)=>{const p=pt(R,a),q=pt(R,b),s=pt(r,b),t=pt(r,a);return `M${p} A${R},${R} 0 0 1 ${q} L${s} A${r},${r} 0 0 0 ${t} Z`};return <svg viewBox="0 0 400 400" className="board" aria-label="Мишень для дартса"><circle cx="200" cy="200" r="198" fill="#222a32"/><circle cx="200" cy="200" r="191" fill="#10171d" stroke="#47515a"/>{labels.map((n,i)=><g key={n}>{[[22,92],[100,147],[153,165]].map(([r,R],j)=><path key={j} d={path(r,R,i*18-9,i*18+9)} fill={j===2?(i%2?'#527a68':'#b35c54'):(i%2?'#ded7bf':'#222c2e')} stroke="#68716b" strokeWidth=".65"/>)}<path d={path(92,100,i*18-9,i*18+9)} fill={i%2?'#527a68':'#b35c54'} stroke="#68716b" strokeWidth=".6"/><path d={path(147,153,i*18-9,i*18+9)} fill={i%2?'#527a68':'#b35c54'} stroke="#68716b" strokeWidth=".6"/><text x={pt(178,i*18)[0]} y={pt(178,i*18)[1]+5} textAnchor="middle" fill="#dce1d8" fontSize="16" fontWeight="500">{n}</text></g>)}<circle cx="200" cy="200" r="21" fill="#527a68" stroke="#839082"/><circle cx="200" cy="200" r="9" fill="#bd6258" stroke="#839082"/><path d={path(22,165,-9,9)} fill="#d8fa6b" opacity=".22"/><path d="M200 18 L200 34" stroke="#dcfa79" strokeWidth="3"/><g transform="translate(204 78) rotate(28)"><path d="M0 0L0-65" stroke="#d0d8d8" strokeWidth="3"/><path d="M0-46L-10-70L0-61L11-73L0-46" fill="#c9f36c"/><path d="M0 0L0 10" stroke="#f9ffe9"/></g></svg>}
export default function Home(){
 const [data,setData]=useState<any>(null),[page,setPage]=useState('play'),[modal,setModal]=useState(''),[name,setName]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false),[darts,setDarts]=useState<number[]>([]),[practice,setPractice]=useState<any>(null),[loaded,setLoaded]=useState(false);
 const [back,setBack]=useState<any>(null);
 const [journal,setJournal]=useState<any[]>(()=>{try{return JSON.parse(localStorage.getItem('arena-results')||'[]')}catch{return []}});
 const [mobileOnline,setMobileOnline]=useState(false);
 const [friendCode,setFriendCode]=useState('');
 const [autoOk,setAutoOk]=useState(false);
 useEffect(()=>{setAutoOk((localStorage.getItem('darts-auto-ok')??localStorage.getItem('darts-cricket-auto-ok'))==='true')},[]);
 const [selectedMode,setSelectedMode]=useState<Mode>(DEFAULT_MODE);
 const [local,setLocal]=useState<ReturnType<typeof startLocalMatch> | null>(null);
 const [localCount,setLocalCount]=useState(2);
 const [localNames,setLocalNames]=useState(['','','']);
 const [shadow,setShadow]=useState<ReturnType<typeof startShadow> | null>(null);
 const matchId=useRef('');
 async function api(...args:any[]){return null}
 useEffect(()=>{
  if(mobileOffline){
   try {
    const saved=JSON.parse(localStorage.getItem(mobileSaveKey)||'null');
    if(saved){
     matchId.current=saved.local?.id ?? saved.shadow?.matches?.[0]?.id ?? '';
     setBack(saved.back??null);setLocal(saved.local??null);
     setShadow(saved.shadow??null);
     setPractice(saved.practice??null);
     setDarts(saved.darts??[]);
     if(saved.local){
      setLocalCount(saved.local.names.length);
      setLocalNames([...saved.local.names,''].slice(0,3));
     }
    }
   } catch {}
   setMobileOnline(false);
   setLoaded(true);
   return;
  }
  api({type:'poll'},true);const saved=localStorage.getItem('darts-practice');if(saved)try{setPractice(JSON.parse(saved))}catch{}setLoaded(true);const t=setInterval(()=>{if(!document.hidden)api({type:'poll'},true)},2500);return()=>clearInterval(t)},[]);
 useEffect(()=>{
  if(mobileOffline&&loaded){
   if(local||shadow||practice)localStorage.setItem(mobileSaveKey,JSON.stringify({local,shadow,practice,darts,back}));
   else localStorage.removeItem(mobileSaveKey);
  }
 },[local,shadow,practice,darts,loaded,back]);
 useEffect(()=>{if(!mobileOffline&&loaded){if(practice)localStorage.setItem('darts-practice',JSON.stringify(practice));else localStorage.removeItem('darts-practice')}},[practice,loaded]);
 useEffect(()=>{
  if(!mobileOffline||!mobileOnline)return;
  const poll=()=>{if(!document.hidden)void api({type:'poll'},true)};
  poll();
  const timer=setInterval(poll,2500);
  document.addEventListener('visibilitychange',poll);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',poll)};
 },[mobileOnline]);
 const shadowMatch=shadow ? shadowView(shadow) : null;
 const m=local ? localMatchView(local) : shadowMatch ?? (mobileOnline?data?.match:null);
 useEffect(()=>{
  if(!shadowMatch || shadowMatch.finished || shadowMatch.turn===shadowMatch.you || page!=='play')return;
  const timeout=setTimeout(()=>setShadow(current=>current ? playShadowTurn(current) : current),650);
  return ()=>clearTimeout(timeout);
 },[shadow,page]);useEffect(()=>{if(mobileOffline&&!loaded)return;if((m?.id||'')!==matchId.current){setDarts([]);matchId.current=m?.id||'';}},[m?.id,loaded]);
 const me=m?.players.find((p:any)=>p.id===m.you),opp=m?.players.find((p:any)=>p.id!==m.you),active=!!practice||!!m;
 const third=local ? m.players.filter((p:any)=>p.id!==m.you)[1] : undefined;
 const localWinner=local && m.players.find((p:any)=>p.id===m.winner);
 const rows: number[][]=practice?.rows||me?.scores||[];
 const opponentRows: number[][]=opp?.scores||[];
 const mode:Mode=practice ? DEFAULT_MODE : m?.mode ?? data?.searchMode ?? selectedMode;
 const game:{title:string;rules:string;rounds?:number}=modes[mode];
 const x01=mode==='x301'||mode==='x501';
 const myScore=practice?total(rows):me?.points??0;
 const ended=practice?rows.length===10:m?.finished;
 const resultId=practice?.id||m?.id;
 useEffect(()=>{
  if(!ended||!resultId||!(local||practice||shadow)||journal.some(x=>x.id===resultId))return;
  const entry={id:resultId,time:Date.now(),title:practice?'Тренировка · Сектор 20':game.title,
   summary:practice?myScore+' очков':m.players.map((p:any)=>p.name+' · '+p.points).join('   /   '),
   outcome:practice?'30 бросков':m.winner===null?'Ничья':'Победитель — '+m.players.find((p:any)=>p.id===m.winner)?.name};
  const items=[entry,...journal].slice(0,100);
  setJournal(items);localStorage.setItem('arena-results',JSON.stringify(items));
 },[ended,resultId]);
 function undoSeries(){
  if(!back)return;
  const items=journal.filter(x=>x.id!==resultId);
  setJournal(items);localStorage.setItem('arena-results',JSON.stringify(items));
  setLocal(back.local);setPractice(back.practice);setShadow(back.shadow);setDarts([]);setBack(null);
 }
 const myTurn=practice||m?.turn===m?.you;
 const ready=practice||m?.players.every((p:any)=>p.ready);
 const target=roundTarget(rows.length);
 const checkout=x01?x01Turn(myScore,darts):null;
 const canSubmit=darts.length===3||!!checkout?.terminal;
 const formatDart=(dart:number)=>mode===DEFAULT_MODE?String(dart):dartLabel(dart);
 function seriesLabel(series:number[]) {
  if(mode===DEFAULT_MODE) return total(series);
  if(mode==='score') return series.reduce((sum,dart)=>sum+dartValue(dart),0);
  return series.map(formatDart).join(' · ');
 }
 function openProfile(mode='register'){setError('');setName(data?.profile?.name||'');setModal(mode);}
 const profileDialog=modal==='register'||modal==='register-and-search'||modal==='register-and-friend';
 function playFriend(){
  setError('');
  setFriendCode('');
  if(!data?.profile)openProfile('register-and-friend');
  else setModal('friend');
 }
 async function roomAction(type:'create-room'|'join-room'){
  const result=await api({type,mode:selectedMode,code:friendCode.trim()});
  if(result)setModal('');
 }
 async function search(){setPractice(null);setDarts([]);setPage('play');if(!data?.profile){openProfile('register-and-search');return;}await api({type:'search',mode:selectedMode});}
 async function train(){if(data?.searching||data?.room){const result=await api({type:'cancel'});if(!result||(result as typeof data).match)return;}setBack(null);setPractice({id:crypto.randomUUID(),rows:[]});setDarts([]);setPage('play');setModal('');}
 async function playShadow(){
  if(data?.searching||data?.room){
   const result=await api({type:'cancel'});
   if(!result || (result as typeof data)?.match)return;
  }
  setPractice(null);
  setDarts([]);
  setBack(null);setShadow(startShadow(mode,data?.profile?.name||'Вы'));
  setPage('play');
 }
 async function playLocal(){
  if(data?.searching||data?.room){
   const result=await api({type:'cancel'});
   if(!result || (result as typeof data)?.match)return;
  }
  setPractice(null);
  setDarts([]);
  setBack(null);setLocal(startLocalMatch(mode,localNames.slice(0,localCount).map((nick,index)=>nick.trim()||`Игрок ${index+1}`)));
  setModal('');
 }
 function closeDuel(){
  setSelectedMode(mode);
  if(local){setLocal(null);setDarts([]);}
  else if(shadow){setShadow(null);setDarts([]);}
  else api({type:'close'});
 }
 function recordDart(dart:number){
  if(!myTurn||busy||canSubmit)return;
  const series=[...darts,dart];
  setDarts(series);
  if(autoOk)void confirm(series);
 }
 async function confirm(series=darts){
  if((series.length!==3&&!(x01&&x01Turn(myScore,series).terminal))||!myTurn||busy)return;
  if(local||practice||shadow)setBack({local,practice,shadow});
  if(practice) setPractice({...practice,rows:[...rows,series]});
  else if(local) setLocal(playLocalSeries(local,series));
  else if(shadow){
   const next=structuredClone(shadow);
   operate(next,'human',{type:'submit',darts:series,expected:rows.length});
   setShadow(next);
  } else {
   const result=await api({type:'submit',darts:series,expected:rows.length});
   if(!result)return;
  }
  setDarts([]);
 }
 const nav=[['play','Играть',Swords],['history','Мои результаты',History],['rules','Как играть',BookOpen],['manual','Методичка',LibraryBig]] as const;
 return <div className={mobileOffline?(mobileOnline?"shell mobile-online-shell":"shell offline-shell"):"shell"}><aside className="sidebar"><a href="#" onClick={event=>{event.preventDefault();setPage("play")}} className="brand"><span className="logo"><Target size={25}/></span><span>ДАРТС<span className="brand-sub">АРЕНА</span></span></a><span className="nav-label">ВАША ИГРА</span><nav>{nav.map(([id,label,Icon])=><button key={id} aria-label={label} className={page===id?'nav-item selected':'nav-item'} onClick={()=>{setPage(id);window.scrollTo(0,0)}}><Icon size={19}/>{label}{page===id&&<span className="nav-dot"/>}</button>)}</nav><div hidden style={{display:"none"}} className="side-bottom"><div className="side-note"><span className="little-target">◎</span><strong>Настоящая мишень.<br/>Живой соперник.</strong><p>Играйте вместе,<br/>где бы вы ни находились.</p></div><button className="profile" onClick={()=>openProfile()}><span className="avatar">{data?.profile?.name?.[0]?.toUpperCase()||<User size={18}/>}</span><span><strong>{data?.profile?.name||'Ваш профиль'}</strong><small>{data?.profile?'Игрок арены':'Начните с знакомства'}</small></span><ChevronRight size={17}/></button></div></aside>
 <div className="workspace"><header className="topbar"><span className="breadcrumb">Арена <ChevronRight size={13}/> <b>{page==='manual'?'Методичка':page==='play'?game.title:page==='rules'?'Правила игры':'Мои результаты'}</b></span><div hidden style={{display:"none"}} className="topbar-actions"><span className="live"><i/> {data?.online??'—'} в сети</span><button className="profile-action" onClick={()=>openProfile()}><User size={16}/>{data?.profile?'Профиль':'Регистрация'}</button></div></header><main>{page!=='manual'&&<div className="page-heading"><div><div className="eyebrow">ДАРТС АРЕНА  •  1.5.0</div><h1>{page==='play'?'Время попасть в цель.':page==='rules'?'Всё начинается с броска.':'Каждая серия — прогресс.'}</h1><p>{page==='play'?'Ваша мишень, ваш ритм. И соперник по ту сторону экрана.':page==='rules'?'Простые правила. Честная игра. Живое соперничество.':'Здесь сохраняются итоги последних 100 локальных игр.'}</p></div><span className="season">СЕЗОН <b>01</b></span></div>}
 {page==='manual'&&<Guide/>}
 {error&&<div role="alert" className="error"><Wifi size={18}/>{error}<button onClick={()=>api({type:'poll'})}>Повторить</button></div>}
 {page==='play'&&!active&&<><button className="manual-link" onClick={()=>{setPage('manual');window.scrollTo(0,0)}}><LibraryBig size={19}/>Методичка<span>24 карточки и справочник</span><ChevronRight size={16}/></button><section className="duel-mode-picker" aria-label="Режим дуэли">
  <h2>Выберите игру</h2>
  <div className="mode-options">{duelModes.map(option=>
   <button key={option} type="button" disabled={busy||data?.searching}
    aria-pressed={option==='x301'?x01:mode===option} onClick={()=>setSelectedMode(option)}>
    {option==='x301'?'X01':modeTitle(option)}
   </button>)}</div>
  {x01&&<div className="mode-options start-score" aria-label="Начальный счёт">
   {(['x301','x501'] as const).map(option=><button key={option} type="button" disabled={busy||data?.searching}
    aria-pressed={mode===option} onClick={()=>setSelectedMode(option)}>{option==='x301'?301:501}</button>)}
  </div>}
 </section><section className="hero"><div className="hero-content"><span className="tag"><i/> {mobileOffline&&!mobileOnline?'ИГРА БЕЗ ИНТЕРНЕТА':'ОНЛАЙН-ДУЭЛЬ'}</span><h2 className="duel-title">{game.title}</h2><p className="duel-summary">{game.rules}</p><div className="hero-chips">{game.rounds&&<span>{game.rounds} серий</span>}<span>3 броска в серии</span><span>1 на 1</span></div>{mobileOnline&&(data?.room?<div className="search-box"><div><strong>Код матча</strong><code className="room-code">{data.room.code}</code><small>Передайте код другу. Он действует 15 минут.</small></div><button disabled={busy} onClick={()=>api({type:'cancel'})}>Отменить</button></div>:data?.searching?<div className="search-box"><LoaderCircle className="spin" size={21}/><div><strong>Ищем живого соперника</strong><small>Оставьте страницу открытой</small></div><button onClick={()=>api({type:'cancel'})}>Отменить</button></div>:<button className="primary" onClick={search} disabled={busy}>Найти соперника <ArrowUpRight size={21}/></button>)}<div className="shadow-action"><button className="secondary" onClick={playShadow} disabled={busy}>Играть с тенью</button></div><div className="local-action"><button className="secondary" disabled={busy} onClick={()=>setModal('local')}>Играть на одном устройстве</button></div><small className="hero-foot">{mobileOffline&&!mobileOnline?'Играйте с Тенью или вдвоём и втроём на одном телефоне.':data?.searching?'Подключим вас, как только другой игрок начнёт поиск.':'Бросайте в свою мишень. Вводите результат. Играйте онлайн.'}</small></div><div className="board-wrap"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><Board/></div></section>
 <div className="lower-grid"><section className="training card"><div className="section-kicker">ПОДГОТОВКА К МАТЧУ</div><div className="training-row"><div className="training-icon"><Target size={27}/></div><div><h3>Тренировка «Сектор 20»</h3><p>10 серий без соперника.<br/>Только вы, мишень и точность.</p></div><button className="round-btn" aria-label="Начать тренировку" onClick={train}><ArrowUpRight size={23}/></button></div></section><section className="card quick-rules"><div className="section-top"><span className="section-kicker">СЕКТОР 20</span><button onClick={()=>setPage('rules')}>Правила <ArrowUpRight size={14}/></button></div><div className="point-grid"><div><b>20</b><span>Сектор</span></div><div><b>40</b><span>Удвоение</span></div><div><b>60</b><span>Утроение</span></div><div><b className="muted">0</b><span>Мимо</span></div></div></section></div><div className="trust"><span><Check size={15}/> Автоматический подсчёт</span><span><Activity size={15}/> Счёт обновляется онлайн</span><span><Flag size={15}/> Игра на доверии</span></div></>}
 {page==='play'&&active&&<><div className="match-heading"><span className="tag"><i/>{practice?'ТРЕНИРОВКА':shadow?'ДУЭЛЬ С ТЕНЬЮ':local?'ОДНО УСТРОЙСТВО':'ОНЛАЙН-МАТЧ'}</span><span>{game.title}{game.rounds&&` · ${game.rounds} × 3`}</span><button className="text-btn" onClick={()=>{if(practice){setPractice(null);setDarts([])}else if(ended)closeDuel();else setModal('resign')}}>{ended?'Вернуться на арену':'Завершить'} <X size={16}/></button></div>{back&&(local||shadow||practice)&&!darts.length&&<button className="text-btn rollback" onClick={undoSeries}><Undo2 size={16}/> Отменить серию{shadow?" и ответ Тени":""}</button>}<div className="match-grid"><section className="card calculator"><RankReference mode={mode}/>{local&&mode!=='cricket'&&<div className="local-scores" aria-label="Очки игроков">
  {m.players.map((player:any)=><div key={player.id} className="local-score" data-turn={!ended&&player.id===m.turn}>
   <span>{player.name}</span><b>{player.points}</b>
   {!m.eligible.includes(player.id)&&<small>Выбыл</small>}
  </div>)}
 </div>}{!local&&mode!=='cricket'&&<div className="scoreboard"><div><small>{practice?'Вы':me?.name}</small><b>{myScore}</b></div><span>{practice?<Target size={28}/>: 'VS'}</span><div><small>{practice?'Максимум за матч':opp?.name}</small><b>{practice?'1800':opp?.points??0}</b></div></div>}{!practice&&!shadow&&!local&&<div className="presence"><i className={opp?.online?'on':'off'}/>{opp?.online?'Соперник в сети':'Соперник отключился — ожидаем возвращения'}</div>}
 {mode==='cricket'&&(ended||!ready)&&<CricketBoard player={me} opponent={opp} third={third} darts={[]} myTurn={!!myTurn} live={false} disabled onDart={()=>{}}/>}
 {ended?<div className="result"><Trophy size={44}/><h2>{practice?'Тренировка завершена':m.winner===null?'Ничья':localWinner?`Победитель — ${localWinner.name}`:m.winner===m.you?'Ваша победа!':shadow?'Тень победила':'Матч завершён'}</h2><p>{local?m.players.map((player:any)=>`${player.name} — ${player.points}`).join(' · '):m?.reason==='resign'?'Матч завершён досрочно.':`${myScore} ${x01?'осталось':'очков'} · ${rows.flat().length} бросков`}</p>{local&&<button className="primary" onClick={playLocal}>Сыграть ещё раз</button>}{shadow&&<button className="primary" onClick={playShadow}>Сыграть ещё раз</button>}{!practice&&!shadow&&!local&&<button className="primary" disabled={busy||m.replay||m.opponentLeft} onClick={()=>api({type:'rematch'})}>{m.opponentLeft?'Соперник покинул матч':m.replay?'Ожидаем согласия соперника':'Предложить реванш'}<Swords size={18}/></button>}<button className={practice?'primary':'secondary'} onClick={practice?train:closeDuel}>{practice?'Ещё тренировка':'Выбрать дуэль'}<ArrowRight size={18}/></button></div>:!ready?<div className="ready-box"><Swords size={35}/><h2>Соперник найден</h2><p>{opp?.name}. Подтвердите готовность к игре.</p><button className="primary" disabled={me?.ready||busy} onClick={()=>api({type:'ready'})}>{me?.ready?'Ожидаем готовности соперника':'Я готов играть'}<Check size={18}/></button><small>Первый игрок выбирается случайно.</small></div>:<><div className="series-title"><h3>Серия {rows.length+1} {game.rounds&&<span>/ {game.rounds}</span>}</h3><span className={myTurn?'turn':'waiting'}>{local?`Ход: ${me.name}`:myTurn?'Ваш ход':shadow?'Тень бросает':'Ход соперника'}</span></div>{(mode==='round'||mode==='bob')&&<p>Цель серии: <b>{target===25?(mode==='bob'?'Bull':'Центр'):mode==='bob'?`D${target}`:target}</b></p>}<label className="auto-ok"><input type="checkbox" checked={autoOk} onChange={event=>{
 const enabled=event.target.checked;
 setAutoOk(enabled);
 localStorage.setItem('darts-auto-ok',String(enabled));
}}/> Авто ОК</label><div className="dart-slots">{[0,1,2].map(i=><div className={darts.length===i?'dart-slot current':'dart-slot'} key={i}><small>БРОСОК {i+1}</small><strong>{darts[i]===undefined?'—':formatDart(darts[i])}</strong></div>)}</div><p className="dart-legend"><span><b>S</b> — одинарное (×1)</span><span><b>D</b> — удвоение (×2)</span><span><b>T</b> — утроение (×3)</span></p>{mode==='cricket'?<CricketBoard key={`${m.id}-${m.you}-${rows.length}`} player={me} opponent={opp} third={third} darts={darts} myTurn={!!myTurn}
 live disabled={!myTurn||canSubmit||busy} onUndo={myTurn&&darts.length&&!busy?()=>setDarts(current=>current.slice(0,-1)):undefined} onDart={recordDart}/>: <DartInput key={`${mode}-${rows.length}`} mode={mode} round={rows.length} disabled={!myTurn||canSubmit||busy} onDart={recordDart}/>}{mode!=='cricket'&&<div className="entry-total"><button className="text-btn" disabled={!darts.length||busy} onClick={()=>setDarts(darts.slice(0,-1))}><Undo2 size={17}/> Исправить</button>{x01?<span>{checkout?.bust?'Перебор · счёт возвращается':'Остаток'} <b>{checkout?.score}</b></span>:mode===DEFAULT_MODE||mode==='score'?<span>За серию <b>{seriesLabel(darts)}</b></span>:null}</div>}<button className="primary confirm" disabled={!canSubmit||!myTurn||busy} onClick={()=>confirm()}>Подтвердить серию <Check size={19}/></button><p className="calc-hint">{myTurn?(autoOk?(x01?'Серия подтверждается после трёх бросков, при закрытии счёта или переборе.':'Третий бросок автоматически подтверждает серию.'):'Отметьте броски и подтвердите серию.'):'Результат соперника появится автоматически.'}</p></> }</section><section className="card series-card"><div className="section-top"><h3>Ход игры</h3><span className="mini-tag">{rows.length}{game.rounds&&` / ${game.rounds}`}</span></div>{local?<table><thead><tr><th>Серия</th>{m.players.map((player:any)=><th key={player.id}>{player.name}</th>)}</tr></thead>
 <tbody>{Array.from({length:Math.max(...m.players.map((player:any)=>player.scores.length),ended?0:rows.length+1)},(_,i)=>
  <tr key={i} className={i===rows.length&&!ended?'current-row':''}><td>{i+1}</td>
   {m.players.map((player:any)=><td key={player.id}>{player.scores[i]?seriesLabel(player.scores[i]):'—'}</td>)}
  </tr>)}</tbody></table>:<table><thead><tr><th>Серия</th><th>{practice?'Броски':'Вы'}</th><th>{practice?'Очки':'Соперник'}</th></tr></thead><tbody>{Array.from({length:game.rounds??Math.max(rows.length,opponentRows.length,ended?0:1)},(_,i)=><tr key={i} className={i===rows.length&&!ended?'current-row':''}><td>{String(i+1).padStart(2,'0')}</td><td>{practice?(rows[i]?.join(' · ')||'—'):(rows[i]?seriesLabel(rows[i]):'—')}</td><td>{practice?(rows[i]?seriesLabel(rows[i]):'—'):(opponentRows[i]?seriesLabel(opponentRows[i]):'—')}</td></tr>)}</tbody></table>}<div className="series-note"><Flag size={17}/> {practice?'Попадания в другие секторы — 0 очков.':'Результаты вводятся на доверии.'}</div></section></div></>}
 {page==='rules'&&<section className="card rules-full">
  <h2>Правила дуэлей</h2>
  <p>{mobileOffline?'Выберите режим и сыграйте на одном телефоне или с Тенью. Тень бросает автоматически. Вводите свои попадания после каждого броска.':'Выберите режим и сыграйте с живым соперником или с Тенью. Тень делает свои броски автоматически. Свои попадания по реальной мишени вводите после каждого броска.'}</p>
  {duelModes.map(option=><div className="rule-step" key={option}><div>
   <h3>{option==='x301'?'X01 · 301 или 501':modeTitle(option)}</h3>
   <p>{option==='x301'?modes.x501.rules.replace('с 501','с 301 или 501'):modes[option].rules}</p>
  </div></div>)}
  <button className="primary" onClick={()=>setPage('play')}>На арену</button>
 </section>}
 {page==='history'&&<section className="card log"><h2>Игры на устройстве</h2>
  <p>Никнеймы, партии и настройки хранятся на этом устройстве. Игра не отправляет их на сервер. Удалить все данные можно в настройках Android в разделе «Приложения» → «Дартс Арена» → «Хранилище».</p>
  {journal.length>0&&<button className="text-btn" onClick={()=>{if(window.confirm('Удалить историю завершённых игр?')){localStorage.removeItem('arena-results');setJournal([]);if(ended){if(practice){setPractice(null);setDarts([])}else closeDuel()}}}}>Очистить историю</button>}<p>{journal.length?'Последние матчи и тренировки · '+journal.length:'Завершите тренировку или матч, чтобы увидеть результат.'}</p>{journal.map(x=><article key={x.id}><small>{new Date(x.time).toLocaleString('ru-RU')}</small><h3>{x.title}</h3><div>{x.summary}</div><b>{x.outcome}</b></article>)}</section>}
 {page==='history'&&mobileOnline&&<section className="card history-card"><div className="stat-grid"><div><small>Завершено матчей</small><b>{data?.stats?.played||0}</b></div><div><small>Победы</small><b>{data?.stats?.wins||0}</b></div><div><small>Процент побед</small><b>{data?.stats?.played?Math.round(data.stats.wins/data.stats.played*100):0}%</b></div></div>{data?.history?.length>0&&<div className="history-list">{data.history.map((g:any)=><div key={g.id}><span><strong>{g.opponent}</strong><small>{modeTitle(g.mode)} · {new Date(g.date).toLocaleDateString('ru-RU')}</small></span><b>{g.score} : {g.other}</b><em>{g.result}</em></div>)}</div>}<History size={36}/><h2>{data?.stats?.played?'Ваша статистика на арене':'Первая игра ещё впереди'}</h2><p>{data?.stats?.played?'Здесь показаны итоги ваших онлайн-матчей за последние 7 дней.':'Сыграйте онлайн-матч — результат появится в статистике.'}</p><button className="primary" onClick={()=>setPage('play')}>Перейти к игре <ArrowRight size={18}/></button></section>}
 <Privacy/><footer><span>ДАРТС АРЕНА</span><span>Точность объединяет.</span><small>{mobileOffline?'Локальная игра':'Онлайн-дуэли'}</small></footer></main></div>
 {modal&&<div className="modal-shade"><section className="modal" role="dialog" aria-modal="true" aria-label={modal==='friend'?'Игра с другом':modal==='local'?'Игра на одном устройстве':profileDialog?'Профиль игрока':'Завершение матча'}><button className="modal-close" onClick={()=>setModal('')} aria-label="Закрыть"><X/></button>{modal==='friend'?<><h2>Играть с другом</h2>
 <p>Создайте матч в режиме «{game.title}» и передайте код другу.</p>
 <button className="primary" disabled={busy} onClick={()=>roomAction('create-room')}>Создать матч</button>
 <form onSubmit={event=>{event.preventDefault();void roomAction('join-room')}}>
  <label htmlFor="friend-code">Код матча друга</label>
  <input id="friend-code" value={friendCode} onChange={event=>setFriendCode(event.target.value.toUpperCase().replace(/[^A-Z2-9]/g,''))} autoCapitalize="characters" autoComplete="off" maxLength={8} minLength={8} required/>
  <button className="secondary" disabled={busy||friendCode.length!==8}>Подключиться по коду</button>
 </form>{error&&<p role="alert">{error}</p>}</>:modal==='local'?<><h2>Игра на одном устройстве</h2><p>{game.title}</p>
 <div className="mode-options" aria-label="Количество игроков">
  {[2,3].map(count=><button type="button" key={count} aria-pressed={localCount===count} onClick={()=>setLocalCount(count)}>{count} игрока</button>)}
 </div>
 <form onSubmit={event=>{event.preventDefault();void playLocal()}}>
  <div className="local-fields">{localNames.slice(0,localCount).map((nick,index)=>
   <label key={index}>Никнейм игрока {index+1}
    <input value={nick} maxLength={24} placeholder={`Игрок ${index+1}`} onChange={event=>{
     const value=event.target.value;
     setLocalNames(current=>current.map((name,i)=>i===index?value:name));
    }}/>
   </label>)}</div>
  <button className="primary" disabled={busy}>Начать игру</button>
 </form></>:profileDialog?<><div className="modal-icon"><Target size={30}/></div><h2>{data?.profile?'Профиль игрока':'Добро пожаловать на арену'}</h2><p>Представьтесь сопернику. {mobileOffline?'Профиль сохранится на этом телефоне.':'Профиль сохранится в этом браузере.'}</p><form onSubmit={async e=>{e.preventDefault();const d=await api({type:'register',name});if(d){setModal(modal==='register-and-friend'?'friend':'');if(modal==='register-and-search')await api({type:'search',mode:selectedMode})}}}><label htmlFor="name">Имя игрока</label><input id="name" autoFocus value={name} minLength={2} maxLength={24} required placeholder="Например, Руслан" onChange={e=>setName(e.target.value)}/>{error&&<p className="form-error">{error}</p>}<button className="primary" disabled={busy}>{data?.profile?'Сохранить':modal==='register-and-search'?'Создать профиль и найти игру':'Создать профиль'}<ArrowRight size={18}/></button></form><small>Достаточно имени. Аккаунт ChatGPT не нужен.</small></>:<><Flag size={32}/><h2>Завершить матч?</h2><p>{local?'Текущая игра на одном устройстве завершится.':shadow?'Текущая дуэль с тенью завершится.':'Сопернику будет засчитана победа. Вернуться в этот матч уже не получится.'}</p><button className="primary" disabled={busy} onClick={async()=>{if(shadow||local)closeDuel();else await api({type:'resign'});setModal('')}}>Завершить матч</button><button className="secondary" onClick={()=>setModal('')}>Продолжить игру</button></>}</section></div>}
 </div>
}
