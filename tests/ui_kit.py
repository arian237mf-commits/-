"""Run after build.py with a local HTTP server on port 3000 and Chromium installed."""
import base64
import csv
import gzip
import hashlib
import json
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
kit = root / 'ui-kit/LISAN-Full'
manifest = json.loads((kit / 'manifest.json').read_text())
catalog = json.loads((root / 'data/lisan-art.js').read_text().removeprefix('window.LISAN_ART = '))
packed = json.loads((root / 'Lisan.html').read_text().split('window.LISAN_ASSETS=', 1)[1].split('</script>', 1)[0])
assert len(manifest) == len({row['id'] for row in manifest}) == 459
assert set(packed) == set(catalog['files']) == set(catalog['pictures']) == {
    row['id'] for row in manifest if row['sheet'] not in (1, 8, 9)
}
for row in manifest:
    key = row['id']
    original = (kit / row['file']).read_bytes()
    assert hashlib.sha256(original).hexdigest() == row['sha256'], key
    if key in packed:
        shipped = (root / catalog['files'][key][0]).read_bytes()
        assert gzip.decompress(base64.b64decode(packed[key][1])) == shipped, key
        if key not in ('TIME01', 'TIME02'):  # Hands drawn dynamically.
            assert shipped == original, key
for name in ['route', 'dialogues']:
    with (kit / (name + '.csv')).open(encoding='utf-8-sig') as source:
        assert catalog[name] == {r['id']: [r['light'], r['dark']] for r in csv.DictReader(source)}
print('459 sources, 386 packed assets and course mappings verified')

url = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(service_workers='block', viewport={'width': 360, 'height': 800})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url + '#settings')
    page.locator('[data-k=library]').select_option('DESK24')
    page.reload()
    assert page.locator('[data-k=library]').input_value() == 'DESK24'
    page.evaluate("go('library')")
    page.locator('.section-art img').evaluate('img => img.decode()')
    assert page.locator('.section-art source').get_attribute('data-art-day') == 'MOB-06-L'
    page.locator('details:has(form[data-do=pictureNote]) summary').click()
    assert page.locator('[name=picture] option').count() == len(packed) + 1
    page.locator('[name=picture]').select_option('G-09-D')
    page.locator('#picturePreview img').evaluate('img => img.decode()')
    page.locator('form[data-do=pictureNote] textarea').fill('بغداد')
    page.locator('form[data-do=pictureNote] button').click()
    page.locator('.line .note-picture').wait_for()
    page.reload()
    page.locator('.line .note-picture').wait_for()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    page.evaluate("""async () => {
      const setup = (url, key) => actions.aiSet(new Map(Object.entries({url, key, model:'test'})))
      setup('https://one.invalid/v1', 'dummy')
      if (aiKey() !== 'dummy') throw Error('missing test key')
      setup('https://two.invalid/v1', '')
      if (aiKey()) throw Error('wrong service')
      const backup = fresh()
      backup.items.push({id:'older',kind:'note',title:'old',text:'old',t:1})
      const original = IDBObjectStore.prototype.getKey
      IDBObjectStore.prototype.getKey = function(id) {
        state.items.push({id:'newer',kind:'note',title:'new',text:'new',t:2})
        save()
        return original.call(this,id)
      }
      try {
        await commitBackup({s:backup,blobs:[{kind:'book',id:'book',text:'test'}]})
      } finally { IDBObjectStore.prototype.getKey = original }
      const saved = JSON.parse(localStorage.getItem(KEY))
      if (!['older','newer'].every(id => saved.items.some(x => x.id === id))) throw Error('lost note')
    }""")
    page.evaluate("go('settings')")
    gallery = page.locator('a[href$="LISAN-Full/index.html"]').evaluate('a => a.href')
    page.goto(gallery)
    page.select_option('select', '0')
    assert page.locator('main img').count() == len(manifest)
    assert page.evaluate('data') == manifest
    page.evaluate("""async () => {
      for (const img of document.querySelectorAll('main img')) {
        img.loading = 'eager'
        await img.decode().catch(() => { throw Error(img.src) })
      }
    }""")
    assert not errors, errors
    print('Picture note, scene, key isolation, concurrent restore and all 459 gallery images passed')
    browser.close()
