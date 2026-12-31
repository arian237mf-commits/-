'use strict'
// Discovery is deliberately ungraded. Preserve the runner's original lesson and
// question indexes for old drafts, the review queue and imported progress.
const encounters=txRows([discoverRows,discoverOne,discoverTwo].join('\n'))
const bridgePrompts=txRows(soundBridges)
function discoveryClips(key){
 const tokens=(encounters.get(key)?.[5]||'').split(',').filter(Boolean)
 return tokens.map(token=>{
   if(C.syllables[token])return {id:C.syllables[token].id,text:token,type:'هجا'}
   const sample=HUMAN(token)
   if(sample?.length)return {id:sample[0].id,text:token,type:'واژه',by:sample[0].by}
   return {id:token,type:token.startsWith('o_')?'عراقی':token.startsWith('d')?'گفت‌وگو':'تلاوت'}
 })
}
const chapterKeys=l=>l==='L0'?zeroKeys:oneKeys
function variety(k){
 if(k.startsWith('sura:')||k==='read:13')return 'قرآن'
 if(k.startsWith('read:'))return 'روخوانی'
 if(/^(listen|duet):/.test(k))return 'شنیدن عراقی'
 if(/^(speak|exchange):/.test(k)||['gram:36','gram:37','syntax:iraqneg','syntax:iraqtime'].includes(k))return 'گفتار عراقی'
 if(k.startsWith('sense:'))return 'واژه در بافت'
 return 'فصیح'
}
function discoveryAudio(key,reveal){
 const clips=discoveryClips(key)
 if(!clips.length&&key.startsWith('sura:'))return '<details><summary>تلاوت آیهٔ نخست · نیاز به اینترنت</summary>'+reciter(+key.slice(5),1)+'</details>'
 if(!clips.length)return ''
 const pair=clips.every(x=>x.type==='هجا'||x.type==='واژه')
 const helper=bridgePrompts.get(key)?.[0]
 const ordered=pair&&!helper?mix(clips,'sound/'+key):clips
 const controls='<div class="discover-audio">'+ordered.map(({id,text,type,by},i)=>
    '<div>'+say(id,(pair?type+' ': 'ضبط ')+fa(i+1))+
    (reveal&&text?ar(text)+(by?'<small> '+esc(by)+'</small>':''):'')+'</div>').join('')+'</div>'+
    (pair?'<small>این‌ها نمونهٔ جداگانهٔ '+clips[0].type+' هستند. '+(!helper&&clips.length>1?'ترتیب صداها و کارت‌ها مستقل است.':'')+'</small>':'')
 return helper?'<details><summary>گوش بده و امتحان کن · نمونهٔ مرتبط</summary><p>'+esc(helper)+'</p>'+controls+'</details>':controls
}
const terms=[
 ['هجا','یک تکهٔ شنیداری با یک واکه، مثل «بَا» در «بَابَا».'],
 ['واکه','صدایی که با باز بودن راه هوا می‌سازی، مثل فتحه و کسره.'],
 ['صامت','صدایی مثل ب یا م که با بستن یا تنگ کردن راه هوا ساخته می‌شود.'],
 ['وقف','در پایان واژه بایست. در وصل، آن را بی‌مکث به واژهٔ بعد برسان.'],
 ['ادغام','دو صدا را به صورت یک حرف کشیده‌تر و مشدد ادا می‌کنی.'],
 ['مشدد','روی آن ّ دیده می‌شود. یک بار راه صدا را نگه دار و بار دوم رها کن.'],
 ['ضمیر','واژه یا بخشی از واژه که به کسی یا چیزی اشاره می‌کند. در «كتابي» ی یعنی من.'],
 ['مبتدا','چیزی که درباره‌اش خبر می‌دهی. در «الباب مفتوح» موضوعِ حرف در است.'],
 ['خبر','چیزی که دربارهٔ موضوع می‌گویی. در «الباب مفتوح» باز بودن خبر است.'],
 ['مرجع','شخص یا چیزی که ضمیر به آن برمی‌گردد.'],
 ['معرفه','شنونده می‌داند کدام را می‌گویی، مثل «الكتاب».'],
 ['نکره','فرد یا چیز مشخصی برای شنونده تعیین نشده، مثل «كتابٌ» یعنی کتابی.'],
 ['فاعل','کسی یا چیزی که کار یا رخداد به او نسبت داده شده است.'],
 ['مفعول','در «در را باز کردم»، در چیزی است که باز شده. در عربی اینجا منصوب می‌شود.'],
 ['مضاف','در «بابُ البيتِ» باب مضاف است و البيت مضاف‌الیه. کل ترکیب یعنی درِ خانه.'],
 ['مثنی','صورت مخصوص دو نفر یا دو چیز. مثل «قلمان» یعنی دو قلم.'],
 ['ماضی','صورت فعل برای رخداد گذشته یا کامل‌شده، مثل «كَتَبَ» یعنی نوشت.'],
 ['مضارع','صورتی مثل «يكتب» که بسته به بافت برای زمان حال، عادت یا آینده می‌آید.'],
 ['عامل','چیزی که بر حالت واژه اثر می‌گذارد، مثل «في» در «في البيتِ».'],
 ['رفع','نام یک حالت دستوری. ضمه در «طالبٌ» یکی از نشانه‌های آن است.'],
 ['نصب','نام یک حالت دستوری. نمونه‌اش فتحه در «رأيتُ طالبًا» است.'],
 ['جر','حالتی برای اسم، مثلاً بعد از «في». نشانهٔ آن در «البيتِ» کسره است.'],
 ['جزم','حالتی برای مضارع، مثلاً پس از «لم». در «لم يكتبْ» آخر فعل ساکن است.'],
 ['غنه','صدای خیشومیِ نون یا میم که از راه بینی هم شنیده می‌شود.'],
 ['اخفا','در این تمرین نون ساکن را پیش از حرف بعد با غنه و بدون بست کامل نون می‌خوانی.'],
 ['قلقله','رها کردن صدای یکی از حروف ق ط ب ج د در حالت سکون، بدون افزودن حرکت کامل.']
]
function lessonTerms(key){
 const x=foundation.get(key),text=[...encounters.get(key),x.rule,x.walk,x.trap].join(' ')
 const list=terms.filter(([name])=>name==='جر'?/(?:^|[^آ-ی])جر(?:$|[^آ-ی])/.test(text):text.includes(name))
 return !list.length?'':'<details class="discover-def"><summary>این واژه‌ها یعنی چه؟</summary>'+list.map(([n,d])=>'<p><b>'+n+'</b> · '+d+'</p>').join('')+'</details>'
}
function discoverPanel(key,choice){
 const [scene,a,b,why,tryIt]=encounters.get(key), t=topicOf.get(key), keys=chapterKeys(t.level)
 const asked=choice!==undefined
 const choices=mix([a,b],key+':'+(state.done[key]?.length||0))
 return '<section class="discover"><div class="discover-tag"><span>'+variety(key)+'</span><small>'+t.level+' · درس '+fa(keys.indexOf(key)+1)+' از '+fa(keys.length)+'</small></div>'+
 '<h2 tabindex="-1">'+esc(scene)+'</h2>'+discoveryAudio(key,asked)+
 (asked?'<div class="discover-answer" role="status" tabindex="-1"><small>'+(choice===null?'نشانه را پیدا کن':choice===a?'درست پیش‌بینی کردی':'بیا دو جواب را مقایسه کنیم')+'</small><p><b>'+esc(a)+'</b></p><p>'+esc(why)+'</p></div><div class="discover-next"><b>یک تغییر کوچک</b><p>'+esc(tryIt)+'</p></div>'+lessonTerms(key)+
  '<div class="row">'+btn('یک بار دیگر','revisitScene',[],'quiet')+btn('توضیح و نمونه','showMethod',[],'chip')+'</div>':
  '<div class="discover-choices">'+choices.map(v=>btn(esc(v),'revealScene',[v],/[َُِّْ]/.test(v)?'ar':'')).join('')+'</div>'+
  '<div class="row"><small>حدست نمره ندارد.</small>'+btn('هنوز نمی‌دانم، نشانم بده','revealScene',[null],'quiet')+'</div>')+
 '</section>'
}
function discoveryStart(bar,s){
 const k=run.key, opened=run.guess!==undefined, x=foundation.get(k)
 const original=typeof s.html==='function'?s.html():s.html
 const intro=k==='read:1'?'<div class="discover-welcome"><b>به لسان خوش آمدی</b><p>خط را از فارسی می‌شناسی. امروز با یک تفاوت کوچک در صدا و یک سلام عراقی شروع می‌کنی.</p></div>':''
 const lesson='<div class="discover-lesson">'+nearbyAudio(k)+
 '<h2>'+esc(x.goal)+'</h2><p>'+esc(x.rule)+'</p>'+teacherExample(x.form,x.meaning)+
 (x.walk===x.rule||x.walk.startsWith(encounters.get(k)[3])?'':'<p>'+esc(x.walk)+'</p>')+'<div class="note">'+esc(x.trap)+'</div></div>'
 return bar+'<section class="step discover-step">'+intro+discoverPanel(k,run.guess)+
 (opened?lesson:'')+
 '<details class="discover-full"><summary>'+(opened?'بیشتر کاوش کن · توضیح کامل، نمونه و ابزار درس':'ترجیح می‌دهم اول درس را ببینم')+'</summary>'+
 original+'</details><div class="foot">'+btn(opened?'تمرین را شروع کن':'ادامه بدون حدس','step',[1],opened?'primary':'quiet')+'</div></section>'
}
actions.showMethod=()=>$('.discover-lesson')?.scrollIntoView({block:'start'})
actions.revealScene=choice=>{
 if(view!=='run'||!run||run.i||!encounters.has(run.key))return
 run.guess=choice;draw();$('.discover-answer')?.focus()
}
actions.revisitScene=()=>{if(view!=='run'||!run)return;delete run.guess;draw();$('.discover h2')?.focus()}

