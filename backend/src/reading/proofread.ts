// Corrections are applied only to the authorized reader response. Keep source offsets in the database intact.
const fixes:Record<string,string>={
  'ClifFside':'Cliffside','poHce':'police','pohce':'police','carejul':'careful','tather':'father',
  'the hag on. the floor':'the bag on the floor','canfiy':'can fly','the hoard began to pttll':'the board began to pull',
  '*l)id you':'Did you','like a Hon':'like a lion','one of his amis':'one of his arms','minute laeer':'minute later',
  'quiedy':'quietly','Ins token':'his token','cheatV she':'cheat!’ she','Van Pelfs':'Van Pelt’s',
  'Tm falling':'I’m falling','Alanf screamed':'Alan!’ screamed','lx>ok':'Look','Sarah’s anus':'Sarah’s arms',
  'dark comers':'dark corners','cold ail over':'cold all over','not bom':'not born','andjudy':'and Judy',
  'the comer.':'the corner.','Martha and l are':'Martha and I are','Gome back':'Come back','Andyour':'And your',
  'ONLYTHE':'ONLY THE','arid King Arthur':'and King Arthur','Mordreds men':'Mordred’s men',
  'Lancelots son':'Lancelot’s son','fromWill':'from Will','SpiderMan':'Spider-Man','himright':'him right',
  'fromthe':'from the','roomfor':'room for','goodlooking':'good-looking','non stop searching':'non-stop searching',
  'similar to her mothers.':'similar to her mother’s.',
  'all the babies she had died.':'all her babies had died.',
};
const aliceFixes: Record<string,string> = {
  "started to ran": "started to run",
  "Perhaps / will": "Perhaps I will",
  "ft was about one": "It was about one",
  "round, ft swam": "round. It swam",
  "white mushroom in her left hand": "white mushroom in her right hand",
  "angrily It stood": "angrily. It stood",
  "Dodo,but": "Dodo, “but",
  "fourteenth -1 think": "fourteenth — I think",
  "stupid-teaparty": "stupid tea party",
  "Don't ask me\\\\ I": "Don't ask me! I",
  "The King smiled happily\n": "The King smiled happily.\n",
  "Perhaps I'm going to come out": "“Perhaps I’m going to come out"
};
const pattern=new RegExp(Object.keys({...fixes,...aliceFixes}).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+'|[.!?][”’]?(?=[A-Z])|[’\x27](?=said |screamed )','g');
type Span={start:number;end:number;mn:string};
export function proofread<T extends {body:string;words:{startOffset:number;endOffset:number}[]}>(ch:T,lines:Span[],alice=false){
 const changes:{at:number;delta:number}[]=[];
 const body=ch.body.replace(pattern,(match:string,at:number)=>{
   if(match==='.' && ch.body[at-1]==='.')return match;
   const replacement=fixes[match] ?? (aliceFixes[match] ? (alice ? aliceFixes[match] : match) : match+' ');
   changes.push({at:at+match.length,delta:replacement.length-match.length});
   return replacement;
 });
 const pos=(n:number)=>changes.reduce((sum,c)=>c.at<=n?sum+c.delta:sum,n);
 return {...ch,body,words:ch.words.map(w=>({...w,startOffset:pos(w.startOffset),endOffset:pos(w.endOffset)})),
 sentences:lines.map(l=>({...l,start:pos(l.start),end:pos(l.end)}))};
}
