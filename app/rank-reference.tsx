'use client';

import {useRef, useState} from 'react';
import {X} from 'lucide-react';

const disciplines = {
 sector20: 'Сектор 20',
 score: 'Набор очков',
 round: 'Большой раунд',
 x01: 'X01',
};

type Discipline = keyof typeof disciplines;
const ranks = ['КМС', 'I спортивный', 'II спортивный', 'III спортивный', 'I юношеский', 'II юношеский', 'III юношеский'];
const standards: Partial<Record<Discipline, [number, number][]>> = {
 sector20: [[720,640],[600,560],[540,480],[460,400],[400,360],[360,300]],
 score: [[0,0],[660,600],[560,530],[510,480],[470,440],[430,400],[390,360]],
 round: [[750,650],[660,580],[550,450],[420,360],[390,320],[320,250],[250,180]],
};

export function RankReference({mode}: {mode: Exclude<Discipline,'x01'> | 'x301' | 'x501' | 'cricket' | 'bob'}) {
 const dialog = useRef<HTMLDialogElement>(null);
 const [discipline,setDiscipline] = useState<Discipline>('sector20');
 const thresholds = standards[discipline];

 return <>
  <button type="button" className="secondary rank-button" onClick={()=>{
   setDiscipline(mode==='x301'||mode==='x501'?'x01':mode==='cricket'||mode==='bob'?'sector20':mode);
   dialog.current?.showModal();
  }}>Разрядная таблица</button>
  <dialog ref={dialog} className="modal rank-dialog" aria-labelledby="rank-title">
   <button type="button" className="modal-close" aria-label="Закрыть таблицу" onClick={()=>dialog.current?.close()}><X/></button>
   <h2 id="rank-title">Разрядная таблица</h2>
   <label className="rank-choice">Дисциплина
    <select value={discipline} onChange={event=>setDiscipline(event.target.value as Discipline)}>
     {Object.entries(disciplines).map(([value,label])=><option key={value} value={value}>{label}</option>)}
    </select>
   </label>
   {thresholds?<table className="rank-table">
    <caption>Минимум очков по ЕВСК</caption>
    <thead><tr><th scope="col">Разряд</th><th scope="col">Муж.</th><th scope="col">Жен.</th></tr></thead>
    <tbody>{ranks.map((rank,index)=><tr key={rank}>
     <th scope="row">{rank}</th>
     <td>{thresholds[index]?.[0] || '—'}</td><td>{thresholds[index]?.[1] || '—'}</td>
    </tr>)}</tbody>
   </table>:<p>Для этой игры ЕВСК не устанавливает разрядных нормативов по сумме очков.</p>}
   {thresholds&&<p>Разряды присваивают по результатам официальных соревнований с учётом условий ЕВСК.</p>}
   <a href="https://base.garant.ru/414356651/639cb47850bec590e6d5a82ddcf398c8/">Приказ Минспорта № 299, приложение № 25</a>
  </dialog>
 </>;
}
