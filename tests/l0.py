"""L0 course integration. Run against a local server, plus the single-file build with the network disabled."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
server = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
local = Path(sys.argv[2]).resolve() if len(sys.argv)>2 else root / 'Lisan.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    for name,url,width in [('web',server,360),('offline',local.as_uri(),390)]:
        ctx=browser.new_context(viewport={'width':width,'height':810},service_workers='block')
        if name=='offline':
            ctx.set_offline(True)
        p=ctx.new_page()
        errors=[]
        p.on("pageerror",lambda e: errors.append(str(e)))
        p.goto(url+('' if local.name=='Lisan-L0.html' and name=='offline' else '#l0'),timeout=90000)
        p.wait_for_selector('.z-start')
        assert p.locator('.z-row').count()==54
        p.locator('.z-start .primary').click()
        p.locator('[data-do=revealScene]').first.click()
        p.locator('.discover-full > summary').click()
        p.wait_for_selector('[data-zero="read:1"]')
        p.locator('.z-lesson .phoneme').first.click()
        p.wait_for_function('player && !player.error && player.currentTime>0', timeout=15000)
        p.evaluate("go('l0','listen:2c055')")
        p.locator('.z-range summary').first.click()
        p.locator('.z-range input').first.fill('0.4')
        p.locator('[data-do=zeroSegment]').first.click()
        p.wait_for_function("player && player.currentTime>.45 && player.playbackRate===.7",timeout=12000)
        p.evaluate("go('l0','speak:1.2')")
        assert 'چهار نوبت' in p.inner_text('.z-lesson')
        p.locator('[data-do=zeroTry]').first.click()
        assert p.inner_text('.z-try').strip()
        assert p.evaluate("state.log.length===0")
        print(name,p.evaluate(r"""()=>{
          const check=(v,m)=>{if(!v) throw Error(m)}
          state=fresh()
          state.set.effects=false
          const fit=key=>{
            check(document.documentElement.scrollWidth<=innerWidth+1,'wide '+key)
            check(!/undefined|NaN|ناعدد|\[object|\bnull\b/.test($('#app').innerText),'render '+key)
          }
          go('l0')
          for(const d of $$('.z-home details'))d.open=true
          fit('start')
          check(zeroTopics.length===7 && foundation.size===184 && zeroKeys.length===54,'units')
          check(zeroBank.size===31&&[...zeroBank.values()].flat().length===202,'assessment bank')
          check(teacherPages.has('gram:3')&&genderCases.length>=11,'gender')
          openRun('read','6');check(view==='locked','skip')
          state.set.gates=false
          const stats={questions:0,writing:0,withAudio:0,help:0,versions:0}
          const prompts=new Set()
          for(const key of zeroKeys){
            const x=foundation.get(key), [kind,id]=key.split(':')
            check(x&&Object.values(x).every(v=>v.trim())&&x.a!==x.wrong&&x.why.length>=30,'entry '+key)
            check(!prompts.has(x.ask),key+' duplicate')
            prompts.add(x.ask)
            go('l0',key)
            for(const d of $$('.z-lesson details'))d.open=true
            fit(key)
            if(kind==='gram'||kind==='syntax') {
              const text=' '+answerKey(Object.values(x).join(' '))+' '
              for(const turn of [0,1]) for(const k of sourceTask(kind,id,turn).writing.keys)
                check(!text.includes(' '+answerKey(k.text)+' '),'exam key in lesson '+key+' '+k.text)
            }
            openRun(kind,id,0)
            fit('start '+key)
            check($('.z-lesson')?.dataset.zero===key&&run.steps.findIndex(s=>s.q)>0,'late '+key)
            check(!$('.trace'),'trace '+key)
            const ix=run.steps.length-2, q=run.steps[ix].q
            check(q.c==='z0:'+key&&q.a===askCard(q.c+'#'+q.k)?.a,'review '+key)
            for(const {q} of run.steps)if(q){
              stats.questions++
              check(q.a&&correct(q,q.a)&&!q.exam&&q.opts?.every(v=>!correct(q,v))!==false,'marking '+q.c)
              if(q.writing)stats.writing++
              if(q.audio){stats.withAudio++;check(!window.AUDIO_INLINE||AUDIO_INLINE[q.audio],'audio '+q.c)}
              check(!/^h:.*:analysis$/.test(q.c),'future task '+key)
            }
            actions.step(ix)
            actions.zeroHelp()
            check($('.z-hint .z-lesson')&&run.helped,'help '+key)
            stats.help++
            actions.answer(x.wrong)
            check($('.bad')&&run.missed,'wrong '+key)
            actions.answer(x.a)
            check(run.results[ix]==='fixed'&&$('#fb').innerText.includes(x.why.slice(0,8)),'fixed '+key)
            actions.step(1)
            check($('.z-task textarea')&&$('.z-task [data-do=record]'),key+' self')
            fit('end '+key)
            state=validateBackup(JSON.parse(JSON.stringify(state)))
            openRun(kind,id)
            check(run.i===ix+1&&run.results[ix]==='fixed','resume '+key)
            delete state.attempts[key]; delete state.pos[key]
          }
          for(const [ref,qs] of zeroBank)for(const i of qs.keys()){
            const q=zeroTest(ref,i)
            check(q.a&&q.why&&q.ask&&(q.opts?!correct(q,q.opts[0]):!correct(q,"غلط"))&&correct(q,q.a),q.c+' answers')
            check(restoreQuestion(q).q.a===q.a && !zeroHelpKey({...q,exam:true}),q.c+' saved')
            if(q.audio && window.AUDIO_INLINE)check(AUDIO_INLINE[q.audio],q.audio)
          }
          state.set.gates=false;for(const t of checkpoints.filter(t=>t.level==='L0')){
            for(let round=0;round<60;round++){
              const steps=checkQuestions(t,round)
              check(steps.length===(t.final?20:10)&&new Set(steps.map(s=>s.q.c)).size===steps.length,'count '+t.id)
              check(steps.every(s=>s.q.exam&&s.q.extra.noCard&&!s.q.c.startsWith('assess:read:')),'leak')
              if(t.final)check(new Set(steps.map(s=>s.q.k)).size===4,'coverage')
              stats.versions++
            }
            const old=checkQuestions(t,0,false,true).reverse()
            const draft={round:0,questions:old.map(s=>s.q),responses:[{v:old[0].q.a,status:'solo'}]}
            check(checkpointSteps(t,0,draft)[0].q.c===old[0].q.c && draft.responses.length===1,'old draft '+t.id)
          }
          state=fresh()
          const z=zeroTest('read.1',0)
          record(z.c,z.k,'wrong',z.a,z.opts[0],{noCard:true})
          check(weakSpots()[0].key==='z0:read:1','repair link')
          check(UNIT.repair.steps('all')[0].q.c==='z0:read:1','independent repair')
          const oldPlacement={questions:[{c:'assess:read:6:2'}]}
          check(UNIT.place.steps()[1].q.c==='diagnostic:cv','sound placement')
          check(UNIT.place.steps(null,0,false,false,2,oldPlacement)[1].q.c==='assess:read:6:2','old placement')
          const id='2c055',key='listen:'+id
          state.attempts[key]={layout:3,round:0,results:{}}
          state.pos[key]=2
          openRun('listen',id)
          check(run.i===2&&run.steps.some(s=>s.q?.c==='h:2c055:analysis'),'old listening draft')
          state=fresh(); state.set.effects=false
          state.set.gates=false;for(const t of checkpoints.filter(t=>t.level==='L0')){
            openRun('checkpoint',t.id);actions.step(1)
            const q=current()
            check(!$('.t-help'),'exam help')
            run.heard=true; actions.answer(q.a)
            const saved=current().c
            actions.leave()
            state=validateBackup(JSON.parse(localStorage.getItem(KEY)))
            openRun('checkpoint',t.id)
            check(run.i===2&&current().c===saved,'exam recovery')
            while(current()){run.heard=true;actions.answer(current().a)}
            check(txWritten(t)&&!passed(t.id),'pass '+t.id)
          }
          state.set.gates=false;openRun('gram','7')
          check(view==='run'&&$('.z-lesson'),'L1 boundary')
          return stats
        }"""),flush=True)
        assert not errors,errors[:3]
        ctx.close()
    browser.close()
