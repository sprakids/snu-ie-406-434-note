(function (host) {
  'use strict';
  const skills = ['개념 정의', '비교', '조건 판단', '사례 적용', '계산', '자료 해석'];

  function selectPaper(banks, shuffle, random = Math.random) {
    const courses = shuffle([...banks.keys()]);
    const slots = courses.flatMap((course, i) => Array(i < 6 ? 4 : 3).fill(course));
    const correctCount = 13 + Math.floor(random() * 5);
    const verdicts = slots.map((_, i) => i < correctCount);
    // A trial can run out of compatible concepts in its final slots. Redraw the order
    // while keeping the course counts and the selected O/X target.
    for (let attempt = 0; attempt < 80; attempt++) {
      const answers = shuffle(verdicts);
      const concepts = new Set(), stimuli = new Set(), chosen = [];
      const counts = new Map(skills.map(skill => [skill, 0]));
      for (const [i, course] of shuffle(slots).entries()) {
        const eligible = banks.get(course).filter(q => q.answer === answers[i] &&
          !concepts.has(q.conceptId) && (!q.stimulusId || !stimuli.has(q.stimulusId)));
        if (!eligible.length) break;
        const least = Math.min(...eligible.map(q => counts.get(q.skill)));
        const peers = eligible.filter(q => counts.get(q.skill) === least);
        const q = peers[Math.floor(random() * peers.length)];
        chosen.push(q.id);
        concepts.add(q.conceptId);
        if (q.stimulusId) stimuli.add(q.stimulusId);
        counts.set(q.skill, counts.get(q.skill) + 1);
      }
      if (chosen.length === 30 && Math.min(...counts.values()) >= 3) return shuffle(chosen);
    }
    throw Error('The lecture banks could not form a balanced paper.');
  }

  function questionForEdition(q, edition) {
    if (edition !== 1 || !q.previous) return q;
    return { ...q, ...q.previous, conceptExplanation: '', correctedStatement: '' };
  }
  const api = { selectPaper, questionForEdition };
  host.IELectureExam = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
