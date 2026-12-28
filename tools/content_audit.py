"""Regenerate the editorial inventory from the compiled course, without network access."""
import csv
import json
from collections import Counter
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'docs/content'
out.mkdir(parents=True, exist_ok=True)
course = json.loads((root / 'data/course.js').read_text(encoding='utf-8').removeprefix('window.COURSE='))
groups = dict(read='read', gram='gram', speak='dlg', syntax='syntax', sense='senses',
              exchange='exchanges', duet='duets', listen='listen', text='texts',
              root='lex', sura='suras', research='research')
items = {(kind, x['root' if kind == 'root' else 'id']): x
         for kind, name in groups.items() for x in course[name]}
items.update({('verb', key): item for key, item in course['verbContext'].items()})
lessons, queue, seen = [], [], set()
for topic in course['route']:
    for kind, key in topic['units']:
        item = items[kind, key]
        assert (kind, key) not in seen
        seen.add((kind, key))
        title = item.get('title') or item.get('standard') or key
        source = item.get('ref', '')
        action = 'حفظ و بازبینی آموزشی'
        if kind == 'speak':
            source = 'DLI 1983 • ' + item['page']
            clips = item['clips'] or [False] * len(item['lines'])
            for n, (line, recorded) in enumerate(zip(item['lines'], clips, strict=True), 1):
                if not recorded:
                    queue.append([topic['level'], key, title, n, *line])
            action = 'حفظ نسخهٔ تاریخی'
            if not all(clips):
                action += ' • ضبط مستقل برای ' + str(clips.count(False)) + ' سطر'
        elif kind == 'exchange':
            source = 'تألیفی • ' + item['dialogue'] + ' • ' + item['clip']
            assert ('speak', item['dialogue']) in seen, key
            action = 'بازبینی بغدادی و ضبط دو نقش'
        elif kind == 'listen':
            source = 'Omnilingual ASR • acm_Arab • ' + key
            action = 'تطبیق پیاده‌سازی با صدا و تأیید گونه'
        elif kind == 'text':
            if item.get('base'):
                source += ' • ' + item['base']
            action = 'مقابله با خوانش ضبط‌شده' if item.get('takes') else 'بازبینی ترجمه و تحلیل'
        elif kind == 'sura':
            source = 'تنزیل و پیکرهٔ عربی قرآن'
            action = 'بازبینی تجوید و مرزهای صوت با مدرس'
        elif kind == 'root':
            source = item['claim']['src']
            action = 'کنترل شاهد تاریخ‌دار و درجهٔ اطمینان'
        elif kind == 'duet':
            source = ' • '.join(item['clips'])
        elif kind == 'research':
            source = ' • '.join(f'{s}:{a}:{i+1}' for s, a, i in item['refs'])
        lessons.append([topic['level'], topic['title'], kind + ':' + key, title, source,
                        item.get('url', ''), action])
assert seen == set(items), set(items) - seen
for filename, header, rows in [
    ('lessons', ['سطح', 'مبحث', 'شناسه', 'عنوان یا نمونه', 'مرجع یا پیوند درسی', 'نشانی', 'اقدام پیشنهادی'], lessons),
    ('recording-queue', ['سطح', 'گفت‌وگو', 'عنوان', 'سطر', 'نقش', 'عربی', 'فارسی'], queue)
]:
    with (out / (filename + '.csv')).open('w', encoding='utf-8-sig', newline='') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(header)
        writer.writerows(rows)
print(len(lessons), Counter(row[0] for row in lessons), len(queue), 'lines without individual audio')
