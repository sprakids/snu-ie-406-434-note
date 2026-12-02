const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const reference = read('chapter-8-9.html');
const shellIds = html => [...html.split('<script id="content-data"')[0].matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);

function noteRuntime(html) {
  const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)];
  const data = Object.fromEntries(scripts.filter(m => /id="/.test(m[1])).map(m => [m[1].match(/id="([^"]+)"/)[1], m[2]]));
  const context = {document: {getElementById: id => ({textContent:data[id]})}};
  const code = scripts.at(-1)[2].split('function loadSettings')[0];
  vm.runInNewContext(code + '\nglobalThis.note={isCorrect,allBlanks,blankById,combineEarlierRuns,cleanState,DATA,STORE,view};})();',context);
  return context.note;
}

for (const [chapter, first, last, opposite] of [[5, 133, 161, ['MTS', 'ATO']], [6, 165, 189, ['무형성', '소멸성']]]) {
  test(chapter + '장 빈칸의 모든 등록 답과 반대 개념을 실제 채점기로 확인', () => {
    const html = read('chapter-' + chapter + '.html');
    const {isCorrect, blankById} = noteRuntime(html);
    const original = JSON.parse(read('authoring/cloze-5-6.json')).filter(s => Number(s.id[0]) === chapter);
    const sections = JSON.parse(html.match(/<script id="content-data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(sections.map(s => s.id), original.map(s => s.id));
    for (const [si, s] of sections.entries()) {
      const before = original[si];
      assert.deepEqual([s.aliases,s.prompt,s.page], [before.ans,before.prompt,before.pg]);
      assert.equal(s.children.length, before.groups.length);
      for (const [gi,g] of s.children.entries()) {
        const src = before.groups[gi], item = g.children[0];
        assert.deepEqual([g.aliases,g.prompt,item.page], [src.ans,src.prompt,src.pg]);
        assert.equal(item.lines.length+1, src.lines.length);
        for (const [ri,row] of [item.head,...item.lines].entries()) {
          const blanks = src.lines[ri].filter(t => typeof t !== 'string');
          assert.deepEqual(item.levels[ri], blanks.map(t => t.lv));
          const markup = [...row.matchAll(/\[\[(.*?)\]\]/g)];
          assert.equal(markup.length, blanks.length);
          assert.equal(row.replace(/\[\[(.*?)\]\]/g, (_,words) => words.split('|')[0]),
            src.lines[ri].map(t => typeof t === 'string' ? t : t.ans[0]).join(''));
          for (const [i,b] of blanks.entries()) {
            const aliases = markup[i][1].split('|');
            const slot = blankById.get(item.id+'-'+ri+'-'+i);
            assert.deepEqual(Array.from(slot.answers), aliases);
            assert.equal(slot.kind, b.lv===1?'core':b.lv===4?'explain':'detail');
            for (const a of b.ans) assert.ok(isCorrect(slot,a), a);
            assert.ok(isCorrect(slot,b.ans[0]+'입니다.'));
          }
        }
      }
    }
    assert.equal(isCorrect({kind:'core',answers:[opposite[0]]},opposite[1]), false);
  });
  test(chapter + '장 공통 노트 화면과 이전 답안 복원', () => {
    const html = read('chapter-' + chapter + '.html');
    assert.deepEqual(shellIds(html), shellIds(reference));
    assert.equal(html.match(/<style>([\s\S]*?)<\/style>/)[1], reference.match(/<style>([\s\S]*?)<\/style>/)[1]);
    assert.ok(!html.includes('chapter-cloze.') && !html.includes('chapter=8-9'));
    const note = noteRuntime(html);
    assert.equal(note.STORE,'ie'+chapter+'-cloze-v3');
    assert.equal(note.view,chapter+'.1');
    const s = note.DATA[0], group = s.children[0], item = group.children[0], id = item.id+'-0-0';
    const values = {section:s.aliases.at(-1), [item.id+'-title']:group.aliases.at(-1), [id]:note.blankById.get(id).answers[0]};
    const legacy = {level:2,runs:{[s.id+':5']:{values,checked:{section:true,[id]:true}},
      [s.id+':2']:{values:{[id]:'오답'},checked:{[id]:true}}}};
    const migrated = note.cleanState(note.combineEarlierRuns(legacy));
    assert.equal(migrated.checked[s.heading.id],'correct');
    assert.equal(migrated.values[group.heading.id],group.aliases.at(-1));
    assert.equal(migrated.checked[id],'wrong');
    assert.equal(migrated.values[id],'오답');
    assert.equal(new Set(note.allBlanks.map(b=>b.id)).size,note.allBlanks.length);
  });
  test(chapter + '장 교재 범위 및 마지막 연습문제 페이지 연결', () => {
    const context = {window: {}};
    vm.runInNewContext(read('study-chapters.js'), context);
    const registry = context.window.IEChapters;
    assert.equal(registry.bankId(String(chapter), 7), chapter);
    assert.equal(registry.first(chapter), first);
    assert.deepEqual(Array.from(registry.pages(chapter)), Array.from({length: last-first+1}, (_, i) => first+i));
    for (const page of registry.pages(chapter)) {
      assert.ok(fs.statSync(path.join(root, 'assets/pages/' + chapter + '-' + page + '.webp')).size > 1000);
    }
    assert.ok(fs.statSync(path.join(root, 'assets/textbook-chapter-' + chapter + '.pdf')).size > 1000);
  });
}
