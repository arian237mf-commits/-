'use strict'
// These short optional lessons share the existing runner, spaced review, audio and notes.
// The printed handout reuses their exact sources and answer keys.
function clinicSource(item) {
  const [type,id,verse]=item.source.split(':')
  if(type==='q') return {
    label:'قرآن • '+SURA[+id-1]+'، آیهٔ '+fa(+verse),
    text:ayahWords(+id,+verse).join(' '),
    link:btn('آیه و تحلیل واژه‌ها','go',['quran',id+':'+verse],'quiet')
  }
  if(type==='text') {
    const t=topicData('texts',id)
    return { label:t.ref, text:t.lines[0][0], link:btn('متن و معنی','go',['library','text/'+id],'quiet') }
  }
  if(type==='listen') return {label:'گفتار عراقی • شهر نامشخص • متن آموزشی '+id,
    text:listeningItem(id).ar,audio:'o_'+id,link:btn('ضبط و رونویسی منبع','open',['listen',id],'quiet')}
  return {label:'مثال تألیفی',text:id,link:''}
}
function clinicQuestion(code) {
  const [id,n]=code.split('.'), item=clinics[id], c='compose:clinic:'+code
  if(!Object.hasOwn(clinics,id)||!['0','1','2'].includes(n)) return null
  if(n==='1'||n==='2') return writing(c,...(n==='1'?item.write:item.change))
  const {label,text,audio,link}=clinicSource(item)
  return {c,k:'G',audio,ask:'<small>'+esc(label)+'</small>'+ar(text,'focus-word')+'<p>'+esc(item.ask)+'</p>',
    a:item.answer,opts:item.traps.map(t=>t[0]),misconceptions:item.traps,why:item.why,after:link}
}
function clinicSteps(id) {
  const item=clinics[id]
  return [...['از کجا می‌فهمی؟','با واژه‌های تازه بساز','یک شرط عوض شد'].map((title,i)=>
    ({title,q:clinicQuestion(id+'.'+i)})),
    production(item,'<details><summary>ملاک خودسنجی</summary><p>'+esc(item.check)+'</p></details>')]
}
function clinicNotes() {
  return '<h1>از شاهد تا جملهٔ تازه</h1>'+Object.entries(clinics).map(([id,item])=>{
    const [analysis,first,next]=clinicSteps(id)
    return '<section class="card"><h2>L'+item.level+' • '+esc(item.title)+'</h2>'+
      selfCheck(analysis.q)+selfCheck(first.q)+selfCheck(next.q)+
      '<p><b>نوبت تو</b> • '+esc(item.task)+'</p><p>'+esc(item.check)+'</p></section>'
  }).join('')
}
function clinicButtons(topic) {
  const items=Object.entries(clinics).filter(([,x])=>!topic||x.topics.includes(topic))
  if(!items.length) return ''
  return '<div class="row">'+items.map(([id,x])=>focusButton('c.'+id,'L'+x.level+' • '+esc(x.title))).join('')+'</div>'
}
// Count observed, unaided productions independently of lesson completion.
// A subsequent error re-opens a skill. Multiple successes on one key are not new contexts.
function grammarProgress() {
  const rows=new Map(grammarUnits.map(([k,id])=>[k+':'+id,{k,id,evidence:new Map()}]))
  const pending=pendingExamItems()
  for(const e of state.log) {
    if(pending.has(e.c)) continue
    if(!['wrong','helped','fixed','solo','skipped'].includes(e.s)) continue
    const [type,kind,id]=e.c.split(':')
    if(!['compose','assess'].includes(type)) continue
    const row=rows.get(kind+':'+id)
    if(!row) continue
    row.evidence.set(e.c,e)
  }
  let attempted=0, repeated=0
  const weak=[]
  for(const row of rows.values()) {
    const entries=[...row.evidence.values()].sort((a,b)=>a.t-b.t)
    if(!entries.length) continue
    attempted++
    const last=entries.at(-1)
    if(last.s!=='solo') weak.push({...row,t:last.t})
    else if(entries.some(e=>e.s==='solo'&&last.t-e.t>=DAY)) repeated++
  }
  return {attempted,repeated,weak:weak.sort((a,b)=>b.t-a.t)}
}
function grammarPanel() {
  const {attempted,repeated,weak}=grammarProgress()
  const status=attempted?'<details class="card"'+(weak.length?' open':'')+'><summary>نوشتن در دو موقعیت • '+fa(repeated)+' از '+fa(attempted)+' درس تمرین‌شده</summary>'+
    '<p>برای هر درس، آخرین پاسخ به هر موقعیت نوشتاری را می‌سنجیم. دو موقعیت متفاوت با پاسخ مستقل و فاصلهٔ دست‌کم ۲۴ ساعت، به شرط موفقیت در آخرین نوبت. این عدد نمرهٔ تسلط نیست.</p>'+
    (weak.length?'<h3>آخرین پاسخ مستقل نبود • '+fa(weak.length)+' درس</h3>'+weak.slice(0,4).map(({k,id})=>{
      const g=topicParent(k,id)
      return '<div class="line"><b>'+esc(topicData(k,id).title)+'</b><div class="row">'+
        focusButton('p.'+k+'.'+id,'تمرین دوباره')+btn('مرور توضیح','go',['gram','g'+g],'quiet')+'</div></div>'
    }).join(''):'')+'</details>':''
  return status+'<section class="card"><h2>از شاهد تا جملهٔ تازه</h2>'+
    '<p>اگر تازه شروع کرده‌ای، دو تمرین L0 را به ترتیب انجام بده. اول از روی یک شاهد دلیل بیاور، بعد با دو تغییر جمله بساز. در پایان توضیحت را با تحلیل پیشنهادی بسنج.</p>'+
    clinicButtons()+'</section>'
}
function retrySteps(kind,id) {
  const item=topicData(kind,id)
  return [{title:'بدون نگاه به جواب قبلی بنویس',q:newCase(kind,id)},
    production({title:item.title,task:kind==='gram'?item.work.task:item.task},
      '<details><summary>یادآوری قاعده</summary><p>'+esc(item.note||item.text)+'</p></details>')]
}

