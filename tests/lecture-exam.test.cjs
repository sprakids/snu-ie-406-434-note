const test = require('node:test');
const assert = require('node:assert/strict');
const { selectPaper, questionForEdition } = require('../lecture-exam-selection.js');
const { shuffle } = require('../quiz-core.js');

const banks = new Map(Array.from({length: 8}, (_, i) => {
  const bank = require('../advanced-data-ie0' + (i + 1) + '.json');
  return [bank.chapter, bank.questions];
}));
const questions = new Map([...banks.values()].flat().map(q => [q.id, q]));
const at = (course, n) => questionForEdition(banks.get('ie0' + course)[n - 1], 2);

test('621문항의 정답, 원문 복습, 오답 표시, 자료와 실물 쪽수', () => {
  assert.equal(questions.size, 621);
  const all = [...questions.values()];
  assert.deepEqual(['basic','standard','advanced','challenge'].map(d => all.filter(q => q.difficulty === d).length), [62,217,249,93]);
  assert.equal(all.filter(q => questionForEdition(q, 2).answer).length, 416);
  assert.equal(all.filter(q => q.previous).length, 295);
  assert.equal(all.filter(q => questionForEdition(q, 1).answer).length, 313);
  for (const q of all) {
    assert.ok(q.conceptId && q.conceptExplanation && q.explanation && q.correctedStatement);
    assert.equal(q.answer, q.correctedStatement === q.statement);
    if (!q.answer) assert.ok(q.fault && q.statement.includes(q.fault));
    assert.equal(Boolean(q.stimulusId && q.stem), Boolean(q.figure));
    if (q.previous) assert.equal(questionForEdition(q, 1).statement, q.previous.statement);
  }
  const figs = all.filter(q => q.figure);
  assert.equal(figs.length, 49);
  assert.deepEqual([...new Set(figs.map(q => q.stimulusId))].map(id => figs.filter(q => q.stimulusId === id).length), [6,1,6,6,6,6,6,6,6]);
  assert.equal(at(8, 34).printedPages['28'], 20);
});

test('1,000개 시험지에서 강의별 할당, 정답 수, 사고 유형 및 중복 제한', () => {
  let seed = 43043;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  const distinct = new Set(), history = [];
  let repeats = 0;
  for (let i = 0; i < 1000; i++) {
    const ids = selectPaper(banks, values => shuffle(values, random), random, history);
    repeats += ids.filter(id => history.at(-1)?.includes(id)).length;
    history.push(ids);
    if (history.length > 4) history.shift();
    const items = ids.map(id => questions.get(id));
    const figures = items.filter(q => q.stimulusId);
    assert.equal(new Set(ids).size, 30);
    assert.equal(new Set(items.map(q => q.conceptId)).size, 30);
    assert.equal(new Set(figures.map(q => q.stimulusId)).size, figures.length);
    assert.deepEqual([...banks.keys()].map(key => items.filter(q => q.chapter === key).length).sort(), [3,3,4,4,4,4,4,4]);
    assert.deepEqual(['basic','standard','advanced','challenge'].map(d => items.filter(q => q.difficulty === d).length), [3,10,12,5]);
    const skills = new Set(items.map(q => q.skill));
    assert.equal(skills.size, 6);
    assert.ok([...skills].every(key => items.filter(q => q.skill === key).length >= 3));
    distinct.add(items.filter(q => q.answer).length);
  }
  assert.ok(repeats < 300, "Fewer than 0.3 repeats per successive paper on average");
  assert.deepEqual([...distinct].sort(), [13,14,15,16,17]);
});

