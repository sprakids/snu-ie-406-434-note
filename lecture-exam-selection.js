(function (host) {
  'use strict';
  const difficulty = { basic: 3, standard: 10, advanced: 12, challenge: 5 };
  const skills = ['개념 정의', '비교', '조건 판단', '사례 적용', '계산', '자료 해석'];

  function selectPaper(banks, shuffle, random = Math.random, history = []) {
    const courses = shuffle([...banks.keys()]);
    const all = [...banks.values()].flat();
    const totalO = 13 + Math.floor(random() * 5);
    const recency = new Map();
    history.forEach((paper, i) => paper.forEach(id => recency.set(id, i + 1)));
    for (let attempt = 0; attempt < 100; attempt++) {
      const left = { ...difficulty, true: totalO, false: 30 - totalO };
      courses.forEach((c, i) => { left[c] = i < 6 ? 4 : 3; });
      const skillNeed = Object.fromEntries(skills.map(s => [s, 3]));
      const picked = [], concepts = new Set(), stimuli = new Set();
      while (picked.length < 30) {
        const mustUseSkill = Object.values(skillNeed).reduce((a,b) => a+b, 0) === 30-picked.length;
        const available = all.filter(q => left[q.chapter] && left[q.difficulty] && left[q.answer] &&
          (!mustUseSkill || skillNeed[q.skill]) && !concepts.has(q.conceptId) && (!q.stimulusId || !stimuli.has(q.stimulusId)));
        // Fulfil the requirement with the fewest candidates per remaining seat first.
        const required = { ...left, ...skillNeed };
        const counts = {};
        for (const q of available) for (const k of [q.chapter, q.difficulty, q.answer, q.skill]) counts[k] = (counts[k] || 0) + 1;
        let tightest, fewest = Infinity;
        for (const [key, remaining] of Object.entries(required)) {
          if (!remaining) continue;
          const ratio = (counts[key] || 0) / remaining;
          if (ratio < fewest) { tightest = key; fewest = ratio; }
        }
        if (fewest < 1) break;
        let q, best = -1;
        for (const candidate of available) {
          const keys = [candidate.chapter, candidate.difficulty, String(candidate.answer), candidate.skill];
          if (!keys.includes(tightest)) continue;
          const urgency = keys.reduce((sum, k) => sum + (required[k] || 0)/counts[k], 0);
          const score = (1 + urgency) * (.65 + random()) / (1 + 3*(recency.get(candidate.id) || 0));
          if (score > best) { q = candidate; best = score; }
        }
        picked.push(q.id);
        left[q.chapter]--; left[q.difficulty]--; left[q.answer]--;
        if (skillNeed[q.skill]) skillNeed[q.skill]--;
        concepts.add(q.conceptId);
        if (q.stimulusId) stimuli.add(q.stimulusId);
      }
      if (picked.length === 30) return shuffle(picked);
    }
    throw Error('The lecture banks could not form a balanced paper.');
  }

  function questionForEdition(q, edition) {
    if (edition !== 1 && edition !== 2) return q;
    const original = { ...q, ...q.previousV2 };
    delete original.difficulty;
    for (const key of Object.keys(q.previousV2 || {})) if (original[key] === null) delete original[key];
    if (edition === 1 && q.previous) Object.assign(original, q.previous, { conceptExplanation: '', correctedStatement: '' });
    return original;
  }
  const api = { selectPaper, questionForEdition };
  host.IELectureExam = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
