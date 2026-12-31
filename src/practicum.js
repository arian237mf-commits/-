'use strict'
const scenesNow=txRows(liveCases), soundsNow=txRows(soundPairs), wordUnits=txRows(rootCourse), readingUnits=txRows(passages), changesNow=txRows(shifts)
const earLessons={'read:5':'ع','read:7':'ح','read:8':'ق','read:9':'صضط','read:10':'ثذظ'}
const studioTitle={tour:'نوبت گفت‌وگو',ear:'آزمایش صدا',root:'کارگاه واژه',change:'تغییر جمله',retell:'بازگویی متن',Q:'خواندن و ترجمه'}
function studioType(key){
 if(scenesNow.has(key))return 'tour'
 if(earLessons[key])return 'ear'
 if(key.startsWith('text:'))return 'retell'
 if(key.startsWith('sura:'))return 'Q'
 if(changesNow.has(key))return 'change'
 if(wordUnits.has(key))return 'root'
}
function rememberTrial(kind,key,value,ok=null){
 const list=state.trials??=[]
 list.push({id:uid(),kind,key,t:Date.now(),value:String(value).slice(0,1800),ok})
 save()
}
function trialRecord(kind,key){
 return (state.trials||[]).filter(x=>x.key===key&&x.kind===kind).at(-1)
}
const studyEntry=(key,kind=studioType(key),label=studioTitle[kind])=>btn(esc(label),'go',['studio',kind+'/'+key],'chip')
function studioFrame(key,kind,body){
 return '<section class="studio" data-unit="'+esc(key)+'" data-kind="'+kind+'">'+body+'<div class="studio-result" aria-live="polite"></div></section>'
}
const liveHelp='<details><summary>عبارت‌های نجات در گفتگو</summary><p>ما سمعت، ممكن تعيد؟ • نشنیدم، می‌شود دوباره بگویی؟</p><p>لا، قصدي… • نه، منظورم…</p><p>وإنت شتگول؟ • تو چه فکر می‌کنی؟</p><p>شكراً، أشوفك بعدين. • ممنون، بعداً می‌بینمت.</p></details>'
function listenPartner(id){
 const line=C.dlg.find(x=>x.id===id.slice(1).split('_').slice(0,2).join('.'))?.lines[+id.split('_').at(-1)]
 return '<div class="note">'+say(id,'گوش کن و تقلید کن')+'<small> ضبط مرتبط از درس قدیمی · متن موقعیت تازه جداست.</small>'+
 '<details><summary>بعد از تقلید، متن ضبط را ببین</summary>'+ar(line[1])+'<p>'+esc(line[2])+'</p></details>'+recorder(id,'تقلید گفت‌وگو')+'</div>'
}
function liveCard(key){
 const [clip,title,question,task,model,swap]=scenesNow.get(key)
 return studioFrame(key,'tour',listenPartner(clip)+'<h3>'+esc(title)+'</h3><p>اول با صدای بلند جواب بده. برای تعیین ادامه، منظورت را انتخاب کن یا به عراقی بنویس. برنامه صدای تو را به متن تبدیل نمی‌کند.</p>'+
 '<div class="partner">'+ar(question)+'<p>'+esc(task)+'</p></div>'+
 '<details><summary>یک جواب ممکن و تمرین جایگزینی</summary>'+ar(model)+'<p>'+esc(swap)+'</p></details>'+liveHelp+
 '<section class="live-next">'+replyControls(0)+'</section>')
}
function replyControls(n){
 return '<form data-do="chooseTurn" data-turn="'+n+'"><input name="words" dir="auto" autocomplete="off" aria-label="متن اختیاری پاسخ" maxlength="200" placeholder="آنچه گفتی را بنویس"><button>ادامه از روی متن</button></form><div class="row">'+
 [['پاسخ دادم','tell'],['رد کردم','decline'],['تکرار خواستم','repeat'],['منظورم را اصلاح کردم','clarify'],['سؤال متقابل پرسیدم','ask']].map(([l,v])=>btn(l,'turnByIntent',[v,n],'chip')).join('')+'</div>'
}
actions.chooseTurn=(f,form)=>{
 const v=txNorm(f.get('words'))
 if(!v)return toast('برای ادامه از روی متن، آنچه گفتی را بنویس یا یکی از کارهای گفتاری را بزن.')
 const intent=/(تعيد|كرر|عيد|ما سمعت|ما فهمت)/.test(v)?'repeat':/قصدي|يعني/.test(v)?'clarify':/^(?:لا |آسف|اسف|ما ا|ما أ|ما يصير)/.test(v)?'decline':/وين|شلون|شكد|يمت[ىي]|شتگول|ليش|منو|شنو|وإنت|وانت/.test(v)?'ask':'tell'
 respondLive(form.closest('.studio'),intent,+form.dataset.turn,v)
}
actions.turnByIntent=(intent,n,b)=>respondLive(b.closest('.studio'),intent,n,'')
function respondLive(box,intent,n,v){
 if(rec)return toast('اول ضبط را متوقف کن.')
 const key=box.dataset.unit,[clip,title,question,task,model,swap,a,b]=scenesNow.get(key)
 const part=box.querySelector('.live-next')
 if(!part||+part.querySelector('form')?.dataset.turn!==n)return
 rememberTrial('tour',key,intent+' '+v)
 const previous=box.dataset.previous
 const choice=previous==='a'?'b':previous==='b'?'a':Math.random()<.5?'a':'b'
 const sayBack={
  repeat:(part.dataset.current||question)+' • این بار نکتهٔ اصلی را بازگو کن.',
  decline:'ماكو مشكلة، شنو تقترح؟ • یک راه دیگر پیشنهاد بده و دلیل بیاور.',
  clarify:'زين، هسّه فهمت. وبعد؟ • جزئیاتی بده و مطمئن شو درست فهمیده است.',
  ask:'خلّيني أفكّر… وإنت شتفضّل؟ • جواب قطعی نگرفتی. اول ترجیح خودت را روشن کن.',
  tell:choice==='a'?a:b
 }[intent]
 const [reply,cue]=sayBack.split(' • ')
 if(intent==='tell')box.dataset.previous=choice
 const next=intent==='repeat'?n:n+1
 part.dataset.current=reply
 part.innerHTML='<div class="note" tabindex="-1">'+(v?'<small>تو · '+esc(v)+'</small>':'')+ar(reply)+'<p>'+esc(cue)+'</p></div>'+
 (next<2?replyControls(next):'<h3>اجرای آزاد</h3><p>با جملهٔ تازه واکنش نشان بده. سپس یک سوءتفاهم را رفع کن، سؤال متقابل بپرس و گفتگو را مؤدبانه به پایان برسان. برای شنیدن اجرای کامل آن را ضبط کن.</p>'+recorder('',title+' • اجرای آزاد')+
 '<small>این تمرین نمره ندارد. از کارنامه به اجرای ارزیابی‌شده برو.</small>'+txMark(topicOf.get(key).id)+btn('شاخهٔ تازه','liveRestart',[],'quiet'))
 part.querySelector('.note').focus()
}
actions.liveRestart=b=>{const box=b.closest('.studio');if(!rec)box.outerHTML=liveCard(box.dataset.unit)}

