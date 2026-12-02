"""Compile reviewed concept contrasts, paired case conditions and figure-reading tasks."""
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


def build(course, sections, terms):
    key = 'ie%02d' % course['id']
    num = key[2:]
    titles = {s['id']: s['title'] for s in sections}
    advanced, cases = [], []
    remaining = {term:locations.copy() for term, locations in terms.items()}
    entries = [line.split('|', 2) for line in (DATA / f'concepts-{num}.txt').read_text(encoding='utf8').splitlines()]
    entries = [(None, *entry) for entry in entries]
    repeats = (DATA / 'repeated-concepts.txt').read_text(encoding='utf8').splitlines()
    entries += [line.split('|', 3) for line in repeats if line.startswith(str(course['id'])+'-')]
    odds = [i % 2 == 0 for i in range(len(entries))]
    random.Random(key + '/concepts').shuffle(odds)

    def claim(sid, slide, term, template, reason, answer, figure=None):
        correct = phrasing(template, 0)
        statement = phrasing(template, int(not answer))
        item = dict(chapter=key, sectionId=sid, sectionTitle=titles[sid], path=[], topic=term,
                    page=page(key, slide), keywords=[term], statement=statement, answer=answer,
                    kind='figure' if figure else 'concept', fault='' if answer else CONTRAST.search(template)[2],
                    explanation=correct + (' ' + reason if reason else ''))
        item['id'] = f'{key}-adv-{fingerprint(sid, term, statement, answer, figure)}'
        if figure:
            item['figure'] = figure
        return item

    for (expected_row, term, template, *extra), answer in zip(entries, odds):
        sid, slide, row, source_row, slot = remaining[term].pop(0)
        assert expected_row is None or expected_row == source_row
        if not remaining[term]:
            del remaining[term]
        reason = extra[0] if extra else row
        advanced.append(dict(claim(sid, slide, term, template, reason, answer), sourceSlot=f'{source_row}:{slot}'))
    assert not remaining, list(remaining)
    for head, lines in groups('charts.txt'):
        sid, slide, kind, caption, columns, cells = head
        if sid not in titles:
            continue
        figure = dict(type=kind, caption=caption, columns=columns.split(','), rows=[r.split(',') for r in cells.split(';')])
        assert all(len(r) == len(figure['columns']) for r in figure['rows'])
        for i, line in enumerate(lines):
            template, reason = line.split('|')
            advanced.append(claim(sid, slide, titles[sid], template, reason, (i+course['id'])%2==0, figure))
    def source_order(q):
        coordinates = q.get('sourceSlot', '0-0-999:0').replace(':','-').split('-')
        return list(titles).index(q['sectionId']), int(coordinates[2]), int(coordinates[3])
    advanced.sort(key=source_order)
    for i, q in enumerate(advanced):
        q.update(order=i, itemOrder=i, itemId=q['id'], sourceRow=0)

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
