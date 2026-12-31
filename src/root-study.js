'use strict'
const rootFiles=txRows(rootStudies)
const rootLink=(key='',label='ریشه‌شناسی')=>btn(esc(label),'go',['lab',key?'ety/'+key:'ety'],'quiet')
function rootFileKey(root){
  return root==='فردس'?'فردوس':root
}
function studySources(key){
  const main=lexAliases[key]||key
  const rows=lexMatches(main,'','root').exact
  if(key==='صلو')rows.push(...lexMatches('صلي','','root').exact)
  const order=['maqayis','misbah','mukhtar','mufradat','lisan','qamus']
  const priority={قرأ:'mufradat',فردوس:'mukhtar',خرج:'mukhtar',صلو:'mukhtar'}[key]
  const rank=r=>r.book[0]===priority?-1:order.indexOf(r.book[0])
  return rows.filter(row=>row.root===main||key==='صلو'&&row.root==='صلي').sort((a,b)=>rank(a)-rank(b))
}
function evidenceLine(row,key){
  const text=lexText(row)
  const phrase=key==='قرأ'?'القراءة':key==='صمم'&&row.book[0]==='misbah'?'فالذكر':key==='صلو'?'الصلاة':''
  const pos=phrase?text.indexOf(phrase):-1
  const start=Math.max(0,pos-32)
  const part=text.slice(start,start+160)
  const excerpt=(start?'… ':'')+part+(text.length>start+part.length?' …':'')
  return lexEntry(row,excerpt,phrase&&pos>=0?phrase:row.head)
}
function rootChoices(query){
  const key=lexKey(query),bases=wordBases(query)
  if(!key)return []
  const possible=new Set(plausibleRoots(query).map(rootFileKey))
  const matched=new Set(),other=new Set(),translations=new Set()
  for(const [id,[example]] of rootFiles){
    if(lexKey(id)===key||bases.has(lexKey(example))||lexAliases[id]===key)matched.add(id)
  }
  for(const {row,rank} of wordSearch(query)){
    const root=rootFileKey(row.root||row.family)
    if(!root)continue
    if(rank===3||rank===7){
      if(row.gloss.split(/[،,]/).some(x=>lexKey(x)===key))translations.add(root)
    }else if(rank<=5)possible.add(root)
  }
  for(const r of QURAN.roots)if(r&&lexKey(r)===key)possible.add(rootFileKey(r))
  for(const row of lexMatches(query).exact)if(row.root)possible.add(rootFileKey(row.root))
  for(const hit of lexLookup(query)){
    if(hit.rank===2&&hit.row.root)other.add(rootFileKey(hit.row.root))
  }
  return [...new Set([...matched,...possible,...(matched.size||possible.size?[]:[...translations,...other])])]
}
function rootSearchBox(){
  return '<form data-do="findFamily" class="row" role="search"><input class="grow" dir="auto" aria-label="واژه یا ریشه" name="q" placeholder="أصمّ، مکتوب، يَعِدُ، ناشنوا" required maxlength="60"><button class="primary">کاوش</button></form>'+
    '<div class="row">'+['صمم','قول','فردوس','حمد'].map(k=>rootLink(k,rootFiles.get(k)[0])).join('')+'</div><div id="familyResults" role="status"></div>'
}
actions.findFamily=(data,form)=>{
  const query=data.get('q').trim(),keys=rootChoices(query),out=$('#familyResults')
  if(keys.length===1)return go('lab','ety/'+keys[0])
  out.innerHTML='<p>'+(keys.length?'چند کلید احتمالی پیدا شد. با توجه به معنی و صورت واژه انتخاب کن.':'تحلیل قابل اتکا پیدا نشد. واژه را در متن معجم یا واژه‌نامه بررسی کن.')+'</p>'+
    keys.map(k=>rootLink(k,rootLetters(k)+(rootFiles.has(k)?' · '+rootFiles.get(k)[0]:''))).join('')+wordLink(query)+bookLink(query)
  out.scrollIntoView({block:'center'})
}
function rootPractice(key){
  const [,,,prompt,forms]=rootFiles.get(key)
  return '<form class="root-try" data-do="rootTry" data-family="'+esc(key)+'"><p>'+esc(prompt)+'</p>'+
    '<div class="row"><input name="v" class="grow ar" aria-label="پاسخ ریشه" required maxlength="100"><button class="primary">بررسی</button></div>'+
    (forms.startsWith('*')?markPad():'')+'<div role="status"></div></form>'
}
actions.rootTry=(data,form)=>{
  const key=form.dataset.family,[,,,,answer,why]=rootFiles.get(key)
  const value=data.get('v').trim(),marked=answer.startsWith('*'),model=answer.replace(/^\*/,'')
  if(!norm(value))return
  const ok=txNorm(value,marked)===txNorm(model,marked)
  const status=$('[role=status]',form)
  const again=form.dataset.tried==='yes'
  rememberTrial('root-build',key,value,ok&&!again?true:ok?null:false)
  form.dataset.tried='yes'
  if(ok){
    status.innerHTML='<p class="note good">'+(again?'اصلاح درست بود. ':'درست است. ')+esc(why)+'</p>'
    form.querySelectorAll('input,button').forEach(el=>el.disabled=true)
  }else{
    status.innerHTML='<p class="note">'+(marked&&norm(value)===norm(model)?'حرکت‌ها و تشدید را بررسی کن.':esc(why))+'</p>'+
      (again?'<p>نمونه · '+ar(model)+'</p>':'<small>یک بار دیگر تلاش کن.</small>')
  }
}
function rootList(){
  const rows=[...rootFiles],done=rows.filter(([k])=>trialRecord('root-build',k)?.ok===true)
  const retry=rows.filter(([k])=>trialRecord('root-build',k)&&trialRecord('root-build',k).ok!==true)
  return '<h2>ریشه‌شناسی و ساخت واژه</h2>'+rootSearchBox()+
    '<p>در ۶۰ پرونده صورت واژه را باز کن، دو گزارش معجم را با هم بسنج و واژه‌ای بساز. برای کلیدهای دیگر، شواهد موجود را مستقیم می‌بینی. اشتراک حروف به تنهایی مسیر وام‌گیری را نشان نمی‌دهد.</p>'+
    '<small>آخرین تمرین درست در تلاش اول · '+fa(done.length)+' از '+fa(rows.length)+' · تمرین‌ها بدون نمره‌اند.</small>'+
    (retry.length?card('برای تمرین دوباره',retry.map(([key,row])=>rootLink(key,row[0])).join('')):'')+
    '<div class="word-grid">'+rows.map(([key,[example]])=>btn(ar(example)+'<small>'+familyKey(key)+' · '+esc(rootLetters(key))+'</small>','go',['lab','ety/'+key],'word-pick')).join('')+'</div>'
}
function rootStudy(key){
  if(!key)return rootList()
  key=rootFileKey(key)
  const record=rootFiles.get(key),x=C.lex.find(x=>x.root===key)
  const root=lexAliases[key]||key,sources=studySources(key),q=roots().get(root)
  const course=topicOf.has('root:'+key)?'root:'+key:null
  const related=studyWords().filter(w=>w.root===key||w.family===key)
  const labels=[...new Set(related.map(w=>w.word))].slice(0,9)
  const first=record?card('ساخت واژه',ar(record[0],'focus-word')+'<p>'+esc(record[1])+'</p>'):''
  return rootLink('','همهٔ پرونده‌ها')+'<h2>'+familyKey(key)+' · '+esc(rootLetters(key))+'</h2>'+first+
    (labels.length?'<div class="row">'+labels.map(w=>wordLink(w,w)).join('')+'</div>':'')+
    (record?card('حالا خودت بساز',rootPractice(key)):'')+
    card('شاهدهای معجم',(record?'<p>'+esc(record[2])+'</p>':'')+
      (sources.length?'<small>برای دیدن متن کامل و مقایسه، مدخل را باز کن. برچسب‌های هر کتاب ممکن است متفاوت باشند.</small><div id="lexSelection"></div>'+
        sources.slice(0,2).map(row=>evidenceLine(row,key)).join('')+
        (sources.length>2?'<details><summary>شاهدهای دیگر · '+fa(sources.length-2)+'</summary>'+sources.slice(2).map(row=>lexEntry(row)).join('')+'</details>':''):
        '<p>برای این کلید مدخل مستقیمی پیدا نشد.</p>')+
      '<div class="row">'+bookLink(root)+wordLink(key)+(usages.has(key)?familyLink(key,'مقایسهٔ کاربردها'):'')+'</div>')+
    (q?card('کاربرد قرآنی', [...q].sort((a,b)=>b[1][0]-a[1][0]).slice(0,4).map(([lemma,[count,s,a]])=>
      '<div class="line">'+ar(lemma)+' · '+fa(count)+' بار '+btn('شاهد · '+SURA[s-1]+' '+fa(a),'go',['quran',s+':'+a],'chip')+'</div>').join('')+
      btn('مقایسهٔ دو آیه','go',['lab','root/'+root],'primary')):'')+
    (x?card('خانواده و خاستگاه',rootCard(x,true)):'<p class="note">برای این مدخل گزارش تاریخی مستقلی دربارهٔ زبان مبدأ یا زمان پیدایش ارائه نشده است.</p>')+
    sensesForRoot(root)+(course?btn('درس خانواده','open',course.split(':'),'primary'):'')+rootSearchBox()
}