function soundBlock(key){
 return [...earLessons[key]].map(ch=>{
   const [other,how,tip,word,gloss]=soundsNow.get(ch)
   const sample=c=>C.syllables[c+'َ'].id
   return studioFrame(key,'ear','<h3>'+ch+' و '+other+' · '+word+' <small>'+gloss+'</small></h3><p>'+how+'</p>'+
   '<div class="row">'+say(sample(ch),ch+'َ')+say(sample(other),other+'َ')+'</div><p>این دو هجا فقط در صامت فرق دارند. حرکت را کوتاه نگه دار.</p>'+
   '<section class="ear-test" data-char="'+ch+'">'+btn('یکی را تصادفی پخش کن','earPlay',[],'primary')+'<div class="ear-choices"></div></section>'+
   '<details><summary>راهنمای بررسی اجرای خودم</summary><p>'+tip+'</p><p>سه بار، اول جدا و سپس در واژه تمرین کن. نمودار صدا اندازه‌گیری است و مخرج حرف را تأیید نمی‌کند.</p>'+recorder(sample(ch),'مقایسهٔ '+ch)+'</details>')
 }).join('')
}
actions.earPlay=async b=>{
 const box=b.closest('.ear-test'),ch=box.dataset.char,other=soundsNow.get(ch)[0]
 b.disabled=true;box.querySelector('.ear-choices').innerHTML=''
 const v=Math.random()<.5?ch:other
 const ok=await play(C.syllables[v+'َ'].id)
 if(!box.isConnected)return
 b.disabled=false
 if(ok){box.dataset.target=v;box.querySelector('.ear-choices').innerHTML=[ch,other].map(x=>btn(x+'َ','earPick',[x],'ar')).join('')}
}
actions.earPick=(v,b)=>{
 const box=b.closest('.ear-test'),ch=box.dataset.char,target=box.dataset.target
 if(!target)return
 delete box.dataset.target
 rememberTrial('ear',ch,v,v===target)
 box.querySelector('.ear-choices').innerHTML='<p>'+ (v===target?'درست شنیدی. ':'صدای «'+target+'» بود. '+soundsNow.get(ch)[2])+'</p>'+say(C.syllables[target+'َ'].id,'بازشنوی')
}
function shortPrompt(task,mark=false){
 return '<p>'+esc(task)+'</p><form data-do="studioAnswer"><input dir="auto" name="v" maxlength="140" aria-label="پاسخ تمرین" required autocomplete="off"><button>بررسی تغییر</button></form>'+(mark?markPad():'')+keyboard()
}
function wordCard(key,review=false){
 const [root,noun,gender,pattern,rel,coll,msa,local,task]=wordUnits.get(key)
 const count=corpusCount(noun)
 const body=ar(noun)+wordAudio(noun)+'<p>ریشه · '+root+' · '+gender+'</p><p>وزن · '+pattern+'</p><p>'+rel+'</p><p>هم‌آیی · '+coll+'</p><p>فصیح · '+msa+'</p><p>عراقی · '+local+'</p><small>'+fa(count)+' رخداد صورت نوشتاری بدون حرکت در مواد درس. شکل‌های دارای پسوند جدا حساب می‌شوند.</small>'
 return studioFrame(key,'root','<small dir="ltr">root:'+root.replaceAll(' ','')+' · '+key+'</small>'+(review?'<details><summary>خانواده را مرور کن</summary>'+body+'</details>':body)+shortPrompt(task))
}
let surfaceCounts
function corpusCount(noun){
 if(!surfaceCounts){
   surfaceCounts=new Map()
   const text=[...chapterKeys('L0'),...chapterKeys('L1')].map(k=>[foundation.get(k).form,...encounters.get(k).slice(0,5)].join(' ')).join(' ')
   for(const word of txNorm(text).split(/[^\p{L}]+/u))surfaceCounts.set(word,(surfaceCounts.get(word)||0)+1)
 }
 return surfaceCounts.get(txNorm(noun))||0
}
function shiftCard(key){
 const [seed,task,forms]=changesNow.get(key)
 return studioFrame(key,'change',ar(seed)+shortPrompt(task,forms.startsWith('*')))
}
actions.studioAnswer=(f,form)=>{
 const box=form.closest('.studio'),{unit:key,kind}=box.dataset,n=Number(box.dataset.n||0)
 const data=kind==='root'?wordUnits.get(key):changesNow.get(key)
 const solution=kind==='root'?data[9]:data[2+n*2], why=kind==='root'?'حروف اصلی و الگوی این عضو خانواده را مقایسه کن.':data[5]
 const row=['',solution,why,'studio:'+key],v=f.get('v'),issue=txIssue(row,v)
 const result=box.querySelector('.studio-result')
 rememberTrial(kind,key,v,!issue)
 if(issue){result.innerHTML='<p class="note">'+esc(issue)+'</p><details><summary>یک نمونه</summary>'+ar(solution.split('/')[0].replace(/^\*/,''))+'</details>';return}
 if(kind==='change'&&!n){
   box.dataset.n='1';box.innerHTML=ar(v)+shortPrompt(data[3],data[4].startsWith('*'))+'<div class="studio-result" aria-live="polite"></div>';box.querySelector('input').focus();return
 }
 result.innerHTML='<p class="note good">درست است. '+esc(kind==='root'?data[4]:why)+'</p>'
}
function passageCard(key){
 const id=key.slice(5),[from,to,task,note,similar,verse,transfer]=readingUnits.get(id)
 const q=C.suras.find(x=>x.id===id)
 const lines=q.w.map((gloss,j)=>j+1<+from||j+1>+to?'':ayahLine(+id,j+1,gloss,{tr:false})).join('')
 return studioFrame(key,'Q','<h3>از تلاوت تا فهم</h3><p>اول بخوان. هر واژه را لمس کن تا معنای آن را ببینی. '+(id==='1'?'صدای فاتحه در فایل هست.':'نمونهٔ قاری به اینترنت نیاز دارد.')+'</p>'+lines+
 '<details><summary>واژه‌ها و نکتهٔ دستوری</summary>'+q.w.map((a,i)=>ayahWords(+id,i+1).map((w,j)=>'<span>'+esc(w)+' · '+esc(a[j]||'')+'</span>').join(' / ')).join('<br>')+'<p>'+esc(note)+'</p></details>'+
 '<p>'+task+'</p>'+longForm(key,'ترجمه و ارتباط آیه‌ها')+'<details><summary>همین نشانه در سوره‌ای دیگر</summary>'+ar(ayahWords(+similar,+verse).join(' '))+'<p>'+transfer+'</p></details>'+recorder('',zeroTitle(key)+' • تلاوت مستقل'))
}
function longForm(key,label){
 const old=(state.pendingWork||[]).filter(x=>x.key===key&&x.prompt===label).at(-1)
 return '<form data-do="writeLong"><textarea name="text" rows="4" dir="auto" maxlength="1200" aria-label="'+label+'" required>'+esc(old?.s||'')+'</textarea><button>ثبت برای ارزیابی انسانی</button></form><small>در کارنامه ذخیره می‌شود. پاسخ آزاد نمرهٔ خودکار ندارد.</small>'
}
function retellCard(key){
 const x=C.texts.find(x=>x.id===key.slice(5))
 return studioFrame(key,'retell','<h3>'+esc(x.title)+'</h3><details open><summary>متن را بخوان، بعد ببند</summary>'+ar(x.lines.map(line=>line[0]).join(' '))+'</details><p>پیام اصلی را به عربی بازگو کن. در جملهٔ دوم چیزی را تغییر بده و نتیجه یا نمونه‌ای از زندگی خودت را اضافه کن.</p>'+longForm(key,'بازگویی دو جمله‌ای')+recorder('',x.title+' • بازگویی')+'<details><summary>پس از اجرا بررسی کن</summary><p>چه کسی یا چه چیزی؟ چه خبری؟ آیا ضمیرها با مرجعشان می‌خوانند؟</p>'+x.lines.map(r=>esc(r[1])).join(' ')+'</details>')
}
actions.writeLong=(f,form)=>{
 const box=form.closest('.studio'),{unit:key,kind}=box.dataset,v=f.get('text').trim()
 if(!v)return
 keepWork(key,kind==='Q'?'ترجمه و ارتباط آیه‌ها':'بازگویی دو جمله‌ای',v)
 box.querySelector('.studio-result').textContent='ثبت شد · نیازمند ارزیابی'
}
const studioMake={tour:liveCard,root:wordCard,ear:soundBlock,change:shiftCard,Q:passageCard,retell:retellCard}
function studiosFor(key){
 const list=[studioType(key)].filter(Boolean)
 if(wordUnits.has(key)&&!list.includes('root'))list.push('root')
 return list
}
function integrateStudio(key,steps){
 const list=studiosFor(key)
 if(!list.length)return
 const blocks=list.map(type=>({title:studioTitle[type],html:()=>studioMake[type](key)}))
 steps.splice(1,0,...blocks)
}
PARENT.studio='home'
views.studio=id=>{
 const [kind,key]=String(id).split('/')
 if(!encounters.has(key)||!studiosFor(key).includes(kind))return journeyHome()
 return btn('برنامهٔ امروز','go',['home'],'quiet')+card(studioTitle[kind],studioMake[kind](key,true))+btn('بازگشت به درس','open',key.split(':'),'chip')
}

