const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname,'../assets/lectures');
const read = name => JSON.parse(fs.readFileSync(path.join(base,name+'.json'),'utf8'));
const targets = {ie01:28,ie02:22,ie03:50,ie03part1:9,ie04:32,ie05:45,ie06:49,ie07:40,ie08:58};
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

test('단일 정의와 원본 용어 누락을 해당 슬라이드에서 감지',async()=>{
  const {auditObjectives}=await import('../lecture-objectives.js');
  const pages=read('ie05/lessons');
  pages[17].elements=pages[17].elements.filter(([name])=>name!=='조정 용이성');
  assert.deepEqual(auditObjectives(objectives.ie05,pages).missingConcepts,[{page:18,term:'조정 용이성'}]);
  const vocab=objectives.ie05.flatMap(g=>g.items).flatMap(i=>i.vocabulary||[])[0];
  const [page,[term]]=vocab;
  pages[page-1].outline=pages[page-1].outline.filter(line=>!line.includes(term));
  assert.ok(auditObjectives(objectives.ie05,pages).missingConcepts.some(x=>x.page===page && x.term===term));
});
test('IE08의 표시 번호, 중첩 프레임, 실험 수치와 분위수 경계',async()=>{
  const pages=read('ie08/lessons');
  assert.deepEqual(pages.map(p=>p.printed),Array.from({length:46},(_,i)=>Array(({3:2,15:4,18:5,21:5})[i+1]||1).fill(i+1)).flat());
  const {modelLabs:l}=await import('../lecture-model-labs.js');
  assert.match(l.shadowPrice.frame({kiwi:31},3).caption,/5.3잔.*4.9잔.*4,610원.*110원/);
  assert.match(l.queueWait.frame({use:60,arrival:.2,service:2/3},3).caption,/1.09분.*4.09분/);
  assert.match(l.queueWait.frame({use:60,arrival:.2,service:.67},3).caption,/1.10분.*4.10분/);
  assert.match(l.queueWait.frame({use:99,arrival:0,service:0},3).caption,/0.00분.*3.00분/);
  assert.match(l.orderQuantile.frame({under:7,over:3},3).caption,/20개/);
  assert.match(l.orderQuantile.frame({under:3,over:1},3).caption,/30개/);
  assert.match(l.sampleMeans.frame({size:'16'},2).caption,/0.125/);
});
test('모든 공식 카드에는 기호, 유도와 검산이 있다',()=>{
  for(const byPage of Object.values(read('equations'))){
    for(const formula of Object.values(byPage).flat()){
      assert.ok(['formula','symbols','derivation','check'].every(key=>formula[key]?.trim()));
    }
  }
});

test('단일 창구의 입력 눈금과 원본 변동계수로 본문 수치를 재현',async()=>{
  const {modelLabs:{queueWait}}=await import('../lecture-model-labs.js');
  const inputs=Object.fromEntries(queueWait.controls.map(control=>[control.id,control.value]));
  for(const [use,expected] of [[60,'1.09분'],[90,'6.54분'],[97,'23.50분']]){
    const {caption}=queueWait.frame({...inputs,use},3);
    assert.ok(caption.includes('평균 대기 '+expected),caption);
  }
  assert.match(queueWait.frame({...inputs,use:97,serviceSpread:0,arrival:0},3).caption,/평균 대기 0.00분/);
});

test('수식은 쪽별 설명과 함께 오프라인 MathML로 표시',()=>{
  const equations=read('equations');
  for(const pages of Object.values(equations)){
    for(const card of Object.values(pages).flat()){
      assert.ok(card.mathml?.length>0,card.formula);
      for(const line of [...card.mathml,...(card.workedMath||[])]){
        assert.match(line,/^<math xmlns="http:\/\/www.w3.org\/1998\/Math\/MathML" display="block">/);
        assert.doesNotMatch(line,/<(?:script|style|annotation-xml)\b|\b(?:href|src|on\w+)\s*=/i);
      }
    }
  }
  assert.match(equations.ie08[28][0].mathml.join(''),/<mfrac>/);
  assert.match(equations.ie03[36][0].mathml.join(''),/<msubsup>|<munderover>/);
});

test('의사결정나무가 허가 확률을 바꾸어도 포기와 관망의 사건 경로를 유지한다', async () => {
  const {labs} = await import('../lecture-labs.js');
  const frame = approval => labs.decision.frame({approval}, 3);
  assert.match(frame(0).caption, /즉시 수입 -1, 포기 0, 관망 0 × 0.9 = 0/);
  assert.match(frame(50).caption, /즉시 수입 1, 포기 0, 관망 0.5 × 0.9 = 0.45/);
  assert.match(frame(100).caption, /즉시 수입 3, 포기 0, 관망 1 × 0.9 = 0.9/);
  for (const text of ['포기 → 0', '수입 가능 30% → 3', '수입 불가 70% → 0']) {
    assert.ok(frame(50).drawing.includes(text));
  }
});

test('DSM 재배열은 열과 행을 함께 옮겨 세 정보 흐름을 보존한다', () => {
  const page = read('ie06/lessons')[42];
  const [before, after] = [page.figure, ...page.figures];
  assert.deepEqual(before.columns.slice(1), ['C', 'A', 'B']);
  assert.deepEqual(after.columns.slice(1), ['A', 'B', 'C']);
  for (const table of [before, after]) {
    assert.deepEqual(table.rows.map(row => row[0]), table.columns.slice(1));
    const arrows = table.rows.flatMap(([receiver, ...cells]) =>
      cells.flatMap((mark, column) => mark === '×' ? [table.columns[column+1] + '→' + receiver] : [])
    );
    assert.deepEqual(arrows.sort(), ['A→B', 'B→C', 'C→B']);
  }
});
