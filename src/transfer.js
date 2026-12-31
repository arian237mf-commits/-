'use strict'
// Only evidence from the new protocol counts. Historical totals are still visible.
const txRows=s=>new Map(s.split('\n').map(line=>{const [id,...rest]=line.split('|');return [id,rest]}))
const freeRows=txRows(transferRows+'\n'+advancedRows), laterRows=txRows(delayedRows), alternateRows=txRows(retryRows)
const txTopics=[...zeroTopics,...oneTopics]
const levelTopics=l=>l==='L0'?zeroTopics:oneTopics
const txSkill={R:'خواندن',L:'شنیدن',G:'دستور',W:'نوشتن',S:'گفتار'}
const txButton=(id,title='پاسخ مستقل',style='quiet')=>btn(title,'go',['transfer',id],style)
const txKeys=t=>t.units.map(u=>u.join(':'))
const txBack=l=>btn('بازگشت به فصل','go',[l.toLowerCase()],'quiet')+txButton(l,'کارنامه و مأموریت‌ها')
const teaTurns=[
 ['دوستت از سفر آمده. با فعل «نوشیدن» او را به چای دعوت کن.','خلينا نشرب چاي/نروح نشرب چاي/تعال نشرب چاي/خلينا نروح نشرب چاي/نروح نشرب شاي/خل نشرب چاي/نشرب چاي/خلينا نشرب شاي/تجي نشرب چاي','پیشنهاد مشترک و نام نوشیدنی را بیاور.'],
 ['حالا مهمانی. علی می‌گوید «نروح نشرب چاي؟» به معنی «فکر خوبیه» بپذیر.','خوش فكرة/خوش فكره/إي خوش فكرة/اي خوش فكرة/فكرة حلوة/فكره حلوه','پذیرش دعوت را با نظر مثبت بیان کن.'],
 ['علی می‌پرسد «مَن يدفع؟» با تعبیر «به حساب من» پرداخت را به عهده بگیر.','على حسابي/علي حسابي/الحساب علي/على حسابي آني/على حسابي اني','مالک حساب باید گوینده باشد.'],
 ['روز دیگری است. «نشرب چاي هسّه؟» با عذرخواهی بگو الان نمی‌توانم.','آسف هسه ما أگدر/آسف هسه ما اگدر/آسف ما أگدر هسه/آسفة هسه ما أگدر/آسفة هسه ما اگدر/اسف هسه ما اگدر/اعذرني هسه ما أگدر/آسف هسه ما أكدر/آسف هسه ما اكدر/آسف هسه ما أقدر','عذرخواهی، قید اکنون و نفی توانایی هر سه لازم‌اند.']
]
const txClips={ 'duet:languages':['2c055','3c055'],'duet:windows':['1n019','3n019'],'duet:food':['2c057','3c057'],'duet:tea':['2c056','1c017'],'duet:distance':['3n003','1n003'],'duet:phone':['2c072','3c072'] }
const txGender=k=>['gram:3','syntax:gender'].includes(k)
const txNorm=(s,marks=false)=>{
 const x=String(s).normalize('NFC').replace(/ی/g,'ي').replace(/ک/g,'ك').replace(/[۰-۹٠-٩]/g,n=>String(n.charCodeAt(0)%16))
  .replace(/[\u200c\u200d]/g,' ').replace(/[؟?!.,،؛:«»]/g,' ').replace(/ـ/g,'').replace(/\s+/g,' ').trim().toLowerCase()
 return marks?x:x.replace(HARAKAT,'')
}
function txIssue(row,s,reason=''){
 const [prompt,solutions,why,key]=row, marks=solutions.startsWith('*')
 const v=txNorm(s,marks), forms=solutions.replace(/^\*/,'').split('/').map(a=>txNorm(a,marks))
 if(!v)return 'پاسخ خالی است.'
 if(key==='read:8'&&v==='كلب')return 'این واژه سگ است. محل بست را برای حرف اول به عقب زبان ببر و فقط همان حرف را عوض کن.'
 if(key==='read:9'&&v==='سيف')return 'شمشیر نوشتی. زمان واکه ثابت می‌ماند، صدای آغازین را پرحجم کن.'
 if(key==='syntax:five'&&v.endsWith('ون'))return 'واو جماعت را درست نگه داشتی. پس از لن نونِ رفع دیگر جایی ندارد.'
 if(key==='verb:كتب-past'&&v.endsWith('تُ'))return 'به‌جای مخاطب زن از زبان خودت جواب دادی. به حرکت تاء توجه کن.'
 if(txGender(key))return genderVerdict(key,s,reason).message
 if(forms.includes(v))return ''
 if(key==='speak:1.2'){
   const norm=v.replace(/[إأآ]/g,'ا').replace(/گ/g,'ك').replace(/ة/g,'ه')
   if(row[0]===teaTurns[0][0]&&/^(?:شت[كق]ول |تعال |خل(?:ينا|ي) |تجي )?(?:نروح )?نشرب (?:استكان )?[چجش]اي$/.test(norm))return ''
   if(row[0]===teaTurns[1][0]&&/^(?:اي |زين )?(?:خوش فكره|فكره (?:حلوه|زينه))$/.test(norm))return ''
   if(row[0]===teaTurns[2][0]&&/^(?:بس |اني |لا )?(?:ترى )?(?:على حسابي|الحساب علي|اني ادفع|ادفع اني)$/.test(norm))return ''
   if(row[0]===teaTurns[3][0]&&/^(?:اسف|اسفه|اعذرني|معذره) (?:هسه ما ا[كق]در|ما ا[كق]در هسه)$/.test(norm))return ''
 }
 const a=forms[0]
 if(marks&&forms.some(w=>txNorm(w)===txNorm(v))){
   const clusters=w=>w.match(/[^\p{M}]\p{M}*/gu)||[]
   const i=clusters(a).findIndex((w,i)=>clusters(v)[i]!==w)
   return 'حروف درست‌اند. حرکت یا تشدید روی «'+(clusters(a)[i]?.[0]||'حرف آخر')+'» را بررسی کن. '+why
 }
 if(/^\d+( \d+)?$/.test(a))return (/^\d+( \d+)?$/.test(v)?'مقدار یا واحد با گفتهٔ گوینده سازگار نیست. ':'عدد را به رقم وارد کن. ')+why
 if(v.split(' ').sort().join()===a.split(' ').sort().join())return 'واژه‌ها درست‌اند اما ترتیبشان تغییر کرده. '+why
 if(v.replace(/ /g,'')===a.replace(/ /g,''))return 'مرز کلمه و ضمیر یا پیشوند را بررسی کن. '+why
 if(v.replace(/[أآإ]/g,'ا')===a.replace(/[أآإ]/g,'ا'))return 'جای همزه یا مد روی الف را بررسی کن. '+why
 if(v.replace(/ة/g,'ه')===a.replace(/ة/g,'ه'))return 'هاء و تاء مربوطه در این املا تفاوت دارند. '+why
 if(v.replace(/(^| )ال/g,'$1')===a.replace(/(^| )ال/g,'$1'))return 'معرفه یا نکره بودن کلمه را دوباره بررسی کن. '+why
 const w=v.split(' '), t=a.split(' ')
 const i=t.findIndex((x,i)=>w[i]!==x)
 return (w.length!==t.length?'تعداد واژه‌ها با قالب تمرین فرق دارد. ':'واژهٔ '+fa(i+1)+' با پاسخ‌های شناخته‌شده سازگار نیست. ')+why
}
const txScore=s=>s.by && s.right*5>=4*s.total && Object.values(s.by).every(([n,d])=>d>0&&5*n>=4*d)
const txFinalFormat=s=>s.format==='field-2'&&s.total===20&&['R','G','W','L'].every(k=>s.by?.[k]?.[1]===5)
const txQualified=(s,t)=>s.topic===t.id&&!s.pending&&txScore(s)&&(!t.final||txFinalFormat(s))
const txWritten=t=>state.scores.some(s=>txQualified(s,t))
const txFree=t=>txKeys(t).every(k=>state.proofs[k]?.ok)
const txReady=t=>txWritten(t)&&txFree(t)
const txStamp=t=>{
 const quiz=state.scores.find(s=>txQualified(s,t))
 if(!quiz||!txFree(t))return 0
 return Math.max(quiz.t,...txKeys(t).map(k=>state.proofs[k].first))
}
const txLater=(t,d)=>'after/'+t.id+'/'+d
const txDue=(t,d)=>{const start=txStamp(t);return start?Math.max(start+d*DAY,state.proofs[txLater(t,d)]?.dueAt||0):Infinity}
const txHeld=t=>[1,7].every(d=>recalled(txLater(t,d)))
const makeUpKey=k=>{const [prefix,id,day]=k.split('/');return prefix==='after'&&['1','7'].includes(day)&&['L0','L1'].includes(checkById.get(id)?.level)&&k==='after/'+id+'/'+day}
const recalled=id=>{const x=state.proofs[id];return x?.ok===true&&(x.recall===2||x.tries===1&&!checkById.get(id.split('/')[1])?.final)||x?.turn===3&&txReviewed(id)}
const recallTurn=x=>x?.recall===2?x.turn:Math.min(x?.tries||0,2)
const txClipId=clip=>clip.startsWith('d')?clip:'o_'+clip
const missionKeys=l=>[...levelTopics(l).map(t=>t.id),l,...(l==='L0'?['tea']:[])]
const txReviewed=k=>state.performances[k]?.review?.scores.every(x=>x===2)===true
function txPass(t){
 if(!txReady(t))return false
 if(!t.final)return crossDone(t.id)
 return levelTopics(t.level).every(x=>txReady(x)&&crossDone(x.id)&&txHeld(x))&&txHeld(t)&&missionKeys(t.level).every(txReviewed)
}
function txTask(id){
 if(id.startsWith('after/')){
   const [,k,d]=id.split('/'), t=checkById.get(k)
   if(!t||!['1','7'].includes(d)||txDue(t,+d)>Date.now())return
   const i=d==='1'?0:1
   if(recalled(id))return
   const turn=recallTurn(state.proofs[id])
   if(turn>=3)return
   if(t.final){const [clip,...row]=listeningChecks[k][turn][i];return [...row,id,[clip]]}
   const a=[laterRows,alternateRows,reserveMap][turn].get(k)
   return [a[i*2],a[i*2+1],a[4],id,[]]
 }
 const row=freeRows.get(id)
 if(!row)return
 if(id==='speak:1.2')return [...teaTurns[state.proofs[id]?.turn||0],id,[]]
 if(txGender(id))return ['برای «'+row[0]+'» به عربی جمله‌ای دوواژه‌ای با ضمیر منفصل و یک صفت سادهٔ خبری بساز. سپس به فارسی دلیل انتخاب هر دو را توضیح بده.',row[1],row[2],id,[]]
 return [...row,id,id.startsWith('listen:')?[id.slice(7)]:txClips[id]||[]]
}
function txSchedule(t){
 return [1,7].map(d=>{
   const id=txLater(t,d), due=txDue(t,d), status=state.proofs[id]
   const label=d===1?'۲۴ ساعت':'۷ روز'
   if(recalled(id))return '<small>✓ '+label+(status.turn===3?' • بازبینی انسانی':' • مستقل')+'</small>'
   if(due<=Date.now()&&status?.turn===3)return txMark(id)
   if(due<=Date.now())return txButton(id,label+' • '+(t.final?'صدای تازه':'موقعیت تازه'),'primary')
   return '<small>'+label+' • '+(Number.isFinite(due)?new Date(due).toLocaleString('fa-IR'):'پس از قبولی کتبی و پاسخ‌های مستقل')+'</small>'
 }).join(' ')
}
function txMissing(t){
 const k=txKeys(t).find(k=>!state.proofs[k]?.ok)
 return k?txButton(k,'پاسخ لازم • '+esc(zeroTitle(k)),'primary'):'<small>✓ پاسخ‌های درس‌ها کامل‌اند</small>'
}
const txSource=id=>id.startsWith('after/')?checkById.get(id.split('/')[1]):topicOf.get(id)
function txExercise(id,row){
 const [ask,answer,,key,clips]=row,l=txSource(id).level
 const previous=state.proofs[id]
 return txBack(l)+(id.startsWith('after/')?'':btn('بازگشت به درس','go',[l.toLowerCase(),id],'quiet'))+card(id.startsWith('after/')?'بازیابی تأخیری • '+txSource(id).title:'بدون گزینه • '+zeroTitle(id),
   (id.startsWith('after/')&&previous&&!previous.ok?'<small>پاسخ قبلی در سابقه ماند. حالا یک نمونهٔ تازه را بدون کمک بازیابی کن.</small>':'')+
   (key==='speak:1.2'?'<small>نوبت '+fa((previous?.turn||0)+1)+' از ۴ • گفت‌وگوی متنی</small>':'')+
   '<p>'+esc(ask)+'</p><div class="row">'+clips.map((x,i)=>btn('▶ ضبط '+fa(i+1),'txHear',[id,i],'say')).join('')+'</div>'+
   '<form data-do="txAnswer" autocomplete="off"><input name="v" dir="auto" class="ar" maxlength="150" required aria-label="پاسخ مستقل" placeholder="پاسخت را بنویس">'+
   (txGender(id)?'<textarea name="reason" maxlength="700" required aria-label="دلیل" placeholder="دلیل انتخاب ضمیر و صفت"></textarea>':'')+
   '<button class="primary">ثبت و دریافت بازخورد</button></form>'+(answer.startsWith('*')?markPad():'')+keyboard()+
   '<div class="tx-feedback" role="status"></div><small>قالب نوشتاری محدود است. اگر پاسخ هم‌معنا پذیرفته نشد، آن را برای بازبین نگه دار.</small>')
}
actions.txHear=async(id,i,b)=>{
 const form=$('[data-do=txAnswer]'),clip=txTask(id)?.[4][i]
 if(form&&clip&&await play(txClipId(clip))&&form.isConnected){form.dataset['heard'+i]='yes';b.textContent='✓ پخش دوباره'}
}
actions.txAnswer=(f,form)=>{
 const id=viewArg,row=txTask(id)
 if(!row||!form.isConnected||view!=='transfer'||form.querySelector('button').disabled)return
 const box=$('.tx-feedback')
 if(row[4].some((_,i)=>!form.dataset['heard'+i])){box.textContent='هر ضبط را تا پایان گوش کن.';return}
 const s=f.get('v'),reason=f.get('reason')||'',decision=verdict(row,s,reason),issue=decision.message
 if(decision.status==='review'){
   keepWork(id,row[0],s,reason,{origin:'independent'})
   box.className='tx-feedback note'
   box.innerHTML='<b>نیازمند ارزیابی</b><p>'+esc(issue)+'</p><small>این پاسخ امتیاز مثبت یا منفی ندارد. می‌توانی با عبارت دیگری امتحان کنی.</small>'
   return
 }
 const old=state.proofs[id],t=Date.now(),turn=old?.turn||0
 const more=id==='speak:1.2'&&!issue&&turn<3
 const ok=!issue&&!more
 const result={t,tries:(old?.tries||0)+1,ok,first:old?.first||(ok?t:0),turn:more?turn+1:issue?turn:0,s,reason}
 if(txGender(id))result.checked=true
 const delayed=id.startsWith('after/')
 if(delayed){
   const n=recallTurn(old)
   result.recall=2;result.turn=issue?n+1:n
   result.dueAt=issue?t+DAY:0
   result.history=[...(old?.history||[])]
   if(old&&!old.recall)result.history.push({t:old.t,v:old.s,legacy:true})
   result.history.push({t,v:s,prompt:row[0],ok:!issue})
   state.proofs[id]=result
 }
 if(id==='speak:1.2'){
   result.dialogue=[...(turn?old?.dialogue||[]:[])]
   if(!issue)result.dialogue[turn]=s
   result.tries=(old?.tries||0)+(issue||ok?1:0)
   result.tries=Math.max(1,result.tries)
   if(old?.ok&&!ok){result.ok=true;result.first=old.first}
   result.mistakes=(old?.mistakes||0)+(issue?1:0)
   state.proofs[id]=result
 }else if(!old?.ok||ok)state.proofs[id]=result
 save()
 if(issue){
   box.className='tx-feedback note'
   box.innerHTML='<p>'+esc(issue)+'</p>'
   if(delayed){
     form.querySelector('button').disabled=true
     for(const b of $$('[data-do=txHear]'))b.disabled=true
     box.innerHTML+='<p>نمونهٔ این نوبت • '+esc(row[1].split('/')[0])+'</p><p>اصلاح فوری تمرین است. '+(result.turn===3?'هر سه نمونه استفاده شد. از فردا یک اجرای جدید را با بازبین انجام بده.':'آزمون مستقل بعدی با نمونه‌ای تازه، زودتر از ۲۴ ساعت دیگر باز نمی‌شود.')+'</p>'+btn('تمرین بدون نمره','open',['recap',txSource(id).id],'chip')+txButton(txSource(id).level,'کارنامه و موعد بعدی')
     box.querySelector('button')?.focus()
   }
   if(!delayed&&(result.mistakes||result.tries)>=2){
     const example=row[1].replace(/^\*/,'').split('/')[0]
     box.innerHTML+='<details><summary>یک نمونه و راه اصلاح</summary><p>'+esc(example)+'</p><p>'+esc(row[2])+'</p><p>نمونه را ببند و یک بار از حافظه بساز. در کاربرد ترکیبی، پاسخ مستقل دیگری لازم داری.</p></details>'
   }
   return
 }
 if(more){draw();return}
 form.querySelector('button').disabled=true
 const topic=txSource(id)
 box.innerHTML='<p class="note good">'+(txGender(id)?'ساخت جمله درست است. دلیل برای بازبینی در اجرای بعدیِ مأموریت میز پذیرایی ذخیره شد.':(id==='speak:1.2'?result.mistakes>0:result.tries>1)?'پس از اصلاح ثبت شد. '+esc(row[2]):'درست است. '+esc(row[2]))+'</p>'+
   txContinue(id)+(txWritten(topic)?txSchedule(topic):'')+
   (id==='speak:1.2'?txMark('tea'):'')
}
function txMission(k){
 if(makeUpKey(k)){
   const t=txSource(k)
   return ['بازیابی مستقل • '+t.title+' • روز '+fa(+k.split('/')[2]),'بازبین یک '+(t.final?'پیام شنیداری':'مسئلهٔ کاربردی')+' تازه دربارهٔ این مبحث انتخاب کند. صورت سؤال و پاسخ را بدون نمایش نمونه در یک ضبط ثبت کنید.','بازبین تازگی پرسش، درستی محتوا و استقلال اولین پاسخ را تأیید کرده است.']
 }
 if(k==='tea')return ['کافه در بغداد','میزبان باش و دوستت را به چای دعوت کن. سپس نقش مهمان را بگیر، بپذیر و بگو حساب با توست. در اجرای دوم محترمانه رد کن و زمان دیگری پیشنهاد بده.','دعوت روشن، پذیرش، پیشنهاد پرداخت با مرجع درست، رد و جایگزین.']
 if(k==='L0')return ['روخوانی قرآن • فلق','آیات ۱ و ۲ فلق را جدا بخوان. سپس «مِن شَرِّ» را در پیوستگی بخوان.','مخرج قاف و حروف حلقی، وقف بر قاف، اخفای نون ساکن پیش از شین، بدون افزودن حرکت.']
 if(k==='L1')return ['تجوید • اخلاص و ناس','سورهٔ اخلاص را کامل و سپس نخستین آیهٔ ناس را با وقف بخوان.','قلقلهٔ دال در وقف، غنهٔ نون مشدد، ثبات کشش و صحت متن بر اساس حفص.']
 const t=checkById.get(k)
 return t.level==='L0'?foundationMissions[zeroTopics.indexOf(t)]:l1Missions[k]
}
const txLevel=k=>makeUpKey(k)?txSource(k).level:k==='tea'?'L0':checkById.get(k).level
const txCriteria=k=>[txMission(k)[2],/^L[01]$/.test(k)?'متن کامل و درست، بدون حذف یا افزودن و با وقف مناسب':'همهٔ بخش‌های درخواست در ترتیب و موقعیت درست انجام شد.',/^L[01]$/.test(k)?'مخارج، حرکات و طول صداها طبق روایت حفص درست‌اند.':'گفتار بدون متن قابل فهم است و صورت زبانی و تلفظ با موقعیت سازگار است.',
 ...(k==='gram:2'?['برای هر دو نام، ضمیر و خبر و توضیح رابطهٔ آن‌ها با مرجع نام درست است.']:[])]
