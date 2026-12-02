"""Compile reviewed concept contrasts, paired case conditions and figure-reading tasks."""
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import random
import re

DATA = Path(__file__).with_name('practice')
CONTRAST = re.compile(r'\{([^{}~]+)~([^{}~]+)\}')
PARTICLES = [('은', '는'), ('을', '를'), ('이', '가'), ('과', '와'), ('으로', '로')]


def phrasing(template, side):
    match = CONTRAST.search(template)
    assert match and len(CONTRAST.findall(template)) == 1, template
    word = match[side + 1]
    tail = template[match.end():]
    last = ord(word[-1]) - 0xac00
    if 0 <= last < 11172:
        jong = last % 28
        for pal, vowel in PARTICLES:
            particle = re.match(r'(' + pal + '|' + vowel + r')(?=\s|[.,?!]|$)', tail)
            if particle:
                consonant = jong != 0 and not (pal == '으로' and jong == 8)
                tail = (pal if consonant else vowel) + tail[particle.end():]
                break
    return template[:match.start()] + word + tail


def fingerprint(*values):
    return hashlib.sha256(json.dumps(values, ensure_ascii=False).encode()).hexdigest()[:10]


def groups(filename):
    result = []
    for line in (DATA / filename).read_text(encoding='utf8').splitlines():
        if line.startswith('@'):
            result.append((line[1:].split('|'), []))
        elif line.strip():
            result[-1][1].append(line)
    return result


def page(chapter, pages):
    value = pages.replace('-', '–')
    nums = [int(n) for n in value.split('–')]
    assert len(nums) <= 2 and nums == sorted(nums), pages
    for n in range(nums[0], nums[-1]+1):
        assert (DATA.parents[1] / 'assets' / 'lectures' / chapter / f'{n:02d}.webp').exists(), (chapter, n)
    return value


def reviewed_questions(key, titles, terms):
    """Read complete, independently keyed exam statements in their published order."""
    slots = {f'{row_id}:{slot}': (term, sid, slide)
             for term, locations in terms.items() for sid, slide, _, row_id, slot in locations}
    slides = json.loads((DATA.parents[1] / 'assets' / 'lectures' / key / 'lessons.json').read_text(encoding='utf8'))
    revisions = json.loads((DATA / 'exam-v1-revisions.json').read_text(encoding='utf8'))
    edition_two = json.loads((DATA / 'exam-v2-revisions.json').read_text(encoding='utf8'))
    charts = {}
    for (sid, slide, kind, caption, columns, cells), (stem,) in groups('charts.txt'):
        if sid.split('/')[0] in titles:
            figure = dict(type=kind, caption=caption, columns=columns.split(','),
                          rows=[row.split(',') for row in cells.split(';')])
            assert all(len(row) == len(figure['columns']) for row in figure['rows'])
            charts[sid] = (slide, stem, figure)

    result = []
    for (concept, definition), lines in groups('concepts-' + key[2:] + '.txt'):
        for line in lines:
            qid, slot, topic, verdict, skill, statement, fault, correction, reason, difficulty, context, refs, chart, display_topic = line.split('|')
            assert difficulty in ('basic', 'standard', 'advanced', 'challenge'), qid
            answer = verdict == 'O'
            assert verdict in ('O', 'X') and qid.startswith(key + '-adv-')
            assert definition and reason and statement and (not fault and not correction if answer else
                    fault and fault in statement and correction and correction != statement), qid
            if slot.startswith('figure:'):
                sid = slot.split(':')[1]
                slide, stem, figure = charts[sid]
                extra = dict(kind='figure', figure=figure, stem=stem, stimulusId=key+'-chart-'+sid)
            else:
                term, sid, slide = slots.pop(slot)
                assert topic == term, qid
                extra = dict(kind='concept', sourceSlot=slot)
            if chart:
                _, chart_stem, figure = charts[chart]
                extra.update(figure=figure, stem=chart_stem, stimulusId=key+'-chart-'+chart)
            if context:
                extra['stem'] = ' '.join(filter(None, [extra.get('stem'), context]))
            physical = ', '.join(page(key, ref) for ref in (refs or slide).split(','))
            printed = {n:slides[int(n)-1].get('printed') for n in re.findall(r'\d+', physical)} if key == 'ie08' else {}
            index = len(result)
            q = dict(id=qid, itemId=qid, chapter=key, sectionId=sid, sectionTitle=titles[sid], path=[],
                     topic=display_topic or topic, keywords=[display_topic or topic], page=physical, printedPages=printed,
                     statement=statement, answer=answer, fault=fault, correctedStatement=correction or statement,
                     conceptId=concept, conceptExplanation=definition, explanation=reason, skill=skill, difficulty=difficulty,
                     order=index, itemOrder=index, sourceRow=0, **extra)
            if display_topic and not slot.startswith('figure:'):
                q['sourceTerm'] = topic
            if slot == 'figure:8-5':
                previous = Decimal(0)
                probabilities = []
                for quantity, cumulative in figure['rows']:
                    value = Decimal(cumulative)
                    probabilities.append([quantity, cumulative, str(value - previous)])
                    previous = value
                q['solutionFigure'] = dict(type='table', caption='누적확률의 차이로 구한 수요별 확률',
                    columns=['수요(부)', '누적확률', '해당 수요의 확률'], rows=probabilities)
            if qid in revisions:
                q['previous'] = revisions[qid]
            if qid in edition_two:
                q['previousV2'] = edition_two[qid]
            result.append(q)
    assert not slots and len({q['id'] for q in result}) == len(result)
    return result


def build(course, sections, terms):
    key = 'ie%02d' % course['id']
    num = key[2:]
    titles = {s['id']: s['title'] for s in sections}
    advanced = reviewed_questions(key, titles, terms)
    cases = []
    notes = dict(line.split('|',1) for line in (DATA / 'case-notes.txt').read_text(encoding='utf8').splitlines())
    figures = json.loads((DATA / 'case-figures.json').read_text(encoding='utf8'))
    families = groups(f'cases-{num}.txt')
    assert [h[0].split()[0] for h, _ in families] == list(titles)
    for index, (head, lines) in enumerate(families):
        section_page, name, stem, *variants = head
        sid, slide = section_page.split()
        assert len(variants) == 2 and len(lines) == 5
        assert sum(line[:2] in ('LR','RL') for line in lines) >= 2
        for variant, situation in enumerate(variants):
            ordinal = sum((6,6,7,7,8,7,8,7)[:course['id']-1])*2 + index*2 + variant
            flags = [i <= ordinal % 4 for i in range(5)]
            random.Random(sid + str(variant)).shuffle(flags)
            choices = []
            for line, answer in zip(lines, flags):
                spec, template = line.split('|')
                mask, _, ref = spec.partition('@')
                assert len(mask)==2 and set(mask)<=set('LR')
                chapter, physical = ref.split(':') if ref else (key, slide)
                side = int(mask[variant] == 'R')
                statement = phrasing(template, side if answer else 1-side)
                corrected = phrasing(template, side)
                choices.append(dict(chapter=chapter, page=page(chapter,physical), statement=statement, answer=answer,
                                    explanation=corrected+' '+notes[sid], id=fingerprint(sid, variant, statement)))
            target = stem + ' ' + situation
            qid = key + '-case-' + fingerprint(target, choices)
            cases.append(dict(id=qid, chapter=key, sectionId=sid, sectionTitle=titles[sid], itemId=qid, sourceRow=0,
                              page=page(key,slide), kind='case', path=[name], topic=name, target=target, choices=choices))
            if sid in figures:
                cases[-1]['figure'] = figures[sid][variant]
    return advanced, cases
