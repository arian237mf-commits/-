"""Review-file round trip in an offline desktop and a simulated touch viewport."""
import tempfile,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w,tempfile.TemporaryDirectory() as td:
 browser=w.chromium.launch(executable_path=shutil.which('chromium'))
 for mobile in [False,True]:
  ctx=browser.new_context(offline=True,is_mobile=mobile,has_touch=mobile,viewport=dict(width=375 if mobile else 1280,height=820))
  p=ctx.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto((root/'Lisan.html').as_uri(),timeout=90000)
  p.evaluate("go('transfer','gram:3')")
  p.fill('[name=v]','هو متقن')
  p.fill('[name=reason]','أسامة اسم مرد است. ضمیر و صفت با او مطابقت دارند.')
  p.click('form[data-do=txAnswer] button')
  assert p.evaluate("state.pendingWork.length===1&&!state.proofs['gram:3']"),errors
  p.evaluate("go('transfer','L0')")
  p.locator('details.card > summary').first.click()
  with p.expect_download() as d:p.click('[data-do=exportWritten]')
  file=Path(td)/'single-review.html'
  d.value.save_as(file)
  other=ctx.new_page();other.goto(file.as_uri())
  assert not other.locator('audio').count() and 'متقن' in other.locator('body').inner_text()
  for el in other.locator('select').all():el.select_option(index=3)
  for el in other.locator('textarea').all():el.fill('review fixture')
  with other.expect_download() as d:other.click('button')
  p.set_input_files('[data-do=importWritten] input',d.value.path())
  p.click('[data-do=importWritten] button')
  p.wait_for_function("state.proofs['gram:3']?.ok===true")
  p.reload()
  assert p.evaluate("validateBackup(JSON.parse(localStorage.getItem(KEY))).proofs['gram:3'].reviewId===state.pendingWork[0].id")
  assert not errors,errors
  print('touch' if mobile else 'desktop','written review OK',flush=True)
  ctx.close()
