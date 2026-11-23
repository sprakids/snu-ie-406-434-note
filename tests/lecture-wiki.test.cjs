const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../assets/lectures');
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name+'.json'),'utf8'));
const data=read('articles'),goals=read('objectives');

test('모든 주제의 학습 요소, 원본 자료, 예전 쪽수 주소와 관련 개념',async()=>{
  const {buildSections,findSection,pdfURL}=await import('../lecture-wiki.js');
  const {labs}=await import('../lecture-labs.js');
  const used=new Set();let count=0;
  for(const [id,course] of Object.entries(data)){
    const sections=buildSections(id,data,goals[id]),lessons=read(id+'/lessons');
    assert.equal(course.groups.length,goals[id].length);
    assert.equal(sections.length,course.topics.length);
    assert.equal(new Set(sections.map(s=>s.slug)).size,sections.length);
    for(const s of sections){
      assert.ok(s.title&&s.lead&&s.slug);
      assert.equal(findSection(sections,s.slug,1),s);
      for(let n=s.start;n<=s.end;n++)assert.equal(findSection(sections,null,n),s);
      for(const related of s.related){
        const [other,slug]=related.split('/');assert.ok(data[other]?.topics.some(t=>t.slug===slug),related);
      }
      if(s.figure)assert.ok(s.figure.rows.length>=2&&s.figure.caption);
      if(s.lab){assert.ok(labs[s.lab]);used.add(s.lab);}
    }
    assert.equal(sections.at(-1).end,lessons.length);
    assert.ok(fs.statSync(path.join(root,id,course.pdf)).size>0);
    count+=sections.length;
  }
  assert.equal(count,80);assert.equal(used.size,Object.keys(labs).length);
  const part=buildSections('ie03',data,goals.ie03part1,true);
  assert.equal(part.at(-1).end,9);assert.equal(part[2].slug,'model');
  assert.equal(pdfURL('ie03',data.ie03.pdf,9,true),'/assets/lectures/ie03/IE03-Problem-Solving-Part1.pdf#page=9');
});
test('실험의 기준값, 경계값과 교육용 가정',async()=>{
  const {wikiLabs:l}=await import('../lecture-wiki-labs.js');
  assert.match(l.bottleneck.frame({capacity:9},2).caption,/진료 완료 6명, 검사 후 대기 3명/);
  assert.match(l.inventory.frame({buy:0,demand:20},3).caption,/마감 0포/);
  assert.match(l.coin.frame({heads:50},2).caption,/25%, 50%, 25%/);
  assert.match(l.compound.frame({rate:10},2).caption,/단리 120만원, 복리 121만원/);
  assert.match(l.dice.frame({ceiling:1000},2).caption,/1\/36/);
  assert.match(l.spec.frame({seconds:80},2).caption,/75초로 합격.*80초로 미달/);
  assert.match(l.schedule.frame({dependency:'두 작업 동시 시작',days:3},4).caption,/4일/);
  assert.match(l.balance.frame({layout:'U자 배치'},3).caption,/100%/);
});
