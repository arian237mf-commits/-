"""Walk the first two levels in order, including unaided retries and real DOM forms.

Use a clean browser profile, a local server and the generated standalone file.
Uses model answers and sets the playback flag. Audio decoding is covered by
audio.py, actual replay and microphone roundtrips by transfer.py.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil, sys

root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which("chromium"))
 for url in [sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/', (root/'Lisan.html').as_uri()]:
  ctx=b.new_context(viewport=dict(width=375,height=820),service_workers='block')
  if url.startswith('file:'):ctx.set_offline(True)
  p=ctx.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url,timeout=90000)
  p.wait_for_selector('.route-start')
  p.locator('.route-start .primary').first.click()
  assert p.locator('.discover').count()==1,errors
  p.locator('[data-do=revealScene]').last.click()
  p.locator('.discover-step > .foot .primary').click()
  p.locator('.morning input').fill('صباح الخير')
  p.locator('.morning form button').click()
  assert 'تکرار' in p.locator('.reply-feedback').inner_text()
  p.locator('.morning input').fill('صباح النور')
  p.locator('.morning form button').click()
  assert 'درست' in p.locator('.reply-feedback').inner_text()
  p.evaluate("""()=>{
    state=fresh(); state.set.gates=true;state.set.effects=false; go('home')
    window.checkJ=(x,msg)=>{if(!x)throw Error(msg)}
    window.widthJ=k=>checkJ(document.documentElement.scrollWidth<=innerWidth+1,k+' overflow')
    window.modelJ=x=>x[1].replace(/^\\*/,'').split('/')[0]
    window.quizJ=(t,fail=false)=>{
      openRun('checkpoint',t.id)
      checkJ(view==='run','blocked exam '+t.id);actions.step(1)
      let missed=0, count=0
      while(current()){
        const q=current()
        const wrong=fail&&q.k==='W'&&missed<2
        if(wrong)missed++
        run.heard=true;actions.answer(wrong?'اشتباه':q.a)
        checkJ(++count<=20,'loop '+t.id)
      }
      checkJ(count===(t.final?20:10)&&txWritten(t)!==fail,'pass '+t.id)
    }
    checkJ(encounters.size===184 && crossCases.size===23,'coverage')
  }""")
  for level in ('L0','L1'):
   ids=p.evaluate('l=>levelTopics(l).map(t=>t.id)',level)
   for tid in ids:
    print(url,tid,flush=True)
    p.evaluate("""id=>{
     const t=checkById.get(id)
     for(const k of txKeys(t)){
       const count=state.log.length
       const [type,i]=k.split(':')
       openRun(type,i)
       checkJ(view==='run'&&run.i===0&&$('.discover'),k+' discovery')
       const items=encounters.get(k)
       checkJ(items[1]!==items[2]&&items.slice(0,5).every(Boolean),k+' options')
       widthJ(k)
       for(const x of discoveryClips(k))if(window.AUDIO_INLINE)checkJ(window.AUDIO_INLINE[x.id],k+' '+x.id)
       actions.revealScene(items[2])
       checkJ($('.discover-answer')&&state.log.length===count,k+' guess')
       checkJ(!document.body.innerText.includes('undefined'),k+' undefined')
       widthJ(k+' revealed')
       let steps=0
       while(run&&view==='run'&&run.key===k){
         if(current()){
           run.heard=true;actions.answer(current().a)
           checkJ(run.state==='closed',k+' bad model '+run.i)
         }
         actions.step(1)
         checkJ(++steps<120,k+' step loop')
       }
       checkJ(did(k),k+' not done')
       go('transfer',k)
       for(let turn=0;turn<(k==='speak:1.2'?4:1);turn++){
         const row=txTask(k), form=$('[data-do=txAnswer]')
         row[4].forEach((_,i)=>form.dataset['heard'+i]='yes')
         form.elements.v.value=modelJ(row)
         if(txGender(k)) form.elements.reason.value='ضمیر و صفت با مرجع نام '+(k==='gram:3'?'مذکر':'مؤنث')+' مطابقت دارند'
         actions.txAnswer(new FormData(form),form)
       }
       checkJ(state.proofs[k]?.ok,k+' proof')
     }
     checkJ(crossCases.get(id).length===2,id+' missing second case')
     for(let i=0;i<2;i++){
       go('cross',id);if(!i)actions.crossHint()
       for(let j=0;j<2;j++){
         const row=crossPrompt(id), form=$('[data-do=crossAnswer]')
         widthJ(id+' case')
         checkJ(txIssue(row,'غلط'),id+' accepts wrong answer')
         form.elements.v.value=modelJ(row)
         actions.crossAnswer(new FormData(form),form)
       }
       checkJ(crossDone(id)===!!i,id+' help')
     }
     quizJ(t);checkJ(studyCleared(t),'progress '+id)
     state=validateBackup(JSON.parse(localStorage.getItem(KEY)))
    }""",tid)
   print(level,p.evaluate("""l=>{
    const t=checkById.get(l)
    let ids=r=>fieldExam(t,r).map(x=>x.q.c)
    checkJ(new Set([0,1,2,3].flatMap(ids)).size===80,'overlap')
    for(let r=0;r<4;r++){
      const qs=fieldExam(t,r).map(x=>x.q)
      checkJ(qs.filter(q=>q.k==='L').every(q=>q.audio.startsWith('d')),'dictation')
      if(l==='L1')checkJ(qs.filter(q=>q.ask.includes('﴿')).length===1,'passage')
    }
    quizJ(t,true)
    checkJ(latestFocus(l)&&!studyCleared(t),'18/20 with weak writing')
    quizJ(t)
    checkJ(studyCleared(t)&&!passed(l),'review missing')
    if(l==='L0')checkJ(nextCheck()?.level==='L1','L1 prerequisite')
    state=validateBackup(JSON.parse(localStorage.getItem(KEY)))
    return [chapterKeys(l).length,state.log.length,localStorage.getItem(KEY).length]
   }""",level),flush=True)
  assert not errors,errors
  ctx.close()