const meaningCases=txRows(senseTrials+'\n'+l4Meanings)
function meaningTrial(id){
  if(!meaningCases.has(id))return ''
  const [prompt,first,other]=meaningCases.get(id)
  const options=mix([first,other],id)
  return '<section class="discover sense-trial"><small>برداشت اول · بدون نمره</small><h3>'+esc(prompt)+'</h3>'+
    '<div class="row">'+options.map(x=>btn(ar(x),'meaningPick',[id,x],'chip')).join('')+'</div><div class="meaning-result" role="status"></div></section>'
}
actions.meaningPick=(id,value,b)=>{
  const [,first,,why,change,sample]=meaningCases.get(id)
  const box=b.closest('.sense-trial')
  for(const item of $$('button',box))item.disabled=true
  rememberTrial('meaning-choice',id,value)
  $('.meaning-result',box).innerHTML='<p>'+esc(value===first?'با سرنخ این موقعیت سازگار است. ':'انتخاب پیشنهادی در این بافت · '+first+' ')+esc(why)+'</p>'+
    '<p>'+esc(change)+'</p><details><summary>مقایسه با پاسخ</summary>'+ar(sample)+'</details>'
}
function meaningCatalog(){
  return '<form class="row" data-do="meaningSearch"><input class="grow" type="search" name="term" dir="auto" aria-label="جست‌وجوی مقایسه" placeholder="مثلاً صبر، عالِم، کتابخانه"><button>بیاب</button></form>'+
    '<div id="meaningList">'+meaningRows('')+'</div>'
}
actions.meaningSearch=(data,form)=>{
  const list=$('#meaningList')
  list.innerHTML=meaningRows(data.get('term').trim())
  list.scrollIntoView({block:'start'})
}
function meaningRows(query){
  const key=lexKey(query)
  const pairs=[...usages].filter(([k,row])=>[k,...row.slice(0,6)].some(s=>lexKey(s).includes(key)))
  const topics=C.senses.filter(t=>[t.title,...senseRoots(t),...t.models.flatMap(m=>[m.fa,m.parts.join('')])].some(s=>lexKey(s).includes(key)))
  const group=(title,rows)=>rows.length?'<h3>'+title+' · '+fa(rows.length)+'</h3><div class="word-grid">'+rows.join('')+'</div>':''
  const buttons=items=>items.map(t=>btn(esc(t.title)+'<small>'+esc(t.level)+'</small>','go',['lab','context/'+t.id],'word-pick'))
  return group('معنا و استدلال در فصل سه و چهار',buttons(topics.filter(t=>meaningCases.has(t.id))))+
    group('مقایسه و ساخت واژه',pairs.map(([k,row])=>btn(ar(useTitle(k))+'<small>'+esc(row[1])+' · '+esc(row[4])+'</small>','go',['lexicon','@family/'+k],'word-pick')))+
    group('واژه در بافت در فصل‌های دیگر',buttons(topics.filter(t=>!meaningCases.has(t.id))))||
    '<p>مقایسه‌ای پیدا نشد.</p>'+wordLink(query)+bookLink(query)+rootLink()
}