// These are study prerequisites. Formal chapter approval remains a separate,
// stricter decision (all delayed tests and all human ratings in txPass).
function studyCleared(t){
 if(!['L0','L1'].includes(t.level))return passed(t.id)
 return txReady(t)&&(t.final?levelTopics(t.level).every(x=>txReady(x)&&crossDone(x.id)):crossDone(t.id))
}
function waitingReviews(l){
 const now=Date.now()
 return [...levelTopics(l),checkById.get(l)].flatMap(t=>[1,7].map(day=>({t,day,id:txLater(t,day),due:txDue(t,day)})))
   .filter(x=>!recalled(x.id)&&x.due<=now).sort((a,b)=>a.due-b.due)
}
function nextFor(l){
 const pending=levelTopics(l).find(t=>!studyCleared(t))||checkById.get(l)
 const first=txKeys(pending).find(k=>!state.proofs[k]?.ok)
 const active=txKeys(pending).find(k=>state.attempts[k])
 const target=active||first
 const quiz=state.quizzes['checkpoint:'+pending.id]
 if(quiz)return ['ادامهٔ آزمون','open',['checkpoint',pending.id],pending.title]
 if(target&&(!pending.final||active)){
   const [kind,id]=target.split(':')
   if(!active&&did(target))return ['پاسخ مستقل','go',['transfer',target],foundation.get(target).goal]
   return [active?'ادامهٔ درس':'شروع درس','open',[kind,id],foundation.get(target).goal]
 }
 if(!pending.final&&!crossDone(pending.id))return ['موقعیت تازه','go',['cross',pending.id],crossCases.get(pending.id)[0][0]]
 if(!txWritten(pending))return ['آزمون '+(pending.final?'فصل':'مبحث'),'open',['checkpoint',pending.id],pending.title]
 if(l==='L0')return ['ورود به فصل یک','go',['l1'],'تمرین‌های کتبی فصل صفر تمام شد']
 return ['نقشهٔ ادامهٔ مسیر','go',['path',C.route.find(t=>t.level==='L2').id],'تمرین‌های کتبی فصل یک تمام شد']
}
function routePanel(l,compact=false){
 const pending=state.set.gates&&nextCheck()
 const blocked=l==='L1'&&pending?.level==='L0'
 const keys=chapterKeys(l), n=keys.filter(k=>state.proofs[k]?.ok).length
 const [label,action,args,caption]=blocked?['ادامهٔ پیش‌نیاز','go',['l0'],'برای تمرین ترتیبی، اول '+pending.title+' را تمام کن. مطالعهٔ آزاد از فهرست زیر باز است.']:nextFor(l)
 const due=waitingReviews(l)
 const missing=missionKeys(l).filter(k=>!txReviewed(k))
 const available=missing.find(k=>!state.performances[k]&&(k===l?txWritten(checkById.get(l)):k==='tea'?state.proofs['speak:1.2']?.ok:txFree(checkById.get(k))))
 return '<section class="card z-start route-start"><div class="discover-tag"><span>'+l+'</span><small>'+fa(n)+' از '+fa(keys.length)+' پاسخ مستقل</small></div>'+
 '<progress aria-label="پاسخ‌های مستقل" value="'+n+'" max="'+keys.length+'"></progress>'+
 '<h2>'+esc(caption)+'</h2><div class="row">'+btn(label,action,args,'primary')+txButton(l,'کارنامه و ضبط')+'</div>'+
 (due.length?'<div class="note">'+txButton(due[0].id,'مرور رسیده • '+due[0].t.title+' ('+fa(due.length)+')','chip')+'</div>':'')+
 (!blocked?latestFocus(l):'')+
 (available?'<p>نوبت اجرا '+txMark(available)+'</p>':'')+
 (!blocked&&studyCleared(checkById.get(l))&&!passed(l)?'<p>می‌توانی ادامه بدهی. قبولی نهایی تا پایان مرورها و تأیید اجراها باز می‌ماند.</p>':'')+
 (compact?'':'<details><summary>امروز از کجا شروع کنم؟</summary><p>اول موقعیت را امتحان کن. اگر تازه‌کاری «هنوز نمی‌دانم» را بزن. دلیل را بخوان، با تغییر کوچکی دوباره امتحان کن و تمرین‌های کوتاه درس را انجام بده. در پایان، یک پاسخ بی‌گزینه بساز. بعد از هر مبحث یک موقعیت ترکیبی و آزمون داری.</p><p>وقت محدود داری؟ یک درس و پاسخ مستقلش کافی است. برای یک ساعت، ۱۰ دقیقه مرور، ۲۵ دقیقه درس و تمرین، ۱۵ دقیقه شنیدن و گفتن و ۱۰ دقیقه کاربرد در بافت تازه در نظر بگیر. ضبط‌ها روی همین دستگاه می‌مانند.</p></details>')+'</section>'
}
function journeyHome(){
 const l=studyCleared(checkById.get('L0'))?'L1':'L0'
 const due=waitingReviews('L0').concat(waitingReviews('L1')).sort((a,b)=>a.due-b.due)
 const cards=dueCards().length
 const missing=['L0','L1'].filter(n=>studyCleared(checkById.get(n))&&!passed(n))
 return '<div class="journey-home">'+artImage(lisanArt.sections.home,'journey-city',lisanArt.sections.heritageHome[0])+'<div class="today-title"><h1>'+(state.log.length?'ادامهٔ یادگیری':'عربی را از یک موقعیت شروع کن')+'</h1></div>'+
  '<div class="row">'+zeroIndex(null,'فصل صفر · صدا و مکالمه')+oneIndex(null,'فصل یک · کاربرد جمله')+l2Index()+l3Index()+l4Index()+'</div>'+
  (due.length?'<div class="note">'+txButton(due[0].id,'وقت بازیابی • '+due[0].t.title,'primary')+' <small>'+fa(due.length)+' نوبت آماده</small></div>':'')+
  (!state.log.length?'<p class="first-visit">یک صدا را مقایسه کن، یک سلام عراقی جواب بده و اولین واژه‌ات را بساز. لازم نیست از قبل چیزی بلد باشی.</p>':'')+(studyCleared(checkById.get('L2'))&&studyCleared(checkById.get('L1'))?(studyCleared(checkById.get('L3'))?l4Home():l3Home()):studyCleared(checkById.get('L1'))?l2Home():routePanel(l,true)+practicalDay(l))+
  (cards?btn('مرور واژه‌ها و خطاها • '+fa(cards),'open',['review','due'],'chip'):'')+
  missing.filter(x=>x!==l||studyCleared(checkById.get(l))).map(x=>txButton(x,'تکمیل ارزیابی '+x,'chip')).join('')+'</div>'
}

