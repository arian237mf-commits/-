"""Independent prompts, skill targets, evidence, persistence and marking on both builds."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for path in ['', 'Lisan.html']:
        page = browser.new_page(viewport={'width': 360, 'height': 800}, service_workers='block')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(base + path + '#gram', timeout=90000)
        page.wait_for_selector('#nav button')
        print(path or 'hosted', page.evaluate(r"""()=>{
          const check=(v,m)=>{if(!v) throw Error(m)}
          state=fresh()
          state.set.gates=false
          state.set.effects=false
          const stats={practice:0,tests:0,marked:0,links:0,recap:0}
          function verify(q) {
            check(q.a && !q.ask.includes('undefined') && correct(q,q.a),q.c+' rejected key '+q.a)
            if(!q.writing) return
            check(!q.opts&&!q.tiles&&!correct(q,q.a+' شيء'),q.c+' bad mode')
            for (const k of q.writing.keys) {
              check(correct(q,k.text),q.c+' alternative '+k.text)
              if(!k.required.length)continue
              check(k.required.every(t=>t.marks.length),q.c+' missing target')
              check(!correct(q,strip(k.text)),q.c+' ignored target '+k.text)
            }
          }
          check(lessonCases.size===41 && miniCases.size===127 && alternateExams.size===41,'coverage')
          for(const [kind,id] of grammarUnits) {
            const g=topicData(kind,id), steps=UNIT[kind].steps(id,0)
            const examples=(kind==='gram'?[g.work.model,g.work.standard,g.work.iraqi,...g.ex.map(e=>e[0]),
              g.text,...g.tab.flat(2),lessonCases.get(id).model]:[...g.models.map(m=>m.parts.join('')),parsingContrasts[id]?.[0]||'']).map(answerKey)
            if(['L4','L5'].includes(g.level) && kind==='syntax') check(parsingContrasts[id],id+' missing contrast')
            const seen=new Set()
            const excerpt=document.createElement('div')
            excerpt.innerHTML=kind==='gram'?workshopWitness(id):syntaxWitness(id)
            const witness=answerKey(excerpt.textContent)
            const fresh=q=>{
              check(!examples.some(e=>e.includes(answerKey(q.a))),q.c+' appeared in teaching '+q.a)
              for(const key of q.writing.keys) {
                check(!witness.includes(answerKey(key.text)),q.c+' appeared in witness '+key.text)
              }
            }
            for(const {q} of steps) if(q) {
              stats.practice++
              if(q.writing?.goal==='marks')stats.marked++
              verify(q)
              check(askCard(q.c+'#'+q.k)?.a,'card '+q.c)
              seen.add(answerKey(q.a))
            }
            const apply=steps.find(s=>s.q?.c==='compose:'+kind+':'+id)?.q
            check(apply?.writing,kind+id+' lacks production')
            fresh(apply)
            for(const turn of [0,1]) {
              const q=sourceTask(kind,id,turn)
              verify(q)
              fresh(q)
              check(!seen.has(answerKey(q.a))&&q.writing&&q.c.startsWith('assess:'),q.c+' leak')
              check(restoreQuestion(q).q.a===q.a,q.c+' resume')
              seen.add(answerKey(q.a))
              check(sourceTask(kind,id,turn+2).a===q.a,q.c+' rotation')
              stats.tests++
            }
          }
          check(stats.practice===678 && stats.tests===336,'missing or displaced slot '+JSON.stringify(stats))
          check(Object.keys(endingTasks).length===24 && stats.marked===212,'required marks')
          check(UNIT.gram.steps('24',0).some(s=>s.q?.c==='g:24:2'),'meaning question unreachable')
          const meaning=askGram(topicData('gram','24'),2,0), form=goalQuestion('case')
          for(const v of ['عندي سؤال','لديّ سؤال','لي سؤال','عِنْدِي سُؤَالٌ']) check(correct(meaning,v),v)
          for(const v of ['عِنْدِي سُؤَالَ','عِنْدِي سُؤَالٍ','عندي سَؤال','عنديسؤال']) check(!correct(meaning,v),v)
          check(!correct(form,'لدي موعدٌ')&&!correct(form,'عندي موعد')&&correct(form,'عندي موعدٌ'),'target')
          const past=pastProduction(0)
          check(!correct(past,'وَصَلْتَ')&&!correct(past,'وصلت')&&correct(past,'وصلْتِ'),'past')
          const variants=writing('test','','مِنْ^~مِنَ^','')
          check(correct(variants,'مِنَ')&&correct(variants,'مِنْ')&&!correct(variants,'مِنُ'),'identical spelling')
          for(const [mode,groups] of [['b',registerPaths],['e',markingLabs]]) for(const i of groups.keys()) {
            const id=mode+'.'+i
            for(const {q} of UNIT.focus.steps(id,0)) if(q) {
              verify(q)
              check(askCard(q.c+'#'+q.k).a===q.a,q.c)
              if(q.writing.evidence)check(q.writing.evidence.split(' ').some(x=>correct(q,x)),q.c+' not in quote')
              stats[mode==='b'?'links':'recap']++
            }
          }
          for(const t of checkpoints) for(const turn of [0,1,2,3]) {
            const qs=checkQuestions(t,turn)
            check(qs.length===(t.final?20:10),t.id+' size '+qs.length)
            if(t.final)check(new Set(qs.map(s=>s.q.k)).size===4,t.id+' missing skill '+turn)
            for(const {q} of qs) {
              verify(q)
              check(q.exam&&q.extra.noCard&&q.c.startsWith('assess:'),q.c+' shared')
            }
          }
          for(const s of UNIT.place.steps()) if(s.q)verify(s.q)
          for(const id of UNIT.verb.ids()) for(let turn=0;turn<13;turn++)verify(sourceTask('verb',id,turn))
          for(const [id,index] of Object.keys(endingTasks).map(c=>c.split(':'))) {
            // Discovery and workshop steps can shift the raw unit offsets.
            openRun('gram',id,0)
            const pos=run.steps.findIndex(s=>s.q?.c==='g:'+id+':'+index)
            check(pos>=0,id+' missing ending')
            actions.step(pos)
            const q=current()
            check($('#qbox .ask mark') && !q.opts && q.writing && !correct(q,strip(q.a)),q.c+' rendering')
            check(document.documentElement.scrollWidth<=innerWidth+1,q.c+' overflow')
            actions.answer(q.a)
            check(run.state==='closed'&&!$('.mark-pad'),q.c+' marking')
          }
          for(const k of Object.keys(parsingContrasts)) {
            openRun('syntax',k,0)
            const pos=run.steps.findIndex(s=>s.html?.includes('مقایسه با تحلیل'))
            check(pos>=0,k+' missing comparison')
            actions.step(pos)
            check(document.documentElement.scrollWidth<=innerWidth+1 && $('#app').innerText.includes('مقایسه با تحلیل'),k)
          }
          state=fresh()
          state.set.gates=false
          state.set.effects=false
          openRun('focus','b.0')
          actions.answer(current().a)
          actions.step(1)
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          openRun('gram','9',0)
          const pastIndex=run.steps.findIndex(s=>s.q?.c==='compose:past:0')
          check(pastIndex>=0,'missing past exercise')
          actions.step(pastIndex)
          actions.answer('وَصَلْتَ')
          check($('#fb').innerText.includes('حرکت') && $('.mark-pad'),'mark feedback')
          actions.answer(current().a)
          check(!$('.mark-pad'),'stale buttons')
          actions.step(1)
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          return stats
        }"""), flush=True)
        page.reload(timeout=90000)
        page.wait_for_selector('#nav button')
        assert page.evaluate("""()=>{
          openRun('gram','9')
          if(run.i<=0 || run.steps[run.i-1].q?.c!=='compose:past:0' || current().c!=='compose:past:1')return false
          openRun('focus','b.0')
          return run.i===1 && current().c==='compose:bridge:0.1'
        }""")
        assert not errors, errors
        page.close()
    browser.close()
