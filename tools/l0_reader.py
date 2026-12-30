"""Generate the portable L0 companion from the same material as the graded app."""
import base64
import json
from pathlib import Path
import sys

root=Path(__file__).resolve().parents[1]
def read(path):
    return (root/path).read_text(encoding="utf-8")

def encode(path):
    return base64.b64encode((root/path).read_bytes()).decode('ascii')

course=json.loads(read('data/course.js').removeprefix('window.COURSE='))
topics=[t for t in course['route'] if t['level']=='L0']
order=[k+':'+i for t in topics for k,i in t['units']]
assert len(set(order))==54
def subset(name,kind):
    return {x['id']:x for x in course[name] if kind+':'+x['id'] in order}
dialogues=subset('dlg','speak')
texts=subset('texts','text')
rows=subset('read','read')
ids={x['clip'] for x in texts.values()}|{key.split(':')[1] for key in order if key.startswith('listen:')}|{'3c027','3c049'}
voices={x['id']:x for x in course['listen'] if x['id'] in ids}
syllables={s:course['syllables'][s]['id'] for row in course['decoding'].values() for s in row['models']}
clips=set(syllables.values())|{'o_'+k for k in ids}
for id_,d in dialogues.items():
    for i,yes in enumerate(d.get('clips') or []):
        if yes:
            clips.add('d'+id_.replace('.','_')+'_'+str(i))
for key in ['رب','أم','كتاب','باب','نور','عمل','قلب','كلب','شمس','قمر','ذهب','صباح','بحر','خير']:
    clips.add(course['words'][key][0]['id'])
teachers={}
for line in read('data/teaching.js').splitlines():
    if line.count('|')!=5:
        continue
    id_,*rest=line.split('|')
    key=('gram:' if id_.isdigit() else 'syntax:')+id_
    if key in order:
        teachers[key]=rest
assert len(teachers)==23
model=dict(topics=topics,voices=voices,read=rows,decoding=course['decoding'],syllables=syllables,words=course['words'],
           dialogues=dialogues,texts=texts,teachers=teachers,order=order,
           audio={i:encode('audio/'+i+'.mp3') for i in sorted(clips)})
template=read('tools/l0_reader.html')
html=(template.replace('/*LESSONS*/',read('data/l0.js').split('// Separate from classroom')[0]+read('data/gender.js'))
    .replace('/*BOOK*/', json.dumps(model,ensure_ascii=False).replace('</','<\\/'))
    .replace('VAZFONT',encode('vendor/vaz.woff2')).replace('NASFONT',encode('vendor/naskh.woff2')))
assert 'zeroExamRows' not in html and '/*BOOK*/' not in html
out=Path(sys.argv[1])
out.write_text(html+'\n<!--\n'+read('LICENSES.txt').replace('--','- -')+'\n-->\n',encoding='utf-8')
print(len(clips),'audio clips,',out.stat().st_size,'bytes')