test('수치 판단을 문항의 정답표와 독립된 식으로 검산', () => {
  const opt = (under, over) => {
    const demands = [[10,0.2], [20,0.5], [30,0.3]];
    const cost = q => demands.reduce((sum,[d,p]) => sum+p*(under*Math.max(d-q,0)+over*Math.max(q-d,0)),0);
    return Array.from({length:31}, (_,i) => i).sort((a,b) => cost(a)-cost(b))[0];
  };
  const pv = (sum, years, rate) => sum / (1+rate)**years;
  const put = (strike, spot) => Math.max(strike-spot,0);
  const call = (strike, spot) => Math.max(spot-strike,0);
  const stdev = variance => Math.sqrt(variance);
  const close = (a,b) => Math.abs(a-b) < 0.006;
  // Each row gives the question number, its numerical assertion and a separately calculated value.
  const checks = {
    1:[[22,50,80/2]],
    2:[[39,10,(110-100)/100*100],[40,1.5,30/20],[61,6,0.25*12+0.75*4]],
    3:[[37,40,4*5+2*5],[38,4,(4500-500*5)/400],[39,100,500-400],[42,110,110*1],
       [50,2,(22-20)*5],[51,5,(20-19)*5],[54,1,5-6],[55,15,(23-20)*5],[78,4,stdev(16)],[84,0.25,(1/100)/(1/25)]],
    4:[[8,220.5,200*(1+2*0.05)],[9,10,200*1.05*0.05],[10,100,pv(110,1,0.1)],[11,100,pv(121,2,0.1)],
       [12,100,pv(110,1,0.1)],[22,55,pv(55,1,0.1)],[23,50,pv(60.5,2,0.1)],[24,115.5,pv(55,1,0.1)+pv(60.5,2,0.1)],
       [25,0,-100+pv(55,1,0.1)+pv(60.5,2,0.1)],[26,60.5,55*1.1],[27,15,pv(115,1,0.1)-100],
       [31,20,pv(120,1,0.2)-100],[33,20,(120-100)/100*100],[34,0,100*((120/100)-Math.sqrt(120/100))],
       [35,50,(3000-2000)/2000*100],[37,0.5,(1+1)/2**2],[44,0,call(75,60)],[45,0,put(75,60)],
       [47,18,call(75,100)-7],[48,-25,call(75,50)],[50,1,4+3]],
    5:[[71,25,50/200*100],[74,25,15/100*100],[75,85,(60+25)/100*100],[76,90,8*60*15/100],
       [77,66.7,Math.round(1000*(60+20)/(100+20))/10],[78,40,25-15]],
    6:[[25,700,1000-300],[27,4,125/500],[34,40,70-30],[35,5,Math.max(5,20,40,20,5)],
       [36,1,Number(95-90<90-70)],[37,95,95-70],[38,10-5,95-90],[39,1,Number(95<70)],[56,5,2*3]],
    7:[[63,4,7-4],[64,9,7+2],[65,3,(7+2+3)/3],[66,9,2*7-(2+3)],[67,7+2+3,3+7+2],[68,6,2*7-2*4]],
    8:[[9,12,Math.min(8,12)],[11,10,80/8],[12,8,64/8],[14,8,3600/800],[15,6,Math.min(3600/600,3600/700)],
       [17,1,20/20],[18,20,12+4*2],[19,5,(10+5*3)/5],[22,0.6,3/5],[23,15,60/4],[25,0.4,2/5],[27,10,7+3],
       [29,10,2*5],[30,2,6/12],[34,1.09,3*(0.6/0.4)*(0.2**2+(2/3)**2)/2],[49,0.8,8/10],[50,0.92,92/100],
       [52,400,1000-600],[53,500,600-100],[54,0.25,3000/(3000+1000)],[57,0.5,0.7-0.2],[58,0.7,1-0.7],
       [59,20,opt(6000,4000)],[60,20,opt(8000,2000)],[61,0.3,1-0.7],[62,10,opt(1000,9000)],[64,10,3*10],
       [65,8,30-22],[66,5,5-7],[67,25,(8-2)/8*100],[69,3,5-2],[72,175,(3.5-2)/2*100]]
  };
  for (const [course, rows] of Object.entries(checks)) {
    for (const [number, claim, result] of rows)
      assert.equal(at(course,number).answer,close(claim,result),course+' #'+number);
  }
  assert.equal(at(2,46).answer, 1.2 < 1 && 15 < 10);
  assert.equal(at(3,47).answer, Math.round(2.6) <= 2.6);
  assert.equal(at(3,52).answer, 24 > 20+3);
  assert.equal(at(3,53).answer, 20-2 === 18 && 20+3 === 23);
  assert.equal(at(4,38).answer, Math.sqrt((1+1+2)/4)<1);
  const dsm = at(6,83).figure.rows.map(row => row.slice(1).map(Number));
  assert.deepEqual(dsm, [[0,0,0],[1,0,1],[0,1,0]]);
});

