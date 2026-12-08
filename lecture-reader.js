import {slideGuideHTML} from './lecture-slide-guide.js';
import {auditObjectives} from './lecture-objectives.js';
import {mountLab,labPages} from './lecture-labs.js';
import {courses,buildSections,findSection,topicURL,pdfURL,bookURL,escapeHTML as e} from './lecture-wiki.js';

const root=document.querySelector('#lecture-content');
const query=new URLSearchParams(location.search);
const storageKey='snu-ie-lecture-study-v1';
const dataPath='/assets/lectures/';
async function read(name) {
  const response=await fetch(dataPath+name+'.json');
  if(!response.ok)throw Error('자료를 불러오지 못했습니다.');
  return response.json();
}
function records() {
  try {const value=JSON.parse(localStorage.getItem(storageKey));return value && typeof value==='object' && !Array.isArray(value)?value:{};}catch{return {};}
}
function save(id,mutate) {
  try {const all=records(), current=all[id]||{};mutate(current);all[id]=current;localStorage.setItem(storageKey,JSON.stringify(all));return true;}catch{return false;}
}
function linksForTopics(id,section,all,items) {
  const same=section.start<=9 && query.get('part')==='1';
  return items.map(key=>{
    const [other,slug]=key.split('/'),topic=all[other].topics.find(t=>t.slug===slug);
    const inPart=same&&other===id&&all[id].topics.slice(0,3).some(t=>t.slug===slug);
    return `<a href="${topicURL(other,slug,inPart)}">${e(topic.title)}</a>`;
  }).join('');
}
const glossary={
  "가능영역": "ie03/feasible",
  "여유변수": "ie03/feasible",
  "선형계획": "ie03/linear-model",
  "동적계획": "ie03/inventory",
  "민감도": "ie03/sensitivity",
  "그림자가격": "ie03/sensitivity",
  "되먹임": "ie01/feedback",
  "피드백": "ie01/feedback",
  "수리적 의사결정": "ie01/operations",
  "작업측정": "ie05/standard-time",
  "표준시간": "ie05/standard-time",
  "시뮬레이션": "ie03/simulation",
  "확률변수": "ie03/probability",
  "표준오차": "ie03/inference",
  "신뢰구간": "ie03/interval",
  "의사결정나무": "ie02/decision-tree",
  "게임이론": "ie02/game",
  "SWOT": "ie02/swot",
  "매몰비용": "ie04/opportunity",
  "기회비용": "ie04/opportunity",
  "복리": "ie04/interest",
  "현재가치": "ie04/discount",
  "순현가": "ie04/npv",
  "내부수익률": "ie04/returns",
  "의존관계": "ie06/architecture",
  "DSM": "ie06/architecture",
  "카노 모형": "ie06/needs",
  "상호의존": "ie06/schedule",
  "인간공학": "ie05/ergonomics",
  "사용자 경험": "ie05/interface",
  "모듈화": "ie06/platform",
  "기능 분해": "ie06/function",
  "공정별 배치": "ie07/layout",
  "주문 분기점": "ie07/order",
  "유연 생산시스템": "ie07/fms",
  "라인 균형": "ie07/line-balance",
  "채찍효과": "ie08/bullwhip", "리틀의 법칙": "ie08/queue", "신문판매원": "ie08/newsvendor",
  "수요충족률": "ie08/stock", "병목": "ie08/capacity", "수익경영": "ie08/revenue"
};
const terms=new RegExp(Object.keys(glossary).sort((a,b)=>b.length-a.length).join('|'),'g');
function conceptLinks(text,id,cur,part,sections,linked) {
  let out='',last=0;
  for(const match of text.matchAll(terms)) {
    const key=glossary[match[0]], [course,slug]=key.split('/');
    if((course===id && slug===cur.slug)||linked.has(key))continue;
    linked.add(key);
    out+=e(text.slice(last,match.index))+'<a class="wiki-inline" href="'+topicURL(course,slug,part&&course===id&&sections.some(s=>s.slug===slug))+'">'+e(match[0])+'</a>';
    last=match.index+match[0].length;
  }
  return out+e(text.slice(last));
}


