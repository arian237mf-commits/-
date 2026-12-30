'use strict'
// Lesson pages are available without gates and without recording a grade.
// Keep course steps in place: older backups use numeric positions.
const teacherPages=new Map()
for(const [kind,text] of [['gram',teacherText],['syntax',miniTeaching]]) {
  for(const row of text.split('\n')) {
    const [id,rule,form,translation,analysis,trap]=row.split('|')
    const key=kind+':'+id
    teacherPages.set(key,{kind,id,key,rule,form,translation,analysis,trap})
  }
}
const teacherTerms=[
 ['اسم، فعل، حرف','اسم چیزی را نام می‌برد، مثل بَيْت. فعل رویدادی را با زمان یا شخص نشان می‌دهد، مثل جَلَسَ «نشست». حرف رابطه یا کار دیگری می‌سازد، مثل فِي «در».'],
 ['مفرد، مثنی، جمع','یک نفر یا یک چیز مفرد است. برای دو، شکل مثنی و برای سه یا بیشتر، جمع داریم.'],
 ['مذکر و مؤنث','دو دستهٔ دستوری که روی شکل اشاره، ضمیر و توصیف اثر دارند. هذا برای یک مذکر و هذه برای یک مؤنث است.'],
 ['صفت و خبر','صفت مشخص می‌کند کدام چیز یا چه نوع چیزی. خبر دربارهٔ موضوع جمله پیامی می‌دهد. «این درِ کوچک» را با «این در کوچک است» مقایسه کن.'],
 ['مبتدا و خبر','در «الْمَاءُ بَارِدٌ» الماءُ موضوعِ سخن یا مبتداست. باردٌ خبری است که آن را کامل می‌کند.'],
 ['فاعل و مفعول','در «فَتَحَ سَعِيدٌ الْبَابَ» سعید فاعل است. «در» چیزی است که باز شده و مفعول فعلِ باز کردن است.'],
 ['ضمیر و مرجع','اسم را تکرار نکن و به جای آن بگو هو، هي یا یک ضمیر چسبیده. شخص یا چیزی که با ضمیر به آن اشاره می‌کنی مرجع است.'],
 ['معرفه و نکره','اگر مخاطب بتواند مرجع معیّنی را شناسایی کند با معرفه سروکار داریم. «یک خانه» در معرفی نخست، نمونهٔ نکره است.'],
 ['مضاف و مضاف‌الیه','در بَابُ الْبَيْتِ، باب نام چیزی است که به اسم بعد وابسته شده و مضاف نام دارد. البيتِ مضاف‌الیه و مجرور است.'],
 ['حرکت و تنوین','ـَ فتحه، ـِ کسره، ـُ ضمه و ـْ سکون است. دو حرکتِ پایان مانند ـٌ در وصل صدای نونِ تنوین می‌دهند. ـّ تشدید یعنی حرف را دو برابر بخوان.'],
 ['رفع، نصب، جر، جزم','نام حالت‌های دستوری‌اند. فاعل رفع، مفعول مستقیم نصب و اسمِ پس از حرف جر، جر می‌گیرد. جزم در مضارع مانند لَمْ يَكْتُبْ دیده می‌شود. در همهٔ کلمات علامت یکسان نیست.'],
 ['عامل، اعراب و بنا','عامل مثل مِن باعث می‌شود اسم بعد در حالت جر باشد. اعراب یعنی تغییر پایان واژه بر اثر عامل. مبنی شکل ثابتی دارد ولی می‌تواند جایگاهی با نقش دستوری بگیرد.'],
 ['ریشه، وزن و باب','در كَاتِب حروف ک ت ب ریشه و فَاعِل الگوی واژه است. ف، ع و ل جای سه حرف اصلی‌اند. باب، خانوادهٔ صرفی فعل را مشخص می‌کند.'],
 ['مصدر و مشتق','کِتَابَة نام خودِ نوشتن است، یعنی مصدر. كَاتِب نام نویسنده است، یعنی اسمی مشتق که شخص مرتبط با عمل را می‌رساند.'],
 ['وصل و وقف','وصل یعنی ادامه دادن به واژهٔ بعد بدون مکث، وقف یعنی ایستادن. حرکات پایان در وصل و وقف می‌توانند متفاوت شنیده شوند.']
]
function termsBox() {
  return '<details class="t-terms"><summary>اصطلاحی را نمی‌دانم</summary>'+
    teacherTerms.map(([name,body])=>'<details><summary>'+esc(name)+'</summary>'+esc(body)+'</details>').join('')+'</details>'
}
const teacherExample=(a,m)=>'<div class="t-example">'+ar(a,'focus-word')+'<div>'+esc(m)+'</div></div>'
function genderCard(i) {
  const [name,meaning,real,word,example,translation,why]=genderCases[i]
  return '<div class="t-entry"><b>'+ar(name)+' • '+esc(meaning)+'</b><dl><dt>از نظر معنا</dt><dd>'+esc(real)+
    '</dd><dt>از نظر نشانه</dt><dd>'+esc(word)+'</dd></dl>'+teacherExample(example,translation)+'<p>'+esc(why)+'</p></div>'
}
function genderBoard(printing) {
  const chapters=genderChapters.map(([title,intro,form,meaning,walk])=>
    '<section class="t-chapter"><h3>'+esc(title)+'</h3><p>'+esc(intro)+'</p>'+teacherExample(form,meaning)+'<p>'+esc(walk)+'</p></section>')
  const board='<section class="t-gender"><h3>یک واژه را از دو دید بررسی کن</h3>'+(printing?
    genderCases.map((x,i)=>genderCard(i)).join(''):
    '<p>روی هر اسم بزن تا دلیلِ جنس و شکل همراهانش را ببینی.</p><div class="row">'+
    genderCases.map((x,i)=>btn(ar(x[0]),'genderSelect',[i],i?'chip':'chip on')).join('')+
    '</div><div class="t-show" aria-live="polite">'+genderCard(0)+'</div>')+'</section>'
  chapters.splice(5,0,board)
  return chapters.join('')+'<h3>با خیال راحت امتحان کن</h3><p>این مثال‌ها نمره ندارند. بعد از هر انتخاب دلیلش را بخوان.</p>'+
    genderChecks.map(([q,options,correct,why,model],i)=>'<section class="t-check"><b>'+fa(i+1)+' • '+esc(q)+'</b>'+
      (printing?'<p>'+esc(options[correct])+' · '+esc(why)+'</p>'+ar(model):
        '<div class="row">'+options.map((o,j)=>btn(esc(o),'genderTry',[i,j],'chip')).join('')+
        '</div><div class="t-show" aria-live="polite"></div><details><summary>اول روش حل را ببین</summary>'+esc(why)+' '+ar(model)+'</details>')+'</section>').join('')
}
actions.genderSelect=(i,b)=>{
  const box=b.closest('.t-gender')
  $$('[data-do=genderSelect]',box).forEach(n=>{n.classList.toggle('on',n===b); n.setAttribute('aria-pressed',String(n===b))})
  $('.t-show',box).innerHTML=genderCard(i)
}
actions.genderTry=(i,j,b)=>{
  const [,options,key,why,model]=genderChecks[i]
  const box=b.closest('.t-check')
  $$('.chip',box).forEach(n=>n.classList.toggle('on',n===b))
  $('.t-show',box).innerHTML='<div class="note '+(j===key?'good':'bad')+'"><b>'+
    (j===key?'درست است.':'دوباره بررسی کن. پاسخ مناسب «'+esc(options[key])+'» است.')+
    '</b> '+esc(why)+'<div>'+ar(model)+'</div></div>'
}
function lessonText(key,mode='study') {
  const t=teacherPages.get(key)
  if(!t) return ''
  const {kind,id,rule,form,translation,analysis,trap}=t
  const g=topicData(kind,id),print=mode==='print', short=mode==='short'
  return '<section class="t-lesson" data-teach="'+key+'">'+
    '<div class="t-label">'+(short?'روش حل':'درسنامه')+' • '+esc(g.title)+'</div>'+
    '<p>'+esc(rule)+'</p>'+teacherExample(form,translation)+
    '<h3>چطور به این معنی رسیدیم؟</h3><p>'+esc(analysis)+'</p>'+
    '<div class="t-trap"><b>کجا ممکن است اشتباه کنم؟</b> '+esc(trap)+'</div>'+
    (key==='gram:3'&&!short?genderBoard(print):'')+
    (print||short?'':termsBox())+'</section>'
}
function introduce(steps,key) {
  const item=teacherPages.get(key)
  if(!item||!steps[0]?.html) return steps
  const g=topicData(item.kind,item.id)
  const base=item.kind==='gram'?g.text:g.note
  const more=key==='syntax:gender'?'<details><summary>انواع مؤنث از ابتدا، همراه با ۱۱ نمونه</summary>'+genderBoard(false)+'</details>':''
  steps[0].html=lessonText(key)+more+'<h3>جمع‌بندی قاعده</h3><p>'+esc(base)+'</p>'+steps[0].html
  return steps
}
const readLesson=(key,title='درسنامه')=>btn(esc(title),'go',['gram','read.'+key.replace(':','.')],'chip')
function teacherIndex() {
  return btn('بازگشت به دستور','go',['gram'],'quiet')+'<h1>درسنامه‌های دستور</h1><p>مطالعه آزاد است. باز کردن یک درس یا خواندن پاسخ‌های آن پیشرفتت را عوض نمی‌کند.</p>'+
    '<label>موضوع را پیدا کن<input id="teacher-search" type="search" placeholder="مثلاً مؤنث، موصول، جزم یا ضمیر"></label>'+
    '<p aria-live="polite" id="teacher-count">'+fa(teacherPages.size)+' درسنامه</p>'+termsBox()+
    C.gram.map(g=>'<section class="card t-group">'+[teacherPages.get('gram:'+g.id),
      ...C.syntax.filter(x=>x.parent===g.id).map(x=>teacherPages.get('syntax:'+x.id))].map(t=>{
        const item=topicData(t.kind,t.id)
        return '<div class="t-row" data-lesson="'+t.key+'"><small>'+item.level+(t.kind==='gram'?' • پایهٔ مبحث':' • ریزدرس')+'</small>'+
          readLesson(t.key,item.title)+'</div>'
      }).join('')+'</section>').join('')
}
document.addEventListener('input',e=>{
  if(e.target.id!=='teacher-search') return
  const clean=s=>norm(s).replace(/[ؤ]/g,'و').replace(/ئ/g,'ي')
  const search=clean(e.target.value)
  let n=0
  for(const group of $$('.t-group')) {
    let count=0
    for(const node of $$('.t-row',group)){
      const t=teacherPages.get(node.dataset.lesson)
      node.hidden=!clean([node.textContent,t.rule,t.form,t.translation,t.analysis,t.trap,t.id==='3'?'انواع مونث تانیث حقیقی مجازی لفظی معنوی':''].join(' ')).includes(search)
      if(!node.hidden)count++
    }
    group.hidden=!count
    n+=count
  }
  $('#teacher-count').textContent=n?fa(n)+' درسنامه':'موضوع دیگری را امتحان کن.'
})
function teacherView(arg) {
  const key=arg.slice(5).replace('.',':'), t=teacherPages.get(key)
  if(!t) return teacherIndex()
  const {kind,id}=t,g=topicData(kind,id)
  const i=grammarUnits.findIndex(([k,x])=>k===kind&&x===id)
  const neighbour=(u,label)=>u?readLesson(u.join(':'),label+' · '+topicData(...u).title):''
  const extra=kind==='gram'?
    scenarioModel(g)+g.ex.map(([a,m,r])=>teacherExample(a,m)+verseLink(r)).join('')+workshopWitness(id)+
    g.tab.map(gramTable).join('')+topicExtras(g)+'<div class="row">'+
      C.syntax.filter(x=>x.parent===id).map(x=>readLesson('syntax:'+x.id,x.title)).join('')+'</div>':
    g.models.map(modelCard).join('')+parsingContrast(id)+linkedLessons(key)
  return '<div class="row">'+btn('فهرست درسنامه‌ها','go',['gram','read'],'quiet')+btn('دستور زبان','go',['gram'],'quiet')+'</div>'+
    '<h1>'+esc(g.title)+'</h1>'+(kind==='syntax'?readLesson('gram:'+g.parent,'پیش‌نیاز · '+topicData('gram',g.parent).title):'')+
    lessonText(key)+(key==='syntax:gender'?'<details><summary>انواع مؤنث با مقایسهٔ ۱۱ نمونه</summary>'+genderBoard(false)+'</details>':'')+'<h2>قاعده در نمونه‌های دیگر</h2><p>'+esc(g.text||g.note)+'</p>'+extra+
    '<div class="row">'+btn('رفتن به تمرین درس','open',[kind,id],'primary')+
    btn('جزوه و پاسخ‌های تشریحی','go',['gram','g'+topicParent(kind,id)],'quiet')+'</div>'+
    '<div class="row">'+neighbour(grammarUnits[i-1],'قبلی')+neighbour(grammarUnits[i+1],'بعدی')+'</div>'
}
function teachingKey(q) {
  if(!q||q.exam||run?.draft) return ''
  const [prefix,type,raw]=q.c.split(':'),id=raw?.split('.')[0]
  if(prefix==='g') return 'gram:'+type
  if(prefix==='syntax') return 'syntax:'+type
  if(prefix!=='compose') return ''
  if(type==='gram'||type==='syntax') return type+':'+id
  if(type==='past') return 'gram:9'
  if(type==='target') return 'gram:24'
  if(type==='clinic') return ({predicate:'syntax:news',roles:'syntax:cases',annex:'syntax:chain',mood:'syntax:condition',iraq:'syntax:iraqneg',abrogators:'gram:21',voice:'gram:29',relative:'syntax:relative',emphasis:'syntax:front',clause:'syntax:nested',ambiguity:'syntax:attach',root:'syntax:assimilate'})[id]
  if(type==='marks')return ['syntax:cases','gram:34','gram:26'][+id]
  if(type==='bridge')return ['gram:5','gram:9','gram:12','gram:7','gram:13','gram:29','gram:21'][+id]
  return ''
}
function lessonSupport(q) {
  const key=teachingKey(q)
  if(!teacherPages.has(key)) return ''
  const intro=run.kind==='focus'&&run.i===0&&run.id.startsWith('c.')
  return (intro?lessonText(key,'short'):'')+
    '<div class="t-help">'+btn('توضیح درس و مثال حل‌شده','teachHere',[],'chip')+
    btn('پاسخ تشریحی','teachAnswer',[],'quiet')+'<div class="t-context"></div></div>'
}
function usedHelp() {
  run.helped=true
  if(run.course){(state.attempts[run.key].hints ||= {})[run.i]=true; save()}
}
actions.teachHere=b=>{
  const q=current(),key=teachingKey(q)
  if(!teacherPages.has(key)||run.state!=='open')return
  const panel=$('.t-context')
  if(panel.childElementCount){panel.innerHTML='';b.textContent='توضیح درس و مثال حل‌شده';return}
  usedHelp()
  panel.innerHTML=lessonText(key)+(key==='syntax:gender'||key==='syntax:distance'?
    '<details><summary>انواع مؤنث و روش تشخیص</summary>'+genderBoard(false)+'</details>':'')
  b.textContent='بستن توضیح'
}
actions.teachAnswer=()=>{
  const q=current(),key=teachingKey(q)
  if(!teacherPages.has(key)||run.state!=='open')return
  usedHelp()
  $('#fb').innerHTML='<div class="note"><b>پاسخ با راهنما</b><div class="answer">'+modelAnswers(q)+'</div>'+
    esc(q.why||'')+lessonText(key,'short')+'<p>با استفاده از این توضیح دوباره پاسخ بده. این نوبت با کمک ثبت می‌شود.</p></div>'
  $('#fb').scrollIntoView({block:'nearest'})
}
function explainAttempt(q,missed=false) {
  const key=teachingKey(q), t=teacherPages.get(key)
  if(!t) return ''
  const detail=({
    'g:3:0':['عَيْنٌ بُنِّيَّةٌ','چشمی قهوه‌ای','عین از مؤنث‌های بدون تاء است. برای خبر دادن دربارهٔ آن از صورت مؤنثِ ویژگی استفاده کن.','برای معنی «چشم زیباست» یک خبر لازم است. به جای مشخص کردن چشم با صفتِ دارای ال، خبری مؤنث بیاور.'],
    'g:3:1':['أَرْضٌ وَاسِعَةٌ • بَيْتٌ وَاسِعٌ','زمینی پهناور • خانه‌ای وسیع','از صفتِ همراه اسم جنس آن را پیدا کن. واژهٔ زمین در این کاربرد مؤنث است و خانه با بَيْت مذکر.','به یاد بیاور کدام اسم را با «واسعة» آموختی. در هر سه گزینه تاء گرد غایب است.'],
    'g:3:2':['مُهَنْدِسٌ ← مُهَنْدِسَةٌ','مهندس مرد و زن','در نام‌های شغلی از این نوع، کلمهٔ پایه را نگه دار و به انتها تاء گرد بیفزا.','از ة استفاده کن. ه و ت از نظر املا دو حرف دیگرند.'],
    'compose:syntax:gender':['هٰذِهِ رِجْلٌ.','این یک پاست.','در این نمونه رجل به معنی پا مؤنث است. برای اشارهٔ نزدیک به دست هم همین ساخت را می‌خواهی.','ضمیر «او» را به جای اشارهٔ «این» نگذار. تنوین رفع را روی آخرین حرف اسم بنویس.'],
    'compose:gram:3':['هٰذِهِ حَدِيقَةٌ كَبِيرَةٌ.','این باغی بزرگ است.','اسم مفرد مؤنث است، بنابراین هم اشاره و هم ویژگی با آن هماهنگ شده‌اند.','هر سه جزء را چک کن. اشارهٔ نزدیک، نام چیزی که می‌بینی و صفتِ مؤنث.']
  })[q.c]
  if(detail)return '<div class="t-feedback"><b>'+(missed?'سرنخِ همین سؤال':'دلیل انتخاب')+
    '</b><p>'+esc(detail[missed?3:2])+'</p>'+teacherExample(detail[0],detail[1])+'</div>'
  return '<div class="t-feedback"><b>'+(missed?'برای تلاش بعدی':'دلیل را با یک نمونهٔ دیگر بسنج')+'</b>'+
    '<p>'+esc(missed?t.trap:t.analysis)+'</p>'+teacherExample(t.form,t.translation)+
    (missed?'<p>'+esc(t.analysis)+'</p>':'')+'</div>'
}
// The learner can retry before leaving a skipped exercise; no false success is recorded.
actions.previewSkip=()=>{
  const q=current()
  if(!teacherPages.has(teachingKey(q)))return
  actions.teachAnswer()
  $('#fb').insertAdjacentHTML('beforeend',btn('بدون ثبت موفقیت ادامه بده','skipQ',['skipped'],'quiet'))
}
