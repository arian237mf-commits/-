'use strict'
// Test tasks are built independently of UNIT.steps. Grammar stimuli never enter the
// practice, flashcard or handout pools. Source exercises use the original recording or
// text but ask for a different operation. Keys and round drive draft reconstruction.
const examVerbs = {
  كتب:['طلب','نُسْخَةً','درخواست نسخه'],درس:['رسم','خَرِيطَةً','کشیدن نقشه'],
  دخل:['سكن','فِي بَغْدَادَ','سکونت در بغداد'],خرج:['ترك','رِسَالَةً','گذاشتن پیام'],
  ذهب:['بحث','عَنْ طَرِيقٍ','جست‌وجوی مسیر'],فتح:['جمع','مَعْلُومَاتٍ','گردآوری اطلاعات'],
  جلس:['نزل','هُنَا','پیاده شدن اینجا'],رجع:['حمل','صُنْدُوقًا','حمل صندوق'],
  علم:['حفظ','رَقْمًا','به خاطر سپردن عدد'],سمع:['ركب','قِطَارًا','سوار قطار شدن'],
  شرب:['لبس','مِعْطَفًا','پوشیدن پالتو'],عمل:['لعب','هُنَا','اینجا بازی کردن'],
  فهم:['فرح','بِالنَّجَاحِ','شاد شدن از موفقیت'],كرم:['قرب','مِنَ الْهَدَفِ','نزدیک بودن به هدف'],
  قول:['صوم','غَدًا','روزه گرفتن'],بيع:['سير','بِبُطْءٍ','آهسته رفتن'],
  وعد:['وصف','طَرِيقًا','توصیف یک راه'],دعو:['تلو','آيَةً','خواندن یک آیه'],
  رمي:['بني','جِسْرًا','ساختن پل'],كون:['قوم','مُبَكِّرًا','زود برخاستن']
}
function examVerb(id,turn) {
  const [base,t]=id.split('-'), [r,object,meaning]=examVerbs[base]
  const persons=t==='imperative'?COMMANDS:PERSONS, p=persons[turn%persons.length]
  const word=inflect(r,1,t,p)
  const target=word.replace(/([َُِْ]ّ?|ّ[َُِْ])$/u,'$1^')
  const phrase=base==='قول'&&t!=='imperative'?'يَوْمًا':object
  return writing('assess:verb:'+id+':'+turn,'در موقعیت «'+meaning+'» فعل '+TENSE[t]+' برای «'+PERSON[p]+'» از '+rootLetters(r)+
    ' بساز. بدون ضمیر جدا، فعل و سپس «'+phrase+'» را بنویس.',
    target+' '+phrase,WEAK[r]?.rule||'شناسهٔ '+PERSON[p]+' را در '+TENSE[t]+' با صورت پایهٔ '+inflect(r,1,'past','3MS')+' مقایسه کن.')
}
const readingProducts=[
  ['نَابَ','بَانَا','نَبَا'],['مَلِي','لِمَ','بَنِي'],['دَارِي','رِمَال','وُلِدَ'],
  ['سَكَنَ','تُرِكَ','مَسَكْتُ'],['عَمِلَ','هَدَمَ','سَأَلَ'],['مَرَّ','سَدَّ','عَلَّقَ'],
  ['خَرَجَا','حَمَلَا','جَلَسَا'],['فَرِحَ','شَرِبَ','قَطَعَ'],['ضَبَطَ','طَلَبَ','ظَهَرَ'],
  ['زَرَعَ','غَسَلَ','ثَبَتَ'],['طَالِبٌ','صَبَاحًا','صَدِيقٍ'],['الشَّمْعُ','الْبَحْرُ','الطِّينُ'],
  ['رَمَى','سَعَى','هُدَى'],['عَلَمٌ','قَلَمٌ','سَفَرٌ']
]
function testReading(id,turn) {
  const v=readingProducts[+id-1][turn%3], letters=v.match(/[^\p{M}]\p{M}*/gu)
  const blank=letters.findIndex(l=>l.length>1)
  const names={'َ':'فتحه','ِ':'کسره','ُ':'ضمه','ْ':'سکون','ّ':'تشدید','ً':'تنوین فتح','ٌ':'تنوین ضم','ٍ':'تنوین کسر'}
  const cue='حرف‌ها را به ترتیب وصل کن و واژه را با علامت‌های داده‌شده بنویس. '+letters.map(l=>l[0]+(l.length>1?' ('+[...l.slice(1)].map(m=>names[m]).join(' و ')+')':'')).join('، ')
  return writing('assess:read:'+id+':'+turn,cue,letters.map(l=>l.length>1?l+'^':l).join(''),'هنگام پیوستن، ترتیب حرف‌ها و محل هر حرکت حفظ می‌شود.','form',blank===0?'W':'G')
}
function excerptTask(c,source,meaning,index,audio) {
  const words=source.trim().split(/\s+/)
  const candidates=words.map((w,i)=>norm(w)?i:null).filter(n=>n!==null)
  if(!candidates.length) return
  const i=candidates[index%candidates.length]
  const a=words[i].replace(/[،,؛.!؟?«»]/g,'')
  words[i]='…'
  return {c,k:audio?'L':'R',audio,a,why:source+' • '+meaning,ask:
    (audio?'<p>ضبط را بشنو و کلمهٔ حذف‌شده را به املای آموزشی بنویس.</p>':'<p>با تکیه بر معنی، واژهٔ حذف‌شده از متن را بازسازی کن.</p><p>'+esc(meaning)+'</p>')+
    ar(words.join(' '),'focus-word')}
}
function sourceTask(kind,id,turn) {
  const c='assess:'+kind+':'+id+':'+turn
  if(kind==='field')return fieldQuestion(id,turn)
  if(kind==='l0') return zeroTest(id,turn);
  if(kind==='l4')return l4Case(id,turn)
  if(kind==='l3')return l3Case(id,turn)
  if(kind==='l2')return l2Case(id,turn)
  if(kind==='l1')return oneTest(id,turn)
  if(kind==='read') return testReading(id,turn)
  if(kind==='verb') return examVerb(id,turn)
  if(kind==='gram'||kind==='syntax') return newCase(kind,id,true,turn)
  if(kind==='speak'||kind==='exchange') {
    const d=kind==='speak'?C.dlg.find(d=>d.id===id):followUp(kind,id)
    const i=turn%d.lines.length, l=d.lines[i]
    return excerptTask(c,l.at(-2),l.at(-1),Math.floor(turn/d.lines.length),kind==='speak'?lineClip(d,i):null)
  }
  if(kind==='listen'||kind==='duet') {
    const clip=kind==='listen'?id:followUp(kind,id).clips[turn%2]
    const x=listeningItem(clip)
    return excerptTask(c,x.ar,x.fa,turn,'o_'+clip)
  }
  if(kind==='text') {
    const text=topicData('texts',id), lines=text.lines, l=lines[turn%lines.length]
    if (text.standard && turn%3===1) {
      const q=excerptTask(c,text.standard,'',Math.floor(turn/3))
      q.k='W'
      q.ask='<p>از روی این پیام، واژهٔ حذف‌شده از برگردان فصیح را بازسازی کن.</p>'+ar(l[0])+q.ask.slice(q.ask.indexOf('</p>')+4)
      q.why=text.standard
      return q
    }
    if (text.clip && turn%3===2) {
      const x=listeningItem(text.clip)
      return excerptTask(c,x.ar,x.fa,turn+2,'o_'+text.clip)
    }
    return excerptTask(c,l[0],l[1],Math.floor(turn/lines.length))
  }
  if(kind==='root') {
    const x=C.lex.find(x=>x.root===id), [a,meaning,pattern]=x.fam[turn%x.fam.length]
    const rootMarks=x.fam.some(([b])=>a!==b&&norm(a)===norm(b))
    const cue='<p>از خانوادهٔ '+ar(rootLetters(id))+' صورتِ متناظر با «'+esc(meaning)+'» را بنویس.</p><small>'+esc(pattern)+'</small>'
    return {c,k:'G',a,rootMarks,txMarks:rootMarks,ask:cue+(rootMarks?'<p>این املا چند خوانش دارد. همهٔ حرکت‌های الگوی بالا را بگذار، بدون تنوین یا حرکت اعرابی اضافه.</p>':''),why:x.core}
  }
  if(kind==='sura') {
    const x=C.suras.find(x=>x.id===id)
    const pairs=x.w.flatMap((line,j)=>line.map((meaning,i)=>[j,i,meaning]))
    const [j,i,meaning]=pairs[turn%pairs.length], words=ayahWords(+id,j+1)
    return {c,k:'R',a:simple(words[i]),ask:'<p>در آیه، واژهٔ متناظر با «'+esc(meaning)+'» را با حروف متصل به آن استخراج کن.</p>'+ar(words.join(' ')),why:meaning}
  }
  if(kind==='sense'||kind==='research') {
    const x=kind==='sense'?followUp(kind,id):topicData('research',id)
    const [s,a,i]=x.refs[turn%x.refs.length], words=ayahWords(s,a)
    const target=simple(words[i])
    return {c,k:'G',a:target,ask:'<p>در این شاهد از '+esc(SURA[s-1])+'، صورت وابسته به ریشهٔ '+ar(rootLetters(QURAN.roots[QURAN.suras[s-1][a-1][3][3*i]]))+' را با وندهایش استخراج کن.</p>'+ar(words.join(' ')),
      why:'جایگاه در آیه • '+fa(i+1)}
  }
}
function independentPool(kind,id,round) {
  const size=kind==='gram'||kind==='syntax'?1:kind==='verb'?4:3
  const seen=new Set()
  return Array.from({length:size},(_,i)=>sourceTask(kind,id,round+i)).filter(q=>{
    if(!q||!q.a) return false
    const key=[q.audio,q.ask,q.a].join('|')
    if(seen.has(key)) return false
    seen.add(key)
    return true
  }).map(q=>({title:'سنجش مستقل • '+UNIT[kind].info(id).title,q}))
}