test('개정 사례의 판정 조건을 수치와 자료에서 재계산한다', () => {
  const q = (c,n) => banks.get('ie0'+c)[n-1];
  const close = (a,b) => Math.abs(a-b)<1e-8;
  const prison = q(2,62);
  const cells = prison.figure.rows.map(row => row.slice(1).map(cell => cell.split('/').map(Number)));
  const silenceBest = [0,1].every(j => cells[1][j][0] <= cells[0][j][0]);
  assert.deepEqual(cells, [[[10,10],[2,15]],[[15,2],[5,5]]]);
  assert.equal(prison.answer, silenceBest);
  const juice = q(3,39);
  assert.match(juice.stem,/500x\+400y.*4x\+2y≤30.*2x\+6y≤40/);
  const profit = (x,y) => 500*x+400*y;
  const feasible = (x,y) => 4*x+2*y<=30 && 2*x+6*y<=40 && Math.min(x,y)>=0;
  assert.equal(juice.answer, feasible(6,4) && profit(6,4)>profit(5,5));
  const pv = (future,rate) => future/(1+rate);
  assert.equal(q(4,27).answer, pv(115,.10)-100 > pv(228,.10)-200);
  const dice = Array.from({length:36}, (_,i) => 1000*((i%6+1)+(Math.floor(i/6)+1))/2);
  assert.equal(q(4,39).answer, dice.filter(value=>value<3000).length===1);
  assert.equal(q(5,78).answer, close(15/(25+15),15/100));
  assert.equal(q(6,25).answer, close((.02+.3*.3)*(1000-300),77));
  const durations = Object.fromEntries(q(7,64).figure.rows.map(([name,d])=>[name,Number(d)]));
  function waits(sequence) {
    let free=0;
    return [...sequence].map((model,i) => {
      const start=Math.max(free,4*i);
      free=start+durations[model];
      return start-4*i;
    });
  }
  assert.deepEqual(waits('ABC'),[0,3,1]);
  assert.deepEqual(waits('CBA'),[0,0,0]);
  assert.equal(q(7,64).answer, Math.max(...waits('ABC'))!==Math.max(...waits('CBA')));
  const variability = sd => .5**2+(sd/4)**2;
  assert.match(q(8,25).stem,/CVa=0.5/);
  assert.equal(q(8,25).answer, close(variability(2)/variability(1),2));
  assert.ok(close(variability(2)/variability(1),1.6));
  const stock = q(8,61);
  let prev=0;
  const demand=stock.figure.rows.map(([d,f])=>{ const mass=Number(f)-prev; prev=Number(f); return [Number(d),mass]; });
  const loss = qty => demand.reduce((sum,[d,p])=>sum+p*(700*Math.max(0,d-qty)+300*Math.max(0,qty-d)),0);
  const losses = Array.from({length:42},(_,i)=>loss(i));
  const best = Math.min(...losses);
  const optimal = losses.flatMap((cost,i)=>close(cost,best)?[i]:[]);
  assert.deepEqual(optimal, Array.from({length:11},(_,i)=>20+i));
  assert.ok(close(best,2700));
  assert.equal(stock.answer, optimal.includes(20) && optimal.includes(30));
});

test('강의별 개정 발문 280개를 재판정한 정오표와 대조한다', () => {
  // Each list identifies the true statements among the revised items in lecture order.
  const key = [
    [1,5,7,11,19,22,32,36,37,39,40,42,52,53,54,56,58,77,81,82,83,88],
    [3,8,9,11,14,16,17,23,25,27,31,32,33,37,40,42,47,51,56,58,64,68,69],
    [4,9,12,20,24,28,29,37,50,56,61,68,73,74,77,78,85,88],
    [3,5,8,10,12,20,21,23,24,29,36,38,41,42,43,44,45,46,52],
    [1,8,14,17,21,29,33,34,35,41,44,56,62,70,73],
    [1,6,7,19,20,23,25,32,34,40,42,45,47,53,56,73,74,80,87],
    [1,7,12,16,19,21,25,26,32,35,37,46,47,55,59,63,64],
    [11,13,17,18,21,29,35,43,44,49,52,61,63,67,68,71,74]
  ];
  let count = 0;
  for (const [i, correctNumbers] of key.entries()) {
    const revised = banks.get('ie0'+(i+1)).filter(q => q.previousV2?.statement);
    count += revised.length;
    assert.deepEqual(revised.filter(q => q.answer).map(q => q.itemOrder+1), correctNumbers);
  }
  assert.equal(count, 280);
});