function figureHTML(figure) {
  if(!figure)return '';
  const {title,rows,caption,kind,columns}=figure;
  const headers=columns?`<thead><tr>${columns.map(c=>'<th scope="col">'+e(c)+'</th>').join('')}</tr></thead>`:'';
  const diagram=kind==='compare'
    ?`<div class="wiki-table-wrap"><table>${headers}<tbody>${rows.map(([heading,...cells])=>`<tr><th scope="row">${e(heading)}</th>${cells.map(c=>'<td>'+e(c)+'</td>').join('')}</tr>`).join('')}</tbody></table></div>`
    :`<ol class="concept-flow">${rows.map(([name,desc])=>`<li><strong>${e(name)}</strong><span>${e(desc)}</span></li>`).join('')}</ol>`;
  return `<figure class="concept-figure"><h5>${e(title)}</h5>${diagram}<figcaption>${e(caption)}</figcaption></figure>`;
}
function setupHeader(id) {
  const nav=document.getElementById('wiki-courses');
  if(!id) nav.firstElementChild.setAttribute('aria-current','page');
  for(const course of window.IELectures.courses) {
    const link=document.createElement('a');
    link.className='button-link wiki-tab';
    link.textContent=course.id.toUpperCase();
    link.href='/lectures.html?lecture='+course.id;
    link.setAttribute('aria-label',window.IELectures.label(course));
    if(course.id===id) link.setAttribute('aria-current','page');
    nav.append(link);
  }
  const active=nav.querySelector('[aria-current="page"]');
  if(active) {
    const strip=nav.parentElement;
    // Reveal the current course after a deep link or rotation without moving the lesson.
    const revealActive=()=>{
      if(strip.scrollWidth<=strip.clientWidth) return;
      const tab=active.getBoundingClientRect(), view=strip.getBoundingClientRect();
      if(tab.left<view.left) strip.scrollLeft+=tab.left-view.left;
      else if(tab.right>view.right) strip.scrollLeft+=tab.right-view.right;
    };
    const observer=new ResizeObserver(revealActive);
    observer.observe(strip);
    observer.observe(nav);
  }
  if(id){
    document.getElementById('wiki-practice-link').href=window.IELectures.note(id);
    document.getElementById('wiki-quiz-link').href='/quiz.html?chapter='+id;
    document.getElementById('wiki-multi-link').href='/multi.html?chapter='+id;
  }
}
function catalog(articles,objectives) {
  const recordsByCourse=records(), entries=[];
  const cards=Object.entries(courses).map(([id,name])=>{
    const sections=buildSections(id,articles,objectives[id]);
    const cur=findSection(sections,null,recordsByCourse[id]?.last||1);
    sections.forEach(s=>entries.push({id,name,...s}));
    const groups=articles[id].groups.map((group,i)=>{
      const first=sections.find(section=>section.group===i);
      return `<li><a href="${topicURL(id,first.slug)}">${e(group)}</a></li>`;
    }).join('');
    return `<article class="chapter-card course-card">
      <p class="chapter-number">${id.toUpperCase()}</p>
      <h2 class="course-name"><a href="${topicURL(id,sections[0].slug)}">${e(window.IELectures.get(id).title)}</a></h2>
      <ul class="chapter-description catalog-groups" aria-label="강의 단원">${groups}</ul>
      <p class="chapter-meta">주제 ${sections.length}개 / PDF ${sections.at(-1).end}쪽</p>
      <div class="card-actions"><a class="primary" href="${topicURL(id,cur.slug)}">${recordsByCourse[id]?.last?'이어 읽기':'수업 읽기'} →</a>
        ${id==='ie03'?`<a class="secondary" href="${topicURL(id,sections[0].slug,true)}">Part1</a>`:''}
        <a class="secondary" href="${pdfURL(id,articles[id].pdf,1)}" target="_blank" rel="noopener">강의 PDF ↗</a>
      </div></article>`;
  });
  root.innerHTML=`<header class="intro"><h1 class="wiki-title">혼자서 공부하기</h1>
    <p>강의를 고르거나 개념을 검색하세요. 슬라이드마다 해설을 읽고, 예제를 풀며 내 메모를 남길 수 있습니다.</p></header>
    <div class="card-actions catalog-practice"><a class="secondary" href="/lecture-practice.html">강의별 문제</a></div>
    <form class="shortcuts wiki-search" role="search"><label for="concept-query">개념 찾기</label>
    <input type="search" id="concept-query" placeholder="현재가치, 재고, SWOT" autocomplete="off"></form>
    <div id="hits" aria-live="polite"></div><div class="chapters course-grid">${cards.join('')}</div>`;
  const search=document.querySelector('#concept-query'),hits=document.querySelector('#hits'),grid=document.querySelector('.course-grid');
  const normalize=s=>s.normalize('NFKC').toLocaleLowerCase().replace(/\s/g,'');
  function searchTopics(){
    const key=normalize(search.value);grid.hidden=!!key;
    if(!key){hits.replaceChildren();return;}
    const matches=entries.filter(s=>normalize([s.title,s.name,s.topic,s.lead,s.term,s.slug,...s.concepts.map(([,term])=>term),...(s.vocabulary||[]).flatMap(([,words])=>words)].join(' ')).includes(key));
    hits.innerHTML=matches.length?`<ul class="search-results">${matches.map(s=>`<li><a href="${topicURL(s.id,s.slug)}">${e(s.title)}</a><small>${e(s.name)}</small></li>`).join('')}</ul>`:'<p>일치하는 개념이 없습니다.</p>';
  }
  search.addEventListener('input',searchTopics);
  search.form.onsubmit=event=>{event.preventDefault();hits.querySelector('a')?.focus();};
}
function assessment(goals,sections,route) {
  return `<section class="goal-audit" id="coverage"><h2>수업 마무리 문제</h2>${goals.map((g,index)=>`<article class="goal-check"><h3>${index+1}. ${e(g.prompt)}</h3><details><summary>풀이 보기</summary><p>${e(g.answer)}</p><div class="wiki-links">${sections.filter(s=>s.group===index).map(s=>`<a href="${route(s)}">${e(s.title)}</a>`).join('')}</div></details></article>`).join('')}</section>`;
}
async function article(id,articles,objectives) {
  const [lessons,book,equations]=await Promise.all([read(id+'/lessons'),read('textbook'),read('equations')]);
  const part=id==='ie03' && query.get('part')==='1',goals=objectives[part?'ie03part1':id],data=articles[id];
  const sections=buildSections(id,articles,goals,part), max=sections.at(-1).end;
  const page=Math.max(1,Math.min(max,Math.trunc(Number(query.get('page')))||1));
  const cur=findSection(sections,query.get('topic'),page), idx=sections.indexOf(cur),legacy=!query.has('topic')&&query.has('page');
  const record=records()[id]||{}, resume=Number(record.last);
  const activePage=legacy?page:resume>=cur.start&&resume<=cur.end?resume:cur.start;
  save(id,r=>{r.last=activePage;});
  const route=s=>topicURL(id,s.slug,part);
  const pdf=n=>pdfURL(id,data.pdf,n,part);
  document.getElementById('wiki-source-link').href=window.IELectures.source(part?'ie03-part1':id,activePage);
  const title=window.IELectures.get(id).title+(part?' (Part1)':'');
  document.title=cur.title+' | '+title+' | 산업공학의 이해 학습';
  const toBook=n=>`<a class="source-link" href="${bookURL(n)}" target="_blank" rel="noopener">교재 ${n}쪽 ↗</a>`;
  const pageLabel=n=>lessons[n-1].printed ? `슬라이드 ${lessons[n-1].printed} / PDF ${n}쪽` : `PPT ${n}쪽`;
  const slideWidth=part||id==='ie08'?672:1680;
  const imagePath=n=>dataPath+id+(part?'/part1/':'/')+String(n).padStart(2,'0')+'.webp';
  const toPPT=n=>`<a class="source-link" href="${pdf(n)}" target="_blank" rel="noopener">${pageLabel(n)} ↗</a>`;
  const toc=goals.map((goal,i)=>`<li><b>${e(sections.find(s=>s.group===i).groupTitle)}</b><ul>${sections.filter(s=>s.group===i).map(s=>`<li><a href="${route(s)}"${s===cur?' aria-current="page"':''}>${e(s.title)}</a></li>`).join('')}</ul></li>`).join('');
  const sourceNav='<a class="rail-source" href="'+pdf(cur.start)+'" target="_blank" rel="noopener">강의 PDF ↗</a>';
  const goalsHtml=`<details class="wiki-goals" id="objectives"><summary>강의 학습 목표</summary><ol>${goals.map((g,i)=>'<li>'+e(g.name)+'<ul>'+sections.filter(s=>s.group===i).map(s=>'<li><a href="'+route(s)+'">'+e(s.title)+'</a></li>').join('')+'</ul></li>').join('')}</ol></details>`;
  const related=linksForTopics(id,cur,articles,cur.related);
  let lab=cur.lab;
  if(legacy&&location.hash==='#experiment'&&!lab){
    if(id==='ie03'&&page>=2&&page<=7)lab='commute';
    else if(labPages[id]?.[2].includes(page))lab=labPages[id][0];
  }
  const activity=lab?'<section class="lesson-lab" id="experiment" aria-label="개념 시각화"></section>':'';
  const ids=Array.from({length:cur.end-cur.start+1},(_,i)=>i+cur.start);
  const sourceBooks=new Set();
  const linked=new Set();
  const annotate=text=>conceptLinks(text,id,cur,part,sections,linked);
  const pageURL=n=>'/lectures.html?lecture='+id+'&amp;page='+n+(part?'&amp;part=1':'');
  const paragraphs=ids.map(n=>{
    const v=lessons[n-1];if(v.book)sourceBooks.add(v.book);
    const photo=cur.photo?.page===n ? cur.photo : null;
    const picture=photo ? `<figure class="lecture-photo"><img src="${dataPath+id+'/'+e(photo.file)}" alt="${e(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy" decoding="async"><figcaption>${e(photo.caption)}</figcaption></figure>` : '';
    const formulas=equations[id]?.[n]||[];
    const practice=v.practice ? `<div class="wiki-practice"><h4>연습 문제</h4><p>${e(v.practice.prompt)}</p>
      <details><summary>풀이 보기</summary><ol>${v.practice.steps.map(step=>`<li>${e(step)}</li>`).join('')}</ol></details></div>` : '';
    const outline=v.outline?.length?`<details class="wiki-outline" open><summary>이 쪽의 핵심</summary><ul>${v.outline.map(s=>'<li>'+e(s)+'</li>').join('')}</ul></details>`:'';
    const exam=v.exam?`<aside class="wiki-exam"><h4>2020학년도 2학기 기말고사 문제 ${e(v.exam.item)}</h4><p>${e(v.exam.focus)}</p></aside>`:'';
    const quizRef=v.quizReference?`<aside class="wiki-exam"><h4>수업 퀴즈 기록 ${e(v.quizReference.item)}</h4><p>${e(v.quizReference.focus)}</p></aside>`:'';
    const slide=`<details class="wiki-original" open><summary>원본 슬라이드</summary><a class="wiki-slide-link" href="${imagePath(n)}" target="_blank" rel="noopener" aria-label="${pageLabel(n)} 원본 이미지 확대"><img src="${imagePath(n)}" alt="${e(v.slideTitle)}, ${pageLabel(n)}" width="${slideWidth}" height="${slideWidth*3/4}" loading="lazy" decoding="async"></a>${toPPT(n)}</details>`;
    const inserts={topicFigure:figureHTML(cur.figure),photo:picture,activity,exam,quizRef};
    const guide=slideGuideHTML({page:v,equations:formulas,annotate,imageSrc:imagePath(n),figureHTML,inserts});
    const legacyLab=lab&&!cur.lab&&n===cur.start?activity:'';
    const question=v.question?`<details class="wiki-exercise"><summary>${e(v.question)}</summary><p>${e(v.answer)}</p></details>`:'';
    const pageNav=`<nav class="wiki-page-nav" aria-label="${pageLabel(n)} 앞뒤로 이동">
      ${n>1?'<a rel="prev" href="'+pageURL(n-1)+'">← 이전 쪽</a>':''}
      ${n<max?'<a rel="next" href="'+pageURL(n+1)+'">다음 쪽 →</a>':''}</nav>`;
    return `<section class="sheet wiki-pass" id="reading-${n}"><h3><small class="wiki-page-number">${pageLabel(n)}</small>${e(v.slideTitle)}</h3>${slide}${guide}${legacyLab}${practice}${question}${outline}${v.book?'<p class="wiki-citations">'+toBook(v.book)+'</p>':''}${pageNav}</section>`;
  }).join('');
  const extendedBook=[...sourceBooks].map(n=>`<details><summary>${e(book[n].title)}</summary><p>${e(book[n].body)} ${toBook(n)}</p></details>`).join('');
  const parentLink=(s,label)=>s?`<a class="secondary" href="${route(s)}">${label} ${e(s.title)}</a>`:'';
  const generalAudit=auditObjectives(goals,lessons.slice(0,max));
  if(!generalAudit.ok)throw Error('강의 목차와 본문 범위가 맞지 않습니다.');
  const firstTarget=ids[0],last=cur===sections.at(-1);
  root.innerHTML=`<nav class="wiki-breadcrumb" aria-label="현재 위치"><a href="/lectures.html">혼자서 공부하기</a><span aria-hidden="true">/</span><a href="${route(sections[0])}">${id.toUpperCase()} ${e(title)}</a></nav><header class="intro wiki-heading"><h1 class="wiki-title">${e(cur.title)}</h1></header><div class="wiki-layout"><aside class="wiki-rail"><details id="wiki-toc"><summary>강의 목차</summary><nav aria-label="강의 목차"><ol>${toc}</ol><a href="${route(sections.at(-1))}#coverage">마무리 문제</a>${sourceNav}</nav></details></aside><article class="wiki-article">${cur===sections[0]||location.hash==='#objectives'?goalsHtml:''}${paragraphs}${extendedBook?`<section class="wiki-book"><h2>교재로 더 읽기</h2>${extendedBook}</section>`:''}<section class="wiki-related"><h2>관련 개념</h2><div class="wiki-links">${related}</div></section><nav class="card-actions wiki-review" aria-label="이 강의 연습"><a class="secondary" href="/lecture-practice.html#${id}">빈칸 연습</a><a class="secondary" href="/quiz.html?chapter=${id}">기본 OX</a><a class="secondary" href="/quiz.html?chapter=${id}&amp;mode=advanced">심화 OX</a><a class="secondary" href="/multi.html?chapter=${id}">다지선다</a><a class="secondary" href="/lecture-exam.html">전 범위 모의고사</a></nav>${last?assessment(goals,sections,route):''}<details class="wiki-notes" id="notes"><summary>내 메모</summary><label for="note-page">메모할 내용</label> <select id="note-page">${ids.map(n=>`<option value="${n}"${n===activePage?' selected':''}>${pageLabel(n)} — ${e(lessons[n-1].slideTitle)}</option>`).join('')}</select><textarea id="reflection" rows="3" aria-label="내 메모"></textarea><small id="save-message" role="status"></small></details><div class="wiki-end"><button class="lesson-button primary" id="mark" type="button" aria-pressed="false"></button><nav class="card-actions" aria-label="이전 다음 개념">${parentLink(sections[idx-1],'←')}${parentLink(sections[idx+1],'다음 →')}${last?'<a class="secondary" href="/lectures.html">강의 목록</a>':''}</nav></div></article></div>`;
  const tocElement=document.getElementById('wiki-toc'),desktop=matchMedia('(min-width: 865px)');
  tocElement.open=desktop.matches;desktop.addEventListener('change',()=>{tocElement.open=desktop.matches;});
  const notePage=document.querySelector('#note-page'),area=document.querySelector('#reflection'),msg=document.querySelector('#save-message'),mark=document.querySelector('#mark');
  function loadNote(){area.value=records()[id]?.notes?.[notePage.value]||'';}
  function saveNote(){const value=area.value,n=notePage.value;const ok=save(id,r=>{r.notes||={};if(value)r.notes[n]=value;else delete r.notes[n];});msg.textContent=ok?'저장됨':'이 브라우저에서 메모를 저장할 수 없습니다.';}
  loadNote();notePage.onchange=()=>{loadNote();msg.textContent='';};area.addEventListener('input',saveNote);area.addEventListener('compositionend',saveNote);
  if(record.notes?.[activePage] && legacy)document.querySelector('#notes').open=true;
  function updateMark(){const done=records()[id]?.done||{},all=ids.every(n=>done[n]);mark.setAttribute('aria-pressed',String(all));mark.textContent=all?'✓ 읽음':'읽음 표시';}
  mark.onclick=()=>{const v=mark.getAttribute('aria-pressed')!=='true';const ok=save(id,r=>{r.done||={};for(const n of ids){if(v)r.done[n]=true;else delete r.done[n];}});if(ok)updateMark();else mark.textContent='진도를 저장할 수 없습니다.';};updateMark();
  if(lab)mountLab(document.querySelector('#experiment'),lab);
  let target=null;
  if(['#coverage','#objectives','#experiment','#notes'].includes(location.hash))target=document.getElementById(location.hash.slice(1));
  else if(legacy&&page!==firstTarget)target=document.querySelector('#reading-'+page);
  if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
}
try {
  const id=query.get('lecture');
  setupHeader(Object.hasOwn(courses,id)?id:null);
  const [articles,goals]=await Promise.all([read('articles'),read('objectives')]);
  if(Object.hasOwn(courses,id))await article(id,articles,goals);else catalog(articles,goals);
}catch(error){
  root.innerHTML='<h1>수업 자료를 열지 못했습니다</h1><button id="retry" class="lesson-button">다시 열기</button> <a href="/lectures.html">강의 목록</a>';
  document.querySelector('#retry').onclick=()=>location.reload();console.error(error);
}finally{root.setAttribute('aria-busy','false');}
