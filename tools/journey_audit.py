"""Check the journey banks and export lesson-level traceability. Standard library."""
import csv
import json
import re
import unicodedata
from collections import Counter,defaultdict
from pathlib import Path

root=Path(__file__).resolve().parents[1]
def read(name):
    return (root/'data'/name).read_text(encoding='utf-8')
course=json.loads(read('course.js').removeprefix('window.COURSE='))
topics=[x for x in course['route'] if x['level'] in ('L0','L1')]
names=[':'.join(u) for t in topics for u in t['units']]
assert len(topics)==23 and len(set(names))==len(names)==184

def rows(name,n=1):
    for block in read(name+'.js').split('`')[1::2][:n]:
        for line in block.splitlines():
            yield line.split('|')

def index(data):
    output={}
    for key,*rest in data:
        assert key not in output and all(rest),key
        output[key]=rest
    return output

scenes=index(rows('discovery',3))
free=index(rows('transfer',2))
goals={r[0]:r[1] for r in rows('l0')}
goals.update({k:v['goal'] for k,v in json.loads(read('l1.js').splitlines()[0].split('=',1)[1].rstrip(';')).items()})
assert set(scenes)==set(free)==set(names)
cases=defaultdict(list)
for key,*parts in rows('cross'):
    assert len(parts)==7 and all(parts),key
    cases[key].append(parts[0])
assert set(cases)=={t['id'] for t in topics}
assert all(len(x)==len(set(x))==2 for x in cases.values())
audio={x.stem for x in (root/'audio').glob('*.mp3')}
def clip(x):
    stem=re.sub('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]','',unicodedata.normalize('NFC',x))
    if x in course['syllables']:
        return course['syllables'][x]['id']
    if stem in course['words'] and stem not in ('من','علم','خبز','كتب'):
        return course['words'][stem][0]['id']
    return x

counts=Counter()
finals=set()
for level,skill,ask,forms,note,*sound in rows('finals'):
    assert all((ask,forms,note))
    assert (skill=='L')==bool(sound) and set(sound)<=audio,(skill,sound)
    counts[level,skill]+=1
    finals.add((ask,forms,tuple(sound)))
assert len(finals)==80
assert counts=={(l,k):10 for l in ('L0','L1') for k in 'RWGL'}
records=[]
for topic in topics:
    for unit in topic['units']:
        key=':'.join(unit)
        ask,a,b,why,experiment,*sound=scenes[key]
        assert a!=b and len(sound)<=1 and len(free[key])==3,key
        clips=[clip(x) for x in sound[0].split(',')] if sound else []
        assert set(clips)<=audio,(key,clips)
        prompt=free[key][0]
        if key in ('gram:3','syntax:gender'):
            prompt='جمله با ضمیر و خبر و توضیح دلیل برای '+prompt
        elif key=='speak:1.2':
            prompt='دعوت، پذیرش، پرداخت و رد مؤدبانه در چهار نوبت'
        records.append([topic['level'],topic['title'],key,goals[key],ask,why,experiment,','.join(clips),prompt,*cases[topic['id']]])
with (root/'docs/content/learning-journey.csv').open('w',newline='',encoding='utf-8-sig') as stream:
    out=csv.writer(stream,lineterminator='\n')
    out.writerow(['فصل','مبحث','درس','هدف','پرسش آغاز','توضیح','آزمایش','صوت کارت آغاز','تولید پاسخ','موقعیت اول مبحث','موقعیت دوم مبحث'])
    out.writerows(records)
print(len(records),'lessons,',sum(bool(r[7]) for r in records),'audio openers,',sum(len(x) for x in cases.values()),'cases,',len(finals),'final items')