const crossCases=new Map()
for(const line of crossRows.split('\n')){
 const [id,...a]=line.split('|')
 if(!crossCases.has(id))crossCases.set(id,[])
 crossCases.get(id).push(a)
}
const crossDone=id=>!!state.cross?.[id]?.cleared
function crossLink(t){
 return btn(crossDone(t.id)?'✓ ترکیب آموخته‌ها · تمرین دیگر':'کاربرد ترکیبی · دو نوبت','go',['cross',t.id],crossDone(t.id)?'quiet':'primary')
}
const crossFresh=()=>({index:0,part:0,errors:0,assisted:false,cleared:false,t:0})
function crossPrompt(id){
 const x=state.cross?.[id]||crossFresh(), row=crossCases.get(id)[x.index]
 const pos=x.part*3+1
 return [row[pos],row[pos+1],row[pos+2],id]
}
PARENT.cross='path'
views.cross=id=>{
 if(!crossCases.has(id))return zeroHub()
 const t=checkById.get(id), x=state.cross?.[id]||crossFresh()
 const [ask,a]=crossPrompt(id)
 return txBack(t.level)+card(esc(crossCases.get(id)[x.index][0]),
  '<div class="discover-tag"><span>کاربرد ترکیبی</span><small>نوبت '+fa(x.part+1)+' از ۲</small></div>'+
  (x.part?'<p class="note good">نوبت اول درست بود. حالا یکی از شرط‌ها تغییر کرده است.</p>':'<small>دو پاسخ پیاپی بدون کمک لازم است. بعد از اصلاح، یک موقعیت دیگر امتحان می‌کنی.</small>')+
  '<h2>'+esc(ask)+'</h2><form data-do="crossAnswer"><input dir="auto" name="v" maxlength="150" required autocomplete="off" spellcheck="false" aria-label="پاسخ من"><button class="primary">بررسی</button></form>'+
  (a.startsWith('*')?markPad():'')+keyboard()+
  '<div class="tx-feedback" role="status" tabindex="-1"></div>'+btn('سرنخ بگیرم و تمرین کنم','crossHint',[],'quiet')+
  (x.errors>=2?btn('نمونه را تحلیل کن','crossModel',[],'quiet'):''))
}
function crossFeedback(issue,model=false){
 const id=viewArg, row=crossPrompt(id), x=state.cross[id]||crossFresh()
 x.assisted=true;x.t=Date.now();x.errors++;state.cross[id]=x;save()
 const box=$('.tx-feedback')
 box.innerHTML='<div class="note"><p>'+esc(issue)+'</p>'+(model?'<p>'+esc(row[1].replace(/^\*/,'').split('/')[0])+'</p>':'')+'</div>'+
  (x.errors>=2&&!model?btn('یک نمونه ببین و خودت بازسازی کن','crossModel',[],'chip'):'')
 box.focus()
}
actions.crossHint=()=>crossFeedback(crossPrompt(viewArg)[2])
actions.crossModel=()=>crossFeedback(crossPrompt(viewArg)[2],true)
actions.crossAnswer=(f,form)=>{
 if(!form.isConnected||view!=='cross'||form.querySelector('button').disabled)return
 const id=viewArg,t=checkById.get(id),x=state.cross[id]||crossFresh()
 const issue=txIssue(crossPrompt(id),f.get('v'))
 if(issue)return crossFeedback(issue)
 x.t=Date.now();state.cross[id]=x
 if(x.part===0){x.part=1;x.errors=0;save();return go('cross',id)}
 const clean=!x.assisted
 const old=x.cleared
 x.cleared=old||clean;x.index=1-x.index;x.part=0;x.errors=0;x.assisted=false
 save()
 const box=$('.tx-feedback')
 form.querySelector('button').disabled=true
 for(const b of $$('[data-do=crossHint],[data-do=crossModel]'))b.disabled=true
 box.innerHTML='<p class="note good">'+(clean?'هر دو تغییر را بدون کمک انجام دادی.':'با اصلاح انجام شد. این بار در یک موقعیت دیگر بدون سرنخ امتحان کن.')+'</p>'+
 btn('موقعیت دیگر','go',['cross',id],clean?'quiet':'primary')+
 (x.cleared?txWritten(t)?btn('ادامهٔ مسیر','go',[t.level.toLowerCase()],'primary'):txFree(t)?btn('آزمون مبحث','open',['checkpoint',id],'primary'):txMissing(t):'')
 box.focus()
}
function validateCross(s,check){
 if(s.cross===undefined)return
 check(dictionary(s.cross))
 for(const [key,x] of Object.entries(s.cross)){
   check(crossCases.has(key)&&x&&[0,1].includes(x.index)&&[0,1].includes(x.part)&&
   typeof x.assisted==='boolean'&&typeof x.cleared==='boolean'&&countValue(x.errors)&&countValue(x.t))
 }
}
function mergeCross(out,a,b){
 out.cross={...a.cross}
 for(const [id,x] of Object.entries(b.cross||{})){
  const old=out.cross[id]
  out.cross[id]={...(old&&old.t>x.t?old:x),cleared:!!(old?.cleared||x.cleared)}
 }
}
function txContinue(id){
 const t=txSource(id)
 if(id.startsWith('after/')){
   const next=waitingReviews(t.level)[0]
   return next?txButton(next.id,'مرور بعدی • '+next.t.title,'primary'):btn('ادامهٔ مسیر','go',[t.level.toLowerCase()],'primary')
 }
 const next=txKeys(t).find(k=>!state.proofs[k]?.ok)
 if(next)return did(next)?txButton(next,'پاسخ بعدی • '+zeroTitle(next),'primary'):
  btn('درس بعدی • '+esc(zeroTitle(next)),'open',next.split(':'),'primary')
 if(!crossDone(t.id))return crossLink(t)
 if(!txWritten(t))return btn('آزمون مبحث','open',['checkpoint',t.id],'primary')
 return btn('ادامهٔ مسیر','go',[t.level.toLowerCase()],'primary')
}

