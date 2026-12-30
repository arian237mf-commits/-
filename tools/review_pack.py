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
    for name in ['LICENSES.txt','data/discovery.js','data/cross.js','data/finals.js',
                 'data/duets.txt','data/audio.json','src/journey.js','src/transfer.js',
                 'docs/content/learning-journey.csv','data/tajwid.txt','data/dialogues.txt','data/listen.txt','data/syllables.json','data/transfer.js','data/l0.js','data/l1.js','data/quran_units.txt','docs/content/Lisan-L1-audit.csv']:
        z.write(root/name,name)
    sheet('lessons.csv',['فصل','مبحث','درس','مسیر داخل برنامه'],
          [[t['level'],t['title'],':'.join(u),'#'+t['level'].lower()+'/'+':'.join(u)] for t in topics for u in t['units']])
    snippets={v['id']:k for k,v in course['syllables'].items()}
    snippets.update({'o_'+x['id']:x['raw'] for x in course['listen']})
    for word,takes in course['words'].items():
        for voice in takes:
            snippets[voice['id']]=word+' · '+voice['by']
    record=[]
    for d in course['dlg']:
        if 'speak:'+d['id'] in keys:
            prefix='d'+d['id'].replace('.','_')
            snippets[prefix]=d['title']
            for i,line in enumerate(d['lines']):
                clip=prefix+'_'+str(i)
                snippets[clip]=line[1]
                if not (root/'audio'/(clip+'.mp3')).is_file():
                    record.append([d['title'],clip,line[0],line[1],line[2]])
    sheet('recording-queue.csv',['درس','شناسهٔ پیشنهادی','نقش','متن پیشنهادی برای کنترل گویش','ترجمه'],record)
    quran=json.loads((root/'data/quran.js').read_text(encoding='utf-8').split('=',1)[1].strip().rstrip(';'))
    z.writestr('QURAN-NOTICE.txt',quran['notice'])
    ayat=[]
    for k in keys:
        if not k.startswith('sura:'):
            continue
        n=int(k.split(':')[1])
        for a,verse in enumerate(quran['suras'][n-1],1):
            ayat.append([n,a,verse[0],'audio/verse'+str(a)+'.mp3' if n==1 else 'الگوی برخط در برنامه'])
    sheet('recitation.csv',['سوره','آیه','متن مأخذ','صوت'],ayat)
    def bank(name,index=0):
        raw=(root/('data/'+name+'.js')).read_text(encoding='utf-8').split(chr(96))[1::2][index]
        return [line.split('|') for line in raw.splitlines()]
    sheet('finals.csv',['فصل','مهارت','پرسش','پاسخ‌های پذیرفته','توضیح','صوت'],
          [r if len(r)==6 else r+[''] for r in bank('finals')])
    sheet('cases.csv',['مبحث','موقعیت','نوبت اول','پاسخ ۱','بازخورد ۱','نوبت دوم','پاسخ ۲','بازخورد ۲'],bank('cross'))
    sheet('recall.csv',['نوبت','مبحث','۲۴ ساعت','پاسخ ۱','۷ روز','پاسخ ۲','توضیح'],
          [[label]+r for label,i in [('اول',2),('پس از خطا',3)] for r in bank('transfer',i)])
    audio=[]
    for f in sorted((root/'audio').glob('*.mp3')):
        if f.stem in snippets or f.stem.startswith(('verse','q1_','phrase_')):
            z.write(f,'audio/'+f.name)
            audio.append(['audio/'+f.name,snippets.get(f.stem,'روخوانی')])
    sheet('audio.csv',['مسیر','متن یا برچسب'],audio)
    sheet('tajwid.csv',['سوره','پرسش','پاسخ','توضیح'],[[a[0],a[1],a[2],a[-1]] for a in (s.split('|') for s in (root/'data/tajwid.txt').read_text().splitlines() if s and not s.startswith('#')) if 'sura:'+a[0] in keys])
    print(len(audio),'audio files,',len(record),'missing lines,',len(ayat),'verses')
