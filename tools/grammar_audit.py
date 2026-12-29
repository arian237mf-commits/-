"""Export the active grammar inventory, not the superseded source question slots.
Run after build.py. Pass an optional hosted index URL as the first argument.
"""
import csv
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = sys.argv[1] if len(sys.argv)>1 else (root / 'Lisan.html').as_uri()
target = root / 'docs/content/grammar-coverage.csv'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(service_workers='block')
    page.goto(url+'#gram', timeout=90000)
    page.wait_for_selector('#nav button')
    rows = page.evaluate("""() => grammarUnits.map(([kind,id])=>{
      const g=topicData(kind,id), parent=topicParent(kind,id), key=kind+':'+id
      const questions=UNIT[kind].steps(id,0).filter(s=>s.q).map(s=>s.q)
      const exams=[0,1].map(turn=>sourceTask(kind,id,turn))
      const [s,a]=(kind==='gram'?workshopVerses:syntaxWitnesses)[id]||[]
      const quotes=kind==='gram'?g.ex.map(e=>e[2]).filter(Boolean):[]
      if(s) quotes.push(s+':'+a)
      const texts=kind==='syntax'?C.texts.filter(t=>t.focus===id).map(t=>t.id):[]
      const recordings=kind==='syntax'?C.listen.filter(t=>t.analysis.focus===id).map(t=>t.id):[]
      if(kind==='gram' && workshopClips[id]) recordings.push(workshopClips[id][0])
      if(kind==='syntax' && id==='clockcase') recordings.push('d5_1_1')
      const related=Object.entries(clinics).filter(([,x])=>x.topics.includes(parent)).map(([k])=>k)
      const gap=kind==='gram'?
        (related.length?'بازبینی مثال‌ها و پاسخ‌های بدیل':'طراحی تمرین تغییر یک شرط'):
        (s?'مقابله با اعراب دوم و بازبینی مدرس':
          !texts.length&&!recordings.length?'افزودن شاهدِ مستقیم با پرسش':
          !recordings.length?'بررسی امکان مقایسه با گفتار':
          !texts.length?'افزودن متن هم‌موضوع':'آزمون انتقال در واژگان تازه')
      return [g.level,topicOf.get(key).title,key,g.title,parent,
        questions.filter(q=>q.opts).length,questions.filter(q=>q.tiles).length,
        questions.filter(q=>q.writing).length,questions.filter(q=>q.writing?.goal==='marks').length,
        new Set(exams.map(q=>q.c)).size, quotes.map(q=>'Q '+q).join(' / '),
        texts.join(' / '),recordings.join(' / '),related.join(' / '),gap]
    })""")
    browser.close()

assert len({r[2] for r in rows})==len(rows)==168
assert sum(sum(r[5:8]) for r in rows)==678 and sum(r[9] for r in rows)==336
assert all(any(r[10:13]) for r in rows)
with target.open('w', encoding='utf-8-sig', newline='') as f:
    writer=csv.writer(f,lineterminator='\n')
    writer.writerow(['سطح','مبحث در مسیر','شناسه','عنوان','کارگاه مادر','گزینه‌ای','چینش','نوشتاری','از نوشتاری با علامت لازم','آزمون مجزا','ارجاع قرآن در مثال یا شاهد','متن با تمرکز مستقیم','ضبط با تمرکز مستقیم','تمرین‌های تکمیلی کارگاه مادر','پیشنهاد بازبینی'])
    writer.writerows(rows)
print(target,len(rows))