// Version the step layout so an existing draft never shifts an answer slot.
function shortLesson(key,steps){
 const seen=new Set(), extra=[]
 for(let i=1;i<steps.length;){
   const s=steps[i], q=s.q
   if(key.startsWith('read:')&&s.title?.startsWith('شکل و صدای ')&&!q){
     extra.push(s.html);steps.splice(i,1);continue
   }
   if(q){
     const id=JSON.stringify([q.c,q.k,q.ask,q.a,q.audio])
     if(seen.has(id)){steps.splice(i,1);continue}
     seen.add(id)
   }
   i++
 }
 if(extra.length){
   const head=steps[0].html
   steps[0].html=()=>'<details><summary>مرجع اختیاری شکل و صدای حروف</summary>'+extra.join('')+'</details>'+head()
 }
 if(key==='read:1')steps.splice(1,0,{title:'سلام به یک دوست',html:morning})
}
function morning(){
 return '<div class="morning"><p>در بغداد نقش رمزی را بگیر و به سلام دوستت گوش بده. اول با صدای بلند جواب بده و دربارهٔ حالش بپرس. پاسخ کتبی پایین فقط تمرین املاست.</p>'+
 say('d1_1_0','سلام صبح')+recorder('','سلام و احوال‌پرسی')+'<details><summary>معنی سلام و یک سرنخ</summary>صباح الخير یعنی صبح به‌خیر. در پاسخ، به‌جای «خیر» از «نور» استفاده کن.</details>'+
 '<form data-do="morningReply"><input name="v" dir="rtl" class="ar" aria-label="پاسخ سلام صبح" placeholder="پاسخ را به عربی بنویس" maxlength="70" required autocomplete="off"><button>امتحان کن</button></form>'+
 keyboard()+'<div class="reply-feedback" role="status"></div><details><summary>جواب را بشنو و مقایسه کن</summary>'+ar('صَبَاح النُّور')+' '+say('d1_1_1','پاسخ دوست')+
 '<p>در گفتار عراقی «آني» یعنی من. بعد از جواب، نام خودت را بگو و صدایت را بشنو. این تمرین نمره ندارد.</p>'+recorder('d1_1_1','سلام و معرفی')+'</details></div>'
}
actions.morningReply=(f,form)=>{
 const input=txNorm(f.get('v'))
 const message=input==='صباح النور'?'درست بود. حالا نوبت دوم را بشنو و نامت را اضافه کن.':
  input==='صباح الخير'?'سلام اول را تکرار کردی. یک بار به او جواب بده و واژهٔ آخر را عوض کن.':
  input.includes('نور')?'نور را پیدا کردی. با «صباح» شروع کن و قبل از نور، ال را هم بنویس.':
  'در این گفت‌وگو منتظر جواب صبح‌به‌خیر هستیم. اگر نمی‌دانی، پاسخ نمونه را بشنو.'
 form.parentNode.querySelector('.reply-feedback').textContent=message
}
function secondVoice(key){
 const items=discoveryClips(key).filter(x=>x.type==='واژه'&&HUMAN(x.text).length>1)
 if(!items.length)return ''
 return '<details><summary>همان واژه با صدایی دیگر</summary><p>یک بار چشم‌ها را ببند و فقط به بخش ثابت واژه گوش کن. تفاوت صدای گوینده‌ها را با تغییر معنی اشتباه نگیر.</p>'+
 items.map(x=>ar(x.text)+HUMAN(x.text).slice(0,3).map((v,i)=>'<div>'+say(v.id,'صدای '+fa(i+1))+'<small>'+esc(v.by)+'</small></div>').join('')).join('')+'</details>'
}
function nearbyAudio(k){
 if(k.startsWith('sura:')&&k!=='sura:1'){
   const id=+k.slice(5)
   return '<details><summary>الگوی تلاوت • اتصال اینترنت لازم است</summary><p>اول با قاری دنبال کن، بعد فقط یک آیه را بخوان و ضبط کن.</p>'+
   QURAN.suras[id-1].map((_,i)=>'<div class="line">'+ar(ayahWords(id,i+1).join(' '))+reciter(id,i+1)+'</div>').join('')+
   recorder('',zeroTitle(k))+'</details>'
 }
 if(k==='read:6')return zeroAudio(k)
 if(k==='read:14')return '<details><summary>دو کاربرد با دو صدای متفاوت</summary>'+Object.entries(readingPhrases).map(([w,v])=>'<div>'+ar(w)+say(v.id)+ar(v.text)+' · '+esc(v.meaning)+'</div>').join('')+'</details>'
 return secondVoice(k)
}

