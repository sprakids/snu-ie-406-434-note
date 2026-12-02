export const courses = {
  ie01:'산업공학의 정의와 역사', ie02:'전략기획', ie03:'문제해결과정', ie04:'경제성공학',
  ie05:'인간공학 및 작업관리', ie06:'제품설계 및 개발', ie07:'생산시스템 설계', ie08:'생산 및 운영관리'
};
export function topicURL(id,slug,part=false) {
  return '/lectures.html?lecture='+id+'&topic='+encodeURIComponent(slug)+(part?'&part=1':'');
}
export function pdfURL(id,filename,page,part=false) {
  const name=part&&id==='ie03'?'IE03-Problem-Solving-Part1.pdf':filename;
  return '/assets/lectures/'+id+'/'+name+'#page='+page;
}
export function bookURL(n) {
  const chapter=n<=127?'1-4':n>=133&&n<=161?'5':n>=165&&n<=189?'6':n>=195&&n<=241?'7':n>=249&&n<=295?'8-9':n>=303&&n<=353?'10':'';
  return chapter?'/textbook.html?chapter='+chapter+'&page='+n:'/assets/lectures/book/'+n+'.webp';
}
export function buildSections(id,data,goals,part=false) {
  const topics=data[id].topics;
  let index=0;
  return goals.flatMap((goal,group)=>goal.items.map(item=>{
    const term=topics[index++];
    return {...item,...term,group,groupTitle:part?goal.name:data[id].groups[group],goal:goal.name};
  }));
}
export function findSection(sections,slug,page) {
  return sections.find(s=>s.slug===slug)||sections.find(s=>s.start<=page&&s.end>=page)||sections[0];
}
export function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
