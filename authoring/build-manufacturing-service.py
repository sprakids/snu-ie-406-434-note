"""Build the chapter 5/6 question banks and render the supplied notes in the campus note UI."""
import hashlib
import json
from collections import defaultdict
from pathlib import Path
import re
import runpy

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
TITLES = {5: '제조시스템의 설계', 6: '서비스시스템의 설계'}

# Standalone quiz statements need the context that a learner sees above a blank.
STANDALONE = {
    ('5.3', 1, 1): '제품 수명주기는 도입기, 성장기, 성숙기, 쇠퇴기 순으로 진행됩니다. 성장기에는 수요가 빠르게 늘고 쇠퇴기에는 대체 제품에 밀립니다.',
    ('5.3', 1, 2): '제품이 표준화될 때의 전형적인 경로는 주문 후 설계하는 DTO, 주문 후 가공하는 MTO, 주문 후 조립하는 ATO, 완제품 재고로 판매하는 MTS 순입니다.',
    ('5.3', 1, 3): '다양한 사양의 소량 제품에서 표준품의 반복 생산으로 옮겨 갈 때, 전형적인 공정 변화는 job shop에서 flow shop으로의 이동입니다.',
    ('5.3', 2, 3): '제품-공정 매트릭스 오른쪽 위에서는 수요에 비해 생산능력이 부족해 판매 기회를 놓치는 기회비용이 발생합니다.',
    ('5.3', 2, 4): '제품-공정 매트릭스 왼쪽 아래에서는 소량 주문에 비해 과도한 대량생산 설비를 사들여 현금지출비용이 발생합니다.',
    ('5.5', 2, 3): '공급망의 주문 변동을 일으킬 수 있는 요인에는 최종수요 변화, 중간 단계의 주문량 조정, 공급의 불안정과 가격의 불안정이 있습니다.',
    ('6.1', 2, 2): '무형성, 동시성, 소멸성, 이질성은 서비스의 본질적 특성이며, 고객 참여는 부가적 특성입니다.',
    ('6.2', 4, 1): '서비스 복합 분류 그림의 세로축은 인력 투입의 비중인 노동집약도이며, 가로축은 개별 요구를 반영하는 고객화 정도입니다.',
    ('6.3', 3, 1): '서비스시스템은 업무별 접촉도를 파악하는 시스템 분석, 접촉도에 따라 영역을 나누는 시스템 분리, 각 영역에 맞는 방식을 적용하는 시스템 설계 순으로 설계합니다. 영역의 경계가 분리점입니다.',
    ('6.4', 1, 1): '온라인서비스의 공통 설계 기준에는 고객 접촉, 고객화, 상호작용 정도, 노동집약도, 서비스 투입 정도와 기술이 있습니다.',
    ('6.5', 1, 2): '적극적인 제품-서비스 통합에서는 제품의 설계 단계부터 고객이 이용할 서비스를 함께 고려합니다.',
}


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':'))


def contrasts():
    groups = {}
    for line in (HERE / 'cloze-5-6-contrasts.txt').read_text(encoding='utf-8').splitlines():
        if not line.strip() or line.startswith('#'):
            continue
        if line.startswith('['):
            section, group = line.strip('[]').split('/')
            key = section, int(group)
            assert key not in groups, key
            groups[key] = []
        else:
            false, reason = line.split('|')
            assert false and reason
            groups[key].append((false, reason))
    return groups


