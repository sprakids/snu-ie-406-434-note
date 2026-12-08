"""Build the lecture decks from the supplied note, reviewed slide locations and distractors."""
from collections import defaultdict
from html import escape
from xml.etree import ElementTree as ET
import hashlib
import json
from pathlib import Path
import random
import sys
from lecture_banks import build as build_banks, phrasing
import re

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
MARK = re.compile(r'\[\[([^\]]+)\]\]')
SOURCE = json.loads((HERE / 'lecture-cloze-source.json').read_text(encoding='utf-8'))
FILES = ['IE01-Definition', 'IE02-Strategy', 'IE03-Problem-Solving', 'IE04-Economy',
         'IE05-Human_Factors', 'IE06-Product-Develop', 'IE07-Production-System', 'IE08-OM']
REVIEW = dict(line.split(' ', 1) for line in (HERE / 'lecture-review.txt').read_text(encoding='utf-8').splitlines())
BASIC = {}
for source in sorted((HERE / 'practice').glob('basic-sentences*.txt')):
    for line in source.read_text(encoding='utf8').splitlines():
        row_id, sentence = line.split('|',1)
        assert row_id not in BASIC
        BASIC[row_id] = sentence
EXTRA = defaultdict(list)
for line in (HERE / 'lecture-extra-claims.txt').read_text(encoding='utf-8').splitlines():
    section, *claim = line.split('|')
    EXTRA[section].append(claim)


WORKED = defaultdict(list)
for line in (HERE / 'lecture-worked-examples.txt').read_text(encoding='utf-8').splitlines():
    section, *claim = line.split('|')
    WORKED[section].append(claim)


def as_statement(line, group, proposed):
    # The paired definition format is only used for simple term/definition rows.
    before, after = line[:group.start()], plain(line[group.end():])
    if not before.strip() and after.strip().startswith('→') and after.count('→') == 1:
        description = after.strip()[1:].strip()
        return f'“{description}”에 해당하는 개념은 ‘{proposed}’이다.'
    if not after.strip() and before.strip().endswith('→') and before.count('→') == 1:
        description = before.strip()[:-1].strip()
        return f'“{description}”에 해당하는 항목은 ‘{proposed}’이다.'
    raise ValueError('Missing full-sentence basic question: ' + line)


def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def write(name, value):
    (ROOT / name).write_text(value, encoding='utf-8')


def plain(text):
    return MARK.sub(lambda m: m[1].split('|')[0], text)


def short_title(row):
    line = plain(row['text'])
    left, sep, right = line.partition('→')
    if '[[' in row['text'].partition('→')[0] and sep and len(right.strip()) < 45:
        return right.strip()
    title = left.partition(':')[0].strip()
    return title if len(title) <= 42 else title[:40] + '…'


def tree(rows):
    children, stack = [], []
    for row in rows:
        depth = row['depth']
        while stack and stack[-1][0]['depth'] >= depth:
            stack.pop()
        branch = (row, [])
        (stack[-1][1] if stack else children).append(branch)
        stack.append(branch)

    def convert(branch):
        row, sub = branch
        leaf = dict(id='lecture-'+row['id'], head=row['text'], depth=row['depth'], page=row['page'],
                    unordered=row['unordered'], lines=[])
        if not sub:
            return leaf
        return dict(title=short_title(row), children=[leaf, *map(convert, sub)])
    return list(map(convert, children))


