// Coverage comes from the actual lesson records, independently of the learner's progress.
export function auditObjectives(goals,lessons) {
  const covered=new Set(), anchorMatches=item=>{
    const lesson=lessons[item.anchor-1];
    return Number.isInteger(item.anchor) && item.anchor>=item.start && item.anchor<=item.end && lesson &&
      (lesson.title+' '+lesson.body).includes(item.term);
  };
  let complete=0,total=0,previous=0;
  const checked=goals.map(goal=>{
    const items=goal.items.map(item=>{
      const ordered=item.start===previous+1&&item.end>=item.start&&item.end<=lessons.length;
      previous=item.end;
      let ok=ordered && Boolean(anchorMatches(item));
      for(let p=item.start;p<=item.end;p++){
        const record=lessons[p-1];
        if(!record?.title?.trim() || !record.body?.trim() || covered.has(p))ok=false;
        covered.add(p);
      }
      total++;if(ok)complete++;
      return {...item,ok};
    });
    return {...goal,items,ok:items.length>0&&items.every(i=>i.ok)&&Boolean(goal.prompt&&goal.answer)};
  });
  return {goals:checked,total,complete,pages:covered.size,ok:checked.every(g=>g.ok)&&covered.size===lessons.length};
}
export function renderObjectives({audit,page,count,link,escape:esc}) {
  const range=item=>(item.start===item.end?item.start:item.start+'~'+item.end)+'쪽';
  const list=audit.goals.map(g=>`<li><b>${esc(g.name)}</b><ul>${g.items.map(i=>`<li><a href="${link(i.start)}">${range(i)}</a> ${esc(i.topic)}</li>`).join('')}</ul></li>`).join('');
  const current=audit.goals.find(g=>g.items.some(i=>i.start<=page&&page<=i.end));
  const point=current?.items.find(i=>i.start<=page&&page<=i.end);
  return `<details class="goal-overview" id="objectives" ${page===1?'open':''}><summary>이 강의의 학습 목표와 요소</summary><ol>${list}</ol><a href="${link(count)}#coverage">마지막 쪽에서 목표 검산하기 →</a></details>`+
  (page>1&&point?`<p class="current-goal"><strong>이 쪽의 학습 요소</strong> ${esc(point.topic)}</p>`:'');
}
export function renderAudit({audit,lessons,link,escape:esc}) {
  const entries=audit.goals.map((g,k)=>`<article class="goal-check"><h3>${k+1}. ${esc(g.name)}</h3><p>${esc(g.prompt)}</p><details><summary>풀이와 해설 근거 확인</summary><p>${esc(g.answer)}</p><ul>${g.items.map(i=>{
    const exemplar=lessons[i.anchor-1], excerpt=exemplar?.body?.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim()||exemplar?.body||'해설을 확인해 주세요.';
    return `<li><a href="${link(i.anchor)}">${i.anchor}쪽 해설</a> <b>${esc(i.topic)}</b><br>${esc(excerpt)}</li>`;}).join('')}</ul></details></article>`).join('');
  return `<section class="goal-audit" id="coverage"><h2>학습 목표 검산</h2><p>${audit.goals.length}개 목표의 학습 요소 ${audit.total}개 중 ${audit.complete}개에 쪽별 해설이 연결되어 있습니다. ${audit.ok?`1~${lessons.length}쪽 전체가 학습 범위에 들어갑니다.`:'연결이 비어 있는 요소를 확인해야 합니다.'} 아래 질문에 먼저 답하고 풀이와 비교해 보세요.</p>${entries}</section>`;
}
