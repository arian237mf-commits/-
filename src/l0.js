'use strict'
const foundation = new Map(foundationPages.split('\n').map(row=>{
  const [key,goal,rule,form,meaning,walk,trap,ask,a,wrong,why,task,model]=row.split('|')
  return [key,{key,goal,rule,form,meaning,walk,trap,ask,a,wrong,why,task,model}]
}))
const zeroTopics=C.route.filter(t=>t.level==='L0')
const zeroKeys=zeroTopics.flatMap(t=>t.units.map(u=>u.join(':')))
const zeroIndex=(key,label='فصل صفر')=>btn(label,'go',['l0',key || null],'quiet')
const zeroTitle=key=>UNIT[key.split(':')[0]].info(key.split(':')[1]).title
const zeroPronouns=[
 ['من','أَنَا','كِتَابِي'],['ما','نَحْنُ','كِتَابُنَا'],
 ['تو، مرد','أَنْتَ','كِتَابُكَ'],['تو، زن','أَنْتِ','كِتَابُكِ'],['شما دو نفر','أَنْتُمَا','كِتَابُكُمَا'],
 ['شما، مرد یا مختلط','أَنْتُمْ','كِتَابُكُمْ'],['شما، زنان','أَنْتُنَّ','كِتَابُكُنَّ'],
 ['او، مرد','هُوَ','كِتَابُهُ'],['او، زن','هِيَ','كِتَابُهَا'],['آن دو','هُمَا','كِتَابُهُمَا'],
 ['آنان، مرد یا مختلط','هُمْ','كِتَابُهُمْ'],['آنان، زنان','هُنَّ','كِتَابُهُنَّ']
]
function zeroTable(head,rows) {
  return '<table><thead><tr>'+head.map(v=>'<th scope="col">'+esc(v)+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(i?ar(v):esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
}
function zeroTool(key) {
  if(['gram:4','gram:5','syntax:pronoun','syntax:suffix'].includes(key))return '<details><summary>مرجع ضمیرها و صاحب کتاب</summary><p>برای شروع، فقط من، تو و او را جدا کن. صورتِ دو نفر در مذکر و مؤنثِ ضمیر جدا یکسان است.</p>'+
    zeroTable(['شخص','جدا','با اسم'],zeroPronouns)+'</details>'
  if(key==='syntax:clockcase'||key==='gram:24'){
    const hours=['الْوَاحِدَة','الثَّانِيَة','الثَّالِثَة','الرَّابِعَة','الْخَامِسَة','السَّادِسَة','السَّابِعَة','الثَّامِنَة','التَّاسِعَة','الْعَاشِرَة','الْحَادِيَةَ عَشْرَةَ','الثَّانِيَةَ عَشْرَةَ']
    return '<details><summary>ساعت یک تا دوازده در دو جمله</summary><p>هر ستون را با عبارت بالایش بخوان. از یک تا ده پایان عوض می‌شود. در یازده و دوازده عدد ترتیبیِ مرکب در هر دو ستون به همان صورت می‌ماند.</p>'+
      zeroTable(['ساعت','السَّاعَةُ …','فِي السَّاعَةِ …'],hours.map((h,i)=>[fa(i+1),h+(i<10?'ُ':''),h+(i<10?'ِ':'')]))+'</details>'
  }
  if(key==='read:12'||key==='gram:2')return '<details><summary>هر ۲۸ حرف را با یک نمونه مقایسه کن</summary>'+
    zeroTable(['لام','حروف','نمونه'],[['ادغام','ت ث د ذ ر ز س ش ص ض ط ظ ل ن','النُّورُ'],['آشکار','أ ب ج ح خ ع غ ف ق ك م ه و ي','الْبَيْتُ']])+'</details>'
  if(key==='read:13')return '<div class="line">'+ar(ayahWords(1,4).join(' '),'focus-word')+
    '<p>فاتحه، ۴ • تلاوت قاری به اینترنت نیاز دارد. آفلاین، با دو هجای زیر فقط کشش میم را مقایسه کن.</p>'+reciter(1,4)+audioTiles(['مَ','مَا'])+'</div>'
  if(key==='syntax:gender'||key==='text:tea')return '<details><summary>دو دسته‌بندی مؤنث و مثال‌های بیشتر</summary>'+genderBoard(false)+'</details>'
  if(['gram:6','syntax:prep','syntax:attachedprep'].includes(key))return '<details><summary>از اسم به ضمیر • هفت رابطه</summary>'+
    zeroTable(['معنی','با اسم','با ضمیر'],[['در','فِي الْبَيْتِ','فِيهِ'],['روی','عَلَى الطَّاوِلَةِ','عَلَيْهَا'],['از','مِنَ الْمَدِينَةِ','مِنْهَا'],['به','إِلَى الْبَيْتِ','إِلَيْهِ'],['دربارهٔ','عَنِ الْكِتَابِ','عَنْهُ'],['با','بِالْقَلَمِ','بِهِ'],['برای','لِلطَّالِبَةِ','لَهَا']])+'</details>'
  if(key==='syntax:distance'||key==='gram:1')return '<details><summary>اشاره به یک چیز</summary>'+zeroTable(['اسم','نزدیک','دور'],[['مذکر','هٰذَا','ذٰلِكَ'],['مؤنث','هٰذِهِ','تِلْكَ']])+'</details>'
  return ''
}
function zeroNote(key,brief=false) {
  const x=foundation.get(key)
  if(!x)return ''
  return '<section class="z-lesson" data-zero="'+key+'"><small>فصل صفر • درس '+fa(zeroKeys.indexOf(key)+1)+' از '+fa(zeroKeys.length)+'</small><h2>'+esc(x.goal)+'</h2>'+
    '<p>'+esc(x.rule)+'</p>'+teacherExample(x.form,x.meaning)+
    (key.startsWith('read:')&&!brief?audioTiles(C.decoding[key.slice(5)].models)+'<small>برای شنیدن هر هجا روی آن بزن. برش‌های گفتار پیوسته تقریبی‌اند.</small>':'')+'<p>'+esc(x.walk)+'</p>'+
    '<div class="t-trap"><b>خودت بررسی کن</b> '+esc(x.trap)+'</div>'+(brief?'':zeroTool(key)+zeroAudio(key))+'</section>'
}
function zeroActivity(task,model,label,criteria='') {
  return '<section class="z-task"><p>'+esc(task)+'</p><p><small>پاسخت را بگو یا بنویس. این قسمت خودسنجی است و نمرهٔ خودکار ندارد.</small></p>'+
    recorder('',label)+'<form data-do="teachBack"><input type="hidden" name="t" value="'+esc(label)+'"><textarea name="v" rows="2" dir="auto" aria-label="پاسخ من" placeholder="پاسخم را می‌نویسم…" required></textarea><button>ثبت در دفتر</button></form>'+
    '<details><summary>مقایسه با یک پاسخ ممکن</summary>'+ar(model,'focus-word')+(criteria?'<p>'+esc(criteria)+'</p>':'')+'</details></section>'
}
const zeroLines={'1.1':[0,1,2,3],'2.1':[1,3,6],'2.2':[0,1,2],'3.1':[1,7,9,10]}
function zeroDialogue(id,indices=zeroLines[id]) {
  const d=C.dlg.find(x=>x.id===id)
  return indices.map(i=>{
    const clip=lineClip(d,i), [who,line,meaning]=d.lines[i]
    return '<div class="line"><small>'+esc(who)+'</small> '+say(clip,'نوبت '+fa(i+1))+
      '<details><summary>متن، معنی و تکرار</summary>'+ar(line)+'<p>'+esc(meaning)+'</p>'+echoDrill(clip,line)+'</details></div>'
  }).join('')
}
function zeroSoundLab(id) {
  const x=listeningItem(id)
  return replay(x)+'<details class="z-range"><summary>تکرار بخشی از ضبط</summary>'+
    '<p>هنگام شنیدن، ثانیهٔ آغاز و پایان قسمت دشوار را انتخاب کن. مرز پخش تقریبی است.</p>'+
    '<label>آغاز <input type="number" min="0" step="0.1" value="0"></label> <label>پایان <input type="number" min="0.1" step="0.1" value="2"></label>'+
    '<div class="row">'+btn('سه بار آهسته','zeroSegment',[id],'quiet')+btn('ضبط کامل','play',['o_'+id],'quiet')+'</div><small role="status"></small></details>'
}
actions.zeroSegment=async(id,b)=>{
  const panel=b.closest('.z-range'),inputs=$$('input',panel)
  const [from,to]=inputs.map(el=>el.valueAsNumber), status=$('small',panel)
  if(!Number.isFinite(from+to)||from<0||to-from<.4){status.textContent='بازه‌ای دست‌کم چهار دهم ثانیه‌ای انتخاب کن.';return}
  const a=new Audio()
  status.textContent='در حال خواندن زمان ضبط…'
  a.onloadedmetadata=()=>{
    if(!panel.isConnected)return
    const end=Math.min(to,a.duration)
    status.textContent='طول ضبط '+fa(a.duration,1)+' ثانیه'
    if(end-from<.4){status.textContent+=' • آغاز را عقب‌تر ببر.';return}
    inputs[1].value=end.toFixed(1)
    play('o_'+id,{from,to:end,rate:.7,times:3})
  }
  a.onerror=()=>{status.textContent='زمان ضبط خوانده نشد. پخش کامل را امتحان کن.'}
  a.src=src('o_'+id)
}
function zeroVoice(id) {
  const x=listeningItem(id), [cue,words]=foundationVoices[id]
  return '<div class="z-voice"><h3>شنیدن هدفمند • گفتار عراقی</h3><p>'+esc(cue)+'</p>'+
    words.split(' / ').map(s=>{const [w,m]=s.split(' • ');return '<div>'+ar(w)+' • '+esc(m)+'</div>'}).join('')+
    zeroSoundLab(id)+'<details><summary>برای مطالعهٔ بیشتر • بدون نمره</summary>'+ar(x.analysis.phrase)+'<p>'+esc(x.analysis.prompt)+'</p><b>'+esc(x.analysis.answer)+'</b><p>'+esc(x.analysis.why)+'</p></details></div>'
}
function zeroAudio(key) {
  const [kind,id]=key.split(':')
  if(kind==='listen')return zeroVoice(id)
  if(kind==='text')return '<p>صدای همراه یک موقعیت مرتبط و مستقل است و خوانش متن بالا نیست.</p>'+zeroVoice(topicData('texts',id).clip)
  if(kind==='speak'){
    if(id==='1.2')return '<h3>در کافه</h3><p>ضبط اصلی این مکالمه در دسترس نیست. برای دعوت بگو خلّينا نشرب چاي. برای عذرخواهی بگو آسف، هسّه ما أگدر. برای قبول و پرداخت بگو خوش فكرة، على حسابي.</p>'+txButton(key,'چهار نوبت مکالمه','primary')+txMark('tea')
    return '<h3>اول فقط نوبت‌های کوتاه را بشنو</h3>'+zeroDialogue(id)
  }
  if(kind==='read'&&id==='6')return '<div class="line">در واژهٔ مادر و پروردگار به پایان واژه گوش بده. '+['أُمّ','رَبّ'].map(w=>ar(w)+wordAudio(w)).join(' ')+'</div>'
  return ''
}
function zeroPractice(key) {
  const x=foundation.get(key)
  if(!x)return
  return {c:'z0:'+key,k:/^(gram|syntax):/.test(key)?'G':'R',ask:'<p>'+esc(x.ask)+'</p>',a:x.a,opts:[x.wrong],why:x.why,
    misconceptions:[[x.wrong,x.why]],optAr:/[َُِّْ]/.test(x.a)}
}
function zeroListening(id) {
  const [,,prompt,a,wrong,why]=foundationVoices[id]
  return {c:'h:'+id+':starter',k:'L',audio:'o_'+id,ask:'<p>'+esc(prompt)+'</p>',a,opts:[wrong],why,after:ar(listeningItem(id).ar)}
}
function zeroAdapt(key,steps,prior) {
  const x=foundation.get(key)
  if(!x)return steps
  const head=steps[0].html
  steps[0].html=()=>{
    const original=typeof head==='function'?head():head
    if(key.startsWith('read:')&&(!prior||prior.foundation))return zeroNote(key)+'<details><summary>خلاصهٔ روخوانی</summary><p>'+esc(C.read.find(r=>r.id===key.slice(5)).text)+'</p></details>'
    return zeroNote(key)+original
  }
  // Older drafts retain original question slots AND concepts for a full round.
  if(prior&&!prior.foundation)return steps
  for(const s of steps) {
    const m=/^h:([^:]+):analysis$/.exec(s.q?.c)
    if(m&&foundationVoices[m[1]]){s.title='نشانه در گفتار';s.q=zeroListening(m[1])}
  }
  const part=steps.at(-1)?.part ? steps.at(-1).part+1 : undefined
  steps.push({title:'یک موقعیت تازه',q:zeroPractice(key),part,partTitle:'یک موقعیت تازه'},
    {title:'بدون نگاه به جواب',html:()=>zeroActivity(x.task,x.model,x.goal),part})
  return steps
}
function zeroHelpKey(q) {
  if(!q||q.exam||run?.draft)return ''
  if(q.c.startsWith('z0:'))return q.c.slice(3)
  return foundation.has(run?.key)?run.key:''
}
actions.zeroHelp=()=>{
  const key=zeroHelpKey(current())
  if(!key||run.state!=='open')return
  usedHelp()
  const panel=$('.z-hint')
  panel.innerHTML=panel.childElementCount?'':zeroNote(key,true)
}
function zeroReturn(key) {
  const t=topicOf.get(key)
  if(t?.level!=='L0')return ''
  const next=zeroKeys[zeroKeys.indexOf(key)+1]
  return '<div class="row">'+zeroIndex()+(next&&topicOf.get(next)===t?zeroIndex(next,'مطالعهٔ درس بعدی'):btn('آزمون و مرور این مبحث','go',['path',t.id],'quiet'))+'</div>'
}
function zeroBook(key) {
  const x=foundation.get(key), [kind,id]=key.split(':'), i=zeroKeys.indexOf(key)
  const d=kind==='speak'&&C.dlg.find(y=>y.id===id)
  const words=kind==='read'&&C.read.find(y=>y.id===id)
  return zeroIndex()+txButton(key)+'<h1>'+esc(zeroTitle(key))+'</h1>'+card('',zeroNote(key)+
    (teacherPages.has(key)?lessonText(key):'')+
    (words?zeroTable(['معنی','واژه'],words.words.map(([w,m])=>[m,w])):'')+
    (d?'<details><summary>تمام گفت‌وگو با معنی</summary>'+d.lines.map(([a,b,c])=>'<p>'+esc(a)+' • '+ar(b)+'<br>'+esc(c)+'</p>').join('')+'</details>':'')+
    '<h3>اول خودت امتحان کن</h3><p>'+esc(x.ask)+'</p><div class="row">'+mix([x.a,x.wrong],key).map(v=>btn(esc(v),'zeroTry',[key,v])).join('')+'</div><div class="z-try" aria-live="polite"></div>'+
    zeroActivity(x.task,x.model,x.goal))+
    '<div class="row">'+(i?zeroIndex(zeroKeys[i-1],'قبلی'):'')+btn('درس و تمرین نمره‌دار','open',[kind,id],'primary')+
    (i+1<zeroKeys.length?zeroIndex(zeroKeys[i+1],'بعدی'):'')+'</div>'
}
actions.zeroTry=(key,v)=>{
  const x=foundation.get(key)
  $('.z-try').innerHTML=v===x.a?'<p class="note good">درست است. '+esc(x.why)+'</p>':'<p class="note">دوباره بررسی کن. '+esc(x.trap)+'</p>'
}
function zeroHub() {
  const currentTopic=zeroTopics.find(t=>!passed(t.id))
  const t=currentTopic||checkById.get('L0')
  const next=currentTopic?.units.find(u=>state.attempts[u.join(':')])||currentTopic?.units.find(u=>!did(u.join(':')))
  const done=zeroKeys.filter(k=>state.done[k]).length
  const resume=state.quizzes['checkpoint:'+t.id]
  const destination=next&&!resume?next:['checkpoint',t.id]
  return '<div class="z-home"><div class="row"><small>لسان • L0</small>'+btn('نقشهٔ مسیر','go',['path',t.id],'quiet')+btn('خطاهای من','go',['errors'],'quiet')+'</div>'+
    txButton('L0','کارنامه • پاسخ مستقل و مأموریت‌ها','primary')+'<h1>از اولین صدا تا قرار فردا</h1><p>برای فارسی‌زبانی که خط را می‌شناسد و عربی را از ابتدا یاد می‌گیرد.</p>'+
    '<section class="card z-start"><small>'+fa(done)+' درس کامل از ۵۴ • '+fa(zeroTopics.filter(x=>passed(x.id)).length)+' مبحث قبول از ۷</small>'+
    '<progress aria-label="درس‌های کامل شده" max="54" value="'+done+'"></progress><h2>'+esc(next&&!resume?foundation.get(next.join(':')).goal:t.title)+'</h2>'+
    '<div class="row">'+btn(resume?'ادامهٔ آزمون':next?(state.attempts[next.join(':')]?'ادامهٔ درس':'شروع درس'):passed('L0')?'آزمون دوباره':'شروع آزمون','open',destination,'primary')+
    (next?zeroIndex(next.join(':'),'مطالعهٔ آزاد'):'')+(passed('L0')?btn('ورود به فصل بعد','go',['l1']):'')+'</div></section>'+
    '<details class="card"><summary>اولین گفت‌وگو • همین امروز</summary><p>صبح به‌خیر را بشنو. پیش از شنیدن نوبت دوم، خودت بگو «صباح النور». سپس پاسخ را پخش و مقایسه کن.</p>'+
    zeroDialogue('1.1',[0,1])+recorder('d1_1_1','جواب صبح به خیر')+'</details>'+
    '<details class="card"><summary>برای یک ساعت چطور تمرین کنم؟</summary><p>۱۰ دقیقه یادآوری دیروز، ۲۰ دقیقه درس و مثال، ۱۰ دقیقه شنیدن و تقلید، ۱۰ دقیقه پاسخ بدون متن و ۱۰ دقیقه بررسی خطا. روز اول به جای مرور، گفت‌وگوی صبح را امتحان کن.</p><p>روی عنوان هر درس بزن تا بدون ثبت نمره بخوانی. دکمهٔ «تمرین» مسیر اصلی را باز می‌کند. در آزمون از هر پنج پاسخ دست‌کم چهار پاسخ درست لازم داری. هر مهارت آزمون باید ۸۰٪ باشد. برای فصل، همهٔ مأموریت‌ها و مرورهای تأخیری را در کارنامه کامل کن. پیش از جابه‌جایی فایل از تنظیمات پشتیبان بگیر.</p>'+btn('مرورهای امروز','open',['review','20'],'quiet')+btn('تنظیمات و پشتیبان','go',['settings'],'quiet')+'</details>'+
    zeroTopics.map((topic,i)=>{
      const [name,task,rubric,example]=foundationMissions[i]
      return '<details class="card z-topic" '+(topic===t?'open':'')+'><summary>'+fa(i+1)+' • '+esc(topic.title)+' <small>'+fa(topic.units.filter(u=>state.done[u.join(':')]).length)+' از '+fa(topic.units.length)+(passed(topic.id)?' • قبول':'')+'</small></summary>'+
        topic.units.map(u=>{
          const k=u.join(':')
          return '<div class="z-row"><button data-do="go" data-a="'+esc(JSON.stringify(['l0',k]))+'"><small>'+fa(zeroKeys.indexOf(k)+1)+' • '+esc(zeroTitle(k))+'</small><b>'+esc(foundation.get(k).goal)+'</b></button>'+
            btn(state.attempts[k]?'ادامه':state.done[k]?'✓ تکرار':'تمرین','open',u,'chip')+'</div>'
        }).join('')+'<details><summary>اجرای عملی • '+esc(name)+'</summary>'+txMark(topic.id)+'</details>'+checkControls(topic)+'</details>'
    }).join('')+card('پایان فصل • ۲۰ پرسش', '<p>بعد از هفت مبحث، یک بار شیء گمشده را توصیف کن، نشانی بپرس و برای فردا قرار بگذار. اگر برای یکی به متن نیاز داری، اجرای همان مبحث را تکرار کن.</p>'+checkControls(checkById.get('L0')))+
    '<small>درس‌های فصیح، گفتار عراقی و رسم قرآن هدف‌های جدا دارند. نوارهای آموزش عراقی قدیمی‌اند و شهر گویندگان گفتار آزاد مشخص نیست. فقط تلاوت قاری و پیوندهای بیرونی به اینترنت نیاز دارند.</small></div>'
}
PARENT.l0='path'
views.l0=key=>zeroKeys.includes(key)?zeroBook(key):zeroHub()

// Stable variant numbers let us rebuild a saved response, regardless of lesson order.
const zeroBank=new Map()
for(const row of zeroExamRows.split('\n')){
  const [ref,prompt,a,other,why,audio]=row.split('|')
  if(!zeroBank.has(ref))zeroBank.set(ref,[])
  zeroBank.get(ref).push({ask:'<p>'+esc(prompt)+'</p>',a,opts:[other],why,audio,k:audio?'L':'R',optAr:/[َُِّْ]/.test(a)})
}
for(const [id,pairs] of Object.entries(zeroHearing)){
  pairs.forEach((pair,n)=>{
    const [a,b]=pair.split(' ')
    const cue=a[0]===b[0]?(a.length>b.length?'کشش را تا پایان نگه دار.':'پس از حرکت کوتاه، حرف مد نداریم.'):
      C.letters.find(l=>l.l===('أإ'.includes(a[0])?'ء':a[0])).how
    zeroBank.get('read.'+id).splice(n*2,0,{ask:'<p>کدام هجا را می‌شنوی؟</p><small>نمونهٔ '+fa(+id)+' • '+fa(n+1)+'</small>',a,opts:[b],why:cue,audio:C.syllables[a].id,k:'L',optAr:true})
  })
}
function zeroTest(ref,turn){
  const pool=zeroBank.get(ref), i=turn%pool.length
  return {...pool[i],c:'assess:l0:'+ref+':'+i}
}
function zeroPool(kind,id,round) {
  const ref=kind+'.'+id, items=zeroBank.get(ref)
  if(!items)return independentPool(kind,id,round)
  // Rotate the two usable variants before shuffling. Both reading groups
  // have ten prompts without dictating the spelling of the target word.
  if(kind==='read'&&+id<=10){
    const n=+id-1, digit=Math.floor(round/3**(n%5))%3
    const variants=[(round+n)%4,4+(digit+round)%3,7+digit]
    return variants.map(v=>({title:'سنجش مستقل • '+UNIT[kind].info(id).title,q:zeroTest(ref,v)}))
  }
  if(slotMap.has(ref)){
    const [start,place]=slotMap.get(ref)
    const v=start+Math.floor(round/4**place)%4
    return [v,round%2].map(n=>({variant:n===v,title:'کاربرد • '+UNIT[kind].info(id).title,q:zeroTest(ref,n)}))
  }
  const start=round
  return [0,1].map(n=>({title:'سنجش مستقل • '+UNIT[kind].info(id).title,q:zeroTest(ref,start+n)}))
}
function zeroRepair(q){
  if(!q.c.startsWith('assess:l0:'))return ''
  const key=q.c.split(':')[2].replace('.',':')
  return (q.audio?say(q.audio):'')+zeroIndex(key,'درس و دلیل پاسخ')
}
function zeroAfter(q) {
  const x=foundation.get(zeroHelpKey(q))
  if(!x||teachingKey(q))return ''
  const [kind,id,part]=q.c.split(':')
  let answer=''
  if(kind==='d'){
    const line=C.dlg.find(d=>d.id===id).lines[+part]
    answer=teacherExample(line[1],line[2])
  } else if(kind==='h'){
    const item=listeningItem(id)
    answer=teacherExample(item.ar,item.fa)
  } else if(kind==='w'){
    const word=C.read.find(r=>r.id===part)?.words[Number(q.c.split(':')[3])]
    if(word)answer=teacherExample(...word)
  }
  return '<details><summary>مرور نکته پس از پاسخ</summary>'+answer+'<p>'+esc(x.walk)+'</p><p>'+esc(x.trap)+'</p></details>'
}
