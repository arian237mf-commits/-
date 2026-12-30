"""Run after python3 tools/l0_reader.py OUTPUT.html, using the same output path."""
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    ctx=browser.new_context(viewport={"width":345,"height":780})
    ctx.set_offline(True)
    p=ctx.new_page()
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto(Path(sys.argv[1]).resolve().as_uri())
    p.wait_for_selector("[data-sound]",timeout=8000)
    p.locator("#slow").check()
    p.locator("[data-sound]").first.click()
    p.wait_for_function("voice && voice.currentTime>0 && voice.playbackRate < 1", timeout=7000)
    p.locator("#search").fill("مونث")
    p.select_option("#pick","gram:3")
    assert p.locator("main details").count()>=10
    print(p.evaluate("""()=>{
      const check=(v,m)=>{if(!v)throw Error(m)}
      check(book.order.length===54 && pages.size===54,'size')
      const clips=new Set()
      let exercises=0
      for(let i=0;i<54;i++){
        show(i)
        document.querySelectorAll('details').forEach(el=>el.open=true)
        const key=book.order[i]
        check($('#lesson h1').textContent===pages.get(key)[0],key+' heading')
        check(!/undefined|NaN|ناعدد/.test($('#lesson').innerText),key+' content')
        for(const el of document.querySelectorAll('[data-sound]')){
          const id=el.dataset.sound
          check(book.audio[id]?.length>100,id)
          clips.add(id)
        }
        check(document.documentElement.scrollWidth<=innerWidth+1,key+' overflow')
        for(const box of document.querySelectorAll('.result')){
          const row=box.closest('section')
          row.querySelector('[data-answer="0"]').click()
          check(box.classList.contains('retry'),key+' retry')
          row.querySelector('[data-answer="1"]').click()
          check(!box.classList.contains('retry')&&box.textContent.includes(box.dataset.why),key+' why')
          exercises++
        }
      }
      check(exercises===60,'self-check')
      check(clips.size===Object.keys(book.audio).length,'unused audio')
      return {audio:clips.size,exercises,unused:Object.keys(book.audio).filter(k=>!clips.has(k))}
    }"""))
    assert not errors,errors[:4]
    browser.close()
