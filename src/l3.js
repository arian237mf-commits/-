'use strict'
// Shared renderer. Keep L3 action names and trial IDs stable for existing backups.
function registerAdvanced(level,chapter,scenes,probes,finals){
  const viewId=level.toLowerCase()
  const heading=chapter+' · '+stageTitles[Number(level.slice(1))]
  const topics=C.route.filter(t=>t.level===level)
  const keys=topics.flatMap(txKeys)
  const lessons=txRows(scenes), tasks=txRows(probes)
  const index=(key=null,label=heading)=>btn(esc(label),'go',[viewId,key],'quiet')
  PARENT[viewId]='path'

  function dueForLevel(now=Date.now()){
    const ready=[]
    for(const key of keys){
      const date=state.done[key]?.[0]
      if(!date||trialRecord(viewId+'-week',key))continue
      const early=trialRecord(viewId+'-day',key)
      const stage=early?'week':'day'
      const time=Math.max(early?Math.max(date+7*DAY,early.t+DAY):date+DAY,(trialRecord(viewId+'-wait',key)?.t||0)+DAY)
      if(now>=time)ready.push({key,time,stage})
    }
    return ready.sort((a,b)=>a.time-b.time)
  }
  function scene(key,stage='guess'){
    const [first,model,why,transfer,sample,weekly,solution]=lessons.get(key)
    const freshTask=weekly&&stage==='week'
    const late=['day','week'].includes(stage),second=['change','week'].includes(stage)
    const source=level==='L4'&&key.startsWith('text:')&&!freshTask?topicData('texts',key.slice(5)):null
    // A comparison switches from a source reading to an independent Iraqi recording.
    const spoken=source&&(source.base||second&&['f1659','f706','f343'].includes(source.id))
    const clips=freshTask?[]:spoken?['o_'+source.clip]:source?.takes||l2Clips(key)
    const sourceNote=source?(spoken?'گفتار عراقی · صدای مستقل از متن':'منبع متن · '+source.ref):''
    const title={guess:'پیش از توضیح',change:'کاربرد تازه',day:'بازیابی یک‌روزه',week:'بازیابی هفت‌روزه'}[stage]
    return '<section class="discover three-scene" data-stage="'+stage+'" data-key="'+esc(key)+'">'+
      '<div class="discover-tag"><span>'+title+'</span><small>'+fa(keys.indexOf(key)+1)+' از '+fa(keys.length)+'</small></div>'+
      (second&&!freshTask?'<p>'+esc(first)+'</p>':'')+'<h2>'+esc(freshTask?weekly:second?transfer:first)+'</h2>'+
      (sourceNote?'<small>'+esc(sourceNote)+'</small>':'')+
      (clips.length?'<div class="row">'+clips.map((clip,i)=>say(clip,clips.length===1?'شنیدن پیام':(source?'خوانش ':'پیام ')+fa(i+1))).join('')+'</div>':'')+
      '<form data-do="'+viewId+'Answer"><textarea dir="auto" name="response" rows="2" maxlength="1200" aria-label="پاسخ من" placeholder="پاسخ و سرنخت را بنویس"></textarea>'+
      '<div class="row"><button class="primary">مقایسه با نمونه</button>'+btn('نمی‌دانم',viewId+'Skip',[],'quiet')+'</div></form>'+
      '<div class="discover-answer" hidden tabindex="-1"><p class="mine" dir="auto"></p><small>یک پاسخ ممکن</small>'+
      '<p dir="auto"><b>'+esc(freshTask?solution:second?sample:model)+'</b></p>'+(second&&!freshTask?'<p>'+esc(model)+'</p>':'')+(freshTask?'':'<p>'+esc(why)+'</p>')+
      (late?'<div class="row">'+btn('بدون کمک به نتیجه رسیدم',viewId+'Rate',[true],'primary')+btn('فردا دوباره تمرین کنم',viewId+'Rate',[false],'quiet')+'</div>':
        stage==='guess'?btn('امتحان در موقعیت دیگر',viewId+'Change',[],'primary'):'')+'</div></section>'
  }
  function reveal(form,value){
    const panel=form.closest('.three-scene'),{key,stage}=panel.dataset
    const box=$('.discover-answer',panel)
    if(!box.hidden)return
    const due=stage==='day'||stage==='week'
    if(due&&!dueForLevel().some(d=>d.key===key&&d.stage===stage))return go(viewId)
    // Revealing a delayed answer (even if the browser closes) restarts the waiting period.
    rememberTrial(due?viewId+'-wait':viewId+'-'+stage,key,value)
    if(due){
      panel.dataset.attempt=trialRecord(viewId+'-wait',key).id
      if(!value)$('[data-do='+viewId+'Rate]',panel).hidden=true
    }
    $('.mine',box).textContent=value?'پاسخ تو · '+value:due?'نمونه را بخوان و فردا دوباره تلاش کن.':'نمونه را با حدس خودت مقایسه کن.'
    form.hidden=true
    box.hidden=false
    box.focus()
  }
  actions[viewId+'Answer']=(data,form)=>reveal(form,data.get('response').trim())
  actions[viewId+'Skip']=b=>reveal(b.closest('form'),'')
  actions[viewId+'Rate']=(success,b)=>{
    const {key,stage,attempt}=b.closest('.three-scene').dataset
    const last=trialRecord(viewId+'-wait',key)
    if(last?.id===attempt&&success&&last.value)rememberTrial(viewId+'-'+stage,key,last.value)
    go(viewId)
  }
  actions[viewId+'Change']=b=>{
    const panel=b.closest('.three-scene')
    panel.outerHTML=scene(panel.dataset.key,'change')
    $('.three-scene textarea').focus()
  }
  function firstStep(bar,step){
    const html=typeof step.html==='function'?step.html():step.html
    const [kind,id]=run.key.split(':')
    const family={authority:'حكم',report:'قول',guard:'حفظ'}[id]
    const link=kind==='sense'?btn('آزمایش معنای واژه','go',['lab','context/'+id],'quiet')+(family?rootLink(family,'ساخت و شاهدها'):''):kind==='root'?rootLink(id,'شواهد و ساخت واژه'):''
    return bar+'<section class="step discover-step">'+scene(run.key)+link+
      '<details class="discover-full"><summary>توضیح، مثال و تمرین بیشتر</summary>'+html+'</details>'+
      '<div class="foot">'+btn('ادامهٔ درس','step',[1],'primary')+index(run.key,'راهنمای درس')+'</div></section>'
  }
  function home(){
    const t=topics.find(t=>!passed(t.id))||checkById.get(level)
    return card(chapter+' · '+esc(t.title),'<p>'+fa(keys.filter(k=>did(k)).length)+' از '+fa(keys.length)+' درس · '+fa(dueForLevel().length)+' مرور آماده</p>'+
      btn('ادامه از نقشه','go',['path',passed(level)?(nextCheck()?.id||level):t.id],'primary')+index())
  }
  views[viewId]=key=>{
    const due=dueForLevel()
    if(lessons.has(key)){
      const t=topicOf.get(key),review=due.find(d=>d.key===key)
      const last=trialRecord(viewId+'-change',key)
      return index()+card(esc(t.title)+' · '+esc(short(key.split(':'))),scene(key,review?.stage||'change')+
        (!review&&last?.value?'<details><summary>آخرین پاسخ من</summary><p dir="auto">'+esc(last.value)+'</p></details>':'')+
        btn('رفتن به درس','open',key.split(':'),'primary')+btn('نقشهٔ مبحث','go',['path',t.id],'quiet'))
    }
    const current=topics.find(t=>!passed(t.id))
    return '<h1>'+heading+'</h1>'+
      card(fa(keys.length)+' درس در '+fa(topics.length)+' مبحث','<p>اول برداشت خودت را با یک نشانه از متن یا صدا توضیح بده. بعد موقعیت را تغییر بده. مرورهای یک و هفت روز بعد خودسنجی‌اند و نمرهٔ آزمون را عوض نمی‌کنند.'+(level==='L4'?' در مرور هفت‌روزه با مثال تازه‌ای روبه‌رو می‌شوی.':'')+'</p>'+
        btn('ادامه از نقشه','go',['path',current?.id||level],'primary')+btn('کاوش ریشه و واژه','go',['lab','ety'],'quiet')+
        (due.length?'<h3>'+fa(due.length)+' مرور آماده</h3>'+due.slice(0,6).map(d=>index(d.key,short(d.key.split(':')))).join(''):'')+
        '<p>برای هر مبحث ۸ پاسخ درست از ۱۰ و دست‌کم نصف هر مهارت لازم است. در آزمون جامع هر چهار مهارت را جداگانه با ۴ از ۵ بگذران.</p>')+
      pendingPanel(level)+topics.map((t,i)=>'<details class="card" '+(t===current?'open':'')+'><summary>'+fa(i+1)+' · '+esc(t.title)+' · '+fa(txKeys(t).filter(did).length)+' از '+fa(t.units.length)+(passed(t.id)?' ✓':'')+'</summary>'+
        txKeys(t).map(k=>'<div class="line">'+unitRow(...k.split(':'))+index(k,'تغییر موقعیت')+'</div>').join('')+checkControls(t)+'</details>').join('')+
      card('پایان فصل',checkControls(checkById.get(level))+latestFocus(level))
  }
  fieldReview[level]=[]
  fieldBank[level]=finals.split('\n').map(line=>{
    const [key,skill,ask,forms,why,audio]=line.split('|')
    fieldReview[level].push(key)
    return {skill,ask,forms,why,audio}
  })
  function task(ref,n){
    const row=tasks.get(ref.replace('.',':'))
    const skill='RGWWLL'[n]
    if(!row||!skill||n*3>=row.length)return
    const [prompt,answers,why]=row.slice(n*3)
    const [a,...also]=answers.replace(/^\*/,'').split('/')
    const [,clip,ask]=prompt.match(/^@(o_\w+) (.+)$/)||[]
    return {c:'assess:'+viewId+':'+ref+':'+n,k:skill,ask:passagePrompt(ask||prompt),a,also,why,
      audio:clip,txMarks:answers.startsWith('*'),contextual:true}
  }
  return {topics,keys,lessons,index,scene,home,firstStep,dueForLevel,task}
}

const {topics:l3Topics,keys:l3Keys,lessons:l3Lessons,index:l3Index,scene:l3Card,
  home:l3Home,firstStep:l3First,dueForLevel:l3Due,task:l3Case}=
  registerAdvanced('L3','فصل سه',l3Scenes,l3Probes,l3Finals)
const {topics:l4Topics,keys:l4Keys,lessons:l4Lessons,index:l4Index,scene:l4Card,
  home:l4Home,firstStep:l4First,dueForLevel:l4Due,task:l4Case}=
  registerAdvanced('L4','فصل چهار',l4Scenes,l4Probes,l4Finals)
