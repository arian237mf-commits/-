"""Verify L3 and root families offline and over HTTP."""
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
        page.goto(url + '#l3', timeout=90000)
        page.wait_for_selector('#nav button')
        page.set_default_timeout(8000)
        page.evaluate("""()=>{
          state=fresh();state.set.gates=false;state.set.effects=false;go('l3')
          if($$('#app details.card').length!==12)throw Error('L3 map')
          openRun('gram','21',0)
        }""")
        page.fill('.three-scene textarea','مشورت')
        page.click('.three-scene .primary')
        page.click('[data-do=l3Change]')
        page.fill('.three-scene textarea','إنما تغيّر الوقت')
        page.click('.three-scene .primary')
        page.evaluate("""()=>{
          const key='gram:21'
          if(!trialRecord('l3-change',key)||state.done[key])throw Error('unearned progress')
          state.done[key]=[Date.now()-9*DAY]
          go('l3',key)
        }""")
        page.click('[data-do=l3Skip]')
        assert not page.locator('[data-do=l3Rate]').first.is_visible()
        page.evaluate("""()=>{
          if(l3Due().length||trialRecord('l3-day','gram:21'))throw Error('early')
          trialRecord('l3-wait','gram:21').t-=DAY
          go('l3','gram:21')
        }""")
        page.fill('.three-scene textarea','مشورت')
        page.click('.three-scene .primary')
        page.locator('[data-do=l3Rate]').first.click()
        page.evaluate("""()=>{
          if(l3Due().length||l3Due(Date.now()+DAY)[0]?.stage!=='week')throw Error('spacing')
          if(state.scores.length)throw Error('self-report scored')
          go('lexicon','@family/')
        }""")
        page.fill('[name=term]', 'صبر')
        page.click('[data-do=meaningSearch] button')
        assert 'حِلْم' in page.inner_text('#meaningList')
        page.evaluate("go('lab','context/patience')")
        page.locator('[data-do=meaningPick]').first.click()
        assert page.locator('.meaning-result details').count() == 1
        page.evaluate("go('lab','ety')")
        page.fill('[data-do=findFamily] input','اصم')
        page.click('[data-do=findFamily] button')
        page.fill('.root-try input','صمم')
        page.click('.root-try .primary')
        page.fill('.root-try input','صماء')
        page.click('.root-try .primary')
        print(url, page.evaluate("""()=>{
          const check=(v,m)=>{if(!v)throw Error(m)}
          check(trialRecord('root-build','صمم')?.ok===null,'correction')
          for(const [q,key] of Object.entries({'مکتوب':'كتب','قائل':'قول','يعد':'وعد','اصم':'صمم','ناشنوا':'صمم','استماع':'سمع'}))
            check(rootChoices(q).includes(key),'lookup '+q)
          let materials=0,practice=0
          for(const [key,fields] of rootFiles){
            go('lab','ety/'+key)
            const form=$('.root-try'),input=$('.root-try input')
            check(form&&$$('.lex-entry').length>=2&&document.documentElement.scrollWidth<=361,'root '+key)
            for(const row of studySources(key)){
              check(lexText(row)?.length,'text '+key)
              materials++
            }
            input.value=fields[4].replace('*','')
            actions.rootTry(new FormData(form),form)
            check(trialRecord('root-build',key).ok===true,'root answer '+key)
          }
          for(const k of meaningCases.keys()){
            go('lab','context/'+k)
            check($$('[data-do=meaningPick]').length===2,'meaning '+k)
          }
          check(rootFiles.size===60&&meaningCases.size===11&&l3Lessons.size===95,'coverage')
          for(const k of l3Keys){
            openRun(...k.split(':'),0)
            check($('.three-scene')?.dataset.key===k&&document.documentElement.scrollWidth<=361,'scene '+k)
            for(const {q} of run.steps)if(q){
              practice++
              check(correct(q,q.a)&&!q.opts?.some(o=>correct(q,o)),k+' '+q.c)
            }
          }
          const backup=()=>validateBackup(JSON.parse(JSON.stringify(state)))
          const passage=fieldQuestion('L3',fieldBank.L3.findIndex(x=>x.ask.startsWith('@18,')))
          check(!correct(passage,'مسكين يتيمين')&&correct(passage,'مَسَٰكِينَ غُلَٰمَيْنِ'),'Quranic alif')
          const report=fieldBank.L3.findIndex(x=>x.forms.startsWith('*نُشِرَت'))
          for(const v of ['نُشِرَتْ الصورة ثم حُذِفَتْ','نُشِرَتِ الصورة ثم حُذِفَتْ'])
            check(correct(fieldQuestion('L3',report),v),'connected speech')
          let tested=0
          for(const t of checkpoints.filter(t=>t.level==='L3')){
            const seen=new Set()
            for(let round=0;round<8;round++){
              if(!(round%(t.final?4:2)))seen.clear()
              const qs=checkQuestions(t,round).map(x=>x.q)
              check(qs.length===(t.final?20:10),'size')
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
          const sample={topic:'L3',total:20,right:18,by:{R:[5,5],G:[5,5],L:[3,5],W:[5,5]},format:'field-2'}
          check(!meetsPolicy({...sample,policy:'skills-2'},checkById.get('L3'))&&
            meetsPolicy({...sample,policy:'skills-1'},checkById.get('L3')),'old scores')
          openRun('checkpoint','L3');actions.step(1)
          let mistakes=0
          while(current()){
            const q=current();run.heard=true
            actions.answer(q.k==='W'&&mistakes++===0?'إجابة أخرى محتملة':q.a)
          }
          check(state.scores.at(-1).pending===1&&pendingPanel('L3'),'human review')
          backup()
          return {practice,tested,materials}
        }"""))
        assert not errors, errors
        page.close()
    browser.close()