def note(key, course, sections):
    title = key.upper()+' '+course['title']
    text = (ROOT / 'chapter-8-9.html').read_text(encoding='utf-8')
    def slot(a, b, value):
        nonlocal text
        start = text.index(a)
        end = text.index(b, start)
        text = text[:start]+value+text[end:]
    for ident, data in [('content-data',sections),('explanation-data',[])]:
        tag = f'<script id="{ident}" type="application/json">'
        slot(tag, '</script>', tag+encode(data))
    text = text.replace('8~9장 통합',title).replace('CHAPTERS 08–09 / 수리적 분석 · 통계적 분석',title)
    slot('<p>첨부 노트의 개념 구조', '</p>', f'<p><b>{escape(title)}</b>의 키워드를 빈칸으로 복습하세요. 슬라이드 번호를 누르면 강의자료의 해당 페이지가 열립니다.')
    count = len(list((ROOT/'assets'/'lectures'/key).glob('*.webp')))
    text = text.replace('교재 249–262 · 267–295쪽', f'강의자료 / PDF {count}장')
    # Existing standalone bookmarks should open the same tabbed view as course cards.
    text = text.replace('<head>', f'<head><script>if(window.self===window.top)location.replace("/lecture-practice.html#{key}");</script>', 1)
    slot('<details class="footnote">','</details>', f'<details class="footnote"><summary>자료 출처와 채점 안내</summary><p>{FILES[course["id"]-1]}.pdf. 슬라이드 번호는 표지를 포함한 PDF 페이지입니다. 나열형 빈칸은 순서를 바꾸어 입력해도 채점됩니다.</p>')
    text = text.replace("view='ch8'","view='all'").replace("view=DATA[0].id","view='all'").replace('ie8-9-cloze-v1',key+'-lecture-cloze-v1').replace('8~9장_빈칸노트_',key+'_빈칸노트_')
    text = text.replace('function go(id)', "window.addEventListener('study-note-open', () => { if (view !== 'all') go('all'); });\nfunction go(id)")
    slot('// Registered aliases from the supplied','function termKey','const synonymGroups=[];\n')
    slot('function parts(', 'function row(', (HERE/'lecture-note-terms.js').read_text(encoding='utf-8')+'\n')
    # Keep each answer's original ID and source page. Present child rows in the
    # textbook renderer's existing detail list rather than as separate lesson cards.
    marker = 'function renderNodes('
    layout = (HERE/'lecture-note-layout.js').read_text(encoding='utf-8')
    text = text.replace(marker, layout+'\n'+marker, 1)
    text = text.replace('const body=renderNodes(s.children)', 'const body=renderNodes(studyLayout.get(s.id))')
    text = text.replace('String(allItems.indexOf(n)+1)', 'String(n.displayNumber)')
    text = text.replace("""'<li><span class="row-no">'+(j+1)+'.</span>'+rowHTML(r)+'</li>'""",
                        """'<li data-item="'+r.itemId+'"><span class="row-no">'+(j+1)+'.</span>'+rowHTML(r)+pageLinks(r.whole.page,true)+'</li>'""")
    text = text.replace('function isCorrect(b,value){','function matchesBlank(b,value){\n if(b.answers.some(ans=>mathKey(ans)===mathKey(value)))return true;')
    text = text.replace("isCorrect(b,v)?'correct':b.manual?'review':'wrong';}}return out;", "isCorrect(b,v,s.values)?'correct':b.manual?'review':'wrong';}}return out;")
    text = text.replace('const result=new Set();allBlanks.filter', 'for(const group of new Set(unorderedRows.values()))if(group.some(b=>picked.has(b.id)))for(const b of group)picked.add(b.id);const result=new Set();allBlanks.filter')
    text = text.replace('if(b)paint(b);','if(b){paint(b);for(const peer of unorderedRows.get(id)||[])if(state.checked[peer.id])gradeOne(peer);}')
    text = text.replace('/textbook.html?chapter=8-9&amp;page=', f'/textbook.html?lecture={key}&amp;page=')
    text = text.replace("'교재 ", "'강의자료 ").replace('aria-label="교재 ',f'aria-label="{key.upper()} 슬라이드 ').replace('쪽 열기 (새 탭)',' 열기 (새 탭)').replace('+\'">p. \'+links', '+\'">슬라이드 \'+links')
    text = text.replace('교재 쪽수','슬라이드 번호').replace('쪽수: 교재 열기','슬라이드 번호: 수업자료 열기').replace('교재의 동의어','강의자료의 동의어').replace("+' · 교재 '+b.page+'쪽", "+' · 슬라이드 '+b.page+'")
    write('chapter-'+key+'.html',text)


