import {useState} from 'react';
import {ArrowLeft,ChevronLeft,ChevronRight,Search,ZoomIn,ZoomOut} from 'lucide-react';
import entries from '../build/guide.json';
import './guide.css';

const labels=['Цель упражнения','Как выполнять','Проверьте результат','Мой результат','Обозначения'];
const normalize=(s:string)=>s.toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim();
const searchIndex=entries.map(e=>normalize([e.title,e.category,e.topic,...e.sections??[],...e.parts?.map(p=>p.heading||p.body||p.table?.flat().join(' '))??[]].join(' ')));
const num=(n:number)=>String(n).padStart(2,'0');
const groups=Array.from(new Set(entries.map(e=>e.category)));

export function Guide(){
 const [selected,select]=useState(0);
 const [group,filter]=useState('Все');
 const [query,search]=useState('');
 const [original,show]=useState(false);
 const [scale,zoom]=useState(1);
 const item=entries[selected-1];
 const q=normalize(query);
 const matches=entries.filter((e,i)=>(group==='Все'||group===e.category)&&
  (!q||searchIndex[i].includes(q)||num(i+1)===q));
 function open(n:number){
  select(n);show(false);zoom(1);window.scrollTo(0,0);
 }
 function step(delta:number){
  select(selected+delta);zoom(1);window.scrollTo(0,0);
 }
 if(!item)return <section className="manual">
  <h1>Методичка</h1>
  <p>24 тренировочные карточки и 10 разделов справочника</p>
  <label className="guide-search"><Search size={18}/><input type="search" aria-label="Поиск по методичке" placeholder="Например, крикет или D20" value={query} onChange={e=>search(e.target.value)}/></label>
  <div className="guide-groups">{['Все',...groups].map(g=><button key={g} aria-pressed={g===group} onClick={()=>filter(g)}>{g}</button>)}</div>
  {!matches.length&&<button onClick={()=>{search('');filter('Все')}}>Ничего не найдено · Сбросить поиск</button>}
  {groups.map(g=>{
   const rows=matches.filter(e=>e.category===g);
   return rows.length>0&&<section key={g}><h2>{g} · {rows.length}</h2>
   {rows.map(e=><button className="guide-row" key={e.page} onClick={()=>open(e.page)}>
    <b>{num(e.page>24?e.page-24:e.page)}</b><span>{e.title}</span><ChevronRight size={17}/>
   </button>)}</section>
  })}
 </section>;
 const page=item.page;
 return <section className="manual">
  <div className="guide-bar">
   <button onClick={()=>open(0)}><ArrowLeft size={17}/>К списку</button>
   <span>{page} / 34</span>
   <button onClick={()=>{show(!original);zoom(1)}}>{original?'Читать':'Оригинал'}</button>
  </div>
  <article key={page}>
   <small>{item.topic||'СПРАВОЧНИК'} · {num(page>24?page-24:page)}</small>
   <h1>{item.title}</h1>
   {original?<><div className="guide-bar">
     <button aria-label="Уменьшить" disabled={scale===1} onClick={()=>zoom(scale-0.5)}><ZoomOut size={20}/></button>
     <span>{scale*100}%</span>
     <button aria-label="Увеличить" disabled={scale===4} onClick={()=>zoom(scale+0.5)}><ZoomIn size={20}/></button>
    </div><div className="guide-paper"><img src={'page'+page+'.png'} alt={item.title} style={{width:scale*100+'%'}}/></div></>
   :<>{item.sections?.map((t,i)=><div key={i}>
    {i===1&&<button className="guide-diagram" aria-label="Показать оригинал карточки" onClick={()=>{show(true);window.scrollTo(0,0)}}><img src={'board'+page+'.png'} alt="Схема попаданий"/></button>}
    <h2>{labels[i]}</h2><p>{t}</p></div>)}
   {item.parts?.map((p,i)=>p.heading?<h2 key={i}>{p.heading}</h2>:p.body?<p key={i}>{p.body}</p>:
    <div key={i}><table><tbody>{p.table?.map((row,r)=><tr key={r}>{row.map((cell,c)=>r===0?<th key={c}>{cell}</th>:<td key={c}>{cell}</td>)}</tr>)}</tbody></table>
    {page!==34&&<p className="guide-note">Учебные ориентиры из материалов 2013 года. Для официального присвоения разряда сверяйтесь с действующими нормативами.</p>}</div>)}</>}
  </article>
  <div className="guide-bar"><button disabled={page===1} onClick={()=>step(-1)}><ChevronLeft size={18}/>Назад</button>
   <button onClick={()=>open(0)}>Список</button>
   <button disabled={page===34} onClick={()=>step(1)}>Далее<ChevronRight size={18}/></button></div>
 </section>;
}
