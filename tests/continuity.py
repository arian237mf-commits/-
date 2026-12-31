"""Pass paths to earlier checkouts or portable builds. Real downloads, fake microphone."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys,shutil,tempfile
root=Path(__file__).resolve().parents[1]
with sync_playwright() as w,tempfile.TemporaryDirectory() as td:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'])
 for arg in sys.argv[1:] or [str(root/'index.html')]:
  p=b.new_page(offline=True)
  p.goto(Path(arg).resolve().as_uri(),timeout=90000)
  p.evaluate("""()=>{
   state=fresh();state.set.gates=false;state.set.effects=false
   for(const key of ['read:1','gram:2','gram:9','L0','L1','gram:29','L2','gram:21','L3','syntax:nested','L4']){
    openRun('checkpoint',key);actions.step(1)
    for(let i=0;i<3;i++){run.heard=true;actions.answer(current().a)}
    actions.leave()
   }
   for(const key of ['gram:29','gram:15','gram:16','gram:17','gram:18','gram:19','gram:20','speak:1.1','speak:2.1','speak:2.2'])state.done[key]=[Date.now()]
   for(const kind of ['place','exam']){
     openRun(kind,'now');actions.step(1)
     for(let i=0;i<3;i++){run.heard=true;actions.answer(current().a)}
     actions.leave()
   }
   go('transfer','mission/read:1')
  }""")
  p.click('[data-do=record]');p.wait_for_selector('.live');p.wait_for_timeout(1150)
  p.click('[data-do=record]');p.wait_for_selector('.cmp canvas')
  p.click('form[data-do=txSubmit] button')
  with p.expect_download() as d:p.evaluate('actions.backup(true)')
  f=Path(td)/'transfer.json';d.value.save_as(f)
  raw=json.loads(f.read_text());p.context.close()
  assert len(raw['blobs'])==1 and len(raw['state']['quizzes'])==13
  p=b.new_page(offline=True,viewport={'width':360,'height':780})
  p.goto((root/'Lisan.html').as_uri(),timeout=90000)
  result=p.evaluate("""async raw=>{
    const before=JSON.stringify(raw)
    await commitBackup(await decodeBackup(JSON.parse(before)))
    const recs=await vault.all('rec')
    if(recs.length!==1||recs[0].id!==state.performances['read:1'].recording || !recs[0].blob.size)throw Error('recording')
    const summary={}
    for(const [k,d] of Object.entries(raw.state.quizzes)){
     if(k.startsWith('checkpoint:'))openRun('checkpoint',k.slice(11))
     else openRun(k,'now')
     const arch=state.archive?.find(v=>v.key===k)
     const kept=run.exam.length
     if(kept<3&&(!arch||JSON.stringify(arch.draft.responses)!==JSON.stringify(d.responses)||!document.body.innerText.includes('سابقه')))throw Error('lost '+k+' '+JSON.stringify([view,kept,arch?.rows,document.body.innerText.slice(0,160)]))
     if(arch&&kept+arch.rows.filter(r=>!r.retained).length!==3)throw Error('accounting '+k)
     summary[k]=[kept,3-kept]
     actions.leave()
    }
    validateBackup(JSON.parse(localStorage.getItem(KEY)))
    await commitBackup(await decodeBackup(JSON.parse(before)))
    if((await vault.all('rec')).length!==1)throw Error('duplicate')
    return summary
  }""",raw)
  print(arg,result,flush=True)
  p.context.close()
