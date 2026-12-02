(() => {
  'use strict';
  const courses = [
    ['ie01', '산업공학의 정의 및 역사', 'IE01-Definition.pdf', 28],
    ['ie02', '기업업무의 이해 및 전략기획', 'IE02-Strategy.pdf', 22],
    ['ie03', '문제해결과정 및 수리적 모델', 'IE03-Problem-Solving.pdf', 50],
    ['ie04', '경제성공학 및 금융공학', 'IE04-Economy.pdf', 32],
    ['ie05', '인간공학 및 작업관리', 'IE05-Human_Factors.pdf', 45],
    ['ie06', '제품 설계 및 개발', 'IE06-Product-Develop.pdf', 49],
    ['ie07', '생산시스템 설계', 'IE07-Production-System.pdf', 40],
    ['ie08', '생산 및 운영관리', 'IE08-OM.pdf', 58]
  ].map(([id, title, file, count]) => ({id, title, file, count, course: id, folder: id}));
  const part = {id: 'ie03-part1', title: '문제해결과정 Part 1', file: 'IE03-Problem-Solving-Part1.pdf', count: 9, course: 'ie03', folder: 'ie03/part1'};
  const documents = [...courses.slice(0, 3), part, ...courses.slice(3)];
  const get = id => documents.find(doc => doc.id === id);
  const label = doc => doc.course.toUpperCase() + ' ' + doc.title;
  const note = id => '/lecture-practice.html#' + id;
  const source = (id, page = 1) => '/textbook.html?lecture=' + id + '&page=' + page;
  function setupQuiz(course) {
    const tabs = document.querySelector('.chapter-tabs');
    tabs.setAttribute('aria-label', '강의 선택');
    tabs.replaceChildren(...courses.map(doc => {
      const a = document.createElement('a');
      a.id = 'chapter-' + doc.id; a.href = location.pathname + '?chapter=' + doc.id;
      if (location.pathname === '/quiz.html' && new URLSearchParams(location.search).get('mode') === 'advanced') a.href += '&mode=advanced';
      a.textContent = label(doc); a.title = label(doc); a.setAttribute('aria-label', label(doc));
      return a;
    }));
    const el = id => document.getElementById(id);
    el('book-link').textContent = '수업자료 열기 ↗';
    el('notes-link').textContent = '수업자료 빈칸';
    el('bank-info').textContent = course.file + ' 학습 문제를 여는 중입니다.';
    el('section').options[0].textContent = '강의 전체';
    el('order').querySelector('[value=random]').textContent = '강의 안에서 무작위';
    el('source-links').setAttribute('aria-label', '강의 슬라이드 출처');
    const feedback = document.querySelector('#feedback .feedback-label:not([id])');
    if (feedback) feedback.textContent = '수업자료에 따른 해설';
    const detail = document.querySelector('#feedback #answer-diff + p');
    if (detail) detail.textContent = '각 선지 아래에서 판정과 해당 강의 슬라이드를 확인하세요.';
    const prompt = document.querySelector('.prompt');
    if (prompt) prompt.textContent = location.pathname === '/multi.html' ? '다음 사례에 관한 설명 중 옳은 것을 모두 고르세요.' : '다음 설명은 옳을까요?';
    document.querySelector('footer > p:nth-of-type(3)').textContent = '문항의 슬라이드 번호를 누르면 해당 수업자료가 열립니다.';
  }
  window.IELectures = {courses, documents, get, label, note, source, setupQuiz};
})();
