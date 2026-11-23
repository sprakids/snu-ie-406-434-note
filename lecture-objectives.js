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
