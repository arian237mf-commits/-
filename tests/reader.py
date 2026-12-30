"""Generate and run the small offline reader without a web server."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as work, sync_playwright() as pw:
    path=Path(work)/'reader.html'
    subprocess.run([sys.executable,str(root/'tools/lesson_reader.py'),str(path)],check=True)
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    page=browser.new_page(viewport={"width":390,"height":850},reduced_motion="reduce")
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.context.set_offline(True)
    page.goto(path.as_uri())
    page.locator('[data-do=genderSelect]').nth(6).click()
    assert 'مؤنث لفظیِ تنها' in page.locator('.t-entry').inner_text()
    page.locator('.t-check').first.locator('button').first.click()
    assert page.locator('.t-check .good').count()==1
    page.locator('header button').first.click()
    page.locator('#teacher-search').fill('مونث')
    page.locator(".t-row[data-lesson='gram:3'] button").click()
    page.locator('.t-gender').wait_for()
    for width in [360,960]:
        page.set_viewport_size({'width':width,'height':810})
        stats=page.evaluate("""()=>{
          let bad=[]
          for(const k of order){
            const html=showLesson(k)
            readerRoot.innerHTML=html
            if(html.includes('undefined') || document.documentElement.scrollWidth>innerWidth+1 ||
               !$('.t-example')|| !$('.t-trap'))bad.push(k)
          }
          return [order.length,bad]
        }""")
        assert stats==[168,[]],stats
        print(width,stats,flush=True)
    assert not errors,errors
    browser.close()