// Separate diagnostic tasks. Older drafts continue with their original sequence.
const placementPrompts = [
  ['با هذا یا هذه و واژه‌های مجلة و مفيدة بگو «این یک مجلهٔ مفید است».','هَذِهِ مَجَلَّةٌ مُفِيدَةٌ','مجلة مؤنث است و صفت نکره با آن هماهنگ می‌شود.'],
  ['«دفترِ مدیر» را با مكتب و المدير بنویس. جرِ مدیر را نشان بده.','مَكْتَبُ الْمُدِيرِ^','مضاف‌الیه مجرور است.'],
  ['برای دو زن با هما و حاضرة بنویس «آن دو حاضرند».','هُمَا حَاضِرَتَانِ','خبرِ مثنی در رفع با الف می‌آید.'],
  ['دوستت را خطاب کن. با رَكِبَ و القطار، بدون ضمیر جدا بگو «تو (زن) سوار قطار شدی».','رَكِبْتِ^ الْقِطَارَ^','کسرهٔ تاء، مخاطب زن را مشخص می‌کند و قطار مفعول است.'],
  ['در جواب دعوت، با لن و حضر بنویس «شرکت نخواهیم کرد».','لَنْ نَحْضُرَ^','نصب فعل صحیح با فتحه ظاهر می‌شود.'],
  ['با إنّ و واژه‌های الطريق و طويل تأکید کن که راه طولانی است.','إِنَّ الطَّرِيقَ^ طَوِيلٌ^','اسم إنّ منصوب و خبر آن مرفوع است.'],
  ['به دو همکار با لا و نَسِيَ و الموعد بگو «قرار را فراموش نکنید».','لَا تَنْسَيَا الْمَوْعِدَ^','تَنْسَيَانِ در نهی با حذف نون مجزوم می‌شود.']
]
function diagnostic(part,previous=false) {
  if(part===0){
    if(previous)return ['6','9','12'].map(id=>testReading(id,2))
    return [
      {c:'diagnostic:cv',k:'L',audio:C.syllables['صُ'].id,optAr:true,ask:'<p>کدام آغاز را شنیدی؟</p>',a:'صُ',opts:['سُ','صُو','سُو'],why:'مصوّت کوتاه است و صاد پرحجم شنیده می‌شود.'},
      {c:'diagnostic:blend',k:'R',optAr:true,ask:'<p>کدام صورت را «حَدْ / دَ / ثَ» می‌خوانی؟</p>',a:'حَدَّثَ',opts:['حَدَثَ','حَادَثَ','حُدُوث'],why:'بخش اول با دال بسته می‌شود و بخش دوم با دال متحرک آغاز می‌شود.'},
      {c:'diagnostic:join',k:'R',ask:'<p>در خواندنِ پیوستهٔ وَالطَّرِيقِ بعد از واو چه می‌شنوی؟</p>',a:'طاء مشدد',opts:['همزهٔ قطع','لام آشکار','طاء کوتاه و بی‌تشدید'],why:'همزهٔ وصل در پیوستگی کنار می‌رود و لام در طاء ادغام می‌شود.'}
    ]
  }
  if(part===3) return C.dlg.slice(0,4).map(d=>sourceTask('speak',d.id,0))
  return placementPrompts.map((args,i)=>writing('diagnostic:'+i,...args)).slice(...(part===1?[0,3]:[3]))
}
