'use strict'
// Keep the old step indexes. Discovery, transfer and delayed comparisons
// deliberately never count as correct exam responses or independent mastery.
const l2Lessons=txRows(l2Scenes)
const l2Topics=C.route.filter(t=>t.level==='L2')
const l2Keys=l2Topics.flatMap(txKeys)
const l2Index=(id=null,label='فصل دو · فعل، اعراب و گفتار')=>btn(esc(label),'go',['l2',id],'quiet')
PARENT.l2='path'

function l2Clips(key){
  const [kind,id]=key.split(':')
  if(kind==='listen')return ['o_'+id]
  if(kind==='duet')return followUp(kind,id).clips.map(clip=>'o_'+clip)
  if(kind==='speak')return ['d'+id.replace('.','_')]
  return []
}
function l2Due(now=Date.now()){
  const due=[]
  for(const key of l2Keys){
    const first=state.done[key]?.[0]
    if(!first)continue
    const day1=trialRecord('l2-day1',key)
    const day7=trialRecord('l2-day7',key)
    if(day7)continue
    const stage=day1?'day7':'day1'
    const retry=trialRecord('l2-retry-'+stage,key)
    const time=Math.max(day1?Math.max(first+7*DAY,day1.t+DAY):first+DAY,retry?retry.t+DAY:0)
    if(now>=time)due.push({key,time,stage})
  }
  return due.sort((a,b)=>a.time-b.time)
}
function l2Card(key,stage='guess'){
  const [prompt,model,why,change,sample]=l2Lessons.get(key)
  const second=stage==='change'||stage==='day7'
  const due=stage.startsWith('day')
  const label={guess:'حدس بدون نمره',change:'یک موقعیت دیگر',day1:'مرور یک‌روزه',day7:'مرور هفت‌روزه'}[stage]
  const clips=l2Clips(key)
  const sound=clips.map((clip,i)=>say(clip,clips.length===1?'شنیدن':'صدای '+fa(i+1))).join('')
  const form='<form data-do="l2Compare"><textarea rows="2" maxlength="1200" dir="auto" name="response" aria-label="پاسخ من" placeholder="'+(due?'پاسخت را بنویس. پاسخ خالی مرور را یک روز عقب می‌اندازد.':'پاسخت را بنویس یا اول بلند بگو')+'"></textarea>'+
    '<div class="row"><button class="primary">مقایسه با نمونه</button>'+btn('هنوز نمی‌دانم','l2Show',[],'quiet')+'</div></form>'
  return '<section class="discover two-scene" data-stage="'+stage+'" data-key="'+esc(key)+'">'+
    '<div class="discover-tag"><span>'+label+'</span><small>درس '+fa(l2Keys.indexOf(key)+1)+' از ۲۰۷</small></div>'+
    (second?'<p class="two-context">'+esc(prompt)+'</p>':'')+
    '<h2>'+esc(second?change:prompt)+'</h2>'+sound+
    (clips.length?'<small>ابتدا پیام را گوش کن. برای مقایسه می‌توانی دوباره پخش کنی.</small>':'')+
    form+'<div class="discover-answer" role="status" hidden tabindex="-1">'+
    '<div class="two-attempt"></div><small>یک پاسخ ممکن</small><p dir="auto"><b>'+esc(second?sample:model)+'</b></p>'+
    (second?'<p>در موقعیت اول · '+esc(model)+'</p>':'')+
    '<p>'+esc(why)+'</p><small>خودت معنا و نقش واژه‌ها را مقایسه کن. عبارت‌های دیگری هم ممکن است درست باشند.</small>'+
    (due?'<div class="row">'+btn('برگشت به مرورهای فصل','go',['l2'],'primary')+'</div>':
      second?'':btn('تغییر موقعیت','l2Change',[],'primary'))+'</div></section>'
}
actions.l2Change=b=>{
  const panel=b.closest('.two-scene')
  if(!panel||panel.dataset.stage!=='guess')return
  panel.outerHTML=l2Card(panel.dataset.key,'change')
  $('.two-scene textarea').focus()
}
function l2Reveal(form,value){
  if(!form?.isConnected)return
  const panel=form.closest('.two-scene')
  const {key,stage}=panel.dataset
  const box=panel.querySelector('.discover-answer')
  if(!box.hidden)return
  if(stage.startsWith('day')&&!l2Due().some(x=>x.key===key&&x.stage===stage))return go('l2')
  const postponed=stage.startsWith('day')&&!value
  rememberTrial((postponed?'l2-retry-':'l2-')+stage,key,value)
  if(postponed)box.querySelector('.two-attempt').textContent='این مرور کامل نشد. فردا پیش از دیدن نمونه، پاسخ را بنویس.'
  if(value)box.querySelector('.two-attempt').textContent='پاسخ تو · '+value
  form.hidden=true
  box.hidden=false
  box.focus()
}
actions.l2Compare=(data,form)=>l2Reveal(form,String(data.get('response')).trim())
actions.l2Show=b=>l2Reveal(b.closest('form'),'')
function l2First(bar,s){
  const original=typeof s.html==='function'?s.html():s.html
  return bar+'<section class="step discover-step">'+l2Card(run.key)+
    '<details class="discover-full"><summary>توضیح درس و مثال‌های بیشتر</summary>'+original+'</details>'+
    '<div class="foot">'+btn('ادامهٔ درس','step',[1],'primary')+l2Index(run.key,'راهنمای درس')+'</div></section>'
}
function l2Home(){
  const due=l2Due(), t=l2Topics.find(t=>!passed(t.id))||checkById.get('L2')
  if(t.final&&passed(t.id)){
    const next=nextCheck()
    return card('فصل دو · آزمون جامع قبول شد',l2Index(null,'مرور آماده · '+fa(due.length))+
      btn('ادامه از نقشه','go',['path',next?.id||'L2'],'primary'))
  }
  return card('فصل دو · '+esc(t.title),
    '<p>'+fa(l2Keys.filter(k=>state.done[k]).length)+' درس از ۲۰۷ · '+fa(due.length)+' مرور آماده</p>'+
    btn('ادامه از نقشه','go',['path',t.id],'primary')+l2Index(null,'درس‌ها و مرورها'))
}
views.l2=key=>{
  const due=l2Due()
  if(l2Lessons.has(key)){
    const t=topicOf.get(key), task=due.find(x=>x.key===key)
    const last=trialRecord('l2-change',key)
    return l2Index()+card(esc(t.title)+' · '+esc(short(key.split(':'))),
      l2Card(key,task?.stage||'change')+
      (!task&&last?.value?'<details><summary>آخرین تمرین من</summary><p dir="auto">'+esc(last.value)+'</p></details>':'')+
      '<div class="row">'+btn('درس و تمرین‌ها','open',key.split(':'),'primary')+btn('نقشهٔ مبحث','go',['path',t.id],'quiet')+'</div>')
  }
  const current=l2Topics.find(t=>!passed(t.id))
  return '<h1>فصل دو · از جمله تا گفت‌وگو</h1>'+
    card('مسیر ۲۰۷ درس در ۲۵ مبحث','<p>برای شروع، یک موقعیت را حدس بزن. دلیل را ببین و با تغییر نقش یا بافت دوباره جواب بده. تمرین‌های یک و هفت روز بعد برای مقایسه با نمونه‌اند و نمره ندارند.</p>'+
    btn('ادامه از نقشه','go',['path',current?.id||'L2'],'primary')+
    (due.length?'<p>'+fa(due.length)+' مرور آماده</p>'+due.slice(0,5).map(x=>l2Index(x.key,short(x.key.split(':')))).join(''):'')+
    '<p>آزمون مبحث ۱۰ سؤال دارد. برای قبولی ۸ پاسخ درست و حداقل نصف پاسخ‌های هر مهارتِ حاضر لازم است. در آزمون جامع برای هر چهار مهارت جداگانه ۴ از ۵ بگیر.</p>')+
    pendingPanel('L2')+l2Topics.map((t,i)=>'<details class="card" '+(t===current?'open':'')+'><summary>'+
      fa(i+1)+' · '+esc(t.title)+' · '+fa(txKeys(t).filter(k=>state.done[k]).length)+' از '+fa(t.units.length)+(passed(t.id)?' ✓':'')+'</summary>'+
      txKeys(t).map(k=>'<div class="line">'+unitRow(...k.split(':'))+l2Index(k,'تغییر موقعیت')+'</div>').join('')+checkControls(t)+'</details>').join('')+
    card('پایان فصل',checkControls(checkById.get('L2'))+latestFocus('L2'))
}

