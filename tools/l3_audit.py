"""Verify L3 route, assessment and lexical evidence, and export review tables."""
import base64
import gzip
import csv
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'docs/content'
course = json.loads((root / 'data/course.js').read_text(encoding='utf-8').removeprefix('window.COURSE='))
topics = {t['id']: t for t in course['route'] if t['level'] == 'L3'}
owner = {':'.join(unit): t for t in topics.values() for unit in t['units']}
with (out / 'lessons.csv').open(encoding='utf-8-sig') as stream:
    titles = {r[2]: r[3] for r in csv.reader(stream) if r[0] == 'L3'}
assert len(topics) == 12 and len(owner) == 95 and owner.keys() == titles.keys()


def blocks(file):
    text = (root / 'data' / file).read_text(encoding='utf-8')
    for block in text.split(chr(96))[1::2]:
        rows = [line.split('|') for line in block.splitlines()]
        assert all(cell.strip() for row in rows for cell in row)
        yield rows


def sheet(name, header, rows):
    with (out / name).open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(header)
        for row in rows:
            assert len(row) == len(header)
            writer.writerow(row)


scenes, = blocks('l3.js')
finals, probes = blocks('l3-exams.js')
roots, senses = blocks('root-study.js')
assert [r[0] for r in scenes] == list(owner)
assert [r[0] for r in probes] == list(topics)
assert Counter(r[1] for r in finals) == {s: 20 for s in 'RGLW'}
assert {r[0] for r in senses} == {k.split(':')[1] for k in owner if k.startswith('sense:')}
assert len(roots) == len({r[0] for r in roots}) == 60
assert {r['root'] for r in course['lex']} <= {r[0] for r in roots}
for rows, column in [(scenes, 1), (scenes, 4), (senses, 1), (roots, 4)]:
    assert len(set(r[column] for r in rows)) == len(rows)
sheet('L3-audit.csv', ['مبحث', 'شناسه', 'عنوان', 'مواجهه', 'برداشت نمونه', 'قرینه', 'تغییر موقعیت', 'پاسخ نمونه'],
      ([owner[k]['title'], k, titles[k], *cells] for k, *cells in scenes))

questions = []
for k, skill, prompt, answers, why, *clips in finals:
    assert k in owner and clips == (['o_' + k.split(':')[1]] if skill == 'L' else [])
    if skill == 'R':
        assert prompt.startswith('@') or prompt.count('¶') == 1
        assert all(' ' in variant.strip() for variant in answers.split('/'))
    assert '*' not in answers[1:]
    questions.append(['جامع', k, skill, prompt.replace('¶', '\n'), answers, why, ''.join(clips)])
for k, *cells in probes:
    assert len(cells) == 12
    for i, skill in enumerate('RGWW'):
        questions.append(['مبحثی', k, skill, *cells[3*i:3*i+3], ''])
assert len({q[3] for q in questions}) == len(questions)
assert all(all(part.strip('* ') for part in q[4].split('/')) for q in questions)
sheet('L3-exams.csv', ['آزمون', 'شناسه', 'مهارت', 'پرسش', 'پاسخ‌های نمونه', 'دلیل', 'صوت'], questions)

clips = {x['id']: x for x in course['listen']}
pairs = {x['id']: x['clips'] for x in course['duets']}
audio = []
for k in owner:
    kind, uid = k.split(':')
    for clip in pairs[uid] if kind == 'duet' else [uid] if kind == 'listen' else []:
        path = f'audio/o_{clip}.mp3'
        assert (root / path).stat().st_size > 0
        audio.append([k, path, clips[clip]['ar'], clips[clip]['fa']])
assert len(audio) == 30
assert sorted(r[0] for r in finals if r[1] == 'L') == sorted(k for k in owner if k.startswith('listen:'))
sheet('L3-audio.csv', ['شناسه', 'مسیر', 'گفتار', 'ترجمه'], audio)

dictionary = json.loads((root / 'data/dictionary.js').read_text(encoding='utf-8').removeprefix('window.MUAJAM='))
index = json.loads(gzip.decompress(base64.b64decode(dictionary['index'])))
books = {book[0]: book[1] for book in dictionary['books']}
sources = []
for key, *_ in roots:
    lookup = {'فردوس': ['فردس'], 'صلو': ['صلو', 'صلي']}.get(key, [key])
    for uid, head, tag, _, inferred in index:
        if tag in lookup:
            sources.append([key, uid, books[uid.split('-')[0]], head, tag, 'پیشنهادی' if inferred else 'نمایه'])
sheet('root-sources.csv', ['پرونده', 'شناسه', 'کتاب', 'مدخل', 'کلید نمایه', 'نوع برچسب'], sources)
sheet('root-study.csv', ['کلید', 'صورت', 'ساخت', 'یادداشت', 'تمرین', 'پاسخ', 'بازخورد'], roots)
sheet('L3-senses.csv', ['شناسه', 'پرسش', 'گزینش', 'بدیل', 'دلیل', 'تغییر موقعیت', 'نمونه'], senses)
print(len(scenes), 'lessons,', len(questions), 'authored questions,', len(set(r[1] for r in audio)),
      'clips,', len(senses), 'sense tasks,', len(roots), 'studies,', len(sources), 'dictionary entries')