def content(course, advanced_only=False):
    key = 'ie%02d'%course['id']
    doc = FILES[course['id']-1]+'.pdf'
    sections, questions = [], []
    keywords = set()
    terms_by_section = {}
    for sec in course['sections']:
        sid, title = sec['id'],sec['title']
        cells = REVIEW[sid].split('|')
        assert len(cells)==len(sec['rows']),sid
        context, candidates, slides = [], [], []
        for row, cell in zip(sec['rows'],cells):
            page, _, wrong = cell.partition(':')
            numbers = list(map(int,re.findall(r'\d+', page)))
            for n in numbers:
                assert (ROOT / f'assets/lectures/{key}/{n:02}.webp').is_file(), (row['id'],page)
            slides.extend(numbers)
            row['page'] = page.replace('-','–')
            line = row['text'].replace('PPT ', '강의 ').replace('PPT의','강의의').replace('PPT에서는','이 강의에서는')
            if row['id']=='4-4-10':
                line = line.partition(' (원본')[0]
            row['text']=line
            groups = list(MARK.finditer(line))
            terms = [m[1].split('|')[0] for m in groups]
            keywords.update(terms)
            for slot, term in enumerate(terms):
                terms_by_section.setdefault(term, []).append((sid, row['page'], plain(line), row['id'], slot))
            while context and context[-1][0]>=row['depth']:
                context.pop()
            parents = [label for _,label in context]
            if wrong:
                assert groups and wrong not in groups[0][1].split('|'), row['id']
                correct = terms[0]
                # Keep particles outside the proposed term and preserve the other slots as context.
                clue = line[:groups[0].start()]+'(　)'+plain(line[groups[0].end():])
                true = plain(line)
                if row['id']=='4-4-10':
                    true += ' (44,400 ÷ 31,600 ≈ 1.4051, 슬라이드 결과 표기는 40.5%)'
                label = parents[-1] if parents else title
                prefix = (label+' / ') if parents and label not in clue else ''
                if len(prefix)>53: prefix=title+' / '
                def pairing(term):
                    if row['id'] in BASIC:
                        return phrasing(BASIC[row['id']], int(term != correct))
                    return prefix + as_statement(line, groups[0], term)
                candidates.append((row['id'],row['page'],parents,terms,pairing(correct),pairing(wrong),true))
            else:
                assert not groups, row['id']
            context.append((row['depth'],short_title(row)))
        for i,(page,topic,yes,no) in enumerate(EXTRA[sid]):
            candidates.append((f'{sid}-ex{i+1}',page,[],[topic],yes,no,yes))
        for i,(page,topic,yes,no,reason) in enumerate(WORKED[sid]):
            candidates.append((f'{sid}-ap{i+1}',page,[],[topic],yes,no,reason))
        assert len(candidates)>=5,sid
        section_page = str(min(slides))+'–'+str(max(slides))
        sections.append(dict(id=sid,title=title,page=section_page,subtitle=doc,children=tree(sec['rows'])))
        rng = random.Random('lecture-'+sid)
        flags = [i%2==0 for i in range(len(candidates))]
        rng.shuffle(flags)
        for (item,page,path,terms,yes,no,reason),answer in zip(candidates,flags):
            statement = yes if answer else no
            ident = key+'-'+item+'-'+hashlib.sha256(statement.encode()).hexdigest()[:8]
            assert '〔' not in statement, item
            q = dict(id=ident,chapter=key,sectionId=sid,sectionTitle=title,path=path,
                     topic=title,
                     page=page,sourceText=reason,statement=statement,answer=answer,
                     explanation=reason,keywords=terms,itemId=item,sourceRow=0,
                     itemOrder=len(questions),order=len(questions),kind='concept')
            questions.append(q)
    metadata = dict(version=1,chapter=key,title=course['title'],source=doc,keywordCount=len(keywords),
                    sections=[{k:s[k] for k in ('id','title','page')} for s in sections])
    advanced, cases = build_banks(course, sections, terms_by_section)
    for prefix, deck in [('quiz', questions), ('advanced', advanced), ('multi', cases)]:
        if advanced_only and prefix != 'advanced':
            continue
        bank = dict(metadata, questionCount=len(deck), itemCount=len(deck), questions=deck)
        if prefix == 'advanced':
            bank['version'] = 3
        if prefix == 'multi':
            bank.update(format='case-v1', version=2)
        write(f'{prefix}-data-{key}.json', encode(bank)+'\n')
    if not advanced_only:
        note(key,course,sections)
    return len(questions),len(advanced),len(cases)


