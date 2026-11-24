const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname,'../assets/lectures');
const read = name => JSON.parse(fs.readFileSync(path.join(base,name+'.json'),'utf8'));
const targets = {ie01:28,ie02:22,ie03:50,ie03part1:9,ie04:32,ie05:45,ie06:49,ie07:40};
const objectives = read('objectives'), references = read('textbook');

for (const [file,count] of Object.entries(targets)) {
  test(file+' 학습 요소, 해설, 원본 쪽수와 검산 문제', async () => {
    const {auditObjectives} = await import('../lecture-objectives.js');
    const id=file.slice(0,4), all=read(id+'/lessons');
    if(file===id)assert.equal(all.length,count);
    const lessons=all.slice(0,count);
    const audit=auditObjectives(objectives[file],lessons);
    assert.ok(audit.ok,file);
    assert.equal(audit.complete,audit.total);
    assert.equal(audit.pages,count);
    for(const {items,prompt,answer} of objectives[file]){
      assert.ok(prompt.trim() && answer.trim());
      for(const {start,end,anchor,term} of items){
        assert.ok(lessons[anchor-1].title.includes(term)||lessons[anchor-1].body.includes(term));
        const topicPractices=lessons.slice(start-1,end).flatMap(page=>page.practice?[page.practice]:[]);
        assert.ok(topicPractices.length>0,file+' '+start+'~'+end+'쪽 적용 문제');
        for(const {prompt,steps} of topicPractices){
          assert.ok(prompt.trim() && steps.length>=2 && steps.every(step=>step.trim()));
        }
        for(let p=start;p<=end;p++){
          const {elements}=lessons[p-1];
          assert.ok(elements.length>0 && elements.every(([term,explanation])=>term.trim() && explanation.trim()),file+' '+p+'쪽 세부 해설');
          const img=fs.readFileSync(path.join(base,id,String(p).padStart(2,'0')+'.webp'));
          assert.equal(img.toString('ascii',8,12),'WEBP');
          const book=lessons[p-1].book;
          if(book)assert.ok(references[book]?.body);
        }
      }
    }
  });
}
test('범위가 비거나 대표 쪽의 해설이 맞지 않으면 검산에서 감지',async()=>{
  const {auditObjectives}=await import('../lecture-objectives.js');
  const records=read('ie03/lessons').slice(0,9),goals=structuredClone(objectives.ie03part1);
  goals[1].items[0].start++;
  assert.equal(auditObjectives(goals,records).ok,false);
  goals[1].items[0].start--;goals[2].items[0].term='해설에 없는 용어';
  assert.equal(auditObjectives(goals,records).ok,false);
});
test('실험의 시작, 중간, 끝 프레임과 강의 수치',async()=>{
  const {labs}=await import('../lecture-labs.js');
  for(const lab of Object.values(labs)){
    const inputs=Object.fromEntries(lab.controls.map(s=>[s.id,s.options?s.options[0]:s.value]));
    for(let t=0;t<=lab.steps;t+=.5){
      const {drawing,caption}=lab.frame(inputs,t);
      assert.ok(caption && drawing);assert.doesNotMatch(drawing,/NaN|undefined|Infinity/);
    }
  }
  assert.match(labs.commute.frame({mode:'택시',departure:0},3).caption,/5분 일찍/);
  assert.match(labs.juice.frame({x:5,y:5},3).caption,/4,500원/);
  assert.match(labs.juice.frame({x:6,y:5},3).caption,/재고를 초과/);
  assert.match(labs.discount.frame({amount:121,rate:10},2).caption,/100만원/);
  assert.match(labs.diffusion.frame({p:0,q:40},20).caption,/누적 0명/);
});
