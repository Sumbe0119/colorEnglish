const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const dir = path.join(__dirname,'src/lib/esh');
function load(name) {
  if (name.endsWith('.json')) return require(path.join(dir,name));
  const src = fs.readFileSync(path.join(dir,name+'.ts'),'utf8');
  const api = {};
  const code = ts.transpile(src,{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,esModuleInterop:true});
  new Function('exports','require',code)(api, id=>load(id.replace('@/lib/esh/','')));
  return api;
}
const {ESH_EXAMS} = load('index');
const {scoreExam} = load('score');
assert.equal(ESH_EXAMS.length,4);
for(const exam of ESH_EXAMS){
  const all=exam.sections.flatMap(s=>s.tasks.flatMap(t=>t.questions));
  assert.equal(all.length,67);
  assert.equal(new Set(all.map(q=>q.id)).size,67);
  const picks={};
  for(const [i,q] of all.entries()){
    assert.ok(q.prompt || q.collocation || q.segments);
    assert.ok(/[А-Яа-я]/.test(q.why));
    assert.equal(q.options.filter(o=>o.key===q.answer).length,1);
    if(exam.sourceUrl) assert.equal(q.options.length,5);
    picks[q.id]=q.answer;
    if(i===46) assert.equal(scoreExam(exam,picks),80);
  }
  assert.equal(scoreExam(exam,picks),100);
  assert.equal(scoreExam(exam,{}),0);
  for(const section of exam.sections)for(const t of section.tasks){
    const points=Number(t.points.split('×')[1].split(' ')[0]);
    for(const q of t.questions){
      assert.equal(scoreExam(exam,{[q.id]:q.answer}),points);
      assert.equal(scoreExam(exam,{[q.id]:q.options.find(o=>o.key!==q.answer).key}),0);
    }
  }
  console.log(exam.slug,'67 items OK');
}
