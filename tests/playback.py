"""Playback regression. Run python build.py first. No remote audio or real microphone."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import threading
from playwright.sync_api import sync_playwright


class Server(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Server, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
sample = root / 'audio/ear_68.mp3'
requests = []
allow = set()


def publisher(route):
    url = route.request.url
    requests.append(url)
    if url in allow:
        route.fulfill(path=sample, content_type='audio/mpeg')
    else:
        route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    ctx = browser.new_context(service_workers='block', viewport={'width': 360, 'height': 820})
    ctx.route('https://**/*', publisher)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(base + 'Lisan.html#practice')
    page.set_default_timeout(12000)
    assert page.evaluate("""earLibrary.filter(x=>x.stream).every(x=>streamRoutes(x).length===2 &&
        earById.get(earCompanions[x.id])?.clip && streamRoutes(x).every(u=>u.startsWith('https://')))""")
    print('Decoded bundled audio in Chromium:', page.evaluate("""async () => {
      const ctx = new OfflineAudioContext(1,1,16000)
      const ids = Object.keys(AUDIO_INLINE)
      for (const id of ids) {
        const buf = await ctx.decodeAudioData(await (await fetch(src(id))).arrayBuffer())
        if (!buf.duration) throw Error(id)
      }
      return ids.length
    }"""))
    coverage = page.evaluate("""() => {
      const clips = new Set(), sample = document.createElement('template')
      function add(id) {
        if (!id || id.startsWith('https:')) return
        if (!Object.hasOwn(AUDIO_INLINE, id)) throw Error('Missing recording ' + id)
        clips.add(id)
      }
      function collect(html) {
        sample.innerHTML = html
        for (const el of sample.content.querySelectorAll('button[data-a]')) {
          if (['play','record','loop','echoClip','hear'].includes(el.dataset.do)) add(JSON.parse(el.dataset.a)[0])
        }
      }
      const units = STAGES().flatMap(s => s[2])
      for (const [k,id] of units) {
        for (const s of UNIT[k].steps(id,0)) {
          if (s.q) add(s.q.audio)
          for (const html of [s.html,s.q?.ask,s.q?.after]) if (typeof html === 'string') collect(html)
        }
      }
      for (const x of earLibrary) { add(x.clip); x.takes?.forEach(add) }
      for (const goal of Object.values(C.goals)) add(goal.clip)
      collect(labSound())
      for (const w of Object.keys(C.words)) collect(wordSamples(w))
      const excluded = new Set(['من','علم','خبز','كتب'].flatMap(w => C.words[w].map(x => x.id)))
      const unseen = Object.keys(AUDIO_INLINE).filter(id => !clips.has(id) && !excluded.has(id))
      if (unseen.length) throw Error('Unreferenced audio ' + unseen.join(', '))
      return {units:units.length, referenced:clips.size, ambiguous:excluded.size}
    }""")
    print('Local recording references', coverage)
    first, second = page.evaluate("streamRoutes(earById.get('ip25'))")
    allow.add(second)
    page.evaluate("go('listening','ip25');deck.media.play().catch(()=>{})")
    page.wait_for_function('deck.route===1 && deck.media.currentTime>.1')
    assert first in requests and second in requests
    other = ctx.new_page()
    other.goto(base + '#practice')
    page.evaluate("window.original=deck.media")
    other.evaluate('state.set.rate=.85;save()')
    page.wait_for_function('state.set.rate===.85')
    assert page.evaluate('deck.media===original')
    other.close()
    allow.clear()
    page.evaluate("go('listening','un44');deck.media.play().catch(()=>{})")
    page.wait_for_selector('#earError button')
    allow.add(page.evaluate("streamRoutes(deck.item)[0]"))
    page.click('#earError button')
    page.wait_for_function('deck.media.currentTime>.1 && !$("#earError").textContent')
    page.locator('#earFile').set_input_files(sample)
    page.evaluate('deck.media.play()')
    page.click('[data-do=earKeep]')
    page.wait_for_function("attached.has('un44')")
    ctx.set_offline(True)
    page.evaluate("go('practice');go('listening','un44')")
    page.wait_for_function('deck.saved')
    page.evaluate('deck.media.play()')
    page.wait_for_function('deck.media.currentTime>.1')
    page.click('[data-do=earForget]')
    page.wait_for_function("!attached.has('un44')")
    page.evaluate("go('listening','ear_68');deck.media.play()")
    page.click('.ear-voice summary')
    page.click('.rec-btn')
    page.wait_for_selector('.rec-btn.live')
    assert page.evaluate('deck.media.paused')
    assert not page.evaluate("play('ear_65')")
    page.wait_for_timeout(1200)
    page.click('.rec-btn')
    page.wait_for_selector('[data-do=compareTakes]')
    assert page.locator('.cmp canvas').count() == 2
    page.click('[data-do=compareTakes]')
    page.wait_for_function('player.currentTime>.1')
    page.click('[data-do=clipPause]')
    page.wait_for_function('player.paused')
    page.click('[data-do=clipSpeed]')
    assert page.evaluate('player.playbackRate===.7')
    page.click('[data-do=clipPause]')
    page.wait_for_function('!player.paused')
    page.evaluate('player.currentTime=player.duration-.1')
    page.wait_for_function('player.src.startsWith("blob:") && player.currentTime>0')
    page.click('#clipBar [data-do=stop]')
    assert page.evaluate('!player && document.documentElement.scrollWidth <= innerWidth+1')
    page.evaluate("() => {window.echo = play('cv00_a',{times:3,gap:true})}")
    page.wait_for_function('$("#clipBar button").disabled')
    page.click('#clipBar [data-do=stop]')
    assert not page.evaluate('window.echo')
    ctx.set_offline(False)
    q = 'https://everyayah.com/data/Husary_128kbps/002255.mp3'
    mirror = page.evaluate('id=>clipRoutes(id)[1]', q)
    allow.add(mirror)
    page.evaluate('id=>{play(id)}', q)
    page.wait_for_function('player.currentTime>.1')
    assert page.evaluate('player.src') == mirror
    assert not errors, errors
    print('Route recovery, manual retry, offline attachment, multiple tabs, microphone, comparison and recitation passed')
    browser.close()
server.shutdown()