function syntaxWitness(id) {
  if(id==='clockcase') {
    const d=C.dlg.find(d=>d.id==='5.1')
    return '<div class="line witness"><small>شنیدن ساعت • گفت‌وگوی عراقی ۵.۱، سطر دوم</small>'+
      say(lineClip(d,1),'شنیدن زمان')+
      '<p>ساعت چند است؟ برای گفتنِ ساعت سه به فصیح، خود ساعت را یک بار در آغاز جمله و یک بار بعد از في بگو.</p>'+
      '<details><summary>متن و مقایسه</summary>'+ar(d.lines[1][1],'focus-word')+
      '<p>سه و نیم به اضافهٔ پنج دقیقه، یعنی ۳ و ۳۵ دقیقه. در مثال‌های فصیح فقط ساعت سه را در نظر بگیر.</p>'+
      ar('السَّاعَةُ الثَّالِثَةُ. • فِي السَّاعَةِ الثَّالِثَةِ.')+
      '<p>در اعلامِ ساعت هر دو واژه مرفوع‌اند. پس از في اسم مجرور است و صفت نیز از آن پیروی می‌کند. در بازگویی ضبط عراقی، حرکت‌های پایانی فصیح را به جمله اضافه نکن.</p>'+
      btn('تمرین گفتن زمان','go',['clock'],'quiet')+'</details></div>'
  }
  return verseWitness(syntaxWitnesses[id])
}
function workshopWitness(id) {
  if(!workshopClips[id]) return verseWitness(workshopVerses[id])
  const [clip,question,why]=workshopClips[id]
  const source=listeningItem(clip)
  return '<div class="line witness"><small>گفتار عراقی • شهر نامشخص • '+esc(clip)+'</small>'+
    say('o_'+clip,'شنیدن شاهد')+'<p>'+esc(question)+'</p>'+
    '<details><summary>رونویسی و تحلیل</summary>'+ar(source.ar)+'<p>'+esc(why)+'</p>'+
    btn('منبع و تمرین شنیداری','open',['listen',clip],'quiet')+'</details></div>'
}
function verseWitness(item) {
  if(!item) return ''
  const [s,a,start,end,target,question,analysis]=item
  const words=ayahWords(s,a)
  return '<div class="line witness"><small>تحلیل شاهد • '+esc(SURA[s-1])+'، آیهٔ '+fa(a)+'</small>'+
    ar(words.slice(start-1,end).join(' '),'focus-word')+
    '<p>'+esc(question)+'</p><details><summary>مقایسه با تحلیل پیشنهادی</summary><p>'+esc(analysis)+'</p>'+
    '<div class="row">'+btn('بررسی '+ar(words[target-1]),'word',[s,a,target-1],'chip')+
    btn('آیه در بافت','go',['quran',s+':'+a],'quiet')+
    link('https://corpus.quran.com/wordbyword.jsp?chapter='+s+'&verse='+a,'تحلیل واژه‌ها در پیکره ↗')+
    '</div></details></div>'
}
