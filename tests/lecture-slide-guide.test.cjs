const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../assets/lectures');
const read = name => JSON.parse(fs.readFileSync(path.join(root, name + '.json'), 'utf8'));

test('원본의 각 쪽이 해설, 수식, 그림, 실습을 한 번씩 연결한다', async () => {
  const {buildSections} = await import('../lecture-wiki.js');
  const {slideGuideHTML} = await import('../lecture-slide-guide.js');
  const articles = read('articles'), goals = read('objectives'), formulas = read('equations');
  for (const id of Object.keys(articles)) {
    const pages = read(id + '/lessons');
    for (const topic of buildSections(id, articles, goals[id])) {
      const inserts = [];
      for (let n = topic.start; n <= topic.end; n++) {
        const page = pages[n - 1], where = id + ' ' + n;
        assert.ok(page.slideTitle && page.reading.length && page.outline.length, where);
        const parts = page.reading.flatMap(block => {
          assert.ok(block.anchor.trim() && block.parts.length, where);
          if (block.region) {
            const [x,y,w,h] = block.region;
            assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 100 && y + h <= 100, where);
          }
          return block.parts;
        });
        const references = key => parts.filter(p => typeof p === 'object' && key in p).map(p => p[key]);
        const range = length => Array.from({length}, (_,i) => i);
        const sorted = list => list.sort((a,b) => a-b);
        const equations = formulas[id]?.[n] || [];
        assert.deepEqual(sorted(references('equation')),range(equations.length),where);
        assert.deepEqual(sorted(references('figure')),range(Number(Boolean(page.figure))+(page.figures?.length||0)),where);
        assert.deepEqual(sorted([...references('element'),...references('detail')]),range(page.elements.length),where);
        const names = references('insert');
        for (const [key, stored] of [['exam','exam'],['quizRef','quizReference']])
          assert.equal(names.filter(x => x === key).length, Number(Boolean(page[stored])), where);
        inserts.push(...names);
        const html = slideGuideHTML({page, equations, imageSrc:'/slide.webp',
          annotate: text => { assert.ok(typeof text === 'string' && text.trim(),where); return text; },
          figureHTML: figure => {assert.ok(figure?.caption, where); return '<figure></figure>';}});
        assert.ok(html.includes('wiki-annotation'),where);
      }
      for (const [key, field] of [['activity','lab'],['topicFigure','figure'],['photo','photo']]) {
        assert.equal(inserts.filter(name => name === key).length,Number(Boolean(topic[field])),id+' '+topic.slug);
      }
    }
  }
});

test('기저의 원 제약식, 일반형, 잔량 풀이를 원본 순서로 읽는다', async () => {
  const {slideGuideHTML} = await import('../lecture-slide-guide.js');
  const page = read('ie03/lessons')[14];
  const html = slideGuideHTML({page,equations:read('equations').ie03[15],imageSrc:'/15.webp',annotate:s=>s});
  const blocks = html.split('<section class="wiki-annotation">').slice(1);
  assert.match(blocks[0], /왼쪽 상자[\s\S]*<math[\s\S]*새콤/);
  assert.match(blocks[1], /오른쪽 상자[\s\S]*<math[\s\S]*쓰고 남은 키위/);
  assert.match(blocks[2], /여유변수[\s\S]*24개[\s\S]*formula-card/);
  assert.match(blocks.at(-1), /꼭짓점/);
});
