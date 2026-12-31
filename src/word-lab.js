'use strict'
// Course lookup and reading are intentionally separate from the historical dictionaries.
const usages=txRows(usagePairs)
const wordForms=txRows(formationTasks)
const wordPractice=txRows(guidedWords)
function guidedWord(key){
  const [ask,forms,why]=wordPractice.get(key)
  const [a,...also]=forms.replace(/^\*/,'').split('/')
  return {ask,forms,why,a,also,contextual:true,txMarks:forms.startsWith('*')}
}
const spokenWords=txRows(dialectTasks)
const familyKey=k=>['فردوس','خوش'].includes(k)?'کلید واژه':'ریشه'
const wordLink=(q='',label='واژه‌نامه')=>btn(esc(label),'go',['lexicon','@words/'+q],'quiet')
const familyLink=(id='',label='واژه‌شناسی')=>btn(esc(label),'go',['lexicon','@family/'+id],'quiet')
const bookLink=(q,label='شش معجم')=>btn(esc(label),'go',['lexicon',q||'@books'],'quiet')
const toQuiz=()=>btn(state.quizzes.words?'ادامهٔ آزمون واژه':'آزمون واژه','go',['lexicon','@quiz'],'quiet')
const wordTabs=active=>'<div class="tabs lex-tabs word-tabs">'+[
  ['@words/','واژه‌نامه'],['@family/','واژه‌شناسی'],['@books','معجم عربی'],['@mine','واژه‌های من'],['@quiz','آزمون']
].map(([route,label])=>btn(label,'go',['lexicon',route],active===route?'on':'')).join('')+'</div>'
const useTitle=key=>[usages.get(key)[0],usages.get(key)[3]].join(' و ')
const usePairs=key=>{
  const row=usages.get(key)
  return '<div class="word-pair">'+[0,3].map(n=>'<div><b lang="ar">'+esc(row[n])+'</b><p>'+esc(row[n+1])+'</p>'+ar(row[n+2])+
    btn('ساخت کارت','cardFrom',[row[n],row[n+1]],'chip')+'</div>').join('')+'</div><p>'+esc(row[6])+'</p>'
}
function familyPage(id){
  const head='<h1>واژه‌شناسی</h1>'+wordTabs('@family/')
  if(!usages.has(id))return head+'<p>دو کاربرد را در جمله مقایسه کن، سپس خودت یک واژه بساز. بعضی جفت‌ها نزدیک‌معنا هستند و ریشهٔ مشترک ندارند.</p>'+
    '<div class="row">'+wordLink()+btn('شاهد قرآنی','go',['lab','root'],'quiet')+btn('خاستگاه تاریخی','go',['lab','ety'],'quiet')+toQuiz()+'</div>'+
    '<div class="word-grid">'+[...usages].map(([key,row])=>btn('<span lang="ar">'+esc(useTitle(key))+'</span><small>'+esc(row[1])+' · '+esc(row[4])+'</small>','go',['lexicon','@family/'+key],'word-pick')).join('')+'</div>'
  const {ask,forms,why}=guidedWord(id)
  const item=C.lex.find(x=>x.root===id)
  const root=lexAliases[id]||id
  return head+familyLink('','همهٔ مقایسه‌ها')+card(familyKey(id)+' · '+rootLetters(id),usePairs(id)+
    '<div class="row">'+wordLink(id,'واژه‌های مرتبط')+bookLink(root)+
    (roots().has(root)?btn('شواهد قرآن','go',['lab','root/'+root],'quiet'):'')+
    (item?btn('خانواده و خاستگاه','go',['lab','ety/'+id],'quiet'):'')+sensesForRoot(root)+'</div>')+
    card('حالا خودت بساز','<p>'+esc(ask)+'</p><form data-do="wordTry" data-family="'+esc(id)+'"><div class="row"><input class="grow ar" name="v" aria-label="پاسخ تمرینی" maxlength="90" required><button class="primary">بررسی</button></div>'+ (forms.startsWith('*')?markPad():'')+'</form><div role="status" id="wordFeedback"></div>'+
    '<details><summary>دیدن پاسخ و دلیل</summary>'+ar(forms.replace(/^\*/,''))+'<p>'+esc(why)+'</p></details><small>تمرین بدون نمره است.</small>')+toQuiz()
}
actions.wordTry=(data,form)=>{
  const key=form.dataset.family,q=guidedWord(key),v=data.get('v').trim()
  const ok=correct(q,v)
  $('#wordFeedback').innerHTML=ok?'<p class="note good">درست است. '+esc(q.why)+'</p>':
    '<p class="note">'+(q.txMarks&&norm(q.a)===norm(v)?'حروف درست‌اند. حرکت‌های خواسته‌شده را بررسی کن.':'یک بار دیگر به ساخت واژه نگاه کن. '+esc(q.why))+'</p>'
  rememberTrial('word-form',key,v,ok)
}

