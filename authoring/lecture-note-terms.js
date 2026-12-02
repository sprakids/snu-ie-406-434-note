const unorderedRows = new Map();

function parts(text, item) {
  const result = [], group = [];
  let offset = 0;
  for (const match of text.matchAll(/\[\[([^\]]+)\]\]/g)) {
    result.push({text:text.slice(offset, match.index)});
    const blank = add({id:item.id+'-word-'+group.length, answers:match[1].split('|'),
      kind:['core','detail','explain'][Math.min(item.depth,2)], section:item.section,
      itemId:item.id, page:item.page});
    result.push({blank}); group.push(blank); offset = match.index + match[0].length;
  }
  if (item.unordered) for (const blank of group) unorderedRows.set(blank.id, group);
  result.push({text:text.slice(offset)});
  return result;
}

function isCorrect(blank, value, values=state.values) {
  const group = unorderedRows.get(blank.id);
  if (!group) return matchesBlank(blank, value);
  // Match each response to a distinct term, including aliases shared by two entries.
  const assigned = new Map();
  function assign(field, visited) {
    const input = field === blank ? value : values[field.id];
    if (!input?.trim()) return false;
    for (const target of group) {
      if (visited.has(target) || !matchesBlank(target,input)) continue;
      visited.add(target);
      const previous = assigned.get(target);
      if (!previous || assign(previous, visited)) {
        assigned.set(target, field);
        return true;
      }
    }
    return false;
  }
  for (const field of group) assign(field,new Set());
  return [...assigned.values()].includes(blank);
}
