"""Interactive tests with Chromium. Supply a server URL for the web copy."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,shutil
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--autoplay-policy=no-user-gesture-required'])
 for url in [sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/',(root/'Lisan.html').as_uri()]:
  p=b.new_page(viewport={'width':360,'height':760},service_workers='block',offline=url.startswith('file:'))
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url,timeout=90000)
  print(url,p.evaluate(r"""()=>{
   state=fresh();state.set.gates=false;state.set.effects=false
   const check=(v,m)=>{if(!v)throw Error(m)}
   const reason='أسامة نام مرد است و ضمیر و صفت با مرجع مطابقت دارند'
   const wrong='أسامة نام مرد نیست و ضمیر و صفت با مرجع مطابقت ندارند'
   const feminine='سعاد نام زن است و ضمیر و صفت با مرجع هماهنگ هستند'
   const cases=[
    ['هو أمين',wrong,'wrong'],['هو حاضر',reason,'correct'],['هو أمين',reason,'correct'],
    ['هو كريم','أسامة نام مرد است اما ضمیر و صفت با او سازگار نیستند','wrong'],
    ['هي حاضرة',reason,'wrong'],['هو حاضرة',reason,'wrong'],['هو الحاضر',reason,'wrong'],
    ['هُوَ أَمِينٌ',reason,'correct'],['هو متمكّن',reason,'review'],
    ['هي أمينة',feminine,'correct',1],['هي صبور',feminine,'review',1],
    ['هي جالس',feminine,'wrong',1],['هي جالسة',feminine,'correct',1],
    ['هو حاضر','مذکر نام مرجع ضمیر صفت مطابقت','review'],
    ['هو حاضر','أسامة نام مرد است و ضمیر و صفت هیچ ربطی ندارند','review']
   ]
   for(const [s,r,status,f] of cases){
     const out=verdict(txTask(f?'syntax:gender':'gram:3'),s,r)
     check(out.status===status,s+' '+r+' '+out.status)
   }
   go('transfer','gram:3')
   function submit(v,r){
    const form=$('form[data-do=txAnswer]')
    form.elements.v.value=v;form.elements.reason.value=r;actions.txAnswer(new FormData(form),form)
   }
   submit('هو أمين',wrong);check(!state.proofs['gram:3'].ok,'false pass')
   submit('هو متمكن',reason);check(state.pendingWork.length===1&&!state.proofs['gram:3'].ok,'lost pending')
   submit('هو أمين',reason);check(state.proofs['gram:3'].ok,'blocked')
   const keys=[...zeroKeys,...oneKeys]
   let count=0
   for(const key of keys){
    for(const type of studiosFor(key)){
     go('studio',type+'/'+key);count++
     check($('.studio')&&!document.body.innerText.includes('undefined'),key+' '+type)
     check(document.documentElement.scrollWidth<=innerWidth+1,'overflow '+key)
     const model=x=>x.replace(/^\*/,'').split('/')[0]
     if(type==='root'||type==='change'){
       const a=type==='root'?[wordUnits.get(key)[9]]:[changesNow.get(key)[2],changesNow.get(key)[4]]
       for(const example of a){
        const form=$('form[data-do=studioAnswer]')
        form.elements.v.value=model(example);actions.studioAnswer(new FormData(form),form)
        check(trialRecord(type,key).ok,key+' '+example)
       }
     }
     if(type==='tour'){
       const box=$('.studio')
       respondLive(box,'repeat',0,'ما سمعت')
       respondLive(box,'tell',0,'بله')
       respondLive(box,'decline',1,'لا')
       check(box.querySelector('[data-do=liveRestart]'),'free '+key)
       if(window.AUDIO_INLINE)check(AUDIO_INLINE[scenesNow.get(key)[0]],'audio '+key)
     }
     if(type==='Q'||type==='retell'){
       const form=$('form[data-do=writeLong]')
       form.elements.text.value='پاسخ آزمایشی';actions.writeLong(new FormData(form),form)
       check(state.pendingWork.at(-1).key===key,'reader '+key)
     }
    }
   }
   check(count===79&&scenesNow.size===25&&wordUnits.size===16&&soundsNow.size===9,'coverage')
   for(const l of ['L0','L1']){
    for(let n=0;n<60;n+=4){
     const qs=[0,1,2,3].map(i=>fieldExam(checkById.get(l),n+i).map(x=>x.q))
     check(new Set(qs.flat().map(q=>q.ask)).size===80,'overlap '+l)
     for(const form of qs){
      check(form.filter(q=>q.k==='W'&&+q.c.split(':')[3]>=70).length>=2,'combined writing')
      check(form.every(q=>q.k!=='L'||q.audio.startsWith('d')&&chapterKeys(l).includes(fieldReviewKey(q.c))),'level')
     }
    }
   }
   check(practicalPlan('L0').reduce((s,a)=>s+a[0],0)===60,'length')
   const t=checkById.get('read:1')
   const id=txLater(t,1),now=Date.now()
   for(const k of txKeys(t))state.proofs[k]={t:now,tries:1,ok:true,first:now,turn:0,s:'test',reason:''}
   state.scores.push({id:uid(),t:now,topic:t.id,by:{W:[10,10]},right:10,total:10})
   for(let i=1;i<4;i++){
     Date.now=()=>now+DAY*i
     go('transfer',id)
     const form=$('form[data-do=txAnswer]')
     form.elements.v.value='اشتباه'
     actions.txAnswer(new FormData(form),form)
     check(!txTask(id)&&!recalled(id),'incorrect delayed pass')
   }
   Date.now=()=>now+DAY*4
   go('transfer',id)
   check($('form[data-do=txSubmit]')&&!recalled(id),'empty pool')
   state=validateBackup(JSON.parse(JSON.stringify(state)))
   go('studio','ear/read:5')
   return [count,cases.length]
  }"""),flush=True)
  p.locator('[data-do=earPlay]').first.click()
  p.wait_for_selector('[data-do=earPick]',timeout=12000)
  p.locator('[data-do=earPick]').first.click()
  assert p.evaluate("state.trials.at(-1).kind==='ear'")
  assert not errors,errors
  p.context.close()
