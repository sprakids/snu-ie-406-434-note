let lessonNumber = 0;
function formatLessons(nodes) {
  const result = [];
  let lesson = null;
  for (const node of nodes) {
    if (node.children) {
      result.push({...node, children:formatLessons(node.children)});
      lesson = null;
    } else if (lesson && node.depth > lesson.depth) {
      lesson.lineRows.push(node.headRow);
    } else {
      lesson = {...node, lineRows:[], displayNumber:++lessonNumber};
      result.push(lesson);
    }
  }
  return result;
}
const studyLayout = new Map(DATA.map(section => [section.id, formatLessons(section.children)]));
