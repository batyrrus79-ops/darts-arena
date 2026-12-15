'use client';

import {useState} from 'react';
import {Undo2} from 'lucide-react';
import {cricketSeries, cricketTargets, sharedCricketMarks} from '../lib/modes.js';

type Player = {
 name: string;
 points: number;
 marks: Record<number, number>;
};

function Marks({count, pending}: {count: number; pending: boolean}) {
 return <div className="cricket-cell" data-closed={count===3} data-pending={pending}>
  <b>{count}</b><span className="cricket-mark-label">{count===3?"Закрыт":""}</span>
  <span className="cricket-ticks" aria-hidden="true">
   {[1,2,3].map(mark=><i key={mark} data-hit={mark<=count}/>)}
  </span>
 </div>;
}

export function CricketBoard({player, opponent, third, darts, myTurn, live, disabled, onDart, onUndo}: {
 player: Player; opponent: Player; third?: Player; darts: number[]; myTurn: boolean;
 live: boolean; disabled: boolean; onDart: (dart: number) => void; onUndo?: () => void;
}) {
 const [multiplier,setMultiplier]=useState(1);
 const preview=cricketSeries(player.marks,third?sharedCricketMarks([opponent.marks,third.marks]):opponent.marks,darts);
 function record(dart: number) {
  onDart(dart);
  setMultiplier(1);
 }

 return <section className="cricket-board" data-three={!!third} aria-label="Закрытие секторов крикета">
  <div className="cricket-row cricket-header">
   <div className="cricket-cell" data-turn={live&&myTurn}>{player.name}</div>
   <span>Счёт</span>
   <div className="cricket-cell" data-turn={live&&!myTurn}>{opponent.name}</div>
   {third&&<div className="cricket-cell">{third.name}</div>}
  </div>
  <div className="cricket-row cricket-score" aria-label="Очки игроков">
   <div className="cricket-cell" data-turn={live&&myTurn}><b>{player.points+preview.points}</b></div>
   {live?<button type="button" className="cricket-target" disabled={!onUndo}
    aria-label="Отменить последний бросок" title="Отменить последний бросок" onClick={onUndo}><Undo2 size={21}/></button>
    :<span/>}
   <div className="cricket-cell" data-turn={live&&!myTurn}><b>{opponent.points}</b></div>
   {third&&<div className="cricket-cell"><b>{third.points}</b></div>}
  </div>
  {live&&<div className="mode-options cricket-options" aria-label="Множитель броска">
   {[1,2,3].map(n=><button key={n} type="button" disabled={disabled} aria-pressed={multiplier===n}
    onClick={()=>setMultiplier(n)}>{['Обычный','Удвоение','Утроение'][n-1]}</button>)}
   <button type="button" disabled={disabled} onClick={()=>record(0)}>Мимо</button>
  </div>}
  {cricketTargets.map(sector=>{
   const label=sector===25?'Bull':String(sector);
   const count=preview.marks[sector]??0;
   const other=opponent.marks[sector]??0;
   const targetLabel=sector===25?<span className="cricket-bull"><i aria-hidden="true"/>Bull</span>:label;
   return <div className="cricket-row" key={sector}>
    <Marks count={count} pending={count!==(player.marks[sector]??0)}/>
    {live?<button type="button" className="cricket-target" disabled={disabled||(sector===25&&multiplier===3)}
     aria-label={sector===25?(multiplier===2?'Bull, 50 очков':'Внешний Bull, 25 очков'):`Сектор ${sector}, ×${multiplier}`}
     onClick={()=>record(multiplier*100+sector)}>{targetLabel}</button>:<span className="cricket-target">{targetLabel}</span>}
    <Marks count={other} pending={false}/>
    {third&&<Marks count={third.marks[sector]??0} pending={false}/>}
   </div>;
  })}
  {live&&multiplier===3&&<small className="cricket-hint">Для Bull выберите обычное попадание (25) или удвоение (50).</small>}
 </section>;
}