// Four disjoint forms per cycle. Balance Quran passages and connected writing.
const fieldBank={L0:[],L1:[]}
for(const line of finalRows.split('\n')){
 const [level,skill,ask,forms,why,audio]=line.split('|')
 fieldBank[level].push({skill,ask,forms,why,audio})
}
function fieldQuestion(level,index){
 const x=fieldBank[level]?.[index]
 if(!x)return
 const [a,...also]=x.forms.replace(/^\*/,'').split('/')
 return {c:'assess:field:'+level+':'+index,k:x.skill,a,also,field:true,txMarks:x.forms.startsWith('*'),
   ask:passagePrompt(x.ask),why:x.why,audio:x.audio}
}
function passagePrompt(ask){
 if(ask.includes('¶')){
  const [passage,task]=ask.split('¶')
  return '<div class="ar q" lang="ar">'+esc(passage)+'</div><p>'+esc(task)+'</p>'
 }
 const ref=ask.match(/^@(\d+),(\d+),(\d+) /)
 if(!ref)return '<p>'+esc(ask)+'</p>'
 const [,s,a,b]=ref
 const lines=QURAN.suras[s-1].slice(a-1,+b).map((v,i)=>'<span lang="ar">'+esc(v[0])+' ﴿'+fa(i+Number(a))+'﴾</span>').join(' ')
 return '<div class="ar q">'+lines+'</div><p>'+esc(ask.slice(ref[0].length))+'</p>'

}
function fieldExam(t,round){
 const seed=t.id+'/comprehension/'+Math.floor(round/4), n=round%4
 const bank=fieldBank[t.id]
 const steps=['R','W','L','G'].flatMap(k=>{
  const ids=bank.map((x,i)=>x.skill===k?i:-1).filter(i=>i>=0)
  // Reserve one Quran passage per L3/L4 form. Balance the two-part listening tasks.
  const group=['L3','L4'].includes(t.id)&&k==='R'?i=>bank[i].ask.startsWith('@'):
    ['L2','L3','L4'].includes(t.id)&&['R','L'].includes(k)?i=>i%20<8:
    k==='R'&&t.id==='L1'?i=>bank[i].ask.startsWith('@'):k==='W'?i=>i>=70:null
  let chosen
  if(group){
   const first=mix(ids.filter(group),seed+k+'a'),second=mix(ids.filter(i=>!group(i)),seed+k+'b')
   const from=Math.floor(n*first.length/4),to=Math.floor((n+1)*first.length/4)
   chosen=first.slice(from,to).concat(second.slice(n*5-from,(n+1)*5-to))
  }else chosen=mix(ids,seed+k).slice(n*5,n*5+5)
  return chosen.map(i=>examStep(fieldQuestion(t.id,i),'کاربرد مستقل · '+txSkill[k]))
 })
 return mix(steps,seed+n)
}
function fieldCorrect(q,v){
 // Recover the long alif in a pasted Uthmani form without accepting singular مسكين.
 const value=q.field&&q.c.startsWith('assess:field:L3:')&&q.ask.includes('﴿')?String(v).replace(/([سل])َ?ٰ/g,'$1ا'):v
 const key=txNorm(value,q.txMarks)
 return [q.a,...q.also].some(x=>txNorm(x,q.txMarks)===key)
}

