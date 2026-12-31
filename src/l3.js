'use strict'
const l3Topics=C.route.filter(t=>t.level==='L3')
const l3Keys=l3Topics.flatMap(txKeys)
const l3Lessons=txRows(l3Scenes),l3Tasks=txRows(l3Probes)
const l3Index=(key=null,label='فصل سه · بلاغت و استدلال')=>btn(esc(label),'go',['l3',key],'quiet')
PARENT.l3='path'

function l3Due(now=Date.now()){
  const ready=[]
  for(const key of l3Keys){
    const date=state.done[key]?.[0]
    if(!date||trialRecord('l3-week',key))continue
    const early=trialRecord('l3-day',key)
    const stage=early?'week':'day'
    const time=Math.max(early?Math.max(date+7*DAY,early.t+DAY):date+DAY,(trialRecord('l3-wait',key)?.t||0)+DAY)
    if(now>=time)ready.push({key,time,stage})
  }
  return ready.sort((a,b)=>a.time-b.time)
}
function l3Card(key,stage='guess'){
  const [first,model,why,transfer,sample]=l3Lessons.get(key)
  const late=['day','week'].includes(stage),second=['change','week'].includes(stage)
  const clips=l2Clips(key)
  const title={guess:'پیش از توضیح',change:'کاربرد تازه',day:'بازیابی یک‌روزه',week:'بازیابی هفت‌روزه'}[stage]
  return '<section class="discover three-scene" data-stage="'+stage+'" data-key="'+esc(key)+'">'+
    '<div class="discover-tag"><span>'+title+'</span><small>'+fa(l3Keys.indexOf(key)+1)+' از ۹۵</small></div>'+
    (second?'<p>'+esc(first)+'</p>':'')+'<h2>'+esc(second?transfer:first)+'</h2>'+
    clips.map((clip,i)=>say(clip,clips.length===1?'شنیدن پیام':'پیام '+fa(i+1))).join('')+
    '<form data-do="l3Answer"><textarea dir="auto" name="response" rows="2" maxlength="1200" aria-label="پاسخ من" placeholder="پاسخ و سرنخت را بنویس"></textarea>'+
    '<div class="row"><button class="primary">مقایسه با نمونه</button>'+btn('نمی‌دانم','l3Skip',[],'quiet')+'</div></form>'+
    '<div class="discover-answer" hidden tabindex="-1"><p class="mine" dir="auto"></p><small>یک پاسخ ممکن</small>'+
    '<p dir="auto"><b>'+esc(second?sample:model)+'</b></p>'+(second?'<p>'+esc(model)+'</p>':'')+'<p>'+esc(why)+'</p>'+
    (late?'<div class="row">'+btn('بدون کمک به نتیجه رسیدم','l3Rate',[true],'primary')+btn('فردا دوباره تمرین کنم','l3Rate',[false],'quiet')+'</div>':
      stage==='guess'?btn('امتحان در موقعیت دیگر','l3Change',[],'primary'):'')+'</div></section>'
}
function l3Reveal(form,value){
  const panel=form.closest('.three-scene'),{key,stage}=panel.dataset
  const box=$('.discover-answer',panel)
  if(!box.hidden)return
  const due=stage==='day'||stage==='week'
  if(due&&!l3Due().some(d=>d.key===key&&d.stage===stage))return go('l3')
  // Revealing a delayed answer (even if the browser closes) restarts the waiting period.
  rememberTrial(due?'l3-wait':'l3-'+stage,key,value)
  if(due){
    panel.dataset.attempt=trialRecord('l3-wait',key).id
    if(!value)$('[data-do=l3Rate]',panel).hidden=true
  }
  $('.mine',box).textContent=value?'پاسخ تو · '+value:due?'نمونه را بخوان و فردا دوباره تلاش کن.':'نمونه را با حدس خودت مقایسه کن.'
  form.hidden=true
  box.hidden=false
  box.focus()
}
actions.l3Answer=(data,form)=>l3Reveal(form,data.get('response').trim())
actions.l3Skip=b=>l3Reveal(b.closest('form'),'')
actions.l3Rate=(success,b)=>{
  const {key,stage,attempt}=b.closest('.three-scene').dataset
  const last=trialRecord('l3-wait',key)
  if(last?.id===attempt&&success&&last.value)rememberTrial('l3-'+stage,key,last.value)
  go('l3')
}
actions.l3Change=b=>{
  const panel=b.closest('.three-scene')
  panel.outerHTML=l3Card(panel.dataset.key,'change')
  $('.three-scene textarea').focus()
}
function l3First(bar,step){
  const html=typeof step.html==='function'?step.html():step.html
  const [kind,id]=run.key.split(':')
  const link=kind==='sense'?btn('آزمایش معنای واژه','go',['lab','context/'+id],'quiet'):kind==='root'?rootLink(id,'شواهد و ساخت واژه'):''
  return bar+'<section class="step discover-step">'+l3Card(run.key)+link+
    '<details class="discover-full"><summary>توضیح، مثال و تمرین بیشتر</summary>'+html+'</details>'+
    '<div class="foot">'+btn('ادامهٔ درس','step',[1],'primary')+l3Index(run.key,'راهنمای درس')+'</div></section>'
}
function l3Home(){
  const t=l3Topics.find(t=>!passed(t.id))||checkById.get('L3')
  return card('فصل سه · '+esc(t.title),'<p>'+fa(l3Keys.filter(k=>did(k)).length)+' از ۹۵ درس · '+fa(l3Due().length)+' مرور آماده</p>'+
    btn('ادامه از نقشه','go',['path',passed('L3')?(nextCheck()?.id||'L3'):t.id],'primary')+l3Index())
}
views.l3=key=>{
  const due=l3Due()
  if(l3Lessons.has(key)){
    const t=topicOf.get(key),review=due.find(d=>d.key===key)
    const last=trialRecord('l3-change',key)
    return l3Index()+card(esc(t.title)+' · '+esc(short(key.split(':'))),l3Card(key,review?.stage||'change')+
      (!review&&last?.value?'<details><summary>آخرین پاسخ من</summary><p dir="auto">'+esc(last.value)+'</p></details>':'')+
      btn('رفتن به درس','open',key.split(':'),'primary')+btn('نقشهٔ مبحث','go',['path',t.id],'quiet'))
  }
  const current=l3Topics.find(t=>!passed(t.id))
  return '<h1>فصل سه · بلاغت و استدلال</h1>'+
    card('۹۵ درس در ۱۲ مبحث','<p>اول برداشت خودت را با یک نشانه از متن یا صدا توضیح بده. بعد موقعیت را تغییر بده. مرورهای یک و هفت روز بعد خودسنجی‌اند و نمرهٔ آزمون را عوض نمی‌کنند.</p>'+
      btn('ادامه از نقشه','go',['path',current?.id||'L3'],'primary')+btn('کاوش ریشه و واژه','go',['lab','ety'],'quiet')+
      (due.length?'<h3>'+fa(due.length)+' مرور آماده</h3>'+due.slice(0,6).map(d=>l3Index(d.key,short(d.key.split(':')))).join(''):'')+
      '<p>برای هر مبحث ۸ پاسخ درست از ۱۰ و دست‌کم نصف هر مهارت لازم است. در آزمون جامع هر چهار مهارت را جداگانه با ۴ از ۵ بگذران.</p>')+
    pendingPanel('L3')+l3Topics.map((t,i)=>'<details class="card" '+(t===current?'open':'')+'><summary>'+fa(i+1)+' · '+esc(t.title)+' · '+fa(txKeys(t).filter(did).length)+' از '+fa(t.units.length)+(passed(t.id)?' ✓':'')+'</summary>'+
      txKeys(t).map(k=>'<div class="line">'+unitRow(...k.split(':'))+l3Index(k,'تغییر موقعیت')+'</div>').join('')+checkControls(t)+'</details>').join('')+
    card('پایان فصل',checkControls(checkById.get('L3'))+latestFocus('L3'))
}
fieldReview.L3=[]
fieldBank.L3=l3Finals.split('\n').map(line=>{
  const [key,skill,ask,forms,why,audio]=line.split('|')
  fieldReview.L3.push(key)
  return {skill,ask,forms,why,audio}
})
function l3Case(ref,n){
  const row=l3Tasks.get(ref.replace('.',':'))
  if(!row||![0,1,2,3].includes(n))return
  const [prompt,answers,why]=row.slice(n*3)
  const [a,...also]=answers.split('/')
  return {c:'assess:l3:'+ref+':'+n,k:'RGWW'[n],ask:'<p>'+esc(prompt)+'</p>',a,also,why,contextual:true}
}
