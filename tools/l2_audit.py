"""Validate authored L2 material and optionally build a private reviewer packet."""
import csv
import json
import sys
import zipfile
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'docs/content'
course = json.loads((root / 'data/course.js').read_text(encoding='utf-8').removeprefix('window.COURSE='))
topics = {t['id']: t for t in course['route'] if t['level'] == 'L2'}
owner = {':'.join(unit): t for t in topics.values() for unit in t['units']}
with (out / 'lessons.csv').open(encoding='utf-8-sig') as stream:
    titles = {r[2]: r[3] for r in csv.reader(stream) if r[0] == 'L2'}
assert len(topics) == 25 and len(owner) == 207 and owner.keys() == titles.keys()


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


scenes, = blocks('l2.js')
finals, cases, messages = blocks('l2-exams.js')
assert [r[0] for r in scenes] == list(owner)
assert [r[0] for r in cases] == [r[0] for r in messages] == list(topics)
assert len({r[1] for r in scenes}) == len({r[4] for r in scenes}) == 207
assert Counter(r[1] for r in finals) == dict.fromkeys('RGLW', 20)
assert [r[1] for r in finals] == [k for k in 'RGLW' for _ in range(20)]
duets = {d['id']: d['clips'] for d in course['duets']}
voices = {'o_' + x['id']: (x['ar'], x['fa']) for x in course['listen']}
dialogues = {}
for d in course['dlg']:
    prefix = 'd' + d['id'].replace('.', '_')
    dialogues[prefix] = []
    voices[prefix] = (d['title'], d['ctx'])
    for i, line in enumerate(d['lines']):
        clip = prefix + '_' + str(i)
        if d['clips'] and d['clips'][i]:
            voices[clip] = line[-2:]
            dialogues[prefix].append(clip)


def opening(key):
    kind, ident = key.split(':')
    if kind == 'listen':
        return ['o_' + ident]
    if kind == 'duet':
        return ['o_' + x for x in duets[ident]]
    if kind == 'speak':
        return ['d' + ident.replace('.', '_')]
    return []


sources = {}
lessons = []
for i, (key, *content) in enumerate(scenes, 1):
    clips = opening(key)
    for clip in clips:
        for audio in [clip, *dialogues.get(clip, [])]:
            sources.setdefault(audio, []).append(key)
    lessons.append([i, owner[key]['title'], key, titles[key], *content, ' '.join(clips)])
assert sum(bool(r[-1]) for r in lessons) == 67
exams = []


def question(name, key, skill, task, forms, why, clip=''):
    assert (skill == 'L') == bool(clip)
    if clip:
        assert key in sources[clip], (clip, key)
    exams.append([name, owner[key]['title'], key, skill, task, forms, why, clip])


for row in finals:
    question('جامع', *row)
for topic, read, a, why, grammar, b, explanation in cases:
    question('مبحث', topic, 'R', read, a, why)
    question('مبحث', topic, 'G', grammar, b, explanation)
for topic, *items in messages:
    assert len(items) == 8
    for offset in (0, 4):
        clip, ask, forms, why = items[offset:offset + 4]
        key = next(k for k in sources[clip] if owner[k]['id'] == topic)
        question('مبحث', key, 'L', ask, forms, why, clip)
assert len({r[4] for r in exams}) == len(exams) == 180
audio = []
for clip in sorted(sources):
    file = 'audio/' + clip + '.mp3'
    assert (root / file).stat().st_size > 0
    audio.append([file, ' '.join(sources[clip]), *voices[clip]])
sheet('L2-audit.csv', ['ردیف','مبحث','درس','عنوان','موقعیت نخست','نمونه','دلیل','تغییر موقعیت','نمونهٔ دوم','صدای آغاز'], lessons)
sheet('L2-exams.csv', ['آزمون','مبحث','پیوند','مهارت','سؤال','صورت‌های پذیرفته','توضیح','صوت'], exams)
sheet('L2-audio.csv', ['فایل','درس‌ها','رونویسی یا عنوان','معنی یا موقعیت'], audio)
if len(sys.argv) > 1:
    dest = Path(sys.argv[1])
    with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED) as z:
        for name in ['L2.fa.md', 'L2-audit.csv', 'L2-exams.csv', 'L2-audio.csv']:
            z.write(out / name, name)
        z.write(root / 'LICENSES.txt', 'LICENSES.txt')
        for file, *_ in audio:
            z.write(root / file, file)
    with zipfile.ZipFile(dest) as z:
        assert z.testzip() is None and len(z.namelist()) == len(audio) + 5
print(len(lessons), 'lessons,', len(exams), 'authored questions,', len(audio), 'recordings')
