'use strict'
// Only accept a positive, grounded explanation. Unrecognised constructions
// are retained as evidence for a reader instead of inferred from keywords.
function genderVerdict(key,s,reason){
 const f=key==='syntax:gender', [p,w,...extra]=txNorm(s).split(' ')
 const bad=message=>({status:'wrong',message}), unsure=message=>({status:'review',message})
 if(!p||!w||extra.length)return bad('این تمرین دقیقاً دو واژه می‌خواهد، یک ضمیر و یک خبر وصفی.')
 if(p!==(f?'هي':'هو'))return bad('ضمیر را با خودِ شخص بسنج. حرف آخر نام به‌تنهایی جنس را معلوم نمی‌کند.')
 if(w.startsWith('ال'))return bad('در این جمله خبر وصفی ساده خواسته شده. ال را از آغاز آن بردار.')
 const stem=w.replace(/ة$/,'')
 const known=/^(مجتهد|ذكي|نشيط|لطيف|سعيد|جميل|كريم|طويل|قصير|حاضر|غائب|مريض|جديد|صادق|ماهر|متعب|مشغول|صغير|كبير|قوي|سريع|ممتاز|ناجح|طيب|هادئ|مسرور|مؤدب|متفوق|سليم|نظيف|حزين|غاضب|عامل|مبتسم|محبوب|خجول|عالم|مخلص|شجاع|مستعد|أمين|امين|عاقل|حكيم|سخي|فقير|غني|مؤمن|متواضع|وفي|مبدع|قريب|بعيد|متعاون|بارع|مسرع|صبور|مطمئن|عادل|واثق|مريض|فخور|ضعيف|مسرور|قادر|مشهور|محترم|مسافر|متفائل|فرح|متحمس|قائم|واقف|جالس|مفتخر|ودود|محظوظ|مجتهد|متأخر|مبكر)$/.test(stem)
 if(known&&w.endsWith('ة')!==f&&!['صبور','ودود','فخور'].includes(stem))return bad('ضمیر مناسب است. جنس خبر وصفی را با همان مرجع هماهنگ کن.')
 const r=txNorm(reason||'').replace(/ؤ/g,'و').replace(/[أإ]/g,'ا').replace(/ة/g,'ه')
 const target=f?'سعاد':'اسامه', other=f?'اسامه':'سعاد'
 const gender=f?'(?:مونث|دختر|خانم|زن|زنانه)':'(?:مذكر|پسر|آقا|مرد|مردانه)'
 const opposite=f?'(?:مذكر|پسر|مرد|مردانه)':'(?:مونث|دختر|زن|زنانه)'
 const mismatch=/ناسازگار|عدم (?:تطابق|هماهنگي|مطابقت)|لزومي ندارد|بي ربط|ناسازگاري|الزامي نيست|مجبور نيست|(?:مطابقت|تطابق|هماهنگ[ي]?|همخوان[ي]?|موافق|سازگار[ي]?|تبعيت|پيروي|تناسب|متناسب|هم جنس) (?:ندار|نيست|نمي|نبايد)|(?:ضمير|صفت|خبر) (?:غلط|نادرست)|بي ارتباط|ناهماهنگ|مخالف/.test(r)
 const neg=new RegExp(gender+' (?:نيست|نبود|نمي باشد)').test(r)
 if(neg||mismatch)return bad('در دلیل، جنس مرجع یا لزوم تطابق را نفی کرده‌ای. شخص را مشخص کن و توضیح بده چرا ضمیر و خبر با او هماهنگ‌اند.')
 if(new RegExp('(?:'+target+'|نام|اسم|شخص|مرجع) (?:نام |اسم |يک |يك )?'+opposite+'(?: |$)').test(r)&&!/(نيست|هرچند|اگرچه|ظاهري)/.test(r))return bad('جنسی که برای صاحب نام نوشته‌ای با جملهٔ عربی سازگار نیست.')
 if(/(?:به خاطر|به دليل|چون) (?:وجود )?(?:تاي|تاء|ه آخر|پايان|آخر|نشانه)/.test(r))return unsure('استدلال بر پایهٔ ظاهر نام ممکن است گمراه‌کننده باشد. جنس صاحب نام را مستقل از املا توضیح بده.')
 if(!known||['صبور','ودود','فخور'].includes(stem)||w.startsWith('امين'))return unsure('این صفت یا املای آن نیاز به بررسی دارد. جمله و دلیل را برای بازبین نگه داشتم.')
 if(!r||!/(ضمير|\bهو\b| هي | هو )/.test(' '+r+' ')||!/(صفت|خبر|وصف)/.test(r))return bad('انتخاب ضمیر و صورت خبر وصفی را جداگانه توضیح بده.')
 if(!new RegExp(gender+'(?:ي)?(?: |$)').test(r)||!/(نام|اسم|شخص|مرجع|سعاد|اسامه)/.test(r))return unsure('جنس صاحب نام و ارتباط آن با دو واژه برای تصحیح خودکار روشن نیست.')
 if(r.includes(other)||new RegExp(opposite+'(?: |$)').test(r)||/(نيست|نه |ندار|نمي|نباش|نبايد|هيچ|بدون|نادرست|غلط|نقيض|اشتباه)/.test(r))return unsure('توضیح مقایسه‌ای یا منفی است. برای بررسی دقیق‌تر به خوانندهٔ انسانی نیاز دارد.')
 if(!/(مطابقت|تطابق|هماهنگ|همخوان|موافق|سازگار|تبعيت|پيروي|هم جنس|متناسب|مطابق|متناسب)/.test(r)&&!/(چون|پس|بنابراين|به همين دليل|براي همين)/.test(r))return unsure('توضیح بده چرا این مرجع به چنین ضمیر و صفتی نیاز دارد.')
 if(!/(هست|است|دارند|دارد|مي كن|مي آي|بايد|آوردم|مي شود|هردو|هر دو|انتخاب كردم|مي گيرد|هستند|هماهنگ اند)/.test(r))return unsure('برای تأیید دلیل، یک جملهٔ کامل لازم است.')
 const affirmative=/(?:هماهنگ|هم جنس|متناسب|مطابق|سازگار|موافق)(?: اند|ند| است| هستند| مي شوند| با| كردم)|(?:همخواني|تطابق|مطابقت|هماهنگي|تناس[ب]) دار(?:د|ند)|(?:پيروي|تبعيت|تطابق|مطابقت) مي كن(?:د|ند)|بايد.{0,25}(هماهنگ|هم جنس|مطابق|مذكر|مونث)|(?:صفت|خبر).{0,20}(?:مذكر|مونث).{0,10}(?:است|آوردم|مي شود|هست)/.test(r)
 if(!affirmative)return unsure('ارتباط مثبت ضمیر، صفت و شخص روشن نیست. دلیل را برای بازبین نگه داشتم.')
 return {status:'correct',message:''}
}
function verdict(row,s,reason){
 if(txGender(row[3]))return genderVerdict(row[3],s,reason)
 const message=txIssue(row,s,reason)
 if(!message)return {status:'correct',message:''}
 const free=!row[3].startsWith('after/')&&!row[1].startsWith('*')&&
   /^(?:speak|exchange|text|gram|syntax|sense):/.test(row[3])&&txNorm(s).includes(' ')&&
   /(?:واژه‌ها با قالب|شناخته‌شده)/.test(message)
 return free?{status:'review',message:'این عبارت را نمی‌توانم با اطمینان ارزیابی کنم. آن را برای بازبین نگه داشتم.'}:{status:'wrong',message}
}
const copyQuiz=d=>JSON.parse(JSON.stringify(d))
function preserveQuiz(owner,key,draft,kept,kind='change'){
 if(!draft?.responses?.length)return
 const entries=owner.archive??=[]
 const rows=draft.responses.map((r,i)=>({q:draft.questions[i].c,k:draft.questions[i].k,v:r.v,status:r.status,slot:i+1,retained:kept.includes(i)}))
 if(entries.some(x=>x.key===key&&JSON.stringify(x.rows)===JSON.stringify(rows)))return
 entries.push({id:uid(),t:Date.now(),key,kind,rows,draft:copyQuiz(draft)})
}
function archiveNotice(){
 const a=state.archive||[]
 if(!a.length)return ''
 const last=(view==='run'&&a.slice().reverse().find(x=>x.key===run?.key))||a[a.length-1], count=x=>x.rows.filter(r=>r.retained).length
 const report=x=>'<p><b>'+esc(checkById.get(x.key.slice(11))?.title||x.key)+'</b> · '+(x.kind==='merge'?'تداخل دو پشتیبان':'تغییر سؤال‌ها')+' · از '+fa(x.rows.length)+' پاسخ، '+fa(count(x))+' پاسخ قابل انتقال و '+fa(x.rows.length-count(x))+' پاسخ فقط در سابقه بایگانی شد.</p>'
 return '<section class="note">'+(last.seen?'':report(last)+'<p>پاسخ‌های تغییرکرده نمره نمی‌گیرند. سؤال‌های جایگزین را پاسخ بده.</p>'+btn('متوجه شدم','archiveSeen',[],'chip'))+
 '<details><summary>سوابق انتقال آزمون‌ها · '+fa(a.length)+'</summary>'+a.slice().reverse().map(x=>report(x)+x.rows.map(r=>'<div>سؤال '+fa(r.slot)+' · '+esc(txSkill[r.k]||r.k)+' · '+(r.retained?'منتقل شد':'بایگانی شد')+' · '+esc(r.v||'بدون پاسخ')+' <small dir="ltr">'+esc(r.q)+'</small></div>').join('')).join('')+'</details></section>'
}
actions.archiveSeen=()=>{for(const x of state.archive)x.seen=true;save();draw()}
function validateHistory(s,check){
 check(Array.isArray(s.archive||[])&&Array.isArray(s.pendingWork||[]))
 for(const a of s.archive||[])check(a&&typeof a.id==='string'&&typeof a.key==='string'&&countValue(a.t)&&Array.isArray(a.rows)&&a.rows.every(r=>r&&typeof r.v==='string'&&typeof r.q==='string'&&countValue(r.slot)&&Object.hasOwn(SKILLS,r.k)))
 for(const x of s.pendingWork||[])check(x&&typeof x.id==='string'&&typeof x.key==='string'&&typeof x.prompt==='string'&&typeof x.s==='string'&&typeof x.reason==='string'&&countValue(x.t))
}
function keepWork(key,prompt,s,reason='',ref={}){
 const a=state.pendingWork??=[]
 const last=a.at(-1)
 if(!ref.scoreId&&last&&last.key===key&&last.s===s&&last.reason===reason&&!last.review)return
 a.push({key,prompt,s,reason,id:uid(),t:Date.now(),...ref})
 save()
}
function pendingPanel(l){
 const a=(state.pendingWork||[]).filter(x=>x.key===l||topicOf.get(x.key)?.level===l)
 return !a.length?'':'<details class="card"><summary>نوشته‌ها · نیازمند ارزیابی '+fa(a.filter(x=>!x.review).length)+'</summary><p>این نوشته‌ها روی دستگاه مانده‌اند و نمرهٔ خودکار ندارند. می‌توانی آن‌ها را به بازبین نشان بدهی یا پاسخ قابل‌سنجش دیگری بسازی.</p>'+
 a.slice().reverse().map(x=>'<div class="note"><b>'+esc(x.prompt)+'</b><p dir="auto">'+esc(x.s)+'</p><p>'+esc(x.reason)+'</p>'+writtenReviewControls(x)+'</div>').join('')+'</details>'
}
function needsReader(x){
 if(x.ok||!x.q.field||x.q.k!=='W'||!x.v||x.status==='flawed')return false
 const words=txNorm(x.v).split(' ')
 if(x.q.c.startsWith('assess:field:L2:'))return words.length>=2&&/[ء-ي]/.test(x.v)
 return words.length>=2&&words.some(w=>txNorm(x.q.a).split(' ').includes(w))
}
function writtenReviewControls(x){
 const result=x.review
 if(result)return '<p>'+ (result.ok?'تأیید شد':'نیاز به بازنویسی')+' · '+esc(result.name)+' · '+esc(result.note)+'</p>'
 return btn('دریافت برگهٔ همین نوشته','exportWritten',[x.id],'chip')+
 '<form data-do="importWritten" data-item="'+esc(x.id)+'"><label>برگرداندن نظر بازبین<input type="file" accept=".json" name="report" required></label><button>ثبت نظر</button></form>'
}
const writingCriteria=x=>[
 'پاسخ به درخواست مربوط است و معنا و اطلاعات را درست منتقل می‌کند.',
 'ساخت جمله و تطابق شخص، شمار و جنس و انتخاب واژه در گونهٔ خواسته‌شده پذیرفتنی است.',
 txGender(x.key)?'دلیل فارسی جنس صاحب نام و رابطهٔ ضمیر و خبر را درست و بدون تناقض بیان می‌کند.':'هیچ قسمت ضروری از پیام جا نیفتاده است.'
]
actions.exportWritten=id=>{
 const x=state.pendingWork.find(r=>r.id===id)
 if(!x)return
 const payload={title:'بازبینی نوشته • '+x.key,task:x.prompt,audio:null,id,names:[],written:x.s+'\n'+x.reason,criteria:writingCriteria(x)}
 downloadReviewSheet(JSON.stringify(payload).replace(/</g,'\\u003c'),id)
}
actions.importWritten=async(f,form)=>{
 const x=state.pendingWork.find(r=>r.id===form.dataset.item)
 if(!x||x.review)return
 try{
   const r=JSON.parse(await f.get('report').text())
   if(!form.isConnected||x.review||r.id!==x.id||![r.name,r.role,r.note].every(v=>typeof v==='string'&&v.trim()&&v.length<=6000)||
     !Array.isArray(r.scores)||r.scores.length!==3||!r.scores.every(n=>[0,1,2].includes(n)))throw Error()
   const ok=r.scores.every(v=>v===2),t=Date.now()
   x.review={name:r.name,role:r.role,note:r.note,ok,t,scores:r.scores}
   if(x.origin==='independent'&&ok&&freeRows.has(x.key)&&!state.proofs[x.key]?.ok&&x.key!=='speak:1.2'){
     state.proofs[x.key]={s:x.s,reason:x.reason,first:t,t,tries:(state.proofs[x.key]?.tries||0)+1,turn:0,ok,checked:true,reviewId:x.id}
   }
   const score=state.scores.find(y=>y.id===x.scoreId&&y.topic===x.key)
   if(score?.pending&&score.repair?.includes(x.question)){
     score.pending--
     if(ok){score.right++;score.by.W[0]++;score.repair=score.repair.filter(c=>c!==x.question)}
   }
   save();draw()
 }catch{toast('برگه نامعتبر است یا به نوشتهٔ دیگری تعلق دارد.')}
}