def hub(stats):
    # Reuse the textbook study shell and its actual textbook card, tab and panel markup.
    html = (ROOT / 'textbook-study.html').read_text(encoding='utf-8')
    html = re.sub(r'<title>.*?</title>', '<title>강의별 문제 풀기 | 산업공학의 이해 학습</title>', html, count=1)
    description = 'IE01~IE08에서 공부할 강의를 고르고 빈칸, 기본 OX, 심화 OX, 사례형 다지선다를 풀어 보세요.'
    html = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{description}">', html, count=1)
    html = html.replace('href="/lecture-practice.html">강의별 문제</a>', 'href="/textbook-study.html">교재 학습</a>', 1)
    html = html.replace('>교재 열기 ↗</a><button', '>수업자료 열기 ↗</a><button', 1)
    html = html.replace('>교재 목록</button>', ' aria-label="강의 목록">목록</button>', 1)
    html = html.replace('aria-label="교재 장 선택"', 'aria-label="강의 선택"', 1)
    html = re.sub(r'<div class="intro">.*?</div>', '<div class="intro"><p class="eyebrow">산업공학의 이해 / 406.434</p>'
                  f'<h2>강의별 문제 풀기</h2><p>{description}</p></div>', html, count=1, flags=re.S)
    html = html.replace('노트의 교재 쪽수', '노트의 슬라이드 번호')
    defaults = {'/quiz.html?chapter=1-4':'/quiz.html?chapter=ie01',
                '/multi.html?chapter=1-4':'/multi.html?chapter=ie01',
                '/textbook.html?chapter=1-4&amp;page=23':'/textbook.html?lecture=ie01&amp;page=1'}
    header_end = html.index('</header>')
    header = html[:header_end]
    for old, new in defaults.items():
        header = header.replace(old, new)
    html = header + html[header_end:]

    def element(pattern):
        return re.search(pattern, html, re.S).group()

    def markup(node):
        return ET.tostring(node, encoding='unicode', method='html')

    template = element(r'<article class="chapter-card">.*?</article>')
    tab_template = element(r'<button type="button" id="tab-5".*?</button>')
    panel_template = element(r'<section id="panel-5".*?</section>').replace(' hidden>', ' hidden="hidden">')
    cards, tabs, panels, direct = [], [], [], []
    descriptions = [
        '산업의 분류, 시스템적 사고와 최적화, 산업공학의 역사를 복습합니다.',
        '기업의 가치사슬과 전략 분석 도구, 전략의 실행 과정을 복습합니다.',
        '문제 정의에서 수리계획, 확률모델과 시뮬레이션까지 이어서 복습합니다.',
        '화폐의 시간적 가치, 투자 의사결정, 위험과 포트폴리오를 복습합니다.',
        '인체 치수와 작업부하, 인간오류, 작업설계와 측정을 복습합니다.',
        '고객 요구를 제품 사양으로 옮기고 제품의 구조와 개발 과정을 설계하는 방법을 복습합니다.',
        '주문 대응 방식, 설비 배치, 유연 생산시스템과 조립라인을 복습합니다.',
        '병목과 대기행렬, 수요예측, 재고관리와 수익경영을 복습합니다.',
    ]
    for course, (ox, advanced, multi), description in zip(SOURCE, stats, descriptions):
        key = 'ie%02d' % course['id']
        title = course['title']
        count = sum(len(MARK.findall(row['text'])) for section in course['sections'] for row in section['rows'])
        tab = ET.fromstring(tab_template)
        tab.attrib.update(id='tab-'+key, **{'aria-controls':'panel-'+key, 'data-chapter':key, 'aria-label':key.upper()+' '+title})
        tab.text = key.upper()
        tabs.append(markup(tab))

        panel = ET.fromstring(panel_template)
        panel.attrib.update(id='panel-'+key, **{'aria-labelledby':'tab-'+key})
        panel.find('iframe').attrib.update({'data-src':f'/chapter-{key}.html', 'title':title+' 빈칸 노트'})
        panels.append(markup(panel))
        direct.append(f'<a href="/chapter-{key}.html">{escape(title)}</a>')

        card = ET.fromstring(template)
        card.find('p[@class="chapter-number"]').text = key.upper()
        card.find('h3').text = title
        card.find('p[@class="chapter-description"]').text = description
        card.find('p[@class="chapter-meta"]').text = f'{len(course["sections"])}개 단원 / 빈칸 {count}개'
        actions = card.find('div[@class="card-actions"]')
        links = [(f'#{key}', '키워드 학습 →'), (f'/quiz.html?chapter={key}', f'기본 OX · {ox}문항'),
                 (f'/multi.html?chapter={key}', f'다지선다 · {multi}문항'), (f'/textbook.html?lecture={key}&page=1','수업자료 열기 ↗')]
        for a, (url, name) in zip(actions, links):
            a.set('href',url)
            a.set('aria-label', key.upper()+' '+name.rstrip(' ↗→'))
            a.text = name
        advanced_link = ET.Element('a', actions[1].attrib.copy())
        advanced_link.attrib.update(href=f'/quiz.html?chapter={key}&mode=advanced', **{'aria-label':key.upper()+' 심화 OX'})
        advanced_link.text = f'심화 OX · {advanced}문항'
        actions.insert(2, advanced_link)
        if key == 'ie03':
            part = ET.SubElement(actions, 'a', actions[-1].attrib.copy())
            part.attrib.update(href='/textbook.html?lecture=ie03-part1&page=1', **{'aria-label':'IE03 Part 1 수업자료 열기'})
            part.text = 'Part 1 자료 ↗'
        cards.append(markup(card))

    def replace_span(start, end, value):
        nonlocal html
        a = html.index(start)
        html = html[:a] + value + html[html.index(end, a):]

    replace_span('<button type="button" id="tab-1-4"', '</div>', '\n'.join(tabs)+'\n      ')
    replace_span('<noscript>', '</noscript>', '<noscript>'+' / '.join(direct))
    replace_span('<div class="chapters">', '<section class="shortcuts" aria-label="학습 단축키">',
                 '<div class="shortcuts"><a class="book-link" href="/lecture-exam.html">전 범위 실전 모의고사 →</a> <span>IE01~IE08 / OX 30문항</span></div><div class="chapters">\n'+'\n'.join(cards)+'\n</div>\n        ')
    replace_span('<section id="panel-1-4"', '</main>', '\n'.join(panels)+'\n  ')
    write('lecture-practice.html',html)


if __name__=='__main__':
    advanced_only = '--advanced-only' in sys.argv[1:]
    totals = [content(course, advanced_only) for course in SOURCE]
    if not advanced_only:
        hub(totals)
    print('Basic OX / advanced OX / case questions per course:',totals)

