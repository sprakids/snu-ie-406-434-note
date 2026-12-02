(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const key = 'snu-ie-lecture-exam-v1';
  const banks = new Map(), questions = new Map();
  let state, showAll = false;
  const shuffle = array => IEQuiz.shuffle(array);
  function newExam() {
    const history = state ? [...(state.history || []), state.ids].slice(-4) : [];
    return { history, ids: IELectureExam.selectPaper(banks, shuffle, Math.random, history), edition: 3, index: 0, answers: {}, submitted: false };
  }
  const question = id => IELectureExam.questionForEdition(questions.get(id), state.edition);
  const complete = id => typeof state.answers[id] === 'boolean';
  function restore() {
    let saved;
    try { saved=JSON.parse(localStorage.getItem(key)); } catch { /* Start a fresh paper. */ }
    if (!Array.isArray(saved?.ids) || saved.ids.length !== 30 || new Set(saved.ids).size !== 30 ||
      saved.ids.some(id=>!questions.has(id))) return newExam();
    const answers={};
    for (const id of saved.ids) {
      if(typeof saved.answers?.[id]==='boolean') answers[id]=saved.answers[id];
    }
    return {ids:saved.ids, history: Array.isArray(saved.history) ? saved.history.slice(-4).filter(Array.isArray).map(paper => paper.filter(id => questions.has(id)).slice(0,30)) : [],
      edition:[2,3].includes(saved.edition) ? saved.edition : 1, index:Number.isInteger(saved.index) && saved.index>=0 && saved.index<30 ? saved.index : 0,
      answers, submitted:saved.submitted === true && saved.ids.every(id=>id in answers)};
  }
  function save() {
    try { localStorage.setItem(key,JSON.stringify(state)); }
    catch { $('exam-save').textContent='이 브라우저에 답안을 저장할 수 없습니다. 이 화면에서 제출할 수 있습니다.'; }
  }
  function move(i, focus=true) {
    if(i<0 || i>=state.ids.length) return;
    state.index=i; save(); renderPaper();
    if(focus) $('exam-question').focus();
  }
  function selectButton(button, selected) {
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
  function renderPaper() {
    const id=state.ids[state.index], q=question(id);
    $('exam-paper').hidden=false; $('exam-result').hidden=true;
    const count = state.ids.filter(complete).length;
    $('exam-progress').value = count;
    $('exam-count').textContent = count+' / '+state.ids.length;
    $('exam-message').textContent = '';
    $('exam-position').textContent='문제 '+(state.index+1)+' / 30';
    $('exam-stem').hidden = !q.stem;
    $('exam-stem').textContent = q.stem || '';
    $('exam-question').textContent=q.statement; renderLectureFigure($('exam-figure'),q.figure);
    for(const el of document.querySelectorAll('[data-answer]')) selectButton(el, state.answers[id] === (el.dataset.answer === 'true'));
    $('exam-prev').disabled=state.index===0; $('exam-next').disabled=state.index===29;
    [...$('exam-nav').children].forEach((el,i)=>{
      const filled=complete(state.ids[i]); el.classList.toggle('filled',filled);
      el.setAttribute('aria-label',(i+1)+'번 '+(filled?'작성 완료':'미작성'));
      el.setAttribute('aria-current',String(i===state.index));
    });
  }
  function element(type,text) {
    const el=document.createElement(type); el.textContent=text; return el;
  }
  function solution(q,i) {
    const item=document.createElement('details'), id=q.id;
    const right=state.answers[id]===q.answer;
    const summary = document.createElement('summary');
    const number = element('span', (i+1)+'번');
    number.className = 'exam-review-number';
    const title = document.createElement('span');
    const preview = element('span', q.statement);
    preview.className = 'exam-review-preview';
    if (q.fault) {
      const at = q.statement.lastIndexOf(q.fault);
      if (at >= 0) preview.replaceChildren(q.statement.slice(0, at), element('mark', q.fault), q.statement.slice(at + q.fault.length));
    }
    const meta = element('span', right?'정답':'오답');
    meta.className = 'exam-review-meta';
    title.append(preview, meta);
    summary.append(number, title);
    const feedback = document.createElement('div');
    feedback.className = right ? 'feedback' : 'feedback wrong';
    item.append(summary, feedback);
    if (q.stem) feedback.append(element('p', q.stem));
    if(q.figure) {
      const figure=document.createElement('figure'); figure.className='lecture-figure';
      renderLectureFigure(figure,q.figure); feedback.append(figure);
    }
    const verdict = element('h3','내 답 '+(state.answers[id]?'O':'X')+' / 정답 '+(q.answer?'O':'X'));
    feedback.prepend(verdict);
    for (const [heading, text] of [['관련 개념', state.edition === 3 && q.topic], ['핵심 개념', q.conceptExplanation], ['판정 근거', q.explanation],
      ['올바른 진술', !q.answer && q.correctedStatement]]) {
      if (!text) continue;
      const label = element('p', heading);
      label.className = 'feedback-label';
      feedback.append(label, element('p',text));
    }
    if (q.solutionFigure) {
      const table = document.createElement('figure');
      table.className = 'lecture-figure';
      renderLectureFigure(table, q.solutionFigure);
      feedback.append(table);
    }
    const links=document.createElement('div'); links.className='source-links';
    for(const p of new Set(q.page.match(/\d+/g))) {
      const a=element('a',q.chapter.toUpperCase()+' 슬라이드 '+(q.printedPages?.[p] || p)+(q.printedPages?.[p] ? ' / PDF '+p+'쪽' : '')+' ↗');
      a.href=IELectures.source(q.chapter,p); a.target='_blank'; a.rel='noopener'; links.append(a);
    }
    feedback.append(links); return item;
  }
  function renderResult() {
    $('exam-paper').hidden=true; $('exam-result').hidden=false;
    $('exam-message').textContent='';
    const wrong=new Set(state.ids.filter(id=>state.answers[id]!==question(id).answer));
    $('exam-score').textContent='30문제 중 '+(30-wrong.size)+'문제 정답';
    $('exam-summary').textContent='오답 '+wrong.size+'문제';
    const items=state.ids.flatMap((id,i)=>showAll||wrong.has(id) ? [solution(question(id),i)] : []);
    $('exam-solutions').replaceChildren(...(items.length?items:[element('p','30문제를 모두 맞혔습니다.')]));
    selectButton($('exam-flagged'), !showAll); selectButton($('exam-all'), showAll);
  }
  for(const btn of document.querySelectorAll('[data-answer]')) btn.onclick=()=>{
    if(!state || state.submitted) return;
    const id=state.ids[state.index];
    state.answers[id]=btn.dataset.answer==='true';
    save(); renderPaper();
  };
  $('exam-prev').onclick=()=>move(state.index-1); $('exam-next').onclick=()=>move(state.index+1);
  $('exam-submit').onclick=()=>{
    const missing=state.ids.findIndex(id=>!complete(id));
    if(missing>=0) { move(missing); $('exam-message').textContent=(missing+1)+'번 문제의 O 또는 X를 선택해 주세요.'; return; }
    state.submitted=true; showAll=false; save(); renderResult(); $('exam-score').focus();
  };
  $('exam-all').onclick=()=>{showAll=true;renderResult();};
  $('exam-flagged').onclick=()=>{showAll=false;renderResult();};
  $('exam-restart').onclick=()=>{state=newExam();showAll=false;$('exam-sheet').open=false;move(0);};
  $('exam-reload').onclick=()=>location.reload();
  (async()=>{
    try {
      await Promise.all(IELectures.courses.map(async course=>{
        const response=await fetch('/advanced-data-'+course.id+'.json');
        if(!response.ok) throw Error('Cannot load '+course.id);
        const bank=await response.json();
        if(bank.chapter!==course.id || bank.questions.length<4) throw Error('Incomplete bank');
        banks.set(course.id,bank.questions); bank.questions.forEach(q=>questions.set(q.id,q));
      }));
      for(let i=0;i<30;i++) {
        const btn=element('button',String(i+1));btn.type='button';btn.onclick=()=>{ $('exam-sheet').open=false; move(i); };$('exam-nav').append(btn);
      }
      state=restore(); save(); if(state.submitted) renderResult(); else renderPaper();
    } catch(error) { $('exam-message').textContent='모의고사를 열 수 없습니다. 다시 불러와 주세요.'; $('exam-reload').hidden=false; console.error(error); }
  })();
})();
