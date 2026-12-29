"""Opt-in live smoke test for publisher speech. No downloads are retained.
Run python tests/publishers.py http://127.0.0.1:3000/ [--verses]
"""
import shutil
import sys
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeout

url = sys.argv[1]
verses = '--verses' in sys.argv
failed = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    pages = [browser.new_page(service_workers='block') for _ in range(4)]
    for page in pages:
        page.goto(url + '#practice')
    entries = pages[0].evaluate("""C.suras.flatMap(s=>s.w.map((_,i)=>s.id.padStart(3,'0') +
        String(i+1).padStart(3,'0')))""" if verses else 'earLibrary.filter(x=>x.stream).map(x=>x.id)')
    for n in range(0, len(entries), len(pages)):
        group = list(zip(pages, entries[n:n+len(pages)]))
        for page, key in group:
            page.evaluate("""id=>{play('https://everyayah.com/data/Husary_128kbps/'+id+'.mp3')}""" if verses else
                          """id=>{go('listening',id);deck.media.play().catch(()=>{})}""", key)
        for page, key in group:
            try:
                page.wait_for_function('player.currentTime>.1 || !cancelPlayback' if verses else
                                       'deck.media.currentTime>.1 || document.querySelector("#earError button")',
                                       timeout=66000)
                ok = page.evaluate('player.currentTime>.1' if verses else 'deck.media.currentTime>.1')
            except PlaywrightTimeout:
                ok = False
            if not ok:
                failed.append(key)
            print(key, 'started' if ok else 'failed')
            page.evaluate('go("practice")')
    browser.close()
print('Started', len(entries)-len(failed), 'of', len(entries), 'failed', failed)
sys.exit(bool(failed))
