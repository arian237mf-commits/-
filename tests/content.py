"""Check verse annotations and source links in both builds served over localhost."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for path in ('', 'Lisan.html'):
        page = browser.new_page(service_workers='block', viewport={'width': 360, 'height': 820})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base + path)
        page.wait_for_selector('.hero')
        checked = page.evaluate("""() => {
          const notes = Object.entries(C.verbNotes)
          for (const [location, note] of notes) {
            const [s, a, word] = location.split(':').map(Number)
            const ref = [s, a, word - 1]
            actions.word(...ref)
            if (!$('#sheet').textContent.includes(note) || !rootExample(ref, true).includes(note))
              throw Error(location)
            actions.closeSheet()
          }
          if (verbNote(1, 1, 0)) throw Error('unrelated annotation')
          const sources = C.texts.filter(t => t.comparison)
          for (const t of sources) {
            go('library', 'text/' + t.id)
            const link = $('.spread article a')
            if (!link || link.href !== t.url || !link.textContent.includes('مقابله')) throw Error(t.id)
          }
          for (const root of ['فردوس', 'سرج']) {
            go('lab', 'ety/' + root)
            if (!$('#app a[href*="iranicaonline.org/articles/arabic-ii"]')) throw Error(root)
          }
          return [notes.length, sources.length]
        }""")
        assert checked == [62, 12], checked
        assert not errors, errors
        print(path or 'web', checked)
        page.close()
    browser.close()