function fieldReviewKey(c){
 const [tag,type,level,i]=c.split(':')
 if(tag==='assess'&&type==='field')return fieldReview[level]?.[i]
}
function fieldRepair(c){
 const key=fieldReviewKey(c)
 if(l4Lessons.has(key))return l4Index(key,'تمرین مرتبط · '+short(key.split(':')))
 if(l3Lessons.has(key))return l3Index(key,'تمرین مرتبط · '+short(key.split(':')))
 if(l2Lessons.has(key))return l2Index(key,'تمرین مرتبط · '+short(key.split(':')))
 if(!key||!foundation.has(key))return ''
 return (oneHas(key)?oneIndex:zeroIndex)(key,'تمرین مرتبط • '+esc(foundation.get(key).goal))
}
function latestFocus(level){
 const last=state.scores.filter(s=>s.topic===level&&txFinalFormat(s)).at(-1)
 if(!last||!Array.isArray(last.repair)||txScore(last))return ''
 const links=[]
 for(const c of last.repair){
   if(typeof c!=='string'||!c.startsWith('assess:field:'+level+':'))continue
   const item=fieldBank[level][c.split(':')[3]]
   if(!item||last.by[item.skill][0]>=4)continue
   const link=fieldRepair(c)
   if(link&&!links.includes(link))links.push(link)
 }
 return links.length?'<details class="note" open><summary>قبل از تکرار آزمون، فقط این نقاط را تمرین کن</summary>'+links.join('')+'</details>':''
}
