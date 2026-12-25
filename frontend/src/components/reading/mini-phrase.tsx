"use client";
import { useEffect, useState } from "react";

import bank from './word-bank.json';
const words:Record<string,string>=bank;
const glossary: Record<string, string> = {
  "red mittens": "улаан бээлий",
  "bus stop": "автобусны буудал",
  "runs up to me": "над руу гүйж ирнэ",
  "new friend": "шинэ найз",
  "on the step": "довжоон дээр",
  "all day": "өдөржин",
  "look into": "дотор нь өнгийж харах",
  "a cup of sky": "аяга дүүрэн тэнгэр",
  "empty seat": "сул суудал",
  "violin case": "хийлийн хайрцаг",
  nodded: "толгой дохив",
  "ticket inspector": "тасалбар шалгагч",
  "a seed": "нэг үр",
  "Every morning": "өглөө бүр",
  asleep: "унтаж байгаа",
  "after all": "эцсийн эцэст, үнэхээр",
  "hid it": "түүнийг нуусан",
  "at home": "гэртээ",
  "lost a race": "уралдаанд ялагдав",
  "proud of you": "чамаар бахархаж байна",
  "exactly one hour": "яг нэг цаг",
  "a new battery": "шинэ зай",
  whispered: "шивнэв",
  "the ticking": "цагны чаг чаг хийх чимээ",
};
export function MiniPhrase({ en, userId }: { en: string; userId: string }) {
  const [open, toggle] = useState(false);
  const [saved, set] = useState(false);
  const [failed, fail] = useState(false);
  const phrase = Object.keys(glossary).find((p) => en.includes(p)) || "";
  const [word,choose]=useState(phrase);
  const key = "ce:mini-card:" + userId + ":" + word;
  useEffect(() => {
    try {
      set(localStorage.getItem(key) === "1");
    } catch {
      fail(true);
    }
  }, [key]);
  if (!phrase) return <>{en}</>;
  function save() {
    try {
      localStorage.setItem(key, saved ? "0" : "1");
      set(!saved);
      fail(false);
      window.dispatchEvent(new Event("mini-card"));
    } catch {
      fail(true);
    }
  }
  const at = en.indexOf(phrase);
  return (
    <>
      {Array.from(en.matchAll(/[A-Za-z]+(?:'[A-Za-z]+)*|[^A-Za-z]+/g),m=>{
        const raw=m[0], k=raw.toLowerCase(), i=m.index!;
        if(!/^[a-z]/.test(k))return raw;
        const marked=i>=at&&i<at+phrase.length;
        return <button key={i} className={(marked?'underline decoration-dotted underline-offset-4 ':'')+(word===k&&open?'bg-amber-200':'')} onClick={()=>{choose(k);toggle(true)}}>{raw}</button>
      })}
      {open && (
        <span
          lang="mn"
          className="my-3 block border-l-2 border-amber-700 bg-white p-3 font-sans text-base shadow"
        >
          <button className="float-right text-sm" onClick={() => toggle(false)}>
            Хаах
          </button>
          <strong>{word}</strong>
          <span className="block">{glossary[word]??words[word]}</span>
 {word!==phrase&&phrase.toLowerCase().split(" ").includes(word)&&<button className="block py-2 text-sm underline" onClick={()=>choose(phrase)}>{phrase} — {glossary[phrase]}</button>}
          <button
            className="mt-2 rounded-lg border border-stone-400 px-2 py-2 text-sm"
            onClick={save}
          >
            {saved ? "Картаас хасах" : "Картад нэмэх"}
          </button>
          {failed && <span role="alert">Хадгалж чадсангүй.</span>}
        </span>
      )}
    </>
  );
}
export function MiniCards({ userId }: { userId: string }) {
  const [list, set] = useState<string[]>([]);
  useEffect(() => {
    function refresh() {
      try {
        const prefix="ce:mini-card:"+userId+":";
        set(Object.keys(localStorage).filter(k=>k.startsWith(prefix)&&localStorage.getItem(k)==="1").map(k=>k.slice(prefix.length)).filter(k=>Object.prototype.hasOwnProperty.call(words,k)||Object.prototype.hasOwnProperty.call(glossary,k))); 
      } catch {
        set([]);
      }
    }
    refresh();
    window.addEventListener("mini-card", refresh);
    return () => window.removeEventListener("mini-card", refresh);
  }, [userId]);
  return (
    <details className="px-2 pb-2 text-sm">
      <summary className="cursor-pointer py-2">
        Энэ төхөөрөмжийн үгийн карт · {list.length}
      </summary>
      {list.length === 0 && (
        <p>Доогуур зурсан хэллэг дээр дарж карт нэмээрэй.</p>
      )}
      {list.map((p) => (
        <details key={p} className="border-t border-white/20 py-2">
          <summary className="cursor-pointer">{p}</summary>
          {glossary[p]??words[p]}
        </details>
      ))}
    </details>
  );
}
