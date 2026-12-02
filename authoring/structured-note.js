/* The uploaded notes tag each term and store each section's answers by difficulty. */
function matchesAliasPair(aliases, value) {
  const compact = text => text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu,'');
  const terms = new Set(aliases.map(compact));
  return [...surfaceForms(value)].some(form => {
    const word = compact(form);
    return terms.has(word) || [...terms].some(term => {
      const rest = word.slice(term.length);
      return word.startsWith(term) && rest !== term && terms.has(rest);
    });
  });
}

function parts(text, item, rowKind, line) {
  const rowIndex = rowKind === 'core' ? 0 : line + 1;
  const categories = [null, 'core', 'detail', 'detail', 'explain'];
  const result = [];
  let offset = 0, index = 0;
  for (const match of text.matchAll(/\[\[([^\]]+)\]\]/g)) {
    result.push({text:text.slice(offset,match.index)});
    result.push({blank:add({
      id:item.id+'-'+rowIndex+'-'+index,
      answers:match[1].split('|'), kind:categories[item.levels[rowIndex][index]],
      section:item.section, itemId:item.id, page:item.page
    })});
    offset = match.index + match[0].length;
    index++;
  }
  result.push({text:text.slice(offset)});
  return result;
}

function combineEarlierRuns(previous) {
  if (!previous?.runs || typeof previous.runs !== 'object') return null;
  const imported = {version:2, values:{}, checked:{}};
  const priorities = [previous.level, 5, 4, 3, 2, 1];
  for (const section of DATA) {
    const headings = new Map([['section', section.heading.id]]);
    for (const group of section.children) headings.set(group.children[0].id+'-title', group.heading.id);
    for (const level of new Set(priorities)) {
      const run = previous.runs[section.id+':'+level];
      for (const [oldId,value] of Object.entries(run?.values || {})) {
        const id = headings.get(oldId) || oldId;
        if (blankById.get(id)?.section !== section.id || typeof value !== 'string' ||
            !value.trim() || Object.hasOwn(imported.values,id)) continue;
        imported.values[id] = value;
        if (run.checked?.[oldId] === true) imported.checked[id] = 'pending';
      }
    }
  }
  return imported;
}
