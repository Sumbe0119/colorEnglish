'use client';
import {useState,useRef,useEffect} from 'react';
import {ReadingChapter,saveReadingWord} from '@/lib/reading-services';
import { aliceMeaning } from './alice-meaning';
import bank from './word-bank.json';

const dictionary:Record<string,string>=bank;
export function meaningOf(raw:string){
 const word=raw.toLowerCase().replaceAll('’',"'");
 const base=word.replace(/'s$/,'');
 const forms=[word,base,base.replace(/ies$/,'y'),base.replace(/s$/,''),base.replace(/ed$/,''),base.replace(/ed$/,'e'),base.replace(/ing$/,''),base.replace(/ing$/,'e')];
 for(const key of forms)if(Object.prototype.hasOwnProperty.call(dictionary,key))return dictionary[key];
 return '';
}
type Props={alice?:boolean;chapter:ReadingChapter;page:{start:number;end:number;text:string};number:number;highlight:number;show:boolean};
export function BookPage({alice,chapter,page,number,highlight,show}:Props){
 const modal=useRef<HTMLDialogElement>(null);
 const [selected,set]=useState<{word:string;meaning:string;at:number;phrase?:string;gloss?:string}>();
 useEffect(()=>{
   const d=modal.current;
   if(!d||!selected)return;
   d.showModal();
   return ()=>d.close();
 },[selected]);
 const [status,notify]=useState('');
 const sentences=chapter.sentences?.filter(s=>s.start<page.end&&s.end>page.start)??[];
 const lines:typeof sentences=[];
 let cursor=page.start;
 for(const sentence of sentences){
 if(sentence.start>cursor)lines.push({start:cursor,end:sentence.start,mn:''});
 lines.push({...sentence,mn:sentence.end<=page.end?sentence.mn:''});
 cursor=sentence.end;
 }
 if(cursor<page.end)lines.push({start:cursor,end:page.end,mn:''});
 async function save(){
 if(!selected?.meaning)return;
 notify('Хадгалж байна…');
 try{await saveReadingWord({word:selected.word,meaningMn:selected.meaning,storyId:chapter.storyId});notify('Картад хадгаллаа')}catch{notify('Хадгалж чадсангүй')}
 }
 return <article className="flex min-h-[46vh] min-w-0 flex-col rounded-sm bg-[#fffaf0] px-5 py-6 text-[#31271e] shadow-[inset_10px_0_20px_-18px_#50371d] sm:px-8">
 <p className="mb-5 text-center font-serif text-sm italic text-[#745a41]">{chapter.title}</p>
 <div className="flex-1 whitespace-pre-line break-words font-serif text-xl leading-[1.85]" lang="en">
 {lines.map(line=>{
 const from=Math.max(line.start,page.start);
 const content=chapter.body.slice(from,Math.min(line.end,page.end));
 const tokens=content.split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/g);
 let offset=from;
 return <span key={line.start}>{tokens.map((token,index)=>{
 const at=offset;offset+=token.length;
 if(index%2===0)return token;
 const entry=chapter.words?.find(w=>w.startOffset<=at&&w.endOffset>=offset);
 const display=token;
 const gloss=entry?.meaningMn.split(/\s*\((?:яг л|as in|жишээ|[А-ЯӨҮ])/i)[0].trim();
 const meaning=meaningOf(display)||(entry&&entry.startOffset===at&&entry.endOffset===offset?gloss:'')||'';
 return <button type="button" key={at} className={'inline break-words rounded-sm text-left hover:bg-amber-100 '+(entry?'underline decoration-dotted underline-offset-4 ':'')+(selected?.at===at||highlight>=at&&highlight<offset?'bg-amber-200':'')} onClick={()=>{notify('');const sense=alice?aliceMeaning(chapter.body,at,display):undefined;
 set({at,word:display,meaning:sense?.meaning||meaning,phrase:sense?.phrase??entry?.word,gloss:sense?.gloss??gloss})}}>{display}</button>;
 })}
 {show&&line.mn?<span lang="mn" className="my-3 block border-l-2 border-[#c1a47e] pl-3 font-sans text-base leading-relaxed text-[#67533e]">{line.mn}</span>:null}</span>
 })}
 </div>
 {selected&&<dialog ref={modal} aria-label={selected.word} className="fixed m-auto max-h-[75dvh] w-[min(90vw,24rem)] overflow-y-auto rounded-xl border-l-4 border-[#956323] bg-white p-5 text-base text-stone-900 shadow-lg backdrop:bg-black/40" onCancel={()=>set(undefined)} onTouchStart={e=>e.stopPropagation()} onClick={e=>{if(e.target===e.currentTarget)set(undefined)}}>
 <button className="float-right min-h-11 px-2 text-sm" onClick={()=>set(undefined)}>Хаах</button>
 <strong lang="en">{selected.word}</strong>
 <p>{selected.meaning||'Үгийн тайлбар хараахан ороогүй.'}</p>
 {selected.gloss&&selected.phrase && selected.gloss!==selected.meaning&&<p className="mt-2">{selected.phrase} — {selected.gloss}</p>}
 {selected.meaning&&<button className="mt-2 rounded-lg border border-stone-300 p-2 text-sm" disabled={!!status&&status!=='Хадгалж чадсангүй'} onClick={save}>{status||'Үгийн картад нэмэх'}</button>}
 </dialog>}
 <p className="mt-4 text-center font-serif">— {number} —</p>
 </article>
}
