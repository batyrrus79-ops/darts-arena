'use client';

import {useState} from 'react';
import {cricketTargets, roundTarget} from '../lib/modes.js';

export function dartLabel(dart: number) {
 if (dart === 0) return '0';
 if (dart === 125) return '25';
 if (dart === 225) return 'Bull';
 return `${['', 'S', 'D', 'T'][Math.floor(dart / 100)]}${dart % 100}`;
}

export function DartInput({mode, round, disabled, onDart}: {
 mode: string; round: number; disabled: boolean; onDart: (dart: number) => void;
}) {
 const [multiplier, setMultiplier] = useState(1);
 const target = roundTarget(round);
 function record(dart: number) {
  onDart(dart);
  setMultiplier(1);
 }

 if (mode === 'sector20') {
  return <div className="keypad">{[[20,'Сектор'],[40,'Удвоение'],[60,'Утроение'],[0,'Мимо']].map(([value,label])=>
   <button key={value} disabled={disabled} onClick={()=>record(Number(value))}><b>{value}</b><small>{label}</small></button>)}</div>;
 }
 if (mode === 'bob') {
  return <div className="keypad target-keypad">
   <button disabled={disabled} onClick={()=>record(200 + target)}><b>{target === 25 ? 'Bull' : `D${target}`}</b><small>Попадание</small></button>
   <button disabled={disabled} onClick={()=>record(0)}><b>0</b><small>Мимо</small></button>
  </div>;
 }
 if (mode === 'round') {
  return <div className="keypad">
   {(target === 25 ? [125,225,0] : [100+target,200+target,300+target,0]).map(dart=>
    <button key={dart} disabled={disabled} onClick={()=>record(dart)}><b>{dartLabel(dart)}</b><small>{dart ? 'Попадание' : 'Мимо'}</small></button>)}
  </div>;
 }
 const sectors = mode === 'cricket' ? cricketTargets.filter(sector=>sector!==25) : Array.from({length:20},(_,i)=>i+1);
 return <div className="dart-picker">
  <div className="mode-options" aria-label="Множитель броска">
   {['Обычный','Удвоение','Утроение'].map((label,i)=>
    <button key={label} type="button" disabled={disabled} aria-pressed={multiplier===i+1} onClick={()=>setMultiplier(i+1)}>{label}</button>)}
  </div>
  <div className="sector-keys" aria-label="Попадание">
   {sectors.map(sector=><button key={sector} disabled={disabled} onClick={()=>record(multiplier*100+sector)}>{sector}</button>)}
   <button disabled={disabled} onClick={()=>record(125)}>25</button>
   <button disabled={disabled} onClick={()=>record(225)}>Bull</button>
   <button disabled={disabled} onClick={()=>record(0)}>Мимо</button>
  </div>
 </div>;
}