const txStatus=k=>txReviewed(k)?'قبول':state.performances[k]?.review?'نیاز به اجرای دوباره':state.performances[k]?'در انتظار بازبینی':'سنجیده نشده'
function txMark(k){
 return txButton('mission/'+k,esc(txMission(k)[0])+' • '+txStatus(k),'chip')
}
function txBoard(l){
 const t=checkById.get(l),topics=levelTopics(l)
 const score=state.scores.filter(s=>s.topic===l&&txFinalFormat(s)).at(-1)
 const skills=Object.entries(txSkill).map(([k,label])=>{
   const p=score?.by[k]
   const ok=p&&p[0]*5>=p[1]*4
   let status=!p?'سنجیده نشده':fa(p[0])+' از '+fa(p[1])+' • '+(ok?'قبول':'نیاز به تمرین')
   if(k==='W'&&score?.pending)status='نیازمند ارزیابی · '+fa(score.pending)+' پاسخ'
   if(k==='S'){
    const list=missionKeys(l).filter(x=>x!==l),n=list.filter(txReviewed).length
    status=fa(n)+' از '+fa(list.length)+' • '+(n===list.length?'قبول':list.some(x=>state.performances[x]?.review&&!txReviewed(x))?'نیاز به تکرار':list.some(x=>state.performances[x]&&!state.performances[x].review)?'در انتظار بازبینی':'سنجیده نشده یا ناقص')
   }
   return '<tr><td>'+label+'</td><td>'+status+'</td></tr>'
 }).join('')
 return btn('فصل '+l,'go',[l.toLowerCase()])+card('کارنامهٔ '+l+' • '+(passed(l)?'قبول':'در حال تکمیل'),
  '<p>آخرین آزمون جامع • دست‌کم ۸۰٪ در هر مهارت در یک نوبت. بهترین نوبت واجد شرایط حفظ می‌شود. تمرین اصلاح‌شده جدا از نتیجهٔ آزمون است.</p><table>'+skills+'<tr><td>تجوید</td><td>'+txStatus(l)+'</td></tr></table>'+
  '<p>برای قبولی فصل، همهٔ مبحث‌ها، پاسخ‌های مستقل، موقعیت‌های ترکیبی، دو مرور و تأیید تک‌تک اجراها لازم‌اند. ضبط به‌تنهایی امتیاز ندارد. سوابق قدیمی محفوظ‌اند. فقط آزمون جامعِ بدون گزینه در این جدول حساب می‌شود.</p>'+
  latestFocus(l)+'<p>آزمون شنیدن با دو گوینده • '+txSchedule(t)+'</p>'+txMark(l)+(l==='L0'?txMark('tea'):'')+checkControls(t))+
  topics.map((x,i)=>card(fa(i+1)+' • '+x.title,
    '<p>'+fa(txKeys(x).filter(k=>state.proofs[k]?.ok).length)+' از '+fa(x.units.length)+' پاسخ • '+(txWritten(x)?'آزمون کتبی قبول':'آزمون کتبی لازم')+'</p>'+
    '<div class="row">'+txSchedule(x)+'</div>'+txMark(x.id)+checkControls(x))).join('')
}
function txPerformance(k){
 const [title,task]=txMission(k), l=txLevel(k), item=state.performances[k]
 const criteria=txCriteria(k)
 const recite=/^L[01]$/.test(k)
 return txBack(l)+card(title+' • '+txStatus(k),'<p>'+esc(task)+'</p>'+
   '<ol>'+criteria.map((x,i)=>'<li>'+esc(x)+(item?.review?' • '+fa(item.review.scores[i])+' از ۲':'')+'</li>').join('')+'</ol>'+
   '<p>۰ انجام نشد، ۱ ناقص یا با کمک، ۲ اجرای درست و مستقل. همهٔ معیارها باید ۲ باشند. بازبین '+(recite?'متخصص تجوید حفص':'مسلط به عربی و گونهٔ مورد سنجش')+' باید اجرا را بررسی کند.</p>'+
   (item?.review?'<p>'+esc(item.review.name)+' • '+esc(item.review.role)+' • '+esc(item.review.note)+'</p>':'')+
   (k==='gram:2'?'<p>دو تحلیل نام‌ها ضمیمه می‌شود.</p>'+txButton('gram:3','أسامة')+txButton('syntax:gender','سعاد'):'')+
   '<p>برای اجرای تازه ضبط کن، ضبط را متوقف کن و بعد از شنیدن ثبت کن. ثبت تازه جای نتیجهٔ قبلی را می‌گیرد.</p>'+
   recorder('mission/'+k,title)+'<form data-do="txSubmit"><textarea name="written" maxlength="1200" placeholder="متن بخش نوشتاری یا توضیح اختیاری" '+(['gram:24','gram:26','gram:25'].includes(k)?'required':'')+'></textarea><button class="primary">ثبت آخرین ضبط برای ارزیابی</button></form>'+
   (item?'<div class="row">'+btn('شنیدن اجرای ثبت‌شده','playRec',[item.recording])+btn('دریافت برگهٔ بازبین با صدای من','txExport',[k])+'</div><p>فقط همین ضبط و پاسخ‌های مربوط در فایل قرار می‌گیرند. آن را خصوصی به متخصص بده. هویت بازبین را خودت بررسی کن. برنامهٔ محلی اصالت هویت را تضمین نمی‌کند.</p><form data-do="txImport"><label>نتیجهٔ بازبین <input type="file" name="report" accept=".json" required></label><button>ثبت نظر بازبین</button></form>':''))
}
actions.txSubmit=async f=>{
 const k=viewArg.slice(8), ref=viewArg
 if(rec)return toast('اول ضبط را تمام کن.')
 const names=k==='gram:2'?['gram:3','syntax:gender'].map(key=>state.proofs[key]):[]
 if(names.some(x=>!x?.ok))return toast('ابتدا هر دو جمله و دلیل انتخاب‌ها را ثبت کن.')
 const latest=(await vault.all('rec')).filter(x=>x.ref===ref).sort((x,y)=>y.t-x.t)[0]
 if(viewArg!==ref)return
 if(!latest||latest.t<=(state.performances[k]?.submitted||0))return toast('یک ضبط جدید ذخیره کن و دوباره تلاش کن.')
 state.performances[k]={id:uid(),submitted:Date.now(),recording:latest.id,written:String(f.get('written')||''),names:names.map(x=>[x.s,x.reason])}
 save();draw()
}
// Runs standalone on the reviewer's device. No login, remote upload or access to the learner database.
function reviewSheet(data){
 const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;document.body.append(el);return el}
 node('h1',data.title);node('p',data.task);node('p',data.written)
 for(const [i,[s,r]] of data.names.entries())node('p',(i?'سعاد':'أسامة')+' • '+s+' • '+r)
 if(data.audio){const a=node('audio','');a.controls=true;a.src=data.audio}
 node('p','۰ انجام نشده، ۱ ناقص یا با کمک، ۲ درست و مستقل. برای هر معیار نمره بدهید و محل خطا و راه اصلاح را بنویسید.')
 const inputs=data.criteria.map(c=>{node('p',c);const el=node('select','');for(const n of ['نمره','۰','۱','۲'])el.add(new Option(n));return el})
 const fields=['نام بازبین','تخصص و صلاحیت','شاهد، زمان در ضبط و بازخورد اصلاحی'].map(x=>{node('p',x);return node('textarea','')})
 node('button','ذخیرهٔ نتیجه برای زبان‌آموز').onclick=()=>{
   const scores=inputs.map(x=>x.selectedIndex-1),[name,role,note]=fields.map(x=>x.value.trim())
   if(scores.includes(-1)||!name||!role||!note)return alert('همهٔ فیلدها را کامل کنید.')
   const file={id:data.id,scores,name,role,note}
   const link=node('a','');link.download='review-'+data.id+'.json';link.href=URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}));link.click()
 }
}
actions.txExport=async k=>{
 const item=state.performances[k],r=await vault.run('readonly',s=>s.get(item.recording))
 if(!r)return toast('ضبط پیدا نشد. پشتیبان کامل را بازیابی کن یا دوباره ضبط کن.')
 const audio=await new Promise((ok,no)=>{const reader=new FileReader();reader.onerror=no;reader.onload=()=>ok(reader.result);reader.readAsDataURL(r.blob)})
 const [title,task]=txMission(k)
 const data=JSON.stringify({title,task,audio,id:item.id,names:item.names,written:item.written,criteria:txCriteria(k)}).replace(/</g,'\\u003c')
 downloadReviewSheet(data,item.id)
}
function downloadReviewSheet(data,id){
 const html='<!doctype html><html dir="rtl" lang="fa"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>لسان • بازبینی</title><style>body{max-width:42rem;margin:auto;padding:1rem;font:18px/1.8 Tahoma}textarea,select,button,audio{display:block;width:100%;font:inherit;margin:.6rem 0}button{background:#15534a;color:white}</style><body><script>('+reviewSheet.toString()+')('+data+')<'+ '/script></body></html>'
 const a=document.createElement('a');a.href=blobUrl(new Blob([html],{type:'text/html'}));a.download='Lisan-review-'+id+'.html';a.click()
}
function txValidReview(k,item,r){
 return r?.id===item.id&&[r.name,r.role,r.note].every(x=>typeof x==='string'&&x.trim()&&x.length<=6000)&&Array.isArray(r.scores)&&r.scores.length===txCriteria(k).length&&r.scores.every(v=>[0,1,2].includes(v))
}
actions.txImport=async f=>{
 const k=viewArg.slice(8),item=state.performances[k]
 try{
   const r=JSON.parse(await f.get('report').text())
   if(!txValidReview(k,item,r)||item!==state.performances[k])throw Error()
   item.review={id:r.id,name:r.name,role:r.role,note:r.note,scores:r.scores,t:Date.now()}
   save();draw()
 }catch{toast('این نتیجه کامل نیست یا به اجرای فعلی تعلق ندارد.')}
}
PARENT.transfer='path'
views.transfer=id=>{
 if(['L0','L1'].includes(id))return pendingPanel(id)+txBoard(id)
 if(typeof id!=='string')return txBoard('L0')
 const mk=id.startsWith('mission/')?id.slice(8):id
 if(makeUpKey(mk)&&state.proofs[mk]?.turn===3&&state.proofs[mk].dueAt<=Date.now())return txPerformance(mk)
 if(id.startsWith('mission/')&&['L0','L1'].some(l=>missionKeys(l).includes(id.slice(8))))return txPerformance(id.slice(8))
 const row=txTask(id)
 return row?txExercise(id,row):txBoard(txSource(id)?.level==='L1'?'L1':'L0')
}
// Keep existing question indexes stable for suspended quizzes.
newReading.forEach((sounds,i)=>{
 const items=zeroBank.get('read.'+(i+1))
 for(const sound of sounds)items.push({ask:'<p>هجای شنیده‌شده را با حرکت بنویس.</p><small>دیکتهٔ '+fa(i+1)+'</small>',a:sound,k:'L',audio:C.syllables[sound].id,txMarks:true,why:'حرکت کوتاه را بنویس و فقط در کشش بلند حرف مد اضافه کن.'})
 for(const [ask,a] of readRecall[i])items.push({ask:'<p>'+esc(ask)+'</p>',a,k:'W',why:freeRows.get('read:'+(i+1))[2]})
})
function txValidate(s,check){
 for(const group of [s.proofs,s.performances])if(group!==undefined)check(dictionary(group))
 for(const [key,v] of Object.entries(s.proofs||{})){
   const [,id,d]=key.split('/')
   check(freeRows.has(key)||key==='after/'+id+'/'+d&&['1','7'].includes(d)&&(laterRows.has(id)||['L0','L1'].includes(id)))
   if(key.startsWith('after/')){
     check(v&&(v.recall===2?countValue(v.dueAt)&&Array.isArray(v.history)&&v.history.every(x=>typeof x.v==='string'&&countValue(x.t)):[0,1].includes(v.turn)))
   }
   if(v?.dialogue!==undefined)check(key==='speak:1.2'&&Array.isArray(v.dialogue)&&v.dialogue.length<=4&&v.dialogue.every(x=>typeof x==='string')&&countValue(v.mistakes))
   check(v&&typeof v.ok==='boolean'&&countValue(v.t)&&countValue(v.first)&&countValue(v.tries)&&v.tries>0&&typeof v.s==='string'&&typeof v.reason==='string'&&countValue(v.turn)&&v.turn<=3)
 }
 for(const [key,item] of Object.entries(s.performances||{})){
   check((makeUpKey(key)||['L0','L1'].some(l=>missionKeys(l).includes(key)))&&item&&typeof item.id==='string'&&typeof item.recording==='string'&&countValue(item.submitted)&&typeof item.written==='string'&&Array.isArray(item.names)&&item.names.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='string')))
   if(item.review)check(txValidReview(key,item,item.review)&&countValue(item.review.t))
 }
 for(const score of s.scores||[])if(score.by!==undefined){
   check(dictionary(score.by))
   if(score.repair!==undefined)check(['L0','L1','L2','L3','L4'].includes(score.topic)&&Array.isArray(score.repair)&&
     score.repair.length<=20&&score.repair.every(c=>typeof c==='string'&&c.startsWith('assess:field:'+score.topic+':')&&(score.topic==='L4'?l4Lessons:score.topic==='L3'?l3Lessons:score.topic==='L2'?l2Lessons:foundation).has(fieldReviewKey(c))))
   let n=0,d=0
   for(const [k,p] of Object.entries(score.by)){
     check(Object.hasOwn(SKILLS,k)&&Array.isArray(p)&&p.length===2&&p.every(countValue)&&p[1]>0&&p[0]<=p[1])
     n+=p[0];d+=p[1]
   }
   check(n===score.right&&d===score.total)
 }
}
function txMerge(out,a,b){
 for(const field of ['proofs','performances']){
   out[field]={...a[field]}
   for(const [k,v] of Object.entries(b[field]||{})){
     const old=out[field][k]
     if(!old||(field==='proofs'?(v.ok!==old.ok?v.ok:v.t>old.t):v.submitted>old.submitted||v.id===old.id&&(v.review?.t||0)>(old.review?.t||0)))out[field][k]=v
   }
 }
}
const slotMap=new Map()
variedSlots.forEach(([ref,...a],i)=>{
 const pool=zeroBank.get(ref)
 slotMap.set(ref,[pool.length,i%3])
 for(let j=0;j<8;j+=2)pool.push({ask:'<p>'+esc(a[j])+'</p>',a:a[j+1],why:a[8],audio:a[9],k:a[9]?'L':'R'})
})