def render_note(chapter, sections):
    text = (ROOT / 'chapter-8-9.html').read_text(encoding='utf-8')
    title = f'{chapter}장 {TITLES[chapter]}'
    pages = sections[0]['page'].split('~')[0] + '–' + sections[-1]['page'].split('~')[-1]

    def replace_once(old, new):
        nonlocal text
        if text.count(old) != 1:
            raise ValueError(f'Cannot locate unique note template slot: {old[:70]}')
        text = text.replace(old, new)

    def replace_between(start, end, value):
        nonlocal text
        a = text.index(start)
        b = text.index(end, a)
        text = text[:a] + value + text[b:]

    for script_id, data in [('content-data', sections), ('explanation-data', [])]:
        tag = f'<script id="{script_id}" type="application/json">'
        replace_between(tag, '</script>', tag + encode(data).replace('<', r'\u003c'))
    text = text.replace('8~9장 통합', title)
    replace_once('CHAPTERS 08–09 / 수리적 분석 · 통계적 분석', f'CHAPTER 0{chapter} / {TITLES[chapter]}')
    replace_once('249–262 · 267–295', pages)
    replace_between('<p>첨부 노트의 개념 구조', '</p>', f'<p><b>{title}</b>의 다섯 단원을 교재 순서대로 연습하세요.')
    replace_between('<details class="footnote">', '</details>',
                    '<details class="footnote"><summary>자료 기준 · 채점 방식 · 저장 안내</summary>'
                    f'<p>『산업경영공학 시스템 접근』 {title}, {pages}쪽. 단원과 항목의 쪽수를 누르면 교재가 열립니다.</p>'
                    '<p>동의어와 약어, 조사와 어미를 허용합니다. 문장 전체는 모범답안과 비교해 직접 채점할 수 있습니다.</p>'
                    '<p>입력과 채점 기록은 이 브라우저에 저장됩니다. 학습기록 저장 버튼으로 파일에 보관할 수 있습니다.</p>')
    replace_once("view='ch8'", "view=DATA[0].id")
    replace_once('chapter=8-9&amp;', f'chapter={chapter}&amp;')
    replace_once('8~9장_빈칸노트_', f'{chapter}장_빈칸노트_')
    replace_once('ie8-9-cloze-v1', f'ie{chapter}-cloze-v3')
    replace_between('// Registered aliases from the supplied', 'function termKey',
                    '// Each marked term carries its registered aliases.\nconst synonymGroups=[];\n')
    replace_between('function parts(', 'function row(',
                    (HERE / 'structured-note.js').read_text(encoding='utf-8') + '\n')
    replace_once('answers:[m?m[2]:n.title]', 'answers:n.aliases')
    replace_once('answers:[s.title]', 'answers:s.aliases')
    replace_once('if(single(input))return true;', 'if(single(input)||matchesAliasPair(b.answers,input))return true;')
    replace_once("+'</span></summary><div class=\"group-body\">'+renderNodes",
                 "+'</span></summary><div class=\"group-body\"><p class=\"note '+(hideHints()?'concealable':'')+'\">'+esc(n.prompt)+'</p>'+renderNodes")
    replace_once("const s=JSON.parse(localStorage.getItem(STORE)||'null');",
                 f"const s=JSON.parse(localStorage.getItem(STORE)||'null') ?? "
                 f"combineEarlierRuns(JSON.parse(localStorage.getItem('ie{chapter}-cloze-v2')||'null'));")
    (ROOT / f'chapter-{chapter}.html').write_text(text, encoding='utf-8')


