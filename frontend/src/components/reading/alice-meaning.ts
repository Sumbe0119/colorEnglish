// Phrases take precedence over dictionary senses. Match against the whole
// chapter so page boundaries and PDF line wraps do not change the meaning.
const phrases: Record<string,string> = {
 'big sister':'эгч', 'one sunny day':'нартай нэгэн өдөр','look for':'хайх','looking for':'хайж байгаа',
 'looked at':'руу харав','looked round':'эргэн тойрноо харав','looked up':'дээш харав',
 'looked down':'доош харав','looked through':'цааш нь шагайв','ran after':'араас нь гүйв',
 'ran out of':'гүйж гарав','ran past':'дэргэдүүр гүйн өнгөрөв','fell down':'доош унав',
 'get out':'гарах','go through':'нэвт гарах','went down':'доош оров','jumped up':'үсрэн босов',
 'sat down':'доош суув','got up':'босов','stood up':'босож зогсов','stood round':'тойрон зогсов',
 'took off':'тайлав','put the hat on':'малгайгаа өмсөв','took the hat off':'малгайгаа тайлав',
 'put on':'өмсөх','put down':'доош тавих','put her head down':'тонгойв','at the bottom':'ёроолд',
 'white rabbit':'Цагаан туулай','rabbit-hole':'туулайн нүх','mouse-holes':'хулганы нүх',
 'all right':'зүгээр, болно','right size':'яг таарах хэмжээ','right hand':'баруун гар','left hand':'зүүн гар',
 'this time':'энэ удаа','all the time':'байнга','a short time':'хэсэгхэн хугацаа',
 'more than':'илүү','too big':'хэтэрхий том','too small':'хэтэрхий жижиг','too late':'хэтэрхий оройтсон',
 'of course':'мэдээж','would like':'хүсэх','like to':'хүсэх','have to':'ёстой, хэрэгтэй',
 'had to':'хэрэгтэй болов','what do you mean':'юу гэсэн үг вэ','get bigger':'томрох',
 'get smaller':'жижгэрэх','getting smaller':'жижгэрч байна','getting bigger':'томорч байна',
 'getting taller':'өсөж байна','get angry':'уурлах','got angry':'уурлав','cut off':'тас огтлох',
 'cut off her head':'толгойг нь авах','cut off his head':'толгойг нь авах','cut off their heads':'толгойг нь авах',
 'mad hatter':'Галзуу малгайчин','march hare':'Гуравдугаар сарын туулай',
 'cheshire cat':'Чеширийн муур','knave of hearts':'Бундангийн боол','queen of hearts':'Бундангийн хатан',
 'king of hearts':'Бундангийн хаан','tea-time':'цайны цаг','bread-and-butter':'цөцгийн тос түрхсэн талх',
 'take off':'тайлах','write that down':'үүнийг тэмдэглэж авах','wake up':'сэрэх',
 'at home':'гэртээ','in front of':'өмнө нь','come back':'буцаж ирэх','came back':'буцаж ирэв',
 'turned round':'эргэж харав','went away':'явж одов','went back':'буцаж очив',
 'what day':'ямар гараг','every day':'өдөр бүр','next to':'дэргэд','no good':'нэмэргүй',
 'the year':'он','get warm':'дулаацах','get up':'босох','gave her':'түүнд өгөв',
 'by the fire':'галын дэргэд','a lot of':'олон','a little':'бага зэрэг',
};
const senses:Record<string,string>={
 watch:'халаасны цаг',right:'зөв',left:'орхиж явсан',mad:'галзуу',well:'за тэгвэл',
 clubs:'бороохойнууд',diamonds:'дөрвөлжин хээ',hearts:'бундан',knave:'боол хөзөр',
 mean:'гэсэн утгатай',dear:'хонгор минь',race:'уралдаан',hare:'туулай',march:'гуравдугаар сар',
 bill:'Билл',cards:'хөзрүүд',trial:'шүүх хурал',tarts:'жимстэй жижиг боовнууд',
 tart:'жимстэй жижиг боов',king:'хаан',queen:'хатан',duchess:'гүнгийн ахайтан',cook:'тогооч',
 mouse:'хулгана',hatter:'малгайчин',caterpillar:'хүрэнцэр',dodo:'Додо шувуу',
 like:'дуртай байх',back:'буцаж',head:'толгой',table:'ширээ',key:'түлхүүр',feet:'хоёр хөл',
 foot:'хөл',late:'хоцорсон',dears:'хонгорууд минь',minutes:'минут',tea:'цай',time:'цаг хугацаа',
 thing:'зүйл',bottle:'лонх',fan:'дэвүүр',thought:'бодлоо',wondered:'гайхан бодов',
 light:'гэрэл',ground:'газар',change:'хувирах',please:'гуйя',want:'хүсэх',fell:'унав',
};
const patterns=Object.entries(phrases).sort(([a],[b])=>b.length-a.length).map(([phrase,mn])=>({
 phrase,mn,re:new RegExp('\\b'+phrase.replaceAll(' ','\\s+')+'\\b','gi')
}));
export function aliceMeaning(body:string,at:number,token:string){
 const key=token.toLowerCase().replaceAll('’',"'");
 const start=Math.max(0,at-40);
 const context=body.slice(start,at+token.length+40);
 const after=body.slice(at+token.length).trimStart().toLowerCase();
 const before=body.slice(0,at).trimEnd().toLowerCase();
 let meaning=Object.prototype.hasOwnProperty.call(senses,key)?senses[key]:'';
 if(key==='watch'&&after.startsWith('mouse'))meaning='манах, сахих';
 if(key==='right'&&after.startsWith('hand'))meaning='баруун';
 if(key==='right'&&after.startsWith('size'))meaning='яг тохирсон';
 if(key==='left'&&after.startsWith('hand'))meaning='зүүн';
 if(key==='well'&&before.endsWith('feel'))meaning='бие сайн';
 if(key==='back'&&before.endsWith("alice's"))meaning='нуруу';
 if(key==='like'&&/(would|’d|'d)$/.test(before))meaning='хүсэх';
 if(key==='time'&&before.endsWith('this'))meaning='удаа';
 if(key==='time'&&before.endsWith('tell you the'))meaning='хэдэн цаг болж буйг';
 if(key==='march'&&after.startsWith('hare'))meaning='Гуравдугаар сарын';
 if(key==='little'&&after.startsWith('door'))meaning='жижигхэн';
 for(const {phrase,mn,re} of patterns){
 for(const m of context.matchAll(re)){
 if(m.index!+start<=at&&at<m.index!+start+m[0].length){
 if(phrase==='a little'&&/^(table|girl|box|door|bottle|cake|dog|bird|house|cry)/.test(body.slice(start+m.index!+m[0].length).trimStart().toLowerCase()))continue;
 if(phrase==='all right'){const gloss=body.slice(start+m.index!+m[0].length).trimStart().toLowerCase().startsWith('to drink')?'уухад аюулгүй':'за, тэгье';return {meaning:gloss,phrase,gloss}}
 return {meaning:meaning||mn,phrase,gloss:mn};
 }
 }
 }
 return {meaning};
}
