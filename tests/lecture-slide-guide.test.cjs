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

test('원본 개념과 계산을 보충 설명을 열지 않고도 읽을 수 있다', async () => {
  const {slideGuideHTML} = await import('../lecture-slide-guide.js');
  const formulas = read('equations');
  function openText(id, number) {
    const page = read(id + '/lessons')[number - 1];
    const html = slideGuideHTML({page, equations:formulas[id][number] || [],
      annotate:text=>text, figureHTML:()=>'', imageSrc:'/slide.webp'});
    return html.replace(/<details\b[^>]*>[\s\S]*?<\/details>/g, '').replace(/<[^>]+>/g, ' ');
  }

  assert.match(openText('ie01',10), /내부 회로[\s\S]*블랙박스/);
  assert.match(openText('ie05',20), /돌림힘[\s\S]*0\.30[\s\S]*6 N/);
  assert.doesNotMatch(formulas.ie05[25][0].check, /기억|약어/);
  assert.match(openText('ie07',5), /Assemble-to-Order[\s\S]*Configure-to-Order[\s\S]*Build-to-Order[\s\S]*Engineer-to-Order/);
  assert.match(openText('ie08',9), /생산성[\s\S]*개\/인시/);
  assert.match(openText('ie08',28), /582[\s\S]*118[\s\S]*818÷200/);
  assert.match(openText('ie08',46), /190개[\s\S]*900개²[\s\S]*90개/);
});

test('원본 분류와 수치 표가 화면에 소실되지 않는다', () => {
  const stages = read('ie06/lessons')[22].reading.map(block=>block.anchor);
  assert.deepEqual(stages.map(label=>label.split('단계')[0]), ['1','2','3','4','5','6']);
  const cars = read('ie06/lessons')[24].figure;
  assert.deepEqual(cars.rows.find(([label])=>label.includes('VDS')).slice(1), ['200','177','159']);
  const fms = read('ie07/lessons');
  function numberedItems(n) {
    return fms[n-1].reading.flatMap(block=>block.parts)
      .filter(part=>typeof part==='string' && /^\d+\. /.test(part)).map(line=>parseInt(line,10));
  }
  assert.deepEqual(numberedItems(37), Array.from({length:15}, (_,i)=>i+1));
  assert.deepEqual(numberedItems(38), [1,2,3,4,5,6,1,2,3,4,5,6]);
});
