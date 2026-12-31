"""Check L2 interaction, checkpoint construction, scoring and draft continuity."""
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
        page.goto(url + '#l2', timeout=90000)
        page.wait_for_selector('#nav button')
        page.evaluate("""()=>{
          state=fresh();state.set.gates=false;state.set.effects=false
          go('l2')
          if($$('#app details.card').length!==25)throw Error('index')
          openRun('gram','29',0)
        }""")
        page.fill('.two-scene textarea', 'فُتِحَ البابُ')
        page.click('.two-scene .primary')
        page.click('[data-do=l2Change]')
        page.fill('.two-scene textarea', 'كُسِرَ الزجاجُ')
        page.click('.two-scene .primary')
        print(url, page.evaluate(r"""async()=>{
          const check=(v,msg)=>{if(!v)throw Error(msg)}
          const key='gram:29'
          check(trialRecord('l2-change',key).value==='كُسِرَ الزجاجُ'&&!state.done[key],'premature credit')
          state.done[key]=[Date.now()-8*DAY]
          go('l2',key)
          check(!document.body.innerText.includes('كُسِرَ'),'prior answer visible')
          actions.l2Show($('.two-scene [data-do=l2Show]'))
          check(!l2Due().length&&l2Due(Date.now()+DAY)[0].stage==='day1','skip')
          trialRecord('l2-retry-day1',key).t-=DAY
          go('l2',key)
          l2Reveal($('.two-scene form'),'جواب من')
          check(!l2Due().length&&l2Due(Date.now()+DAY)[0].stage==='day7','spacing')
          trialRecord('l2-day1',key).t-=DAY
          go('l2',key)
          l2Reveal($('.two-scene form'),'تمرین من')
          check(!l2Due().length&&state.trials.every(t=>t.ok===null)&&!state.scores.length,'ungraded')
          let practice=0,exam=0
          check(l2Lessons.size===207&&l2Keys.length===207,'coverage')
          for(const k of l2Keys){
            openRun(...k.split(':'),0)
            check($('.two-scene')?.dataset.key===k&&document.documentElement.scrollWidth<=361,'scene '+k)
            const qs=run.steps.filter(s=>s.q).map(s=>s.q)
            check(qs.length,k)
            for(const q of qs){
              practice++
              check(correct(q,q.a)&&!q.opts?.some(o=>correct(q,o)),'exercise '+k+' '+q.c)
            }
          }
          const final=new Set()
          for(const t of checkpoints){
            let last
            for(let n=0;n<4;n++){
              const qs=checkQuestions(t,n).map(s=>s.q)
              check(qs.length===(t.final?20:10),t.id)
              if(t.level==='L2'){
                check(new Set(qs.map(q=>q.ask)).size===qs.length,'duplicate '+t.id)
                check(qs.every(q=>!q.opts&&!q.tiles),'choice '+t.id)
                if(n%2)check(!qs.some(q=>last.has(q.ask)),'pair '+t.id)
                last=new Set(qs.map(q=>q.ask))
                if(t.final){
                  for(const k of 'RGLW')check(qs.filter(q=>q.k===k).length===5,'balance '+k)
                  for(const k of 'RL'){
                    const pairs=qs.filter(q=>q.k===k&&Number(q.c.split(':').at(-1))%20<8)
                    check(pairs.length===2&&pairs.every(q=>!correct(q,q.a.split(' ')[0])),'partial '+k)
                  }
                  qs.forEach(q=>final.add(q.ask))
                }else check(qs.some(q=>q.contextual&&q.k==='L'&&q.audio),'message '+t.id)
              }
              for(const q of qs){
                exam++
                const r=restoreQuestion(q).q
                check(correct(q,q.a)&&r.a===q.a&&r.ask===q.ask&&r.c===q.c,'key '+q.c)
                if(q.field||q.contextual){
                  check(!correct(q,'پاسخ بی‌ربط')&&q.also.every(a=>correct(q,a)),'variant '+q.c)
                  if(q.txMarks)check(!correct(q,strip(q.a)),'marks '+q.c)
                }
                if(q.audio&&window.AUDIO_INLINE)check(AUDIO_INLINE[q.audio],'clip '+q.audio)
              }
            }
          }
          check(final.size===80&&exam===3280,'coverage')
          const backup=()=>validateBackup(JSON.parse(JSON.stringify(state)))
          function resume(kind,id){
            openRun(kind,id);actions.step(1)
            for(let n=0;n<3;n++){run.heard=true;actions.answer(current().a)}
            const next=current().c
            actions.leave();state=backup();openRun(kind,id)
            check(run.i===4&&run.exam.length===3&&current().c===next,'resume '+id)
          }
          function finish(f=q=>q.a){
            let i=0
            while(current()&&++i<30){run.heard=true;actions.answer(f(current()))}
            check(i<30,'blocked')
          }
          resume('checkpoint',key);finish()
          check(passed(key),'topic')
          resume('checkpoint','L2')
          let misses=0
          finish(q=>q.k==='W'&&misses++<2?'غلط':q.a)
          check(!passed('L2')&&state.scores.at(-1).right===18&&latestFocus('L2'),'skill floor')
          openRun('checkpoint','L2');actions.step(1)
          let held=0
          finish(q=>q.k==='W'&&!held++?'عبارة أخرى':q.a)
          check(!passed('L2')&&state.scores.at(-1).pending===1,'review')
          const prior=backup()
          go('l2')
          const x=state.pendingWork.at(-1)
          const data=new FormData()
          data.set('report',new Blob([JSON.stringify({id:x.id,name:'test',role:'reader',note:'ok',scores:[2,2,2]})]))
          await actions.importWritten(data,$('form[data-do=importWritten]'))
          check(passed('L2')&&state.scores.at(-1).right===20,'decision')
          const combined=merge(prior,backup())
          check(combined.scores.at(-1).right===20&&!combined.scores.at(-1).pending,'merged score')
          check(!prior.pendingWork.at(-1).review,'preview mutated')
          check(merge(combined,backup()).scores.at(-1).right===20,'duplicate score')
          const s={total:10,right:9,by:{G:[9,9],L:[0,1]}}
          for(const t of checkpoints.filter(t=>t.level>='L3')){
            check(meetsPolicy(s,t)&&!meetsPolicy({...s,policy:'skills-1'},t),'legacy '+t.id)
          }
          resume('place','now')
          check(run.steps.filter(s=>s.q?.audio&&s.q.contextual).length===4,'placement')
          finish();actions.applyPlace()
          check(Object.keys(state.skip).length===13&&!state.skip['gram:17'],'sample only')
          for(const k of l2Keys)state.done[k]=[Date.now()]
          resume('exam','now')
          const prev=new Set(run.steps.filter(s=>s.q).map(s=>s.q.ask))
          finish()
          check(prev.size===12&&state.exams.at(-1).items.length===12,'weekly size')
          check(weeklyForm().every(s=>!prev.has(s.q.ask)),'weekly repeat')
          backup()
          return {practice,exam,final:final.size}
        }"""), flush=True)
        assert not errors, errors
        page.context.close()
    browser.close()
