'use strict'
// Only offer production drills where the form has its own lexical gloss.
const babInfo = [null,
  { label:'ثلاثی مجرد', note:'معنا و حرکت میانی را با هم یاد بگیر. جَلَسَ «نشست» لازم است و فَتَحَ «باز کرد» مفعول می‌گیرد.', meanings:{كتب:'نوشت',علم:'دانست',خرج:'بیرون رفت'} },
  { label:'تفعیل • واداشتن یا شدت', note:'تشدید حرف دوم را بشنو. در عَلَّمَ کسی باعث یادگیری دیگری می‌شود. در قَطَّعَ تکرار یا شدت برش برجسته است.', meanings:{علم:'آموزش داد',درس:'تدریس کرد',قطع:'تکه‌تکه کرد',نزل:'پایین آورد',كبر:'بزرگ کرد'} },
  { label:'مفاعله • کنش با دیگری', note:'الف بعد از حرف اول می‌آید. كَاتَبَ به کسی نامه نوشتن است. این وزن همیشه به معنای کنش متقابلِ کامل نیست.', meanings:{كتب:'مکاتبه کرد',رسل:'نامه فرستاد',قبل:'ملاقات کرد',قتل:'جنگید',سعد:'کمک کرد'} },
  { label:'إفعال • سبب‌سازی', note:'همزهٔ قطع را در ماضی ببین. خَرَجَ یعنی خودش بیرون رفت و أَخْرَجَ یعنی چیزی یا کسی را بیرون آورد. أَعْلَمَ خبر دادن است، عَلَّمَ آموزش دادن.', meanings:{خرج:'بیرون آورد',دخل:'وارد کرد',علم:'خبر داد',نزل:'فرود آورد',رسل:'فرستاد',كرم:'گرامی داشت'} },
  { label:'تفعّل • کسب یا پذیرش', note:'تاء آغازین و تشدید میانی را با تفعیل بسنج. در تَعَلَّمَ فاعل خودش یادگیرنده است. در عَلَّمَ او به دیگری آموزش می‌دهد.', meanings:{علم:'یاد گرفت',قدم:'پیش رفت',حدث:'سخن گفت',ذكر:'به یاد آورد'} },
  { label:'تفاعل • دوسویگی', note:'در تَرَاسَلَ الصديقان دو دوست به هم نامه نوشتند. بعضی فعل‌ها مثل تَجَاهَلَ به معنای تظاهرند و به دو کنشگر نیاز ندارند.', meanings:{رسل:'با دیگری نامه ردوبدل کرد',كتب:'مکاتبهٔ متقابل کرد',جهل:'خود را به نادانی زد',قتل:'با دیگری جنگید'} },
  { label:'انفعال • پذیرفتن اثر', note:'كَسَرَ یعنی شکست و اِنْكَسَرَ یعنی شکست یا شکسته شد. دومی لازم است و با مجهولِ صَرفیِ كُسِرَ فرق دارد.', meanings:{كسر:'شکسته شد',فتح:'باز شد',قطع:'قطع شد',قلب:'واژگون شد'} },
  { label:'افتعال • مشارکت یا کسب', note:'تاء بعد از حرف اول ریشه می‌آید. در اِجْتَمَعَ به گرد هم آمدن و در اِكْتَسَبَ به کسب کردن می‌رسیم. در بعضی ریشه‌ها این تاء تغییر می‌کند.', meanings:{جمع:'گرد آمد',كسب:'کسب کرد',حمل:'تحمل کرد',قرب:'نزدیک شد',سمع:'گوش داد'} },
  { label:'افعِلال • رنگ و حالت', note:'تشدید در پایان است. اِحْمَرَّ یعنی سرخ شد. پیش از تاء فاعل، ادغام باز می‌شود. اِحْمَرَرْتُ یعنی سرخ شدم. نمونهٔ این جدول فقط ریشهٔ ح م ر است.', meanings:{حمر:'سرخ شد'} },
  { label:'استفعال • درخواست یا ارزیابی', note:'اِسْتَغْفَرَ طلب آمرزش کرد، ولی اِسْتَحْسَنَ چیزی را خوب دانست. در اِسْتَخْرَجَ معنی بیرون کشیدن است. معنی را از بافت بررسی کن.', meanings:{غفر:'آمرزش خواست',حسن:'پسندید',خرج:'استخراج کرد',عمل:'استفاده کرد',علم:'پرس‌وجو کرد',قبل:'استقبال کرد'} }
]
const babTitle = f => fa(f) + ' • ' + BAB[f] + ' • ' + babInfo[f].label
function babCard(f, controls = true) {
  const b = babInfo[f]
  return '<div class="model bab-card"><b>' + babTitle(f) + '</b><p>' + b.note + '</p><div class="row">' +
    Object.entries(b.meanings).map(([r,meaning]) => {
      const label = ar(inflect(r, f, 'past', '3MS')) + ' ' + meaning
      return controls ? btn(label,'openVerb',[r,f],'chip') : '<span>' + label + '</span>'
    }).join('') + '</div></div>'
}
function conjugationSteps(r, f, t, round, legacy=false) {
  const persons = t === 'imperative' ? COMMANDS : PERSONS
  const order = mix(persons, r + f + t)
  const title = drillTenses[t] + ' • ' + (f === 1 ? verbMeaning(r) : babInfo[f].meanings[r])
  const other = (f===1 ? bankRoots : Object.keys(babInfo[f].meanings)).find(x=>x!==r && WEAK[x]?.group===WEAK[r]?.group)
  const demo = other ? '<p>نمونه با فعلی دیگر • '+(f===1?verbMeaning(other):babInfo[f].meanings[other])+'</p><div class="tablewrap">'+conjTable(other,f,[t])+'</div>' :
    '<p>به الگوی ساخت و شناسه دقت کن. جدول کامل این فعل را در پایان می‌بینی.</p>'
  return [{ title, html: '<p>' + babTitle(f) + '</p><p>' + (t in TENSE ? WEAK[r]?.rule || babInfo[f].note :
      moodWhy(r,f,t,'3MS') + ' در مثنی، جمع مذکر و مخاطب زن مفرد، نونِ رفع می‌افتد. نون نسوه باقی می‌ماند.') +
    '</p>' + demo },
    ...Array.from({ length: 5 }, (_, i) => {
      const p = order[(round * 5 + i) % order.length]
      const write = (i + round) % 2 === 1 && (!legacy || t in TENSE) || (!legacy && !(t in TENSE))
      return { title: write ? 'بدون جدول بنویس' : 'شناسه را تشخیص بده',
        q: askVerb([r,f,t,p].join(':') + (write ? ':write' : '')) }
    }),
    production({title,task:'فعل را در جمله‌ای به کار ببر، بعد مخاطب یا فاعل را عوض کن و تفاوت دو صورت را توضیح بده.'},
      '<details><summary>خودسنجی با جدول</summary><div class="tablewrap">' + conjTable(r,f,[t]) + '</div></details>')]
}
const verbFamilies = { 'سالم':VERBS.map(v=>v[0]) }
for (const [r,v] of Object.entries(WEAK)) (verbFamilies[v.group] ||= []).push(r)
const bankRoots = Object.values(verbFamilies).flat()
function bankIndex(r) {
  return '<details class="card"><summary>بانک فعل • ' + fa(bankRoots.length) + ' ریشه به تفکیک ساخت</summary>' +
    Object.entries(verbFamilies).map(([family,roots]) => '<details><summary>' + family + ' • ' + fa(roots.length) + '</summary><div class="row">' +
      roots.map(root => btn(ar(inflect(root,1,'past','3MS')) + ' ' + verbMeaning(root),'openVerb',[root,1],root===r?'primary':'chip')).join('') +
      '</div></details>').join('') + '</details>'
}
actions.openVerb = (r,f) => { vform = f; go('lab','verb/' + r) }
function verbPicker(r) {
  const f = WEAK[r] ? 1 : vform
  const meaning = f === 1 ? verbMeaning(r) : babInfo[f].meanings[r]
  const menu = WEAK[r] ? '' : '<label>باب و گرایش معنایی <select data-change="vform">' +
    babInfo.slice(1).map((b,i)=>'<option value="' + (i+1) + '"' + (f===i+1?' selected':'') + '>' + babTitle(i+1) + '</option>').join('') + '</select></label>'
  const actions = btn('درس این باب','open',['syntax','form'+f],'quiet') + btn('جزوهٔ باب‌ها','go',['gram','g15'],'quiet')
  const intro = menu + '<div class="row">' + actions + '</div>' + (WEAK[r] ?
    '<p class="note"><b>' + WEAK[r].group + '</b> • ' + WEAK[r].rule + '</p>' : babCard(f))
  if (!meaning) return intro + '<p class="note">برای این ریشه در این باب صورت و معنی ثبت نشده است. یکی از نمونه‌های بالا را برای صرف انتخاب کن.</p>'
  const drills = Object.keys(drillTenses).map(t => focusButton('v.'+r+'.'+f+'.'+t, 'تمرین ' + drillTenses[t])).join('')
  const context = f === 1 && C.verbContext[r + '-past'] ? '<h3>کاربرد در جملهٔ فصیح و عراقی</h3>' +
    Object.keys(TENSE).map(t=>btn(TENSE[t],'open',['verb',r+'-'+t],'quiet')).join('') : ''
  return intro + '<h2>' + ar(inflect(r,f,'past','3MS')) + ' • ' + esc(meaning) + '</h2><div class="row">' + drills +
    '</div><div class="tablewrap">' + conjTable(r,f) + '</div><details class="card"><summary>مقایسهٔ رفع، نصب و جزم</summary>' +
    '<p>از یک ضمیر شروع کن. به جای تغییر همهٔ جمله، فقط عامل را عوض کن. برای مضاعف، جدول صورت فکّ ادغام را می‌آورد.</p><div class="tablewrap">' +
    conjTable(r,f,['present','subj','jus']) + '</div></details>' + context
}
function findVerb(value) {
  const word = strip(value).replace(/ک/g,'ك').replace(/ی/g,'ي').replace(/\s/g,'')
  if (word==='حمر') return [word,9]
  const marked = strip(value) !== String(value).normalize('NFC')
  if (!marked && bankRoots.includes(word)) return [word,1]
  for (let f=1; f<=10; f++) {
    for (const r of f===1 ? bankRoots : Object.keys(babInfo[f].meanings)) {
      if (Object.keys(TENSE).some(t => {
        const sample = inflect(r,f,t,t==='imperative'?'2MS':'3MS')
        return marked ? verbSpelling(sample,value) : strip(sample)===word
      })) return [r,f]
    }
  }
  return /^[ء-غف-ي]{3}$/.test(word) ? [word,1] : null
}