function practicalPlan(l){
 const now=Date.now(), due=[...waitingReviews('L0'),...waitingReviews('L1')].sort((a,b)=>a.due-b.due)
 const lessons=[...zeroKeys,...(l==='L1'?oneKeys:[])]
 const done=lessons.filter(k=>did(k)||state.proofs[k]?.ok)
 const recent=state.log.slice(-60).reverse()
 const weak=recent.filter(e=>e.s!=='solo'&&e.s!=='flawed')
 const weakness=k=>weak.filter(e=>e.k===k).length
 const linked=weak.map(e=>fieldReviewKey(e.c)||(/^z[01]:/.test(e.c)?e.c.slice(3):null)).find(k=>done.includes(k))
 const missed=(state.trials||[]).slice().reverse().find(x=>x.kind==='ear'&&x.ok===false&&trialRecord('ear',x.key)?.ok===false)
 const priority=(list,type)=>list.map(k=>{
   const r=trialRecord(type,k)
   const frequency=type==='root'?Math.log1p(corpusCount(wordUnits.get(k)[1]))/10:0
   return [k,(r?.ok===false?-10:r?.t?1-(now-r.t)/DAY:0)-frequency]
 }).sort((a,b)=>a[1]-b[1])[0]?.[0]
 const words=done.filter(k=>wordUnits.has(k))
 const word=priority(words,'root')
 const talk=priority(done.filter(k=>scenesNow.has(k)),'tour')||'speak:1.1'
 const ear=Object.keys(earLessons).find(k=>missed&&earLessons[k].includes(missed.key))||done.filter(k=>earLessons[k]).at(-1)
 const reading=done.filter(k=>/^(sura|text):/.test(k)).at(-1)
 const studio=(key,kind=studioType(key))=>['go',['studio',kind+'/'+key]]
 const open=k=>['open',k.split(':')]
 const next=nextFor(l)
 const focus=linked||done.at(-1)||'read:1'
 const review=due[0]?['go',['transfer',due[0].id]]:dueCards().length?['open',['review','due']]:word?studio(word,'root'):open(focus)
 const practice=reading?studio(reading):word?studio(word,'root'):changesNow.has(focus)?studio(focus,'change'):done.length?['go',['transfer',focus]]:open('read:1')
 const heard=weakness('L')>weakness('W')||missed?15:10
 return [
  [10,due.length?'بازیابی موعددار • '+due[0].t.title:dueCards().length?'مرور خطاهای قبلی':word?'یادآوری خانوادهٔ '+wordUnits.get(word)[1]:'مرور • '+zeroTitle(focus),...review],
  [20,next[0]+' • '+next[3],next[1],next[2]],
  [heard,ear?'مقایسهٔ صداها • '+[...earLessons[ear]].join(' و '):'شنیدن و تقلید • '+scenesNow.get(talk)[1],...ear?studio(ear):studio(talk)],
  [10,'گفت‌وگو • '+scenesNow.get(talk)[1],...studio(talk)],
  [20-heard,linked?'اصلاح خطا • '+zeroTitle(linked):reading?'بازگویی • '+zeroTitle(reading):word?'کاربرد واژه • '+wordUnits.get(word)[1]:done.length?'کاربرد مستقل • '+zeroTitle(focus):'تغییر یک هجا و ساخت واژه',...linked?['go',['transfer',linked]]:practice]
 ]
}
function practicalDay(l){
 const plan=practicalPlan(l)
 const elapsed=Math.floor(Object.entries(state.study).filter(([k])=>k.startsWith(today()+'|')).reduce((n,[,ms])=>n+ms,0)/60000)
 return '<details class="card sixty"><summary>برنامهٔ امروز · '+fa(elapsed)+' از ۶۰ دقیقهٔ فعال</summary><progress max="60" value="'+Math.min(60,elapsed)+'"></progress><p>تمرین‌ها با خطاهای اخیر و کارهای موعددار تغییر می‌کنند. زمان مطالعهٔ فعال با برگشت به این صفحه به‌روز می‌شود.</p>'+
 plan.map(([n,name,action,args])=>btn(fa(n)+' دقیقه · '+esc(name),action,args,'quiet')).join('')+
 '<p>کارگاه‌های آشنا</p>'+[...zeroKeys,...oneKeys].filter(k=>did(k)).flatMap(k=>studiosFor(k).map(t=>studyEntry(k,t,studioTitle[t]+' · '+(t==='root'?wordUnits.get(k)[1]:zeroTitle(k))))).join('')+'</details>'
}
