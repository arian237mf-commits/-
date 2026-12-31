"""Export L1 in the order presented to learners, using a fresh offline profile."""
import csv
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
target = root / "docs/content/Lisan-L1-audit.csv"
header = [
    "مبحث", "شناسه", "عنوان اصلی", "هدف", "قاعده و توضیح", "خطای محتمل",
    "پرسش هدایت‌شده", "دلیل پاسخ", "تکلیف انتقال", "پاسخ نمونه", "تعداد گام",
    "تعداد پرسش دور اول", "پرسش‌های صوتی", "ضبط محلی در همراه مطالعه",
    "بخش تفصیلی", "تمرین تکمیلی", "سؤال اختصاصی در بانک مبحث", "وضعیت علمی",
]

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(offline=True)
    page.goto((root / "Lisan.html").as_uri(), timeout=90000)
    rows = page.evaluate("""() => {
      state=fresh()
      state.set.gates=false
      state.set.effects=false
      return oneKeys.map(key => {
        const x=l1Data[key], [kind,id]=key.split(':')
        openRun(kind,id,0)
        if (run.key!==key) throw Error('Could not open '+key)
        const questions=run.steps.filter(s=>s.q)
        const panel=document.createElement('div')
        panel.innerHTML=oneAudio(key)
        const clips=new Set([...panel.querySelectorAll('[data-do="play"]')]
          .map(el=>JSON.parse(el.dataset.a)[0]).filter(id=>Object.hasOwn(AUDIO_INLINE,id)))
        return [topicOf.get(key).title,key,zeroTitle(key),x.goal,x.rule,x.trap,
          x.ask,x.why,x.task,x.model,run.steps.length,questions.length,
          questions.filter(s=>s.q.audio).length,clips.size,
          oneDeep.get(key)?.length||0,oneDeepQ.get(key)?.length||0,
          oneBank.get(kind+'.'+id)?.length||0,'نیازمند بازبینی متخصص']
      })
    }""")
    browser.close()

assert len(rows) == len({r[1] for r in rows}) == 130
assert all(len(row) == len(header) and all(row[:10]) and row[10] >= row[11] > 0 for row in rows)
with target.open("w", encoding="utf-8-sig", newline="") as stream:
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(header)
    writer.writerows(rows)
print(target, len(rows))
