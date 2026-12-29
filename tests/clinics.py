"""Practice, held-out tests, review, old drafts, and portable offline use.
Start python3 -m http.server 3000 in the project root first.
"""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=shutil.which("chromium"))
    for url in [base, (root / 'Lisan.html').as_uri()]:
        page = browser.new_page(viewport={"width": 360, "height": 780}, service_workers="block")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        if url.startswith('file:'):
            page.context.set_offline(True)
        page.goto(url+'#gram', timeout=90000)
        page.wait_for_selector('#nav button')
        page.locator('[data-do=open][data-a*="c.predicate"]').first.click()
        page.locator('#qbox .opt').first.wait_for()
        result = page.evaluate(r"""async ()=>{
          const check=(v,m)=>{if(!v) throw Error(m)}
          check(current().c==='compose:clinic:predicate.0','entry')
          const fit=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+run?.id)
          state=fresh()
          state.set.effects=false
          const ids=Object.keys(clinics)
          check(ids.length===12 && syntaxExams.size===C.syntax.length,'coverage')
          let questions=0, alternatives=0
          for(const [id,item] of Object.entries(clinics)) {
            const source=clinicSource(item)
            check(source.label && source.text && item.topics.every(t=>topicData('gram',t)),id+' source')
            openRun('focus','c.'+id)
            fit()
            const q=current()
            check(new Set([q.a,...q.opts]).size===3,id+' choices')
            check(q.ask.includes(esc(source.text)),id+' excerpt')
            if(source.audio) check($('#qbox [data-do=hear]'),id+' audio')
            for (const [v,tip] of item.traps) {
              actions.answer(v)
              check($('#fb').innerText.includes(tip),id+' tailored retry')
            }
            for(let n=0;n<3;n++) {
              const x=current()
              check(askCard(x.c+'#'+x.k).a===x.a && !!family(x.c),x.c+' recall')
              check(!x.c.startsWith('assess:') && !x.ask.includes('undefined'),id)
              if(n>0) {
                for(const k of x.writing.keys) {
                  check(correct(x,k.text) && !correct(x,k.text+' شيء'),x.c+' key')
                  if(k.required.length) check(!correct(x,strip(k.text)),x.c+' missing marks')
                }
                check(!x.opts && $('.step input'),x.c+' text')
              }
              actions.answer(x.a)
              check(run.results[n]===(n?'solo':'fixed'),x.c+' status')
              questions++
              actions.step(1)
              fit()
            }
            check($('.step textarea') && $('.step details'),id+' rubric')
            actions.step(1)
            check(state.done['focus:c.'+id] && !state.done['gram:'+item.topics[0]],id+' progress')
          }
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          check(!Object.keys(state.cards).some(k=>k.startsWith('assess:')),'test became a card')
          const advanced=C.syntax.filter(x=>['L4','L5'].includes(x.level))
          check(advanced.length===18,'advanced coverage')
          state.set.gates=false
          const witnessed=C.syntax.filter(x=>syntaxWitnesses[x.id])
          check(witnessed.length===84 && advanced.every(x=>syntaxWitnesses[x.id]),'reading coverage')
          for(const x of C.syntax) {
            check(syntaxWitness(x.id) || C.texts.some(t=>t.focus===x.id) ||
              C.listen.some(t=>t.analysis.focus===x.id),x.id+' no source')
          }
          openRun('syntax','clockcase',2)
          check($('.witness [data-do=play][data-a*=d5_1_1]'),'clock audio')
          for(const x of witnessed) {
            const [s,a,start,end,target]=syntaxWitnesses[x.id]
            const words=ayahWords(s,a)
            check(start>0 && start<=target && target<=end && end<=words.length && ana(s,a,target-1),x.id+' excerpt')
            openRun('syntax',x.id,2)
            const block=$('.witness')
            check(block && block.textContent.includes(words.slice(start-1,end).join(' ')),x.id+' witness')
            block.querySelector('details').open=true
            fit()
            block.querySelector('[data-do=word]').click()
            await Promise.resolve()
            check($('#sheet').open && $('#sheet').textContent.includes(words[target-1]),x.id+' analysis')
            actions.closeSheet()
          }
          for(const g of C.gram) {
            if(g.ex.some(e=>e[2])) continue
            const steps=UNIT.gram.steps(g.id,0)
            const ix=steps.findIndex(s=>s.html?.includes('line witness'))
            check(ix>=0,g.id+' missing witness')
            openRun('gram',g.id,ix)
            const block=$('.witness')
            block.querySelector('details').open=true
            if (workshopClips[g.id]) {
              const clip=workshopClips[g.id][0]
              check(block.querySelector('[data-do=play]').dataset.a.includes('o_'+clip) &&
                block.textContent.includes(listeningItem(clip).ar),clip)
            } else {
              const [s,a,start,end,target]=workshopVerses[g.id]
              const words=ayahWords(s,a)
              check(start<=target && target<=end && end<=words.length && ana(s,a,target-1) &&
                block.textContent.includes(words.slice(start-1,end).join(' ')),g.id+' workshop excerpt')
            }
            fit()
          }
          const refs=C.gram.flatMap(g=>g.ex).filter(e=>e[2])
          check(refs.length===50 && new Set(refs.map(e=>e[2])).size===44,'verse count')
          go('gram','all')
          check($$('.handout [data-do=go][data-a*=quran]').length>=refs.length,'verse links')
          for(const item of Object.values(clinics)) check($('#app').textContent.includes(item.title),item.title)
          for(const [kind,id] of grammarUnits) {
            for(let turn=0;turn<2;turn++){
              const q=sourceTask(kind,id,turn)
              check(grammarRepair(q.c).c==='compose:'+kind+':'+id,'wrong topic '+q.c)
              for(const k of q.writing.keys) {
                const alternate=k.text.replace(/ً(ّ?)ا(?= |$)/gu,'$1اً')
                if(alternate!==k.text) {
                  check(correct(q,alternate),q.c+' alternate tanwin '+alternate)
                  alternatives++
                }
              }
            }
          }
          const q=sourceTask('syntax','exceptioncase',1)
          for(const v of ['مازنٌ','مازنًا','مازناً'])check(correct(q,v),v)
          for(const v of ['مازن','مازنٍ','مازنًاً','مازنَا','مازنً','مازنًا زيد'])check(!correct(q,v),v)
          const ambiguous=clinicQuestion('ambiguity.1')
          check(!correct(ambiguous,'المتعبِ') && correct(ambiguous,'المتعبَ'),'attachment')
          const q2=sourceTask('syntax','kana',1)
          check(!correct(q2,strip(q2.a)),'dual versus plural')
          // Old checkpoints on retakes had no :1 suffix on syntax questions.
          const topic=checkpoints.find(t=>t.units.some(([k])=>k==='syntax'))
          const old=checkQuestions(topic,1).map(({q})=>{
            const [,k,id]=q.c.split(':')
            return k==='syntax'?sourceTask(k,id,0):q
          })
          const draft={round:1,questions:old.map(({c,k,a})=>({c,k,a,round:0})),
            responses:old.slice(0,7).map(q=>({v:q.a,status:'solo'}))}
          const rebuilt=checkpointSteps(topic,1,draft)
          check(rebuilt.every(({q},i)=>q.c===old[i].c&&q.a===old[i].a)&&draft.responses.length===7,'old answers')
          check(checkQuestions(topic,1).some(({q})=>/^assess:syntax:[^:]+:1$/.test(q.c)),'new retake')
          state=fresh()
          state.set.effects=false
          state.quizzes.exam={questions:[q,q2],responses:[{v:'مازن',status:'wrong'}]}
          record(q.c,q.k,'wrong',q.a,'مازن',{noCard:true})
          check(!weakSpots().length&&!grammarProgress().attempted,'mid-test feedback')
          delete state.quizzes.exam
          check(weakSpots().length===1 && grammarProgress().weak.length===1,'test gap missing')
          const key=weakSpots()[0].key, repair=UNIT.repair.steps(key).filter(s=>s.q)
          check(repair[0].q.c==='compose:syntax:exceptioncase'&&repair.every(s=>!s.q.c.startsWith('assess:')),'test exposed')
          go('gram')
          check($('#app [data-a*="p.syntax.exceptioncase"]'),'retry action')
          const a=repair[0].q
          record(a.c,a.k,'solo',a.a,a.a)
          check(!grammarProgress().repeated && weakSpots().length,'same day')
          state.log[0].t-=2*DAY
          check(!weakSpots().length,'later repair')
          record(q.c,q.k,'solo',q.a,q.a,{noCard:true})
          check(!grammarProgress().repeated,'same day between successes')
          state.log[1].t-=DAY
          check(grammarProgress().repeated===1,'delayed transfer')
          record(q.c,q.k,'wrong',q.a,'مازن',{noCard:true})
          check(!grammarProgress().repeated,'re-open')
          openRun('focus','c.mood')
          actions.answer(current().a)
          actions.step(1)
          actions.answer('لم نفتح')
          check(!$('#fb').innerText.includes(current().why),'first mistake exposed explanation')
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          return {questions,alternatives,refs:refs.length,advanced:advanced.length,witnessed:witnessed.length,old:draft.responses.length}
        }""")
        page.reload(timeout=90000)
        page.wait_for_selector('#nav button')
        assert page.evaluate("""()=>{
          openRun('focus','c.mood')
          if(run.i!==1||!run.missed) return false
          actions.answer(current().a)
          return run.results[1]==='fixed'
        }""")
        assert not errors,errors[:5]
        print(url.split(':')[0],result,flush=True)
        page.close()
    browser.close()