const primer = '<h3>قبل از اولین تمرین</h3>' +
  '<p>در «باغ زیباست» باغ چیزی است که درباره‌اش حرف می‌زنی و زیبا خبری است که می‌دهی. در عربی به اولی مبتدا و به دومی خبر می‌گویند. در '+ar('الْبُسْتَانُ جَمِيلٌ')+' روی نون یک ضمه و روی لام دو ضمه می‌بینی. دومی را در وصل «ـُن» بخوان.</p>'+
  '<p>اسمِ معمولی زیر را دنبال کن. با تغییر کارش در جمله، علامت آخرش هم عوض می‌شود. به این تغییر، اعراب می‌گویند.</p>'+
  gramTable([['جمله','معنی','چرا؟'],['الْقَلَمُ هُنَا','قلم اینجاست','مبتدا، رفع با ـُ'],['أَخَذْتُ الْقَلَمَ','قلم را گرفتم','مفعول، نصب با ـَ'],['كَتَبْتُ بِالْقَلَمِ','با قلم نوشتم','پس از بِـ، جر با ـِ']])+
  '<p>در این درس فقط رفع لازم است. در سؤال‌های علامت‌دار، بعد از تایپ حرف آخر، روی «ضمه» یا «تنوین ضم» بزن. برای نکرهٔ معمولی مثل بُسْتَانٌ تنوین می‌گذاری. با «ال» تنوین نمی‌آید. هنگام مکث روی آخر جمله ممکن است این حرکت شنیده نشود. در تمرین، خواندن پیوسته را می‌نویسی.</p>'+
  '<p>در «الطَّالِبُ فِي الْبَيْتِ» دو اسم و یک حرفِ رابطه داریم. خبر می‌تواند یک عبارت مثل «في البيت» باشد. در «جَلَسَ الطَّالِبُ» فعل به نشستن در گذشته اشاره می‌کند. اول بپرس جمله دربارهٔ کیست و چه چیزی را می‌گوید.</p>'
