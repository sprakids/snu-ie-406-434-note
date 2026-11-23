import {auditObjectives,renderObjectives,renderAudit} from './lecture-objectives.js';
import {labs,labPages,mountLab} from './lecture-labs.js';

const courses = {
  ie01:['산업공학의 정의와 역사',28,'시스템의 경계와 되먹임에서 산업공학의 역할까지 살펴봅니다.'],
  ie02:['전략기획',22,'기업을 둘러싼 환경을 읽고, 불확실한 결과를 가진 대안을 비교합니다.'],
  ie03:['문제해결과정',50,'주스 생산, 쌀집 재고, 가구 판촉을 모형으로 옮겨 해를 검토합니다.'],
  ie04:['경제성공학',32,'시점이 다른 돈을 비교하고 위험이 있는 투자 대안을 해석합니다.'],
  ie05:['인간공학 및 작업관리',45,'몸의 치수와 힘, 기억과 행동을 제품과 일터의 설계에 연결합니다.'],
  ie06:['제품설계 및 개발',49,'고객의 요구를 측정할 사양으로 바꾸고 제품과 팀의 연결을 읽습니다.'],
  ie07:['생산시스템 설계',40,'주문, 공정 배치, 생산 셀을 따라 자재와 작업의 흐름을 읽습니다.']
};
const key='snu-ie-lecture-study-v1';
const root=document.querySelector('#lecture-content'), cache=new Map();
const q=new URLSearchParams(location.search), requested=q.get('lecture');
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=(id,page=1,part=false)=>'/lectures.html?lecture='+id+'&page='+page+(part?'&part=1':'');
const source=(id,n)=>'/assets/lectures/'+id+'/'+String(n).padStart(2,'0')+'.webp';
const fetchJson=async(name)=>{
  if(!cache.has(name))cache.set(name,fetch('/assets/lectures/'+name+'.json').then(r=>{if(!r.ok)throw Error('자료 요청 실패');return r.json()}).catch(e=>{cache.delete(name);throw e;}));
  return cache.get(name);
};
function records(){
  try{const data=JSON.parse(localStorage.getItem(key));return data&&typeof data==='object'&&!Array.isArray(data)?data:{};}catch{return {};}
}
let saved=true;
function save(id,update){
  try{const all=records(),current=all[id]||{};update(current);all[id]=current;localStorage.setItem(key,JSON.stringify(all));saved=true;}
  catch{saved=false;}
}
function bookLink(n){
  const chapter=n<=127?'1-4':n>=195&&n<=241?'7':n>=249&&n<=295?'8-9':n>=303&&n<=353?'10':'';
  return chapter?'/textbook.html?chapter='+chapter+'&page='+n:'/assets/lectures/book/'+n+'.webp';
}
function catalog(){
  const state=records();
  const cards=Object.entries(courses).map(([id,[title,total,desc]])=>{
    const [labId,page]=labPages[id], last=Math.min(total,Math.max(1,Number(state[id]?.last)||1)),done=Object.values(state[id]?.done||{}).filter(Boolean).length;
    return `<article class="course-card"><p class="lecture-kicker">${id.toUpperCase()} / ${total}쪽</p><h2><a href="${url(id,last)}">${title}</a></h2><p>${desc}</p><p class="course-progress">${done} / ${total}쪽 학습 완료</p><div class="lecture-actions"><a class="lesson-button strong" href="${url(id,last)}">${last>1?last+'쪽 이어 읽기':'첫 슬라이드 읽기'}</a><a class="lesson-button" href="${url(id,page)}#experiment">${labs[labId].title} →</a></div>${id==='ie03'?`<a class="part-link" href="${url(id,1,true)}">Part1만 읽기 (1~9쪽)</a> <a class="part-link" href="${url(id,6,true)}#experiment">등교 시간 실험 →</a>`:''}</article>`;
  });
  root.innerHTML=`<header class="lecture-intro"><h1>수업 슬라이드 학습</h1><p>슬라이드를 차례로 읽거나, 실험에서 값을 바꾸며 그림이 움직이는 이유를 살펴보세요.</p></header><div class="course-grid">${cards.join('')}</div>`;
}
async function reader(id){
  const [lessons,books,equations,objectiveSets]=await Promise.all([fetchJson(id+'/lessons'),fetchJson('textbook'),fetchJson('equations'),fetchJson('objectives')]);
  const part=id==='ie03'&&q.get('part')==='1', count=part?9:lessons.length;
  const page=Math.max(1,Math.min(count,Math.trunc(Number(q.get('page')))||1)), cur=lessons[page-1], [primaryLab,,labScope]=labPages[id];
  const commute=id==='ie03' && page>=2 && page<=7, labId=commute?'commute':primaryLab, experiment=commute||labScope.includes(page);
  const [course]=courses[id], state=records()[id]||{}, note=state.notes?.[page]||'', done=!!state.done?.[page];
  save(id,r=>{r.last=page;});document.title=cur.title+' | '+course+' | 산업공학의 이해';
  const outlineLessons=lessons.slice(0,count), audit=auditObjectives(objectiveSets[part?'ie03part1':id],outlineLessons);
  const outlineProps={audit,page,count,lessons:outlineLessons,link:n=>url(id,n,part),escape:esc};
  const ref=cur.book?books[cur.book]:null, img=source(id,page);
  const activity=experiment?'<section class="lesson-lab" id="experiment" aria-label="슬라이드 실험"></section>':'';
  const turn=(n,txt)=>n>=1&&n<=count?`<a class="lesson-button" href="${url(id,n,part)}">${txt}</a>`:`<span class="lesson-button off" aria-disabled="true">${txt}</span>`;
  const models=(equations[id]?.[page]||[]).map(v=>`<div class="formula-card"><p class="formula">${esc(v.formula)}</p><p>${esc(v.symbols)}</p><p class="formula-check"><b>검산</b> ${esc(v.check)}</p></div>`).join('');
  root.innerHTML=`<nav class="reader-nav" aria-label="강의 탐색"><a href="/lectures.html">← 강의 목록</a><label>슬라이드 <select id="jump">${lessons.slice(0,count).map((s,i)=>`<option value="${i+1}" ${i+1===page?'selected':''}>${i+1}. ${esc(s.title)}</option>`).join('')}</select></label></nav><header class="lesson-heading"><p class="lecture-kicker">${id.toUpperCase()} / ${course}${part?' / Part1':''}　 ${page} / ${count}쪽</p><h1>${esc(cur.title)}</h1></header>${renderObjectives(outlineProps)}${activity}<section class="reader-columns"><div class="lesson-copy"><h2>강의 해설</h2><p>${esc(cur.body)}</p>${ref?`<aside class="book-note"><h3>${esc(ref.title)}</h3><p>${esc(ref.body)}</p><a href="${bookLink(cur.book)}" target="_blank" rel="noopener">교재 ${cur.book}쪽 열기 ↗</a></aside>`:''}${models?`<section class="lesson-model"><h3>수식 읽기</h3>${models}</section>`:''}</div><figure class="slide-preview"><a href="${img}" target="_blank" rel="noopener" aria-label="슬라이드 원본 크게 열기"><img src="${img}" alt="${course} ${page}쪽, ${esc(cur.title)}"></a><figcaption>${id.toUpperCase()}${part?' Part1':''} 강의자료 ${page}쪽 <a href="${img}" target="_blank" rel="noopener">크게 보기 ↗</a></figcaption></figure></section><section class="lesson-reflect"><h2>${cur.question?'생각해 보기':'내 말로 정리하기'}</h2><label for="reflection">${esc(cur.question||'이 슬라이드에서 이해한 내용이나 아직 궁금한 점을 남겨 보세요.')}</label><textarea id="reflection" rows="3" placeholder="여기에 적어 보세요."></textarea><small id="save-message"></small>${cur.answer?`<details><summary>해설과 비교하기</summary><p>${esc(cur.answer)}</p></details>`:''}</section>${page===count?renderAudit(outlineProps):''}<div class="reader-bottom"><button class="lesson-button strong" aria-pressed="${done}" id="mark" type="button"></button><nav class="lecture-actions" aria-label="이전 다음 슬라이드">${turn(page-1,'← 이전 쪽')}${turn(page+1,'다음 쪽 →')}${page===count?'<a class="lesson-button" href="/lectures.html">강의 목록 →</a>':''}</nav></div>`;
  document.querySelector('#jump').onchange=e=>location.assign(url(id,e.target.value,part));
  const textarea=document.querySelector('#reflection'), saveMessage=document.querySelector('#save-message');
  textarea.value=note;
  const savedLabel=()=>saveMessage.textContent=saved?'이 기기의 브라우저에 저장됩니다.':'이 브라우저에서 기록을 저장할 수 없습니다.';
  const saveNote=()=>{const value=textarea.value;save(id,r=>{r.notes||={};if(value)r.notes[page]=value;else delete r.notes[page];});savedLabel();};
  textarea.addEventListener('input',saveNote);textarea.addEventListener('compositionend',saveNote);savedLabel();
  const mark=document.querySelector('#mark');
  function displayMark(){mark.textContent=mark.getAttribute('aria-pressed')==='true'?'✓ 학습 완료':'학습 완료 표시';}
  mark.onclick=()=>{const v=mark.getAttribute('aria-pressed')!=='true';save(id,r=>{r.done||={};if(v)r.done[page]=true;else delete r.done[page];});if(saved)mark.setAttribute('aria-pressed',String(v));savedLabel();displayMark();};displayMark();
  if(experiment){
    const host=document.querySelector('#experiment'),dispose=mountLab(host,labId);
    window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();},{once:true});
  }
  if(['#experiment','#objectives','#coverage'].includes(location.hash))requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
}
try{if(Object.hasOwn(courses,requested))await reader(requested);else catalog();}
catch(e){root.innerHTML='<h1>강의 자료를 열지 못했습니다</h1><p>연결 상태를 확인한 뒤 다시 열어 주세요.</p><button class="lesson-button" id="retry">다시 열기</button> <a href="/lectures.html">강의 목록</a>';document.querySelector('#retry').onclick=()=>location.reload();console.error(e);}
finally{root.setAttribute('aria-busy','false');}
