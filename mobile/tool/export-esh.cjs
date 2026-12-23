const fs=require('node:fs');
const assert=require('node:assert/strict');
process.chdir(require('node:path').resolve(__dirname,'../..'));
require('ts-node').register({transpileOnly:true,compilerOptions:{module:'CommonJS'}});
require('tsconfig-paths').register({baseUrl:'./frontend',paths:{'@/*':['src/*']}});
const e=require('../../frontend/src/lib/esh/index.ts').ESH_2026_A;
const qs=e.sections.flatMap(s=>s.tasks.flatMap(t=>t.questions.map(q=>({
  ...q, task:t.title,instruction:t.titleMn,passage:t.passage,bank:t.wordBank,
  note:t.note,section:s.labelMn,weight:Number(t.points.split('×')[1].split(' ')[0])
}))));
assert.equal(qs.length,67);
assert.equal(new Set(qs.map(q=>q.id)).size,67);
assert.equal(qs.reduce((a,q)=>a+q.weight,0),100);
for(const q of qs) assert(q.why && q.options.some(o=>o.key===q.answer),q.id);
const file='mobile/assets/content/esh-2026-a.json';
if(process.argv.includes('--check')) assert.deepEqual(JSON.parse(fs.readFileSync(file)),JSON.parse(JSON.stringify(qs)));
else fs.writeFileSync(file,JSON.stringify(qs,null,2));