const simplePairs = [
  ['ماضی و مضارع','نمونه','معنی'],
  ['فَعَلَ يَفْعُلُ','كَتَبَ يَكْتُبُ','نوشت'],
  ['فَعَلَ يَفْعِلُ','جَلَسَ يَجْلِسُ','نشست'],
  ['فَعَلَ يَفْعَلُ','فَتَحَ يَفْتَحُ','باز کرد'],
  ['فَعِلَ يَفْعَلُ','سَمِعَ يَسْمَعُ','شنید'],
  ['فَعُلَ يَفْعُلُ','كَرُمَ يَكْرُمُ','بزرگوار بود'],
  ['فَعِلَ يَفْعِلُ','حَسِبَ يَحْسِبُ','پنداشت • يَحْسَبُ هم آمده است']
]
const weakExamples = ['وعد','قول','بيع','نوم','دعو','رمي','سعي','وقي','طوي','مدد','أكل']
const chapterNames = Object.keys(CHAPTERS)
const grammarUnits = C.route.flatMap(t=>t.units.filter(([k])=>k==='syntax'||k==='gram'))
const topicData = (k,id) => C[k].find(item=>item.id===id)
const topicParent = (k,id) => k==='gram' ? id : topicData(k,id).parent
function reviewGroups(arg) {
  const units = grammarUnits.filter(([k,id])=>{
    const g = topicData('gram',topicParent(k,id))
    return arg==='g'+g.id || arg==='ch'+chapterNames.indexOf(g.ch) || arg===topicData(k,id).level
  })
  // Keep the entire topic in rotation even if only one question per item fits.
  return Array.from({length:Math.ceil(units.length/6)},(_,i)=>units.slice(i*6,i*6+6))
}
const focusButton = (id,label) => btn((state.attempts['focus:'+id]?'ادامهٔ ':state.done['focus:'+id]?'✓ ':'') + label,'open',['focus',id],'quiet')
function reviewButtons(arg) {
  const groups = reviewGroups(arg)
  return '<div class="row">' + groups.map((group,i)=>focusButton('r.'+arg+'.'+i,
    'مرور ترکیبی' + (groups.length>1?' '+fa(i+1):'') + ' • ' + fa(group.length) + ' پرسش')).join('') + '</div>'
}
UNIT.focus = {
  layout:3, track:'form', min:4, ids:()=>[], owns:()=>false,
  info(id) {
    const [mode,x,f,t] = id.split('.')
    if(mode==='c') return {title:clinics[x].title}
    if(mode==='p') return {title:topicData(x,f).title}
    return {title:mode==='e'?markingLabs[+x][0]:mode==='b'?registerPaths[+x].name:mode==='v' ? drillTenses[t] + ' • ' + inflect(x,+f,'past','3MS') : 'مرور دستور • نوبت ' + fa(+f+1)}
  },
  steps(id,round=0,legacy=false) {
    const [mode,x,f,t] = id.split('.')
    if (mode==='c') return clinicSteps(x)
    if (mode==='p') return retrySteps(x,f)
    if (mode==='v') return conjugationSteps(x,+f,t,round,legacy)
    if (mode==='e') return labSteps(+x)
    if (mode==='b') return bridgeSteps(+x)
    return mix(reviewGroups(x)[+f],id+round).map(([k,key])=>{
      const questions = UNIT[k].steps(key,round,legacy,false,legacy?2:3).filter(s=>s.q)
      const n = (round + (k==='syntax'?4:0)) % questions.length
      return {title:'مرور • ' + topicData(k,key).title,q:questions[n].q}
    })
  }
}
function grammarReturn(key) {
  const [k,id] = key.split(':')
  if (k==='syntax'||k==='gram') return btn('جزوه و تمرین‌های همین مبحث','go',['gram','g'+topicParent(k,id)],'quiet')
  if (k!=='focus') return ''
  const [mode,x,f] = id.split('.')
  if(mode==='c'||mode==='p') return btn('بازگشت به دستور','go',['gram'])
  if(mode==='e') return btn('مرور حرکت‌ها','go',['gram'])
  if(mode==='b') return btn('مهارت‌های مشترک','go',['gram'])
  return mode==='v' ? btn('بازگشت به جدول','openVerb',[x,+f]) : btn('بازگشت به مرور','go',['gram',x])
}
function topicExtras(g) {
  if (g.id==='1') return primer
  if (g.id==='15') return '<h3>شش جفت رایجِ ثلاثی مجرد</h3>' + gramTable(simplePairs) +
    '<p>شش الگوی حرکتِ باب اول را با شمارهٔ ده باب اشتباه نگیر. در باب‌های مزید، معنیِ نمونه را هم کنار وزن بخوان.</p>' +
    babInfo.slice(1).map((_,i)=>babCard(i+1)).join('')
  if (g.id==='18'||g.id==='31') {
    const roots = g.id==='18'?weakExamples.slice(0,-2):weakExamples.slice(-2)
    return gramTable([['ساخت','ماضی او','ماضی من','مضارع او','امر تو','معنی'],...roots.map(r=>[
      WEAK[r].group,inflect(r,1,'past','3MS'),inflect(r,1,'past','1S'),inflect(r,1,'present','3MS'),inflect(r,1,'imperative','2MS'),verbMeaning(r)])]) +
      '<div class="row">'+roots.map(r=>btn('صرف '+ar(inflect(r,1,'past','3MS')),'openVerb',[r,1],'chip')).join('')+'</div>'
  }
  if (['9','10','11','12','26','29'].includes(g.id)) return btn('تغییر جمله و تحلیل نقش‌ها','go',['lab','sand'])
  if (g.id==='24') return btn('تمرین گفتن زمان قرار','go',['clock'])
  return ''
}
function verseLink(ref) {
  if(!ref) return ''
  const [s,a]=ref.split(':').map(Number)
  return ' <small>• قرآن، '+esc(SURA[s-1])+'، آیهٔ '+fa(a)+' • رسم آموزشی</small> '+
    btn('آیه در بافت','go',['quran',ref],'chip')
}
function topicSheet(g) {
  const w = g.work
  const solution = (prompt,answer,why) => '<div class="line"><div>' + prompt + '</div><details><summary>پاسخ و دلیل</summary><b>' +
    esc(answer) + '</b><p>' + esc(why) + '</p></details></div>'
  return '<article id="topic-'+g.id+'" class="card"><small>' + g.level + ' • ' + g.ch + '</small><h2>' + esc(g.title) + '</h2>' +lessonText('gram:'+g.id,'print')+'<p class="mission">' + esc(w.goal) +
    '</p><div class="model">' + ar(w.model,'focus-word') + esc(w.meaning) + '</div><p>' + esc(w.cue) + '</p><p>' + esc(g.text) +
    '</p>' + scenarioModel(g) + clinicButtons(g.id) + bridgeButtons(g.id) + g.tab.map(gramTable).join('') + topicExtras(g) +
    (g.id==='9'?pastBlocks.map((b,i)=>'<section><h3>'+esc(b[0])+'</h3>'+pastExplanation(b,i)+b.slice(4).map(t=>selfCheck(writing('',...t))).join('')+'</section>').join(''):'') + '<h3>نمونه‌ها و تحلیل</h3>' +
    g.ex.map(([text,faText,ref])=>'<div class="line">' + ar(text) + ' • ' + esc(faText) + verseLink(ref) + '</div>').join('') +
    workshopWitness(g.id) + '<p>فصیح • ' + ar(w.standard) + '</p><p>' + esc(w.analysis) + '</p><p>عراقی • ' + ar(w.iraqi) + '</p><p>' + esc(w.note) + '</p>' +
    '<h3>تمرین نوشتاری</h3>' + selfCheck(newCase('gram',g.id)) + (g.id==='24'?selfCheck(goalQuestion('case')):'') + '<h3>خودآزمایی</h3>' + g.q.flatMap((q,i)=>{
      if (!['parse','ending','fix','transfer','build'].includes(q.t) && q.k!=='W') return []
      const item = askGram(g,i,0)
      return [solution(item.ask,item.a,item.why)]
    }).join('') + '<p>' + esc(w.task) + '</p>' + unitRow('gram',g.id,'کارگاه مرحله‌ای') + linkedLessons('gram:'+g.id) +
    C.syntax.filter(s=>s.parent===g.id).map(s=>'<section class="subtopic"><h3>'+s.level+' • '+esc(s.title)+'</h3>' +
      lessonText('syntax:'+s.id,'print')+s.models.map(modelCard).join('') + '<p>'+esc(s.note)+'</p>' + parsingContrast(s.id) + solution(esc(s.ask),s.answer,s.why) + selfCheck(newCase('syntax',s.id)) +
      '<p><b>نوبت تو</b> • '+esc(s.task)+'</p>' + unitRow('syntax',s.id,'تمرین با بازخورد') + '</section>').join('') + '</article>'
}
const grammarSources = () => '<details class="card"><summary>منابع و حدود پوشش</summary><p>توضیحات و تمرین‌ها تألیفی‌اند. این منابع برای مقایسهٔ سرفصل‌ها و بررسی نمونه‌ها به کار رفته‌اند. تحلیل‌های نحوی همیشه یگانه نیستند.</p>' +
  [['https://chss.ksu.edu.sa/chss-ltc/accusative-tanwin','دانشگاه ملک سعود • رسم تنوین فتح'],
   ['https://www.cambridge.org/core/books/reference-grammar-of-modern-standard-arabic/207FA6CB610D541184C4B8CB10A4084A','رایدینگ • نقشهٔ دستور فصیح امروز، به‌ویژه فصل‌های ۷، ۸، ۱۰ و ۱۴'],
   ['https://linguistlist.org/issues/15/1366/','معرفی دستور عراقی اروین • مرجع پیشنهادی برای مقایسهٔ تاریخی گفتار بغداد'],
   ['https://ar.wikisource.org/wiki/الآجرومية_في_قواعد_علم_العربية','آجرومیه • اقسام کلام، اعراب، عوامل و توابع'],
   ['https://ar.wikisource.org/wiki/ألفية_ابن_مالك','بخش‌های موجود از الفیهٔ ابن مالک • تفضیل، مقاربه و اسم فاعل'],
   ['https://corpus.quran.com/documentation/number.jsp','پیکرهٔ عربی قرآن • عدد و معدود'],
   ['https://corpus.quran.com/documentation/condition.jsp','پیکرهٔ عربی قرآن • شرط و جواب'],
   ['https://corpus.quran.com/documentation/verbkaana.jsp','پیکرهٔ عربی قرآن • نواسخ'],
   ['https://corpus.quran.com/documentation/mood.jsp','پیکرهٔ عربی قرآن، دانشگاه لیدز • نصب و جزم'],
   ['https://corpus.quran.com/documentation/verbforms.jsp','پیکرهٔ عربی قرآن • وزن‌ها و شواهد'],
   ['https://www.learnarabiconline.com/verb-conjugation/','Learn Arabic Online • صرف و ضمایر'],
   ['https://corpus.quran.com/documentation/verb.jsp','پیکرهٔ عربی قرآن • فعل و فاعل'],
   ['https://corpus.quran.com/documentation/subordinate.jsp','پیکرهٔ عربی قرآن • جمله‌های وابسته'],
   ['https://www.actfl.org/educator-resources/ncssfl-actfl-can-do-statements','ACTFL • کاربرد مهارت در چند موقعیت'],
   ['https://www.teachingenglish.org.uk/professional-development/teachers/knowing-subject/articles/task-based-approach','شورای بریتانیا • آموزش تکلیف‌محور'],
   ['https://ies.ed.gov/ncee/wwc/PracticeGuide/1','راهنمای IES • مثال حل‌شده، بازیابی و فاصله‌گذاری'],
   ['https://rm.coe.int/common-european-framework-of-reference-for-languages-learning-teaching/16809ea0d4','چارچوب اروپایی • تولید، تعامل و میانجیگری'],
   ['https://en.wiktionary.org/wiki/Appendix:Arabic_verbs','مرجع تکمیلی برای مقایسهٔ جدول‌های معتل']].map(([u,n])=>'<p>'+link(u,n)+'</p>').join('') +
   '<p>جدول‌ها برای ماضی معلوم، مضارع در سه حالت و امرند. مجهول و اختلاف خوانش را در ریزدرس‌ها بررسی کن. نمونه‌های بغدادی از فصیح جدا هستند.</p></details>'