// Source IDs use the same restoreQuestion pathway as the earlier levels.
fieldReview.L2=[]
fieldBank.L2=l2Finals.split('\n').map(line=>{
  const [key,skill,ask,forms,why,audio]=line.split('|')
  fieldReview.L2.push(key)
  return {skill,ask,forms,why,audio}
})
const l2Cases=txRows(l2TopicItems), l2AudioCases=txRows(l2Listening)
function l2Case(ref,n){
  const row=l2Cases.get(ref.replace('.',':'))
  if(!row||![0,1,2,3].includes(n))return
  if(n>=2){
    const [audio,prompt,forms,why]=l2AudioCases.get(ref.replace('.',':')).slice((n-2)*4)
    const [a,...also]=forms.split('/')
    return {c:'assess:l2:'+ref+':'+n,k:'L',audio,a,also,why,contextual:true,
      ask:'<p>'+esc(prompt)+'</p>'}
  }
  const [prompt,forms,why]=row.slice(n*3)
  const [a,...also]=forms.replace(/^\*/,'').split('/')
  return {c:'assess:l2:'+ref+':'+n,k:n?'G':'R',a,also,why,txMarks:forms.startsWith('*'),
    ask:'<p>'+esc(prompt)+'</p>',contextual:true}
}
function pairedTopicForm(t,round){
  const probe=t.level==='L4'?l4Case:t.level==='L3'?l3Case:l2Case
  const seed=t.id+'/pair/'+Math.floor(round/2)
  const units=txKeys(t)
  // Draw from both syntax variants and several speaker/verb turns. The
  // companion form avoids each prompt already used by the first form.
  const pool=units.map(key=>{
    const [kind,id]=key.split(':')
    const size=['gram','syntax'].includes(kind)?2:kind==='verb'?6:4
    const list=Array.from({length:size},(_,i)=>sourceTask(kind,id,Math.floor(round/2)*size+i))
    return mix(list.filter(q=>q?.a),seed+key)
  })
  const previous=new Set()
  function draw(n){
    const chosen=(t.level==='L4'?[n,n+2,n+4]:[n,n+2]).map(i=>probe(t.id.replace(':','.'),i))
    const counts={}
    for(const q of chosen)counts[q.k]=(counts[q.k]||0)+1
    const used=new Set(chosen.map(q=>q.ask))
    const visited=new Set()
    const sounds=new Set(chosen.map(q=>q.audio).filter(Boolean))
    while(chosen.length<10){
      let best, cost=Infinity, index
      for(const i of mix(pool.map((_,i)=>i),seed+n+chosen.length)){
        for(const q of pool[i]){
          if(used.has(q.ask))continue
          const rank=(previous.has(q.ask)?100:0)+(q.audio&&sounds.has(q.audio)?25:0)+(visited.has(i)?12:0)+(counts[q.k]||0)
          if(rank<cost){best=q;cost=rank;index=i}
        }
      }
      if(!best)throw Error('Too few distinct tasks: '+t.id)
      chosen.push(best)
      visited.add(index)
      if(best.audio)sounds.add(best.audio)
      used.add(best.ask)
      counts[best.k]=(counts[best.k]||0)+1
    }
    for(const q of chosen)previous.add(q.ask)
    return mix(chosen,seed+'/'+n).map(q=>examStep(q,'سنجش مستقل · '+txSkill[q.k]))
  }
  const first=draw(0)
  return round%2?draw(1):first
}

function earlierDraft(t,draft){
  // A pre-L2 draft has neither a context item nor a Field item.
  if(draft.questions.some(q=>/^assess:(l2|l3|l4|field):/.test(q.c)))return
  const keys=new Set(txKeys(t))
  const restored=draft.questions.map(q=>{
    const [tag,kind,id]=q.c.split(':')
    if(tag!=='assess'||!keys.has(kind+':'+id))return
    const step=attempt(()=>restoreQuestion(q))
    if(step?.q.c===q.c&&step.q.a===q.a&&step.q.k===q.k)return step
  })
  if(restored.every(Boolean)&&new Set(restored.map(s=>s.q.c)).size===restored.length)return restored
}
