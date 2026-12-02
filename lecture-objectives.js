// Coverage comes from the actual lesson records, independently of the learner's progress.
export function auditObjectives(goals,lessons) {
  const covered=new Set(), anchorMatches=item=>{
    const lesson=lessons[item.anchor-1];
    return Number.isInteger(item.anchor) && item.anchor>=item.start && item.anchor<=item.end && lesson &&
      (lesson.title+' '+lesson.body).includes(item.term);
  };
  let complete=0,total=0,previous=0,conceptCount=0;
  const missingConcepts=[];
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
      if(!Array.isArray(item.concepts) || !item.concepts.length)ok=false;
      for(const [page,term] of item.concepts||[]){
        const entries=lessons[page-1]?.elements||[];
        const found=page>=item.start && page<=item.end && entries.some(([name,body],i)=>name===term && body?.trim() &&
          lessons[page-1].reading?.some(block=>block.parts.some(p=>p?.element===i || p?.detail===i)));
        if(found)conceptCount++;
        else {ok=false;missingConcepts.push({page,term});}
      }
      for(const [page,words] of item.vocabulary||[]){
        const outline=lessons[page-1]?.outline||[];
        for(const term of words){
          if(page<item.start || page>item.end || !outline.some(line=>line.includes(term))){
            ok=false;missingConcepts.push({page,term});
          }
        }
      }
      total++;if(ok)complete++;
      return {...item,ok};
    });
    return {...goal,items,ok:items.length>0&&items.every(i=>i.ok)&&Boolean(goal.prompt&&goal.answer)};
  });
  return {goals:checked,total,complete,conceptCount,missingConcepts,pages:covered.size,ok:checked.every(g=>g.ok)&&covered.size===lessons.length};
}