function grammarHub(arg) {
  if(arg==='read') return teacherIndex()
  if(typeof arg==='string' && arg.startsWith('read.'))return teacherView(arg)
  if (arg==='all') return '<div class="row">'+btn('همهٔ درس‌ها','go',['gram'],'quiet') + btn('چاپ یا ذخیرهٔ PDF','printGrammar') +
    '</div><div class="handout"><section class="book-index"><small>LISAN　 /　 لسان</small><h1>دستور زبان عربی</h1>' +
    '<p>راهنمای مطالعه و خودآزمایی برای فارسی‌زبانان</p><p>اول نمونه را بخوان و با ترجمه مقایسه کن. پاسخ‌ها را بپوشان، یک مثال تازه بساز و بعد دلیل هر انتخاب را بررسی کن. سطح کنار هر تمرین نشان می‌دهد چه زمانی به آن برگردی.</p>' +
    '<div class="contents">'+chapterNames.map(ch=>'<section><h2>'+ch+'</h2>'+C.gram.filter(g=>g.ch===ch).map(g=>
      '<a href="#topic-'+g.id+'">'+esc(g.title)+'</a>').join('')+'</section>').join('')+'</div></section>' +
    chapterNames.map(ch=>C.gram.filter(g=>g.ch===ch).map(topicSheet).join('')).join('') + labNotes() + clinicNotes() + '<section class="references"><h2>منابع مقایسه</h2>'+grammarSources()+'</section></div>'
  const sheets = C.gram.filter(g=>arg==='g'+g.id || arg==='ch'+chapterNames.indexOf(g.ch))
  if (sheets.length) return '<div class="row">' + btn('همهٔ درس‌ها','go',['gram'],'quiet') + btn('چاپ جزوه یا ذخیرهٔ PDF','printGrammar') +
    '</div><h1>جزوهٔ ' + esc(sheets.length===1?sheets[0].title:sheets[0].ch) + '</h1>' +
    (sheets.length>1 ? '<div class="row">'+sheets.map(g=>btn(esc(g.title),'jumpTopic',[g.id],'chip')).join('')+'</div>' : '') + reviewButtons(arg) +
    '<div class="handout">' + sheets.map(topicSheet).join('') + '</div>' + reviewButtons(arg) + grammarSources()
  const next = grammarUnits.find(u=>!did(u.join(':')))
  return btn('بازگشت به تمرین‌ها','go',['practice'],'quiet') + '<h1>دستور زبان</h1>' +
    '<p>هر بار یک نکته را بخوان و با یک جملهٔ تازه امتحانش کن. در کارگاه‌ها می‌توانی بعد از هر بخش توقف کنی. جای تو و پاسخ‌هایت ذخیره می‌شوند.</p>' +
    '<section class="card t-start"><h2>اول یاد بگیر</h2><p>برای خواندن درسنامه به آزمون یا باز شدن مرحله‌ها نیاز نداری. از معنی شروع کن، مثال حل‌شده را بخوان و بعد سراغ تمرین برو.</p><div class="row">'+
    btn('فهرست و جست‌وجوی درسنامه‌ها','go',['gram','read'],'primary')+readLesson('gram:1','شروع از صفر')+readLesson('gram:3','مذکر و مؤنث و انواع آن')+'</div></section>'+
    (next?'<div class="card"><small>گام بعد در دستور</small>'+unitRow(...next,topicData(...next).level)+'</div>':'') +
    grammarPanel() +
    '<details class="card"><summary>کدام حرکت را باید بنویسم؟</summary><p>در تمرین نوشتاری، زیر سؤال محل علامت‌های الزامی آمده است. حرکت را بعد از حرف بگذار. در «سؤالٌ» تنوین را روی لام بگذار. حرکت‌های دیگر اختیاری‌اند و اگر بنویسی بررسی می‌شوند. اگر درخواست با «عند» است، همان ساخت را بساز. در پرسش معنایی چند جواب مشخص پذیرفته می‌شود. در بغدادی اعراب پایانی لازم نیست.</p><p>در آزمون‌های دستور، مسئله و پاسخ جداست. توضیح آزاد را با ملاک‌های پایان تمرین خودت بسنج.</p></details>' +
    '<div class="row">'+btn('کارگاه ماضی','open',['gram','9'])+btn('جزوهٔ ماضی','go',['gram','g9'])+btn('صرف فعل','openVerb',['كتب',1])+btn('معنی ده باب','go',['gram','g15'])+btn('معتل‌ها','go',['gram','g18'])+'</div>' +
    '<h2>مرور حرکت‌ها در جمله</h2><div class="row">'+markingLabs.map(([name],i)=>focusButton('e.'+i,name)).join('')+'</div>'+
    '<h2>از مکالمه تا تحلیل متن</h2><p>برای هر مهارت، اول پیام بغدادی و جملهٔ فصیح را بنویس. سپس از قرآن و نهج‌البلاغه شاهد بیاور.</p>' + bridgeButtons() + '<h2>جزوهٔ فصل</h2><div class="row">' + btn('جزوهٔ کامل','go',['gram','all'],'primary') + chapterNames.map((ch,i)=>btn(ch,'go',['gram','ch'+i],'chip')).join('') + '</div>' +
    '<h2>مسیر یادگیری</h2>' + stageTitles.map((title,i)=>{
      const level='L'+i, units=grammarUnits.filter(u=>topicData(...u).level===level)
      return '<details class="card" '+(arg===level||(!arg&&next&&topicData(...next).level===level)?'open':'')+'><summary>'+level+' • '+title+
        ' • '+fa(units.filter(u=>state.done[u.join(':')]).length)+' از '+fa(units.length)+'</summary>'+reviewButtons(level)+units.map(([k,id])=>{
          const g=topicData('gram',topicParent(k,id))
          return unitRow(k,id,(k==='gram'?'کارگاه • ':'تمرین کوتاه • ')+readLesson(k+':'+id)+btn('جزوهٔ '+esc(g.title),'go',['gram','g'+g.id],'chip')) + linkedLessons(k+':'+id)
        }).join('')+'</details>'
    }).join('') + '<h2>فهرست موضوعی</h2>' + chapterNames.map(ch=>'<details class="card"><summary>'+ch+' • '+CHAPTERS[ch]+'</summary><div class="row">' +
      C.gram.filter(g=>g.ch===ch).map(g=>btn(esc(g.title),'go',['gram','g'+g.id],'quiet')).join('')+'</div></details>').join('') +
    seriesCatalog('sense') + grammarSources()
}
actions.jumpTopic = id => $('#topic-'+id)?.scrollIntoView()
actions.printGrammar = () => {
  const closed = $$('.handout details:not([open])')
  closed.forEach(d=>d.open=true)
  window.print()
  closed.forEach(d=>d.open=false)
}

