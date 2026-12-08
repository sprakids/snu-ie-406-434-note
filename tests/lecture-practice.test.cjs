const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const multi = require('../multi-core.js');
const root = path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const load = name => JSON.parse(read(name));
const window = {};
vm.runInNewContext(read('lecture-materials.js'),{window});
const {courses,documents} = window.IELectures;
const supplied = load('authoring/lecture-cloze-source.json');

for (const [i,course] of courses.entries()) {
  test(course.id+' note, quiz and five-choice decks share the lecture sources', () => {
    const key = course.id;
    const page = read('chapter-'+key+'.html');
    const data = JSON.parse(page.match(/<script id="content-data" type="application\/json">([^<]*)</)[1]);
    const items = [];
    function walk(node) { if (node.children) node.children.forEach(walk); else items.push(node); }
    data.forEach(walk);
    const sourceRows = supplied[i].sections.flatMap(s=>s.rows);
    assert.equal(items.length,sourceRows.length);
    for (const [index,item] of items.entries()) {
      const markers = text => Array.from(text.matchAll(/\[\[([^\]]+)\]\]/g),m=>m[1]);
      assert.deepEqual(markers(item.head),markers(sourceRows[index].text));
      assert.equal(item.unordered,sourceRows[index].unordered);
    }
    const ox=load('quiz-data-'+key+'.json');
    const bank=multi.hydrate(load('multi-data-'+key+'.json'),ox);
    assert.equal(ox.questions.length,ox.questionCount);
    assert.equal(bank.questions.length,bank.questionCount);
    assert.equal(ox.sections.length,data.length);
    const advanced=load('advanced-data-'+key+'.json');
    const allTerms=new Set(sourceRows.flatMap(row=>Array.from(row.text.matchAll(/\[\[([^\]]+)\]\]/g),m=>m[1].split('|')[0])));
    const concepts=advanced.questions.filter(q=>q.sourceSlot);
    const slots=sourceRows.flatMap(row=>Array.from(row.text.matchAll(/\[\[([^\]]+)\]\]/g),(_,i)=>row.id+':'+i));
    assert.equal(concepts.length,slots.length);
    assert.deepEqual(new Set(concepts.map(q=>q.sourceSlot)),new Set(slots));
    assert.deepEqual(new Set(concepts.map(q=>q.sourceTerm || q.topic)),allTerms);
    assert.equal(new Set(advanced.questions.map(q=>q.statement)).size,advanced.questions.length);
    for (const q of advanced.questions) {
      assert.ok(q.explanation && !/[〔〕{}]/.test(q.statement));
      assert.ok(q.answer ? !q.fault : q.fault && q.statement.includes(q.fault));
      assert.ok(q.page.match(/\d+/g).every(p=>+p>=1 && +p<=course.count));
    }
    assert.equal(bank.format,'case-v1');
    for (const s of bank.sections) assert.equal(bank.questions.filter(q=>q.sectionId===s.id).length,2);
    for (const c of bank.questions.flatMap(q=>q.choices)) {
      assert.ok(c.explanation && c.statement);
      const doc=courses.find(course=>course.id===c.chapter);
      assert.ok(doc && c.page.match(/\d+/g).every(p=>+p>=1 && +p<=doc.count));
    }
    assert.ok(ox.questions.every(q=>!/[〔〕]/.test(q.statement)));
    assert.equal(new Set(ox.questions.map(q=>q.id)).size,ox.questions.length);
    for(const q of ox.questions) {
      assert.ok(q.statement && q.explanation && q.sourceText);
      for(const n of q.page.match(/\d+/g)) assert.ok(Number(n)>=1 && Number(n)<=course.count);
    }
    for(const q of bank.questions) {
      assert.equal(new Set(q.choices.map(c=>c.statement)).size,5);
      assert.match(multi.correctAnswer(q),/^[1-5]{1,4}$/);
    }
  });
}
test('nine source documents have the PDF and every numbered slide',()=>{
  assert.equal(documents.length,9);
  for(const doc of documents) {
    assert.ok(fs.statSync(path.join(root,'assets/lectures',doc.course,doc.file)).size>1000);
    for(let j=1;j<=doc.count;j++) assert.ok(fs.statSync(path.join(root,'assets/lectures',doc.folder,String(j).padStart(2,'0')+'.webp')).size>1000);
  }
});

test('메인 상단 메뉴와 학습 카드는 같은 세 가지 학습 방식을 제공한다', () => {
  const html = read('index.html');
  const menus = [...html.matchAll(/<details name="study-menu">([\s\S]*?)<\/details>/g)].map(match => match[1]);
  const names = ['강의 슬라이드로 학습', '교재로 학습', '문제 풀이'];
  assert.deepEqual(menus.map(menu => menu.match(/<summary[^>]*>(.*?)<\/summary>/)[1]), names);
  assert.deepEqual([...html.matchAll(/<h2[^>]*>(.*?)<\/h2>/g)].map(match => match[1]), names);
  for (const {id} of courses) assert.ok(menus[0].includes('/lectures.html?lecture=' + id + '"'));
  for (const id of ['1-4','5','6','7','8-9','10']) assert.ok(menus[1].includes('/textbook-study.html#' + id + '"'));
  const hrefs = markup => [...markup.matchAll(/<a\b[^>]+href="([^"]+)"/g)].map(match => match[1]);
  const problemRoutes = ['/lecture-practice.html', '/quiz.html?chapter=1-4', '/multi.html?chapter=1-4', '/lecture-exam.html'];
  assert.deepEqual(hrefs(menus[2]), problemRoutes);
  assert.deepEqual(hrefs(html.match(/<nav class="problem-links"[^>]*>([\s\S]*?)<\/nav>/)[1]), problemRoutes);
  for (const menu of menus) {
    for (const route of hrefs(menu)) assert.ok(fs.existsSync(path.join(root, route.split(/[?#]/)[0].slice(1))));
  }
});

test('강의 목록과 교재 목록은 공통 화면과 탭을 사용하고 예전 빈칸 주소도 연결한다',()=>{
  const main=read('textbook-study.html'), hub=read('lecture-practice.html');
  for (const file of ['study-home.css','study-home.js','campus.css','campus-effects.css','campus-theme.css']) {
    assert.ok(main.includes('/'+file) && hub.includes('/'+file));
  }
  for (const {id} of courses) {
    assert.ok(hub.includes('aria-controls="panel-'+id+'"'));
    assert.ok(hub.includes('data-src="/chapter-'+id+'.html"'));
    assert.ok(hub.includes('href="#'+id+'"'));
    assert.ok(read('chapter-'+id+'.html').includes('location.replace("/lecture-practice.html#'+id+'")'));
    assert.equal(window.IELectures.note(id),'/lecture-practice.html#'+id);
  }
});
