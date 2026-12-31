"""Exercise L4 lessons, delayed transfer, assessments and saved answers."""
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

portable = (Path(__file__).resolve().parents[1] / 'Lisan.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for url in [*sys.argv[1:], portable]:
        errors = []
        page = browser.new_page(viewport={'width': 360, 'height': 780},
                                offline=url == portable, service_workers='block')
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.goto(url + '#l4', timeout=90000)
        page.wait_for_selector('#nav button')
        page.set_default_timeout(10000)
        page.evaluate("""()=>{
          state=fresh();state.set.gates=false;state.set.effects=false;go('l4')
          if($$('#app details.card').length!==6)throw Error('L4 map')
          openRun('syntax','nested',0)
        }""")
        page.fill('.three-scene textarea','الطبيب')
        page.click('.three-scene .primary')
        page.click('[data-do=l4Change]')
        page.fill('.three-scene textarea','الطبيب عالج أخي')
        page.click('.three-scene .primary')
        page.evaluate("""()=>{
          const key='syntax:nested'
          if(!trialRecord('l4-change',key)||state.done[key])throw Error('unearned progress')
          state.done[key]=[Date.now()-9*DAY]
          go('l4',key)
        }""")
        page.click('[data-do=l4Skip]')
        assert not page.locator('[data-do=l4Rate]').first.is_visible()
        page.evaluate("""()=>{
          if(l4Due().length||trialRecord('l4-day','syntax:nested'))throw Error('early')
          trialRecord('l4-wait','syntax:nested').t-=DAY
          go('l4','syntax:nested')
        }""")
        page.fill('.three-scene textarea','الطبيب')
        page.click('.three-scene .primary')
        page.locator('[data-do=l4Rate]').first.click()
        print(url, page.evaluate("""()=>{
          const check=(v,m)=>{if(!v)throw Error(m)}
          const backup=()=>validateBackup(JSON.parse(JSON.stringify(state)))
          const key='syntax:nested'
          check(!l4Due().length&&l4Due(Date.now()+DAY)[0]?.stage==='week','spacing')
          state=backup()
          for(const kind of ['day','wait'])trialRecord('l4-'+kind,key).t-=DAY+10
          go('l4',key)
          check($('.three-scene').dataset.stage==='week'&&
            $('.three-scene h2').textContent===l4Lessons.get(key)[5],'week variant')
          check(!state.scores.length&&!l3Due().length,'score isolation')
          let practice=0, tested=0
          check(l4Keys.length===49&&l4Lessons.size===49,'coverage')
          for(const k of l4Keys){
            openRun(...k.split(':'),0)
            const scene=$('.three-scene'),[first,, ,other,,week,solution]=l4Lessons.get(k)
            check(scene?.dataset.key===k&&scene.querySelector('h2').textContent===first,k)
            check(document.documentElement.scrollWidth<=361,'mobile '+k)
            check(new Set([first,other,week]).size===3,'reuse '+k)
            const box=document.createElement('div');box.innerHTML=l4Card(k,'week')
            check(box.querySelector('h2').textContent===week&&
              box.querySelector('.discover-answer[hidden] b').textContent===solution,'weekly '+k)
            if(k.startsWith('text:')){
              const source=topicData('texts',k.slice(5))
              const voices=source.base?['o_'+source.clip]:source.takes||[]
              check(scene.querySelectorAll('button.say').length===voices.length,'audio '+k)
              if(window.AUDIO_INLINE)for(const voice of voices)check(AUDIO_INLINE[voice],voice)
            }
            for(const {q} of run.steps)if(q){
              practice++
              check(correct(q,q.a)&&!q.opts?.some(o=>correct(q,o)),k+' '+q.c)
            }
          }
          for(const id of ['report','guard','authority']){
            go('lab','context/'+id)
            check($$('[data-do=meaningPick]').length===2,'sense '+id)
          }
          for(const t of checkpoints.filter(t=>t.level==='L4')){
            const seen=new Set()
            for(let round=0;round<24;round++){
              if(!(round%(t.final?4:2)))seen.clear()
              const qs=checkQuestions(t,round).map(x=>x.q)
              check(qs.length===(t.final?20:10),'size')
              check(new Set(qs.map(q=>q.k)).size===4,'skill mix '+t.id)
              if(!t.final)check(qs.filter(q=>q.contextual).length===3,'probes '+t.id)
              if(t.final)for(const k of 'RGLW')check(qs.filter(x=>x.k===k).length===5,k)
              if(t.final){
                const reading=qs.filter(x=>x.k==='R')
                check(reading.filter(q=>q.ask.includes('﴿')).length===1,'Quran per paper')
                check(reading.every(q=>q.ask.includes('lang="ar"')&&!q.ask.includes('¶')&&
                  q.a.includes(' ')&&!correct(q,q.a.split(' ')[0])),'two-part reading')
              }
              for(const q of qs){
                tested++
                check(!q.opts&&!q.tiles&&!seen.has(q.ask),'duplicate '+t.id+' '+q.c)
                seen.add(q.ask)
                const restored=restoreQuestion(q).q
                check(restored.c===q.c&&restored.a===q.a&&restored.ask===q.ask&&correct(q,q.a),q.c)
                if(q.contextual||q.field)check(!correct(q,'بی‌ارتباط')&&q.also.every(a=>correct(q,a)),q.c)
                if(q.audio&&window.AUDIO_INLINE)check(AUDIO_INLINE[q.audio],q.audio)
              }
            }
            openRun('checkpoint',t.id);actions.step(1)
            for(let i=0;i<3;i++){run.heard=true;actions.answer(current().a)}
            const next=current().c
            actions.leave();state=backup();openRun('checkpoint',t.id)
            check(current().c===next&&run.exam.length===3,'resume '+t.id)
            while(current()){run.heard=true;actions.answer(current().a)}
            check(passed(t.id)&&!state.quizzes['checkpoint:'+t.id],'pass '+t.id)
          }
          const sample={topic:'L4',total:20,right:18,by:{R:[5,5],G:[5,5],L:[3,5],W:[5,5]},format:'field-2'}
          check(!meetsPolicy({...sample,policy:'skills-2'},checkById.get('L4'))&&
            meetsPolicy({...sample,policy:'skills-1'},checkById.get('L4')),'old scores')
          openRun('checkpoint','L4');actions.step(1)
          let mistakes=0
          while(current()){
            const q=current();run.heard=true
            actions.answer(q.k==='W'&&mistakes++===0?'إجابة أخرى محتملة':q.a)
          }
          check(state.scores.at(-1).pending===1&&pendingPanel('L4'),'human review')
          backup()
          return {practice,tested}
        }"""))
        assert not errors, errors
        page.close()
    browser.close()