// Preserve question indices in existing drafts. A session boundary costs no extra step.
function grammarParts(steps, g) {
  const starts = new Map([[0,'معنی و تشخیص']])
  let count = 0
  steps.forEach((s,i)=>{
    if (s.title==='قاعده در جمله' || (s.q && count===3) ||
        (s.title==='با واژه‌های داده‌شده بساز' && count>=2)) {
      starts.set(i,s.title==='قاعده در جمله'?'قاعده و تحلیل':s.title)
      count=0
    }
    if (s.q) count++
    s.part = starts.size
    s.partTitle = starts.get(i)
  })
  if (g.id==='1') steps[0].html = primer + steps[0].html
  if (g.id==='15') steps[0].html += '<details><summary>معنی و مثال ده باب</summary>'+babInfo.slice(1).map((_,i)=>babCard(i+1,false)).join('')+'</details>'
  if (g.id==='18') steps[0].html += '<details><summary>مقایسهٔ خانواده‌ها</summary>'+topicExtras(g)+'</details>'
  return steps
}
function grammarNext() {
  const next=run.steps[run.i+1]
  if (!next?.partTitle) return btn('ادامه','step',[1],'primary')
  return '<p>بخش '+fa(next.part-1)+' تمام شد. بخش بعدی «'+esc(next.partTitle)+'» است.</p><div class="row">'+
    btn('ذخیره و ادامه در نوبت بعد','restGram',[],'primary') + btn('شروع بخش بعدی','step',[1],'quiet')+'</div>'
}
actions.restGram = () => {
  state.pos[run.key] = run.i + 1
  save()
  go('gram',topicData('gram',run.id).level)
}