def build(chapter, bank, reviewed):
    aliases = defaultdict(list)
    for section in bank:
        for group in section['groups']:
            for row in group['lines']:
                for token in row:
                    if isinstance(token, dict):
                        terms = aliases[token['ans'][0]]
                        terms.extend(a for a in token['ans'] if a not in terms)
    sections, questions, keywords = [], [], set()
    item_order = 0
    for section in bank:
        sid = section['id']
        if int(sid.split('.')[0]) != chapter:
            continue
        branches = []
        for gi, group in enumerate(section['groups'], 1):
            gid = f"cloze-{sid.replace('.', '-')}-{gi}"
            rows, levels = [], []
            false_rows = reviewed[sid, gi]
            assert len(group['lines']) == len(false_rows), (sid, gi)
            for ri, (tokens, (false, reason)) in enumerate(zip(group['lines'], false_rows)):
                blanks = [t for t in tokens if isinstance(t, dict)]
                answers = [t['ans'][0] for t in blanks]
                keywords.update(answers)
                rows.append(''.join(t if isinstance(t, str) else '[[' + '|'.join(aliases[t['ans'][0]]) + ']]' for t in tokens))
                levels.append([t['lv'] for t in blanks])
                truth = STANDALONE.get((sid, gi, ri + 1), ''.join(t if isinstance(t, str) else t['ans'][0] for t in tokens))
                assert all(a in truth for a in answers) and false != truth, (sid, gi, ri)
                pair = []
                for verdict, statement in ((True, truth), (False, false)):
                    signature = hashlib.sha256(statement.encode()).hexdigest()[:12]
                    pair.append(dict(id=f'ie{chapter}-{gid}-{ri}-{signature}-' + ('a' if verdict else 'b'),
                                     chapter=chapter, sectionId=sid, sectionTitle=section['ans'][0],
                                     path=[group['ans'][0]], itemId=gid, itemOrder=item_order,
                                     topic=group['ans'][0], keywords=answers, page=group['pg'],
                                     statement=statement, answer=verdict, explanation=truth + '\n' + reason,
                                     sourceText=truth, sourceRow=ri, kind='concept'))
                questions.extend(sorted(pair, key=lambda q: hashlib.sha256(q['id'].encode()).digest()))
            item = dict(id=gid, topic=group['ans'][0], page=group['pg'], head=rows[0],
                        lines=rows[1:], levels=levels, note='')
            branches.append(dict(title=group['ans'][0], aliases=group['ans'], prompt=group['prompt'], children=[item]))
            item_order += 1
        sections.append(dict(id=sid, title=section['ans'][0], aliases=section['ans'],
                             page=section['pg'], prompt=section['prompt'], subtitle=section['prompt'], children=branches))

    for order, q in enumerate(questions):
        q['order'] = order
    assert len({q['statement'] for q in questions}) == len(questions)
    render_note(chapter, sections)
    ox = dict(version=1, chapter=chapter, title=TITLES[chapter], source='산업경영공학 시스템 접근',
              itemCount=item_order, keywordCount=len(keywords), questionCount=len(questions),
              sections=[{k: s[k] for k in ('id','title','page')} for s in sections], questions=questions)
    (ROOT / f'quiz-data-{chapter}.json').write_text(encode(ox) + '\n', encoding='utf-8')
    runpy.run_path(str(HERE / 'build-multi-bank.py'))['build'](chapter)
    multi = json.loads((ROOT / f'multi-data-{chapter}.json').read_text(encoding='utf-8'))
    home_path = ROOT / 'textbook-study.html'
    home = home_path.read_text(encoding='utf-8')
    pattern = rf'(<article class="chapter-card"><p class="chapter-number">CHAPTER 0{chapter}</p>)(.*?)(</article>)'
    def counts(match):
        card = re.sub(r'\d+개 키워드', f'{len(keywords)}개 키워드', match[2])
        card = re.sub(r'(OX 퀴즈 · )\d+문항', lambda m: m[1] + f'{len(questions)}문항', card)
        card = re.sub(r'(다지선다 · )\d+문항', lambda m: m[1] + f"{multi['questionCount']}문항", card)
        return match[1] + card + match[3]
    home, changes = re.subn(pattern, counts, home, flags=re.S)
    assert changes == 1, chapter
    home_path.write_text(home, encoding='utf-8')
    print(f'{chapter}: {len(sections)} sections, {item_order} groups, {len(keywords)} keywords, {len(questions)} OX')


if __name__ == '__main__':
    bank = json.loads((HERE / 'cloze-5-6.json').read_text(encoding='utf-8'))
    reviewed = contrasts()
    assert set(reviewed) == {(s['id'], i) for s in bank for i in range(1, len(s['groups']) + 1)}
    for chapter in TITLES:
        build(chapter, bank, reviewed)
