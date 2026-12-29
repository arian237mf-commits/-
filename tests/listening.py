"""Run from the repository with Playwright and local Chromium. No publisher requests."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright


class Server(SimpleHTTPRequestHandler):
    unavailable = True

    def log_message(self, *args):
        pass

    def do_GET(self):
        if self.path == '/audio/ear_68.mp3' and Server.unavailable:
            self.send_error(404)
            return
        super().do_GET()


root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Server, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for single in (False, True):
        ctx = browser.new_context(viewport={'width': 360, 'height': 820}, service_workers='block' if single else 'allow')
        page = ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        if single:
            ctx.route('**/*', lambda route: route.continue_() if route.request.is_navigation_request() else route.abort())
        page.goto(base + ('Lisan.html' if single else '') + '#practice')
        page.wait_for_selector('.tiles')
        if not single:
            page.wait_for_function('!!navigator.serviceWorker.controller', timeout=120000)
            Server.unavailable = False
            # A failed clip can be repaired on first use and survive an offline reload.
            assert page.evaluate("""async () => {
              const get = range => fetch(src('ear_68'), {headers: {range}})
              const r = await get('bytes=0-127')
              const suffix = await get('bytes=-32')
              return r.status === 206 && (await r.arrayBuffer()).byteLength === 128 &&
                (await suffix.arrayBuffer()).byteLength === 32 && (await get('bytes=999999-')).status === 416
            }""")
            # Successful HTTP responses can still contain broken audio.
            page.evaluate("""async () => {
              const cache = await caches.open((await caches.keys()).find(k=>k.startsWith('lisan-')))
              await cache.put(src('voice_ayp0'),new Response('invalid'))
              go('listening')
            }""")
            page.click('details.card > summary')
            page.click('[data-do=verifyBank]')
            page.wait_for_function('!document.querySelector("[data-do=verifyBank]").disabled', timeout=90000)
            result = page.inner_text('#bankHealth')
            assert '۱ ترمیم' in result and 'آماده‌اند' in result, result
            page.evaluate("go('practice')")
        ctx.set_offline(True)
        if not single:
            page.reload()
        page.locator('.tile[data-a*=listening]').click()
        assert page.locator('.ear-choice').count() == 321
        assert page.evaluate("earById.size === earLibrary.length && earLibrary.every(x => Number.isInteger(x.level) && x.level>=0 && x.level<=5)")
        page.locator('[data-k=speaker]').select_option('ayp-spk04')
        assert page.locator('.ear-choice').count() == 6
        page.locator('#earSearch').fill('الشرطه')
        assert page.locator('.ear-choice[data-a*=voice_ayp398]').count() == 1
        page.click('[data-do=earReset]')
        page.evaluate("go('listening','voice_ayp398')")
        page.click('.ear-pair summary')
        page.locator('[data-do=voicePair]').first.click()
        page.wait_for_function('player.currentTime>0 && earEntry("voice_ayp398").heard')
        page.evaluate('window.firstVoice=player;player.currentTime=player.duration-.1')
        page.wait_for_function('player!==firstVoice && player.currentTime>0')
        page.evaluate("go('listening','ear_61');deck.media.play()")
        page.wait_for_function('heardInPractice("check-1")')
        page.evaluate("actions.earAnswer(deck.item.wrong); actions.earAnswer(deck.item.answer); go('listening')")
        page.locator('[data-k=retry]').check()
        assert page.locator('.ear-choice').count() == 1
        page.locator('.ear-choice').click()
        page.evaluate("deck.media.play()")
        page.wait_for_function('deck.started')
        page.evaluate("actions.earAnswer(deck.item.answer); go('listening')")
        assert page.locator('.ear-choice').count() == 0
        page.click('[data-do=earReset]')
        page.locator('[data-k=offline]').check()
        assert page.locator('.ear-choice').count() == 265
        page.locator('[data-k=level]').select_option('0')
        page.locator('#earSearch').fill('شماره')
        page.locator('.ear-choice[data-a*=ear_68]').click()
        page.locator('#earSpeed').select_option('0.75')
        page.evaluate('deck.media.play()')
        page.wait_for_function('deck.media.currentTime > .45')
        page.locator('[data-do=earPoint]').first.click()
        page.wait_for_function('deck.media.currentTime > deck.a + .55')
        page.locator('[data-do=earPoint]').nth(1).click()
        page.wait_for_function('deck.b > deck.a && deck.media.currentTime < deck.b')
        assert page.evaluate('deck.media.playbackRate') == .75
        page.locator('[data-do=earPoint]').last.click()
        page.locator('[name=note]').fill('تمرین شماره')
        page.locator('form[data-do=earNote] button').click()
        page.locator('[data-do=earToggle]').first.click()
        page.locator('[data-do=earAnswer]').filter(has_text='۰۷۴').click()
        assert page.locator('#earHint').get_attribute('open') is not None
        page.evaluate("window.oldMedia=deck.media; go('practice'); go('listening','ear_68')")
        assert page.evaluate("oldMedia.paused && earEntry('ear_68').saved")
        page.locator('[data-do=earSeek]').click()
        page.wait_for_function('!deck.media.paused')
        page.evaluate("go('listening','local')")
        page.locator('#earFile').set_input_files(root/'audio/ear_65.mp3')
        page.evaluate('deck.media.play()')
        page.wait_for_function('deck.media.currentTime > 0')
        page.evaluate("go('listening','pl7_2')")
        assert page.locator('.ear-lesson a').get_attribute('href').startswith('https://playaling.com/')
        assert page.evaluate("!deck && document.documentElement.scrollWidth <= innerWidth+1")
        page.evaluate("go('listening','un44');deck.media.play().catch(()=>{})")
        page.wait_for_selector('#earError button')
        assert page.evaluate("""async () => {
          go('listening')
          const first = play('ear_65')
          stopAudio()
          if (await first) return false
          for (const x of earLibrary.filter(x => x.clip)) {
            const response = await fetch(src(x.clip))
            if (!response.ok || !(await response.blob()).size) throw Error(x.id)
          }
          return true
        }""")
        assert not errors, errors
        print('single' if single else 'hosted', 'offline, filtering, playback, notes, cancellation and source fallback passed')
        ctx.close()
    browser.close()
server.shutdown()
