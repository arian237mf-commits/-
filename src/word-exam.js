'use strict'
// Stable keys, never saved HTML. Cloze and audio questions have independent IDs.
const wordSkills={R:'معنی در جمله',G:'ساخت واژه',L:'فهم گفتار',W:'از بغدادی به فصیح'}
const wordPool=Object.fromEntries(Object.keys(wordSkills).map(k=>[k,
  [...('RG'.includes(k)?usages:spokenWords).keys()].map(key=>'lex:'+k+':'+key)]))
function wordQuestion(c){
  const [tag,k,key]=c.split(':')
  if(tag!=='lex'||!wordPool[k]?.includes(c))return
  const usage=usages.get(key),dialect=spokenWords.get(key)
  const [prompt,forms,why]=k==='G'?wordForms.get(key):k==='R'?[usage[7],usage[8],usage[6]]:
    dialect.slice(k==='L'?1:4)
  const [a,...also]=forms.replace(/^\*/,'').split('/')
  return {c,k,a,also,why,ask:'<p>'+esc(prompt)+'</p>',txMarks:forms.startsWith('*'),contextual:true,
    audio:k==='L'?key:undefined,wordTopic:usage?key:dialect[0]}
}
function wordRepair(q){
  return 'RG'.includes(q.k)?familyLink(q.wordTopic,'مقایسهٔ دوباره'):wordLink(q.wordTopic,'کاربرد در گفتار')
}
function wordDraw(){
  const past=state.wordTests||[],seed='word/'+past.length
  const count=new Map(),weak=new Set(),chosen=[],used=new Set()
  for(const test of past){
    for(const [c,ok] of test.items){
      count.set(c,(count.get(c)||0)+1)
      const topic=wordQuestion(c)?.wordTopic
      if(ok)weak.delete(topic)
      else weak.add(topic)
    }
  }
  // Each skill exhausts its own bank before repeating. Prefer a new application
  // of a missed word, while avoiding clues shared by questions on one form.
  for(const [k,ids] of Object.entries(wordPool)){
    const pool=mix(ids,seed+k).map(wordQuestion)
    for(let i=0;i<3;i++){
      const cost=q=>(count.get(q.c)||0)*100+(used.has(q.wordTopic)?20:0)+
        (past.at(-1)?.items.some(([c])=>c===q.c)?8:0)+
        (k==='G'&&trialRecord('word-form',q.wordTopic)?.t>Date.now()-DAY?5:0)-
        (weak.has(q.wordTopic)?2:0)
      pool.sort((a,b)=>cost(a)-cost(b))
      const q=pool.shift()
      chosen.push(q)
      used.add(q.wordTopic)
    }
  }
  return mix(chosen,seed)
}
function wordTotals(items){
  const by=Object.fromEntries(Object.keys(wordSkills).map(k=>[k,[0,0]]))
  for(const [c,ok] of items){
    const pair=by[wordQuestion(c).k]
    pair[1]++
    if(ok)pair[0]++
  }
  const right=items.filter(x=>x[1]).length
  return {right,by,ok:right>=10&&Object.values(by).every(([n])=>n>=2)}
}
function wordReport(items){
  const {right,by,ok}=wordTotals(items)
  const weak=Object.keys(by).sort((a,b)=>by[a][0]-by[b][0]).filter(k=>by[k][0]<3)
  return '<h2>'+fa(right)+' از ۱۲ · '+(ok?'به حد هدف رسیدی':'نیاز به تمرین')+'</h2>'+
    '<div class="word-grid">'+Object.entries(by).map(([k,[n]])=>'<div class="word-score">'+wordSkills[k]+' <b>'+fa(n)+' از ۳</b></div>').join('')+'</div>'+
    (weak.length?'<p>پیشنهاد تمرین بعدی · '+wordSkills[weak[0]]+'</p>':'<p>در هر چهار بخش پاسخ کامل دادی.</p>')
}
function wordResult(){
  const items=run.exam.map(x=>[x.q.c,x.ok])
  if(!run.scored){
    const test={id:uid(),t:Date.now(),items}
    ;(state.wordTests??=[]).push(test)
    delete state.quizzes.words
    run.scored=true
    save()
  }
  return wordReport(items)+answers()+btn('تمرین و کارنامهٔ واژه','go',['lexicon','@quiz'],'primary')
}
UNIT.words={
  ids:()=>[],info:()=>({title:'آزمون واژه'}),
  steps(){
    const saved=state.quizzes.words
    const questions=saved?saved.questions.map(x=>wordQuestion(x.c)):wordDraw()
    return [{title:'چهار کاربرد واژه',html:'<p>۱۲ سؤال از واژه‌شناسی و گفتار بغدادی، از جمله ۳ پیام صوتی. هر پاسخ یک بار ثبت می‌شود. اگر خارج شوی از همان‌جا ادامه می‌دهی. هدف ۱۰ پاسخ درست و دست‌کم ۲ از ۳ در هر بخش است.</p><p>حرکت فقط وقتی خواسته شده لازم است. پرسش‌ها پاسخ‌های کوتاه مشخص دارند. نتیجه در پایان می‌آید و در قبولی فصل دخالت ندارد.</p>'},
      ...questions.map(q=>examStep(q,wordSkills[q.k])),{title:'نتیجهٔ واژه‌ها',html:wordResult}]
  }
}
// Only the first attempt after the interval counts. A hint, skip, correction
// or miss starts a new wait, even when the learner closes the running exercise.
function wordDue(now=Date.now()){
  const pending=new Map(),blocked=pendingExamItems()
  const events=(state.wordTests||[]).flatMap(test=>test.items.map(([c,ok])=>({c,t:test.t,s:ok?'solo':'wrong'})))
  events.push(...state.log.filter(e=>e.wordRecall))
  for(const {c,t,s} of events.sort((a,b)=>a.t-b.t)){
    if(s==='solo'&&(!pending.has(c)||t>=pending.get(c)+DAY))pending.delete(c)
    else pending.set(c,t)
  }
  return [...pending].filter(([c,t])=>now>=t+DAY&&!blocked.has(c)).sort((a,b)=>a[1]-b[1])
}
function quizPage(){
  const history=state.wordTests||[],last=history.at(-1),draft=state.quizzes.words
  const ready=wordDue()
  return '<h1>آزمون واژه</h1>'+wordTabs('@quiz')+
    card('۱۲ سؤال بدون گزینه','<p>در هر بخش سه سؤال داری. معنی را از جمله پیدا کن، ساخت واژه را تشخیص بده، پیام عراقی را بشنو و عبارتی را به فصیح برگردان.</p>'+
      '<p>هدف ۱۰ از ۱۲ و دست‌کم دو پاسخ درست در هر بخش است. این آزمون اختیاری از چند سطح است و قفل فصل را باز نمی‌کند.</p>'+
      btn(draft?'ادامه · '+fa(draft.responses.length)+' پاسخ ثبت‌شده':'شروع آزمون','open',['words','now'],'primary'))+
    (last?card('آخرین نوبت',wordReport(last.items)+
      '<p>پس از ۲۴ ساعت می‌توانی واژه‌های دشوار را از حافظه بازیابی کنی. تمرین مجدد نمرهٔ قبلی را تغییر نمی‌دهد.</p>'+
      (ready.length?btn('بازیابی · '+fa(Math.min(12,ready.length))+' سؤال آماده','open',['wordRecall','due'],'primary'):'')+
      (draft?'':last.items.filter(x=>!x[1]).map(([c])=>{const q=wordQuestion(c);return '<div class="line">'+q.ask+modelAnswers(q)+'<p>'+esc(q.why)+'</p>'+wordRepair(q)+'</div>'}).join(''))):'')+
    (history.length>1?'<details class="card"><summary>نوبت‌های قبلی</summary>'+history.slice(0,-1).reverse().map(x=>'<div class="line">'+new Date(x.t).toLocaleDateString('fa-IR')+wordReport(x.items)+'</div>').join('')+'</details>':'')
}
UNIT.wordRecall={
  ids:()=>[],info:()=>({title:'بازیابی واژه‌ها'}),
  steps(){
    const qs=wordDue()
    return [{title:'از حافظه',html:'<p>پاسخ اولِ بدون کمک را جدا ثبت می‌کنیم. اصلاح پاسخ، تمرین است.</p>'},
      ...qs.slice(0,12).map(([c])=>({title:'بازیابی واژه',q:{...wordQuestion(c),extra:{wordRecall:true,noCard:true}}}))]
  }
}
function validWordSet(rows){
  if(!Array.isArray(rows)||rows.length!==12||rows.some(x=>!Array.isArray(x)||x.length!==2||typeof x[0]!=='string'||typeof x[1]!=='boolean'||!wordQuestion(x[0])))return false
  return new Set(rows.map(x=>x[0])).size===12&&Object.values(wordTotals(rows).by).every(pair=>pair[1]===3)
}
