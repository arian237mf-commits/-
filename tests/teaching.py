"""Instruction must precede grading, also in the portable file. Serve the repository on :3000."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
urls=[sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/', (root/'Lisan.html').as_uri()]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    for url in urls:
        page=browser.new_page(viewport={'width':360,'height':780}, service_workers='block',reduced_motion='reduce')
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        if url.startswith('file:'):
            page.context.set_offline(True)
        page.goto(url+'#gram',timeout=90000)
        page.wait_for_selector('#nav button')
        page.locator('.t-start [data-a*="read.gram.3"]').click()
        page.locator('.t-gender').wait_for()
        assert page.locator('.t-chapter').count()==8
        page.locator('[data-do=genderSelect]').nth(6).click()
        page.locator('.t-entry').get_by_text('مؤنث لفظیِ تنها').wait_for()
        page.locator('.t-check').first.locator('button').last.click()
        page.wait_for_selector('.t-check .bad')
        page.locator('.t-check').first.locator('button').first.click()
        page.wait_for_selector('.t-check .good')
        print(url.split(':')[0],page.evaluate(r"""async()=>{
          const check=(ok,name)=>{if(!ok)throw Error(name)}
          const fit=name=>check(document.documentElement.scrollWidth<=innerWidth+1,'wide '+name)
          const tap=async(sel,box=document)=>{const b=$(sel,box);check(b,sel);b.click();await Promise.resolve()}
          fit('start')
          check(teacherPages.size===168&&grammarUnits.length===168,'scope')
          check(genderChecks.length===6 && genderCases.length===11,'gender content')
          for(let i=0;i<genderCases.length;i++) {
            await tap('[data-do=genderSelect][data-a="['+i+']"]')
            check($('.t-entry').textContent.includes(genderCases[i][4]),'wrong gender entry')
            fit('case '+i)
          }
          for(const [i,group] of $$('.t-check').entries()){
            for(const [j,b] of $$('button',group).entries()){
              b.click(); await Promise.resolve()
              check($('.t-show .'+(j===genderChecks[i][2]?'good':'bad'),group),'diagnosis')
              check($('.t-show',group).textContent.includes(genderChecks[i][3]),'feedback')
              fit('gender practice')
            }
          }
          check(state.log.length===0&&Object.keys(state.done).length===0,'ungraded')
          go('gram','read')
          check($$('.t-row').length===168,'index')
          $('#teacher-search').value='مونث'
          $('#teacher-search').dispatchEvent(new Event('input',{bubbles:true}))
          check(!$('.t-row[data-lesson="gram:3"]').hidden,'search')
          fit('search')
          const lessons=new Set(), misses=[]
          let count=0
          for(const [kind,id] of grammarUnits) {
            const key=kind+':'+id,t=teacherPages.get(key), steps=UNIT[kind].steps(id,0)
            check(t&&t.rule.length>30&&t.analysis.length>32&&t.trap.length>22&&t.form&&t.translation,key+' thin')
            check(!lessons.has(t.form),'duplicate '+key);lessons.add(t.form)
            check(steps.findIndex(s=>s.q)>0 && steps[0].html.includes('data-teach="'+key+'"'),key+' late')
            for(const s of steps)if(s.q){check(teachingKey(s.q)===key,key+' '+s.q.c);count++}
            const body=document.createElement('div')
            body.innerHTML=lessonText(key,'short')
            const words=' '+answerKey(body.innerText||body.textContent)+' '
            for(const q of [newCase(kind,id),sourceTask(kind,id,0),sourceTask(kind,id,1)]){
              for(const k of q.writing.keys)if(words.includes(' '+answerKey(k.text)+' '))misses.push(q.c+' '+k.text)
              if(q.c.startsWith('assess:'))check(!lessonSupport({...q,exam:true}),'exam hint')
            }
            go('gram','read.'+kind+'.'+id)
            check($('.t-lesson')?.dataset.teach===key && !$('#app').innerText.includes('undefined'),key+' reader')
            fit(key)
          }
          check(!misses.length,'overlap '+misses)
          check(count===678,'question coverage '+count)
          go('gram','all')
          check($$('.handout .t-lesson').length===168,'print')
          state=fresh()
          state.set.gates=false
          state.set.effects=false
          openRun('gram','3',0)
          check($$('.t-chapter').length===8,'gender class')
          while(!current())actions.step(1)
          const ix=run.i, c=current().c
          await tap('[data-do=teachHere]')
          check($('.t-context .t-lesson')&&run.helped,'context')
          await tap('[data-do=teachHere]')
          check(!$('.t-context .t-lesson'),'close')
          actions.leave()
          openRun('gram','3')
          check(run.i===ix && run.helped && current().c===c,'hint not saved')
          actions.answer(current().opts[0])
          check($('#fb .t-feedback')&&$('#fb .bad'),'after error')
          actions.answer(current().a)
          check($('#fb .t-feedback') && $('#fb .good') && run.results[ix]==='fixed','after fix')
          actions.step(1)
          await tap('[data-do=previewSkip]')
          check($('#fb .answer') && !run.results[run.i] && run.helped,'preview skip')
          await tap('#fb [data-do=skipQ]')
          check(run.i===ix+2,'skip')
          openRun('syntax','gender',1)
          await tap('[data-do=teachAnswer]')
          check($('#fb .answer')&&run.helped,'solution')
          actions.answer(current().a)
          check(run.results[1]==='helped','unearned pass')
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          return {lessons:lessons.size, questions:count, overlap:misses}
        }"""),flush=True)
        assert not errors, errors
        page.close()
    browser.close()
