"""Run after build.py, with a local HTTP server at the project root."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,sys,tempfile,json
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w, tempfile.TemporaryDirectory() as td:
 b=w.chromium.launch(executable_path=shutil.which("chromium"),args=["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"])
 for url in [sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/',(root/'Lisan.html').as_uri()]:
  ctx=b.new_context(viewport=dict(width=375,height=820),service_workers='block')
  if url.startswith('file:'):ctx.set_offline(True)
  p=ctx.new_page()
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url+'#l1',timeout=90000)
  assert p.locator('.z-row').count()==130,errors
  print(url,p.evaluate("""()=>{
    const check=(x,m)=>{if(!x)throw Error(m)}
    state=fresh();state.set.gates=false;state.set.effects=false
    const keys=[...zeroKeys,...oneKeys]
    check(freeRows.size===184&&keys.every(k=>freeRows.has(k)),'coverage')
    for(const key of keys){
      const row=txTask(key), [kind,id]=key.split(':')
      const s=row[1].replace(/^\\*/,'').split('/')[0]
      const r='ضمیر و صفت با مرجع نام '+(key==='gram:3'?'مذکر':'مؤنث')+' مطابقت دارند'
      check(!txIssue(row,s,r),key+': '+txIssue(row,s,r))
      check(txIssue(row,'نادرست',r),key+' accepted nonsense')
      go('transfer',key)
      check(!!$('[data-do=txAnswer]')&&!$('.opts'),key)
      check(document.documentElement.scrollWidth<=innerWidth+1,'width '+key)
      if(window.AUDIO_INLINE)for(const clip of row[4])check(AUDIO_INLINE['o_'+clip],clip)
      if(oneHas(key)){
        go('l1',key);check(!!$('.z-lesson'),key)
        openRun(kind,id,0)
        check(run.steps.some(x=>x.q?.c==='z1:'+key),'missing question '+key)
        for(const {q} of run.steps)if(q)check(correct(q,q.a),'bad solution '+q.c)
      }
    }
    check(txIssue(txTask('gram:3'),'هي مجتهدة',''),'osama')
    check(txIssue(txTask('syntax:gender'),'هي مجتهد',''),'suad')
    check(txIssue(txTask('read:14'),'مِنْ'),'vowels')
    check(txIssue(txTask('read:6'),'درس'),'shadda')
    check(txIssue(txTask('gram:3'),'هو مجتهد',''),'reason')
    state=fresh();state.set.gates=false;state.set.effects=false
    for(const l of ['L0','L1']){
      check(fieldReview[l].length===80&&fieldReview[l].every(k=>chapterKeys(l).includes(k)),'review targets '+l+' '+fieldReview[l].filter(k=>!chapterKeys(l).includes(k)))
      for(const [i,x] of fieldBank[l].entries()){
        const q=fieldQuestion(l,i)
        check(fieldRepair(q.c)&&correct(q,q.a)&&!correct(q,'نادرست'),'field '+q.c)
        if(x.audio&&window.AUDIO_INLINE)check(AUDIO_INLINE[x.audio],x.audio)
      }
    }
    let variants={}
    for(const t of [...txTopics,checkById.get('L0'),checkById.get('L1')]){
      const seen=new Set()
      for(let r=0;r<60;r++){
        const steps=checkQuestions(t,r)
        check(steps.length===(t.final?20:10),'size '+t.id)
        if(t.final)check(['L','G','W','R'].every(k=>steps.some(x=>x.q.k===k)),'skills '+t.id+' '+r)
        seen.add(steps.map(({q})=>[q.ask,q.audio||'',q.a].join('|')).sort().join('~'))
      }
      variants[t.id]=seen.size
      if(t.final){const qs=checkQuestions(t,0).map(s=>s.q);check(qs.every(q=>!q.opts&&!q.tiles), 'options'); for(const k of ['R','W','G','L'])check(qs.filter(q=>q.k===k).length===5,'balance')}
      check(seen.size===60,'repeat '+t.id+' '+seen.size)
      openRun('checkpoint',t.id);actions.step(1)
      run.heard=true;actions.answer(current().a);const first=current().c
      actions.leave();state=validateBackup(JSON.parse(localStorage.getItem(KEY)))
      openRun('checkpoint',t.id)
      check(current().c===first,'restore '+t.id)
      while(current()){run.heard=true;actions.answer(current().a)}
      check(txWritten(t)&&!passed(t.id),'premature pass '+t.id)
    }
    check(!txQualified({topic:'L0',right:16,total:20,by:{L:[6,6],R:[5,5],G:[5,5],W:[0,4]}},checkById.get('L0')),'false pass')
    check(!txQualified({topic:'L0',right:20,total:20,by:{L:[5,5],R:[5,5],G:[5,5],W:[5,5]}},checkById.get('L0')),'legacy final')
    state.scores.push({topic:'L1',id:uid(),right:20,total:20,t:Date.now()})
    for(const key of keys){
      const t=Date.now()
      state.proofs[key]={ok:true,first:t,t,tries:1,turn:0,s:'test',reason:''}
    }
    const now=Date.now
    for(const t of [...txTopics,checkById.get('L0'),checkById.get('L1')]){
      for(const d of [1,7]){
        const id=txLater(t,d), due=txDue(t,d)
        Date.now=()=>due-1;check(!txTask(id),'early '+id)
        Date.now=()=>due;const row=txTask(id)
        check(row&&!txIssue(row,row[1].split('/')[0]),'late '+id)
        if(window.AUDIO_INLINE)for(const x of row[4])check(AUDIO_INLINE[txClipId(x)],x)
        go('transfer',id)
        const submit=value=>{
          const f=$('form[data-do=txAnswer]')
          txTask(id)[4].forEach((_,i)=>f.dataset['heard'+i]='yes')
          f.elements.v.value=value;actions.txAnswer(new FormData(f),f)
        }
        submit('ناصحیح')
        check(!state.proofs[id]?.ok&&state.proofs[id]?.turn===1,'false delayed pass '+id)
        check(!txTask(id)&&!recalled(id),'immediate correction counted')
        Date.now=()=>due+DAY
        go('transfer',id)
        const different=txTask(id)
        check(row[0]!==different[0]&&row[1]!==different[1],'same probe '+id)
        if(t.final)check(row[4][0]!==different[4][0],'same recording')
        if(window.AUDIO_INLINE)for(const x of different[4])check(AUDIO_INLINE[txClipId(x)],x)
        submit('ناصحیح')
        check(!txTask(id),'second immediate retry')
        Date.now=()=>due+2*DAY
        go('transfer',id)
        const last=txTask(id)
        check(new Set([row[0],different[0],last[0]]).size===3,'loop '+id)
        submit(last[1].split('/')[0])
        check(recalled(id)&&state.proofs[id].tries===3,'reserve '+id)
      }
    }
    Date.now=now
    for(const l of ['L0','L1']){
      go('transfer',l)
      for(const t of levelTopics(l))state.cross[t.id]={...crossFresh(),cleared:true}
      check(!passed(l),'no oral evidence '+l)
      for(const k of missionKeys(l)){
        go('transfer','mission/'+k)
        const id=uid(),item={id,recording:uid(),submitted:now(),written:'',names:[]}
        state.performances[k]=item
        check(!txReviewed(k),'recording counted')
        item.review={id,t:now(),name:'fixture',role:'test',note:'fixture',scores:txCriteria(k).map(()=>2)}
        check(!txValidReview(k,item,{...item.review,id:'other'}),'wrong report')
      }
      check(passed(l),'cannot pass '+l)
      state.performances[l].review.scores[0]=1
      check(!passed(l),'weak tajwid '+l)
    }
    validateBackup(JSON.parse(JSON.stringify(state)))
    state=fresh();state.set.effects=false;save();go('transfer','speak:1.2')
    return [keys.length,Object.keys(variants).length,Math.min(...Object.values(variants))]
  }"""),flush=True)
  for value in ['خلينا نشرب چاي','خوش فكرة','على حسابي','آسف هسه ما أگدر']:
   p.fill('input[name=v]',value)
   p.click('form[data-do=txAnswer] button')
  assert p.evaluate("state.proofs['speak:1.2'].ok")
  p.evaluate("go('transfer','listen:1n018')")
  p.fill('[name=v]','۹')
  p.click('form[data-do=txAnswer] button')
  assert not p.evaluate("!!state.proofs['listen:1n018']")
  p.click('[data-do=txHear]')
  p.wait_for_selector('[data-heard0=yes]',timeout=18000)
  p.click('form[data-do=txAnswer] button')
  assert p.evaluate("state.proofs['listen:1n018'].ok")
  p.evaluate("go('transfer','mission/read:1')")
  p.click('[data-do=record]')
  p.wait_for_selector('.live')
  p.wait_for_timeout(1100)
  p.click('[data-do=record]')
  p.wait_for_selector('.cmp canvas')
  p.click('[data-do=txSubmit] button')
  with p.expect_download() as down:p.click('[data-do=txExport]')
  report=Path(td)/'sheet.html'
  down.value.save_as(report)
  sheet=ctx.new_page()
  sheet.goto(report.as_uri())
  for el in sheet.locator('select').all():el.select_option(index=3)
  for el in sheet.locator('textarea').all():el.fill('test only')
  with sheet.expect_download() as down:sheet.click('button')
  p.set_input_files('input[type=file][name=report]',down.value.path())
  p.click('[data-do=txImport] button')
  p.wait_for_function("txReviewed('read:1')")
  p.reload()
  assert p.evaluate("txReviewed('read:1')&&!passed('L0')")
  assert not errors,errors[:3]
  print('audio and reviewer round trip OK',flush=True)
  ctx.close()
