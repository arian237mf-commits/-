"""Verify L4 assignments, audio, source links and review tables."""
import csv
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'docs/content'
course = json.loads((root / 'data/course.js').read_text(encoding='utf-8').removeprefix('window.COURSE='))
topics = {t['id']: t for t in course['route'] if t['level'] == 'L4'}
owner = {':'.join(unit): t for t in topics.values() for unit in t['units']}
with (out / 'lessons.csv').open(encoding='utf-8-sig') as stream:
    titles = {r[2]: r[3] for r in csv.reader(stream) if r[0] == 'L4'}
assert len(topics) == 6 and len(owner) == 49 and owner.keys() == titles.keys()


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


scenes, senses = blocks('l4.js')
finals, probes = blocks('l4-exams.js')
assert [r[0] for r in scenes] == list(owner)
assert [r[0] for r in probes] == list(topics)
assert {r[0] for r in senses} == {k.split(':')[1] for k in owner if k.startswith('sense:')}
assert len({r[i] for r in scenes for i in (1, 4, 6)}) == 3 * len(owner)
texts = {'text:' + x['id']: x for x in course['texts'] if x['level'] == 'L4'}
assert set(texts) == {k for k in owner if k.startswith('text:')}
sheet('L4-audit.csv', ['مبحث', 'شناسه', 'عنوان', 'منبع متن', 'مواجهه', 'برداشت', 'قرینه',
                       'تغییر موقعیت', 'پاسخ نمونه', 'مرور هفت‌روزه', 'نمونهٔ مرور'],
      ([owner[k]['title'], k, titles[k], texts.get(k, {}).get('ref', ''), *cells] for k, *cells in scenes))
sheet('L4-senses.csv', ['شناسه', 'موقعیت', 'گزینش', 'بدیل', 'توضیح', 'تغییر', 'نمونه'], senses)

questions = []
assert Counter(r[1] for r in finals) == {s: 20 for s in 'RGLW'}
assert len({r[-1] for r in finals if r[1] == 'L'}) == 20
assert sum(r[2].startswith('@') for r in finals if r[1] == 'R') == 4
for k, skill, prompt, forms, why, *voice in finals:
    assert k in owner and len(voice) == int(skill == 'L')
    if skill == 'R':
        assert prompt.startswith('@') or prompt.count('¶') == 1
        assert all(' ' in s.strip() for s in forms.split('/'))
    questions.append(['جامع', k, skill, prompt.replace('¶', '\n'), forms, why, ''.join(voice)])
for k, *cells in probes:
    assert len(cells) == 18
    for i, skill in enumerate('RGWWLL'):
        prompt, forms, why = cells[i*3:i*3+3]
        clip = ''
        if skill == 'L':
            marker, prompt = prompt.split(' ', 1)
            assert marker.startswith('@o_')
            clip = marker[1:]
        questions.append(['مبحثی', k, skill, prompt, forms, why, clip])
assert len({q[3] for q in questions}) == len(questions)
assert all('*' not in q[4][1:] and all(v.strip('* ') for v in q[4].split('/')) for q in questions)
sheet('L4-exams.csv', ['آزمون', 'شناسهٔ مرور', 'مهارت', 'پرسش', 'کلید', 'دلیل', 'صوت'], questions)

voices = {'o_' + x['id']: (x['ar'], x['fa']) for x in course['listen']}
uses = {}
for k, t in texts.items():
    if t.get('base'):
        assert 'text:' + t['base'] in owner
    if t.get('clip'):
        uses.setdefault('o_' + t['clip'], []).append(k)
    for voice in t.get('takes', []):
        voices[voice] = t['lines'][0][:2]
        uses.setdefault(voice, []).append(k)
for n, q in enumerate(questions, 1):
    if q[-1]:
        uses.setdefault(q[-1], []).append(f'{q[0]} {n}')
rows = []
for voice, refs in sorted(uses.items()):
    path = f'audio/{voice}.mp3'
    assert (root / path).stat().st_size > 0
    rows.append([path, 'گفتار عراقی' if voice.startswith('o_') else 'خوانش متن', *voices[voice], '، '.join(refs)])
sheet('L4-audio.csv', ['مسیر', 'نوع', 'عربی', 'فارسی', 'کاربرد'], rows)
print(len(scenes), 'L4 lessons,', len(questions), 'authored questions,', len(rows), 'recordings',
      Counter(row[1] for row in rows))
