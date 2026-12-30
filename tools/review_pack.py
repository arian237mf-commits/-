"""Assemble public teaching materials without learner recordings."""
from pathlib import Path
import csv, io, json, sys, zipfile

root = Path(__file__).resolve().parents[1]
course = json.loads((root/'data/course.js').read_text().removeprefix('window.COURSE='))
topics = [x for x in course['route'] if x['level'] in ('L0','L1')]
keys = [':'.join(u) for t in topics for u in t['units']]
assert len(keys) == 184
with zipfile.ZipFile(sys.argv[1], 'w', zipfile.ZIP_DEFLATED) as z:
    def sheet(name, columns, rows):
        stream = io.StringIO()
        writer = csv.writer(stream)
        writer.writerow(columns + ['وضعیت','زمان یا آیه','ایراد','اصلاح پیشنهادی','نام و تخصص بازبین','تاریخ'])
        for row in rows:
            writer.writerow(row + ['بررسی نشده','','','','',''])
        z.writestr(name,stream.getvalue().encode('utf-8-sig'))
    z.write(root/'docs/content/REVIEW.fa.md','README.fa.md')
    for name in ['LICENSES.txt','data/tajwid.txt','data/dialogues.txt','data/listen.txt','data/syllables.json','data/transfer.js','data/l0.js','data/l1.js','data/quran_units.txt','docs/content/Lisan-L1-audit.csv']:
        z.write(root/name,name)
    sheet('lessons.csv',['فصل','مبحث','درس','مسیر داخل برنامه'],
          [[t['level'],t['title'],':'.join(u),'#'+t['level'].lower()+'/'+':'.join(u)] for t in topics for u in t['units']])
    snippets={v['id']:k for k,v in course['syllables'].items()}
    snippets.update({'o_'+x['id']:x['raw'] for x in course['listen']})
    for d in course['dlg']:
        if 'speak:'+d['id'] in keys:
            prefix='d'+d['id'].replace('.','_')
            snippets[prefix]=d['title']
            for i,line in enumerate(d['lines']):
                snippets[prefix+'_'+str(i)]=line[1]
    audio=[]
    for f in sorted((root/'audio').glob('*.mp3')):
        if f.stem in snippets or f.stem.startswith(('verse','q1_','phrase_')):
            z.write(f,'audio/'+f.name)
            audio.append(['audio/'+f.name,snippets.get(f.stem,'روخوانی')])
    sheet('audio.csv',['مسیر','متن یا برچسب'],audio)
    sheet('tajwid.csv',['سوره','پرسش','پاسخ','توضیح'],[[a[0],a[1],a[2],a[-1]] for a in (s.split('|') for s in (root/'data/tajwid.txt').read_text().splitlines() if s and not s.startswith('#')) if 'sura:'+a[0] in keys])
    print(len(audio),'audio files')