// Strip only common affixes and accept a candidate only against a known entry.
// Keep exact written forms ahead of every speculative segmentation.
function wordBases(w){
  const t=lexKey(w),set=new Set([t])
  if(t.startsWith('ال')&&t.length>=4)set.add(t.slice(2))
  if(t.includes('ئ'))set.add(t.replace(/ئ/g,'ؤ'))
  if(t.length<4||/\s/.test(w.trim()))return set
  for(const prefix of ['وال','فال','بال','كال','لل','وبال','ولل','وب','ول','فب','فل','ال','و','ف','ب','ل']){
    if(t.startsWith(prefix)&&t.length>=prefix.length+3)set.add(t.slice(prefix.length))
  }
  for(const s of [...set])for(const suffix of ['هما','هم','هن','كم','نا','ها','ه','ك','ي']){
    if(s.endsWith(suffix)&&s.length>=suffix.length+3&&!(suffix==='ك'&&w.endsWith('ک'))){
      const stem=s.slice(0,-suffix.length)
      set.add(stem)
      if(stem.endsWith('ت'))set.add(stem.slice(0,-1)+'ة')
    }
  }
  // Look for attested singulars, including a restored ة for the feminine plural.
  for(const word of [...set]){
    const plural=word.match(/^(.{3,}?)(تان|تين|ون|ين|ان|ات)$/u)
    if(plural){
      const [,stem,ending]=plural
      if(['ات','تان','تين'].includes(ending))set.add(stem+'ة')
      set.add(stem)
    }
    if(word.includes('ئ'))set.add(word.replace(/ئ/g,'ؤ'))
  }
  return set
}
// Match whole words or an attached conjunction, not a fragment of another word.
function wordInLine(sentence,word){
  const tokens=s=>lexFold(s).match(/[\p{L}\p{N}]+/gu)||[]
  const parts=tokens(word),line=tokens(sentence)
  return parts.length>0&&line.some((_,i)=>parts.every((w,j)=>line[i+j]===w||(!j&&line[i]==='و'+w)))
}
let studyIndex
function studyWords(){
  if(studyIndex)return studyIndex
  wordBank ||= courseWords()
  const vocab=new Map(allVocab().map(v=>[v.id,v]))
  const entries=new Map()
  function add(key,x,extra={}){
    const id=JSON.stringify([strict(x.word),x.gloss,x.source,extra.standard])
    if(entries.has(id))return
    const terms=[x.word,extra.standard,x.gloss,x.root].map(v=>lexKey(v||''))
    entries.set(id,{...x,...extra,key,terms})
  }
  for(const [key,x] of wordBank){
    const [kind,id,pos]=key.split(':')
    let extra={}
    if(kind==='v'){
      const v=vocab.get(key)
      const n=v.d.lines.findIndex(l=>wordInLine(l[1],x.word))
      extra={standard:v.ms,context:n<0?'':v.d.lines[n][1],translation:n<0?'':v.d.lines[n][2],
        clip:n<0?null:lineClip(v.d,n),lesson:['speak',id]}
    }
    if(kind==='h')extra={clip:'o_'+id,lesson:['listen',id],translation:listeningItem(id).fa}
    if(kind==='w')extra={lesson:['read',pos]}
    if(kind==='q')extra={lesson:['sura',id]}
    if(kind==='m')extra={lesson:['verb',id+'-'+key.split(':')[3]]}
    if(kind==='t'){
      const t=C.texts.find(t=>t.id===id)
      const line=t.lines.find(l=>wordInLine(l[0],x.word))
      extra={lesson:['text',id],context:line?.[0]||'',translation:line?.[1]||''}
    }
    if(kind==='r')extra={lesson:['root',id],pattern:x.context,context:''}
    add(key,x,extra)
  }
  for(const [key,row] of usages)for(const n of [0,3]){
    const root=n===3&&key==='صرط'?'طرق':['خوش','فردوس'].includes(key)?'':key
    add('usage:'+key+':'+n,{word:row[n],gloss:row[n+1],root,source:'واژه‌شناسی',context:row[n+2]},{family:key})
  }
  for(const [word,[gloss,root,context,note]] of txRows(lookupGlosses)){
    add('gloss:'+word,{word,gloss,root,context,note,source:'راهنمای معجم'})
  }
  studyIndex=[...entries.values()]
  return studyIndex
}
function wordSearch(q,source=''){
  const key=lexKey(q), bases=wordBases(q),base=key.replace(/^[وف]?[بك]?ال(?=..)/,'')
  const out=[]
  for(const row of studyWords()){
    if(source&&row.source!==source)continue
    const [word,standard,meaning,root]=row.terms
    const rank=!key?0:strict(row.word)===strict(q)?0:word===key?1:word===base?1.5:standard===key?2:meaning===key?3:
      root===key?4:bases.has(word)&&word.length>=2?5:word.startsWith(key)||standard.startsWith(key)?6:
      meaning.includes(key)?7:word.includes(key)||standard.includes(key)?8:99
    if(rank<99)out.push({row,rank})
  }
  return out.sort((a,b)=>a.rank-b.rank||(a.rank===5?b.row.terms[0].length-a.row.terms[0].length:0))
}
function wordRow({row:x,rank}){
  const family=x.family||(usages.has(x.root)?x.root:null)
  return '<article class="word-entry"><div class="row"><strong lang="ar">'+esc(x.word)+'</strong><small>'+esc(x.source)+(rank===5?' · صورت احتمالی':'')+'</small></div>'+
    '<div>'+esc(x.gloss)+'</div>'+(x.standard?'<div>فصیح · '+ar(x.standard)+'</div>':'')+
    (x.root?'<small>'+familyKey(x.root)+' · '+esc(rootLetters(x.root))+' '+esc(x.pattern||'')+'</small>':'')+
    '<details><summary>کاربرد و تمرین</summary>'+(x.context?ar(x.context):'')+
    (x.note?'<p>'+esc(x.note)+'</p>':'')+(x.translation?'<p>'+esc(x.translation)+'</p>':'')+(x.clip?say(x.clip,'شنیدن در جمله'):wordSamples(x.word))+
    '<div class="row">'+btn('ساخت کارت','cardFrom',[x.word,x.gloss],'chip')+
    (family?familyLink(family,'مقایسه در جمله'):'')+(x.lesson?btn('درس','open',x.lesson,'quiet'):'')+
    bookLink(x.root||x.word)+(x.root&&roots().has(x.root)?btn('شواهد قرآن','go',['lab','root/'+x.root],'quiet'):'')+
    '</div></details></article>'
}
function studyDictionary(q){
  const sources=new Set(studyWords().map(x=>x.source))
  return '<h1>واژه‌نامه</h1>'+wordTabs('@words/')+
    '<form id="studySearch" class="card" data-do="studyFind" role="search"><label for="wordQ">عربی، فارسی، بغدادی یا ریشه</label>'+
    '<div class="row"><input id="wordQ" name="query" class="grow" type="search" dir="auto" placeholder="مثلاً کتابخانه، باچر، مکتوب" maxlength="90" value="'+esc(q)+'"><button class="primary">بیاب</button></div>'+
    '<select name="source" aria-label="فیلتر واژه"><option value="">همهٔ بخش‌ها</option>'+[...sources].map(s=>'<option>'+esc(s)+'</option>').join('')+'</select></form>'+
    '<div class="row">'+['أصمّ','کتابخانه','عَالِم','وين','دَیْن','پس‌فردا'].map(w=>btn(w,'studyExample',[w],'chip')).join('')+'</div>'+
    mineReviewButton()+'<div id="lexSelection"></div><div id="studyMatches" aria-live="polite"></div>'
}
actions.studyExample=word=>{const f=$('#studySearch');f.elements.query.value=word;f.elements.source.value='';showStudy(f)}
actions.studyFind=(_,f)=>{
  showStudy(f,true)
  f.elements.query.blur()
  $('#studyMatches').scrollIntoView({block:'start'})
}
function studyBooks(box,q){
  if(!box?.isConnected)return
  const list=lexLookup(q)
  if(!list.length&&wordSearch(q).length){box.remove();return}
  box.innerHTML=list.length?'<div class="row"><b>معجم عربی</b>'+bookLink(q,'همهٔ نتایج · '+fa(list.length))+'</div>'+
    list.slice(0,3).map(hit=>lexPreview(hit,q)).join(''):
    '<p>این املا در فهرست معجم‌ها پیدا نشد. برای عبارت یا بخشی از یک واژه، جست‌وجو در متن را امتحان کن.</p>'+bookLink(q,'رفتن به معجم')
}
function showStudy(f,submit=false){
  clearTimeout(f.pending)
  const q=f.elements.query.value.trim(),s=f.elements.source.value,b=$('#studyMatches')
  if(q&&!lexKey(q)){b.textContent='یک واژه یا بخشی از آن را بنویس.';return}
  const list=wordSearch(q,s)
  const family=list.find(x=>x.row.family&&x.rank<=5)?.row.family
  const total=fa(list.length)
  const preview=!s&&lexKey(q).length>=2&&!/\s/.test(q)&&(!list.length||list[0].rank>5||list.some(x=>x.row.note&&x.rank<=5)||submit)
  const books='<div id="studyBooks" aria-live="polite"></div>'
  const page=n=>{
    b.innerHTML=(!q&&!s?card('چرا یک املا دو معنی دارد؟',ar('سألتُ عالِماً عن العالَم.')+familyLink('علم','عَالِم یا عَالَم؟')+toQuiz(),'word-feature'):'')+
      '<div class="row"><b>'+(list.length?total+' کاربرد آموزشی':'جست‌وجوی واژه')+'</b>'+(q&&family?familyLink(family,'تفاوت کاربردها'):'')+(q?bookLink(q):'')+'</div>'+
      (preview&&!n&&list.length&&list[0].rank>5?books:'')+
      (list.length?list.slice(n,n+10).map(wordRow).join(''):preview?'':'<p>در این بخش پیدا نشد. جست‌وجو را با صورت ساده‌تر یا در معجم عربی ادامه بده.</p>')+
      (preview&&!n&&(!list.length||list[0].rank<=5)?books:'')+
      '<div class="row">'+(n?'<button id="wordPrev">قبلی</button>':'')+(n+10<list.length?'<button id="wordNext">بعدی</button>':'')+'</div>'
    const box=$('#studyBooks',b)
    if(box){
      if(submit)studyBooks(box,q)
      else f.pending=setTimeout(()=>studyBooks(box,q),260)
    }
    const move=i=>{page(i); b.scrollIntoView({block:'start'})}
    $('#wordPrev')?.addEventListener('click',()=>move(n-10))
    $('#wordNext')?.addEventListener('click',()=>move(n+10))
  }
  page(0)
}
function studyStart(){
  const form=$('#studySearch')
  form.oninput=()=>showStudy(form)
  showStudy(form)
}
