import {createRoot} from 'react-dom/client';
import Home from '../app/page';
import '../app/globals.css';
import './mobile.css';
if(!crypto.randomUUID) Object.defineProperty(crypto,'randomUUID',{value:()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')});
try{localStorage.setItem('test-arena','1');localStorage.removeItem('test-arena')}catch{
 const memory=new Map();
 Object.defineProperty(window,'localStorage',{value:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)}});
 const warning=document.createElement('div');warning.textContent='История доступна только до закрытия страницы.';document.body.prepend(warning);
}
createRoot(document.getElementById('root')!).render(<Home/>);
