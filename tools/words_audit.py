"""Validate and export the usage and word assessment tables for review."""
import csv
import re
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = (root / 'data/word-lab.js').read_text(encoding='utf-8')


def table(name, width, count):
    block = re.search(r'const ' + name + r' = `([^`]+)`', source)[1]
    rows = {}
    for row in block.splitlines():
        key, *fields = row.split('|')
        if key in rows or not key or len(fields) != width or not all(fields):
            raise ValueError(row)
        rows[key] = fields
    if len(rows) != count:
        raise ValueError(name)
    return rows


usage = table('usagePairs', 9, 40)
forms = table('formationTasks', 3, 40)
practice = table('guidedWords', 3, 40)
spoken = table('dialectTasks', 7, 20)
if not usage.keys() == forms.keys() == practice.keys():
    raise ValueError('Unpaired family exercise')
tasks = []


def task(k, key, prompt, answers, explanation, clip=''):
    tasks.append([f'lex:{k}:{key}', prompt, answers.lstrip('*'),
                  'بله' if answers.startswith('*') else 'خیر', explanation, clip])


for key, row in usage.items():
    task('R', key, row[7], row[8], row[6])
    task('G', key, *forms[key])
for key, row in spoken.items():
    audio = f'audio/{key}.mp3'
    if not (root / audio).stat().st_size:
        raise ValueError(audio)
    task('L', key, *row[1:4], audio)
    task('W', key, *row[4:])


def export(name, header, rows):
    with (root / 'docs/content' / f'word-{name}.csv').open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f, lineterminator='\n')
        writer.writerow(header.split('|'))
        writer.writerows(rows)


export('usage', 'کلید|اول|معنی اول|جملهٔ اول|دوم|معنی دوم|جملهٔ دوم|نکته|تمرین هدایت‌شده|پاسخ (* با حرکت)|توضیح',
       [[key, *row[:7], *practice[key]] for key, row in usage.items()])
export('tests', 'شناسه|صورت سؤال|پاسخ‌های پذیرفته|حرکت الزامی|دلیل|صوت', tasks)
print(len(usage), 'contrasts,', len(tasks), 'questions,', len(spoken), 'clips')
