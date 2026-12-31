'use strict'

const lexBooks = new Map(MUAJAM.books.map(book => [book[0], book]))
const lexCount = MUAJAM.books.reduce((n, book) => n + book[7], 0)
const lexFold = s => strip(s).replace(/[یى]/g, 'ي').replace(/ک/g, 'ك').replace(/[أإآٱ]/g, 'ا')
const lexKey = s => lexFold(s).replace(/[^\p{L}\p{N}]/gu, '')
const lexAliases = { فردوس: 'فردس' }
const lexUnpack = encoded => JSON.parse(fflate.strFromU8(fflate.gunzipSync(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)))))
let lexRows
function lexIndex() {
  if (!lexRows) lexRows = lexUnpack(MUAJAM.index).map(([id, head, root, variants, inferred], i) => ({
    i, id, head, root, variants, inferred, book: lexBooks.get(id.split('-')[0]),
    rootKey:lexKey(root), headKey:lexKey(head), keys: [head, root, ...variants].map(lexKey).filter(Boolean)
  }))
  return lexRows
}
// Keep a few recently viewed dictionary pages, not all six unpacked volumes.
const lexCache=new Map()
function lexText(row) {
  const page = Math.floor(row.i / MUAJAM.size)
  if(!lexCache.has(page)){
    if(lexCache.size>=8)lexCache.delete(lexCache.keys().next().value)
    lexCache.set(page,lexUnpack(MUAJAM.chunks[page]))
  }
  return lexCache.get(page)[row.i % MUAJAM.size]
}
function lexSources() {
  return '<details class="lex-sources"><summary>نسخه‌ها و حدود جست‌وجو</summary>' +
    '<p>متون عربی به عربی و تاریخی‌اند، نه فرهنگ جامع عراقی امروز. ضبط‌های هم‌نوشت را با بافت بسنج. کلید ریشه در فهرست گاهی استنباطی است. تاریخ وفات مؤلف تاریخ پیدایش واژه نیست.</p>' +
    MUAJAM.books.map(([, title, author, date, publisher, edition, url, n]) =>
      '<p>' + link(url, title) + ' · ' + esc(author) + '، درگذشتهٔ ' + fa(date) + ' ق · ' + fa(n) +
      ' رکورد<br><small>' + esc(publisher) + '، ' + esc(edition) + '</small></p>').join('') +
    '<p>متن‌های کهن در مالکیت عمومی. تقسیم مدخل و فهرست از ' +
    link('https://github.com/samt-qa/khizanat-almaajim/tree/' + MUAJAM.revision, 'خزانة المعاجم، samt-qa') + '، ' +
    link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') +
    '. اعراب‌گذاری و شماره‌گذاری چاپ حذف شده‌اند. شناسهٔ هر مدخل متعلق به نسخهٔ دیجیتال است. رکورد «هرث» در لسان العرب متن ندارد. برای نقل علمی با چاپ مرجع مقابله کن. پیوندهای مأخذ به اینترنت نیاز دارند.</p></details>'
}
// Dictionary headwords may have several readings. Never infer a sense from spelling.
function wordSamples(word) {
  const samples = HUMAN(word)
  if (!Array.isArray(samples) || !samples.length) return ''
  return '<details><summary>شنیدن واژه • ' + fa(samples.length) + ' ضبط</summary>' +
    '<small>این نمونه‌ها برای همین املا هستند. حرکت و معنی را با بافت بسنج.</small>' +
    samples.map(({ id, by }) => '<div class="row">' + say(id) + '<small>' + esc(by) +
      '</small></div>').join('') + recorder(samples[0].id, word) + '</details>'
}
function lexEntry(row, excerpt = '', query = '') {
  const { head, root, book, inferred, id, i, variants } = row
  return `<details class="lex-entry" data-entry="${i}" data-query="${esc(query)}">
    <summary><span>${ar(head || root || 'باب')} <small>${esc(book[1])}</small></span>
      <small>${root ? (inferred ? 'ریشهٔ پیشنهادی' : 'ریشه') + ' · ' + esc(root) : 'بدون کلید ریشه'}</small>
      ${excerpt ? '<span class="excerpt ar">' + esc(excerpt) + '</span>' : ''}</summary>
    <div class="lex-detail"><small>${esc(book[2])} · ${fa(book[3])} ق · <bdi>${esc(id)}</bdi>
    ${variants.length ? ' · کلیدهای دیگر: ' + esc(variants.join('، ')) : ''}</small>
    ${head ? wordSamples(head) : ''}<div class="row">
    ${wordLink(head||root,'معنی آموزشی')}${btn('مقایسه با مدخل دیگر','lexPick',[i],'chip')}${btn('ساخت کارت مرور', 'cardFrom', [head || root, ''], 'quiet')}
    ${btn('یادداشت با مأخذ', 'noteOn', [book[1] + '، ' + book[2] + ' · ' + head + ' · ' + id], 'quiet')}
    ${root && QURAN.roots.includes(root) ? btn('شواهد قرآن', 'go', ['lab', 'root/' + root], 'quiet') : ''}
    ${link(book[6], 'اصل کتاب')}</div>
    <form class="lex-tools" data-do="lexWithin"><input type="search" aria-label="یافتن در مدخل" maxlength="80" name="term" value="${esc(query)}" placeholder="جست‌وجو در این مدخل"><button>یافتن</button>
    <button type="button" data-do="lexMove" data-a="[-1]">قبلی</button><button type="button" data-do="lexMove" data-a="[1]">بعدی</button><small role="status"></small></form>
    <div class="ar definition" lang="ar"></div></div></details>`
}
document.addEventListener('toggle', e => {
  const entry = e.target
  if (!entry.open || !entry.matches('.lex-entry')) return
  const box = $('.definition', entry)
  if (!box.textContent) {
    const text = lexText(lexIndex()[entry.dataset.entry])
    if (text) lexHighlight(entry,entry.dataset.query)
    else box.innerHTML = illustratedState('emptyEntry', 'این مدخل در نسخهٔ دیجیتال بدون متن است.')
  }
}, true)

// Map folded matches back to original UTF-16 offsets. Keep source spelling intact.
function lexPositions(text,term){
  const key=lexFold(term.trim())
  if(!key)return []
  const folded=lexFold(text)
  const ranges=[]
  for(let p=folded.indexOf(key);p>=0;p=folded.indexOf(key,p+key.length))ranges.push([p,p+key.length])
  if(ranges.length&&folded.length!==text.length){
    let removed=0
    const marks=new RegExp(HARAKAT.source,'g')
    let match=marks.exec(text)
    for(const pair of ranges)for(let j=0;j<2;j++){
      while(match&&match.index<=pair[j]+removed){
        removed++
        match=marks.exec(text)
      }
      pair[j]+=removed
    }
  }
  return ranges
}
function lexHighlight(entry,term,focus=false){
  const text=lexText(lexIndex()[entry.dataset.entry])
  if(!text)return
  const box=$('.definition',entry),ranges=lexPositions(text,term)
  let prev=0
  box.replaceChildren()
  for(const [a,b] of ranges){
    const mark=document.createElement('mark')
    mark.textContent=text.slice(a,b)
    box.append(text.slice(prev,a),mark)
    prev=b
  }
  box.append(text.slice(prev))
  entry.dataset.match=0
  lexSelectMatch(entry,0,focus)
}
function lexSelectMatch(entry,step,focus){
  const hits=$$('.definition mark',entry),len=hits.length
  const n=len?(Number(entry.dataset.match)+step+len)%len:0
  entry.dataset.match=n
  $('.lex-tools small',entry).textContent=len?fa(n+1)+' از '+fa(len):'موردی پیدا نشد'
  for(const button of $$('.lex-tools [data-do=lexMove]',entry))button.disabled=len<2
  $('.current',entry)?.classList.remove('current')
  if(!len)return
  hits[n].classList.add('current')
  if(focus)hits[n].scrollIntoView({block:'center'})
}
actions.lexWithin=(f,form)=>lexHighlight(form.closest('.lex-entry'),f.get('term'),true)
actions.lexMove=(step,b)=>lexSelectMatch(b.closest('.lex-entry'),step,true)
let lexSelection=[]
actions.lexPick=i=>{
  if(lexSelection.includes(i))return toast('مدخل دیگری را انتخاب کن.')
  lexSelection.push(i)
  if(lexSelection.length<2){
    toast('مدخل اول انتخاب شد. مدخل دوم را باز کن و مقایسه را بزن.')
    if($('#lexSelection'))$('#lexSelection').innerHTML=btn('لغو انتخاب · '+esc(lexIndex()[i].head),'lexClear',[],'chip')
    return
  }
  const chosen=lexSelection.map(i=>lexIndex()[i])
  actions.lexClear()
  $('#sheet').innerHTML=btn('بستن','closeSheet',[],'quiet close')+'<h2>دو شاهد کنار هم</h2>'+
   '<div class="lex-comparison">'+chosen.map(row=>'<article><b>'+esc(row.book[1])+'</b><p>'+ar(row.head)+' · <bdi>'+esc(row.id)+'</bdi></p>'+
     '<div class="definition ar" lang="ar">'+esc(lexText(row)||'این مدخل متن ندارد.')+'</div></article>').join('')+'</div>'+
   btn('یادداشت با هر دو مأخذ','noteOn',[chosen.map(row=>row.book[1]+' · '+row.head+' · '+row.id).join(' / ')],'primary')
  showSheet()
}
actions.lexClear=()=>{lexSelection=[];if($('#lexSelection'))$('#lexSelection').replaceChildren()}
function lexMatches(query,book='',mode='head'){
  const key=lexKey(query)
  const exact=[],other=[]
  const literal=query.replace(/ی/g,'ي').replace(/ک/g,'ك').trim()
  for(const row of lexIndex()){
    if(book&&row.book[0]!==book)continue
    if(mode==='root'){
      if(!key||row.rootKey===key)exact.push(row)
    }else if(mode==='literal'){
      if(!key||row.headKey===key)exact.push(row)
    }else if(!key||row.keys.includes(key)||row.keys.includes(lexAliases[key]))exact.push(row)
    else if(row.keys.some(k=>k.startsWith(key)))other.push(row)
  }
  if(key)exact.sort((a,b)=>Number(b.head===literal)-Number(a.head===literal)||Number(b.headKey===key)-Number(a.headKey===key))
  return {exact,other}
}
function plausibleRoots(word){
  const bases=wordBases(word),possible=new Set()
  for(const row of studyWords())if(row.root&&bases.has(row.terms[0]))possible.add(row.root)
  for(const h of index().get(bareWord(word))||[]){
    const r=ana(...h)?.root
    if(r)possible.add(r)
  }
  if(lexAliases[lexKey(word)])possible.add(lexAliases[lexKey(word)])
  return [...possible].filter(r=>lexKey(r)!==lexKey(word))
}
function lexSuggestions(word){
  if(!word)return ''
  const roots=plausibleRoots(word)
  return '<div class="row">'+wordLink(word,'جست‌وجو در دوره')+
    (roots.length?'<small>ریشه‌های احتمالی بر پایهٔ دوره و قرآن</small>'+
      roots.map(r=>btn(esc(r),'lexRoot',[r],'chip')).join(''):'')+'</div>'
}
actions.lexRoot=r=>{
  const f=$('#lexForm')
  f.elements.query.value=r
  f.elements.mode.value='root'
  lexSearch(f)
}
function lexPage(box, list, page = 0, query = '') {
  const size = 12
  const render = n => {
    const start = n * size
    box.innerHTML = `<p><small>${fa(list.length)} نتیجه${list.length ? ' · ' + fa(start + 1) + ' تا ' + fa(Math.min(list.length, start + size)) : ' · ریشه را بنویس یا «در متن» را انتخاب کن.'}</small></p>` +
      list.slice(start, start + size).map(({ row, excerpt }) => lexEntry(row, excerpt, query)).join('') +
      (!list.length ? illustratedState('noResults', 'مدخلی پیدا نشد.') : '') +
      '<div class="row">' + (n ? '<button class="prev">قبلی</button>' : '') +
      (start + size < list.length ? '<button class="next">بعدی</button>' : '') + '</div>'
    const change = step => { render(n + step); box.scrollIntoView({ block: 'start' }) }
    $('.prev', box)?.addEventListener('click', () => change(-1))
    $('.next', box)?.addEventListener('click', () => change(1))
  }
  render(page)
}
async function lexFullSearch(box, query, book) {
  const key = lexFold(query.trim())
  if (lexKey(key).length < 2) { box.textContent = 'برای جست‌وجو در متن دست‌کم دو حرف بنویس.'; return }
  const list = [], rows = lexIndex()
  const status = document.createElement('p')
  box.innerHTML = illustratedState('searching', 'در حال جست‌وجو…')
  box.prepend(status)
  status.textContent = 'در حال جست‌وجو…'
  for (let i = 0; i < MUAJAM.chunks.length; i++) {
    const offset = i * MUAJAM.size
    if (book && rows[offset].book[0] !== book && rows[Math.min(rows.length - 1, offset + MUAJAM.size - 1)].book[0] !== book) continue
    if (!status.isConnected) return
    lexUnpack(MUAJAM.chunks[i]).forEach((text, j) => {
      const row = rows[offset + j]
      if (book && row.book[0] !== book) return
      const folded=lexFold(text),pos=folded.indexOf(key)
      if(pos<0)return
      const start=folded.length===text.length?pos:lexPositions(text,query)[0][0]
      list.push({row,excerpt:(start>32?'… ':'')+text.slice(Math.max(0,start-32),start+key.length+44)+(start+key.length+44<text.length?' …':'')})
    })
    if (i % 5 === 0) {
      status.textContent = 'جست‌وجو در متن کتاب‌ها · ' + fa(list.length) + ' مدخل یافته شد…'
      await new Promise(resolve => setTimeout(resolve, 0))
    }
  }
  if (status.isConnected) lexPage(box, list, 0, query)
}
async function lexSearch(form) {
  const box = $('#lexResults')
  const query = form.elements.query.value.trim(), book = form.elements.source.value, mode = form.elements.mode.value
  $$('[data-book]', form).forEach(button => button.setAttribute('aria-pressed', String(button.dataset.book === book)))
  if (mode === 'text') {
    const end = LisanMotion.busy($('button[type=submit]', form))
    try { await lexFullSearch(box, query, book) }
    catch (error) {
      console.error(error)
      if (box.isConnected) box.innerHTML = illustratedState('dataError', 'جست‌وجوی تمام‌متن انجام نشد.')
    } finally { end() }
    return
  }
  if (query && !lexKey(query)) { box.textContent = 'حرف یا واژه بنویس.'; return }
  const { exact, other } = lexMatches(query, book, mode)
  box.innerHTML = lexSuggestions(query) + (query&&mode==='head'?'<small>'+fa(exact.length)+' انطباق با کلید · '+fa(other.length)+' پیشوند</small>':'')+
    (query&&!exact.length&&lexKey(query).length>=2?btn('جست‌وجو در متن مدخل‌ها','lexTextMode',[],'chip'):'')+'<div class="matches"></div>'
  lexPage($('.matches', box), [...exact, ...other].map(row => ({ row })),0,query)
}
actions.lexTextMode=()=>{const f=$('#lexForm');f.elements.mode.value='text';lexSearch(f)}
actions.lexSubmit = (_, form) => lexSearch(form)
actions.lexBook = id => {
  const form = $('#lexForm')
  if (!form) return
  form.elements.source.value = form.elements.source.value === id ? '' : id
  return lexSearch(form)
}
actions.lexFind = word => {
  if (view !== 'lexicon' || !$('#lexForm')) return go('lexicon', word)
  const form = $('#lexForm')
  form.elements.query.value = word
  form.elements.mode.value = 'head'
  lexSearch(form)
}
actions.wordSources = word => {
  const { exact } = lexMatches(word)
  $('#sheet').innerHTML = btn('بستن', 'closeSheet', [], 'quiet close') + '<h2>مقایسهٔ معاجم</h2>' +
    (exact.length ? exact.map(row => lexEntry(row)).join('') : illustratedState('noComparison', 'مدخل دقیقی برای مقایسه پیدا نشد.')) + lexSources()
  showSheet()
}

views.lexicon = arg => {
  if(!arg||arg==='@iraq'||String(arg).startsWith('@words/'))return studyDictionary(arg==='@iraq'?'':String(arg||'').slice(7))
  if(String(arg).startsWith('@family/'))return familyPage(arg.slice(8))
  if(arg==='@quiz')return quizPage()
  if (arg === '@mine') return personalLexicon()
  const query = String(arg==='@books'?'كتب':arg).slice(0, 100)
  return '<h1>معجم عربی</h1>' + wordTabs('@books') +
    `<p>شش معجم عربی به عربی · ${fa(lexCount)} رکورد · جست‌وجوی آفلاین</p>
    <form id="lexForm" class="card lex-search" data-do="lexSubmit" role="search">
    <div class="row"><input type="search" name="query" maxlength="100" class="grow ar" dir="rtl" value="${esc(query)}" aria-label="جست‌وجوی عربی" placeholder="واژه، ریشه یا عبارت"><button type="submit" class="primary">${icon('search')} جست‌وجو</button></div>
    <div class="row"><select name="mode" aria-label="نوع جست‌وجو"><option value="head">مدخل و پیشوند</option><option value="literal">فقط سرواژه</option><option value="root">ریشهٔ دقیق</option><option value="text">در متن</option></select>
    <select name="source" aria-label="منبع"><option value="">همهٔ منابع</option>${MUAJAM.books.map(([id, title]) => `<option value="${id}">${esc(title)}</option>`).join('')}</select></div>
    <div class="lex-covers" aria-label="انتخاب منبع معجم">${Object.entries(lisanArt.covers).map(([id, cover]) =>
      `<button type="button" class="lex-cover" aria-pressed="false" data-book="${id}" data-do="lexBook" data-a="${esc(JSON.stringify([id]))}">
        ${artImage([cover])}<span lang="ar">${esc(lexBooks.get(id)[1])}</span></button>`).join('')}</div></form>
    <div class="row"><small>نمونه</small>${['كتب', 'رحم', 'عدل', 'صبر', 'علم'].map(w => btn(w, 'lexFind', [w], 'chip')).join('')}</div>` +
    '<div id="lexSelection"></div><div id="lexResults" aria-live="polite"></div>' + lexSources()
}
after.lexicon = arg => {
  if($('#studySearch')){
    if(arg==='@iraq')$('#studySearch').elements.source.value='بغدادی'
    return studyStart()
  }
  if(arg==='@quiz'||String(arg).startsWith('@family/'))return
  if (arg === '@mine') return filterMine()
  actions.lexClear()
  const form = $('#lexForm')
  form.addEventListener('change', e => { if (e.target.matches('select')) lexSearch(form) })
  lexSearch(form)
}

const wordStates = { retained: 'بازیابی پس از یک روز', solo: 'درست بدون کمک', practice: 'در حال تمرین', saved: 'ذخیره‌شده' }
function courseWords() {
  const bank = new Map()
  const add = (c, pair, source, root = '', context = '') => {
    if (!pair?.[0] || !pair[1]) return
    const [word, gloss] = pair
    bank.set(c, { word, gloss, source, root, context })
  }
  C.read.forEach(r => r.words.forEach((w, i) => {
    const key = strip(w[0])
    const contextual = r.id === '14' && Object.hasOwn(contextualReadings, w[0]) && contextualReadings[w[0]]
    add(`w:${key}:${r.id}:${i}`, contextual ? contextual[1].split(' • ') : w, 'روخوانی', '', contextual?.[0])
  }))
  for (const v of allVocab()) add(v.id, [v.ir, v.fa], 'بغدادی', '', 'فصیح: ' + v.ms)
  for (const item of C.listen) item.w.forEach((w, i) => add(`h:${item.id}:v${i}`, w, 'گفتار عراقی', '', item.ar))
  for (const item of C.lex) item.fam.forEach((w, i) => add(`r:${item.root}:${i}`, w, 'خانوادهٔ واژه', item.root, w[2]))
  for (const t of C.texts.filter(t => t.term)) {
    for (const key of ['word', 'fill']) add(`t:${t.id}:${key}`, [t.term, t.gloss], 'واژه در متن', '', t.lines[0][0])
    t.preview.forEach((pair, i) => add(`t:${t.id}:find${i}`, pair, 'واژه در متن', '', t.lines[0][0]))
  }
  for (const q of C.suras) q.w.forEach((glosses, j) => {
    const s = Number(q.id), a = j + 1, words = ayahWords(s, a)
    glosses.forEach((gloss, i) => add(`q:${s}:${a}:${i}`, [words[i], gloss], 'قرآن', ana(s, a, i)?.root, SURA[s - 1] + ' ' + fa(a) + ' · ' + words.join(' ')))
  })
  for (const [key, model] of Object.entries(C.verbContext)) {
    const [root, tense] = key.split('-')
    add(`m:${root}:1:${tense}:context`, [model.target, model.meaning], 'فعل در جمله', root, model.standard)
  }
  return bank
}
let wordBank
function personalWords() {
  wordBank ||= courseWords()
  const words = new Map(), bank = new Map(wordBank)
  function include(c) {
    const item = bank.get(c)
    if (!item) return
    const key = JSON.stringify([strict(item.word), item.gloss, item.source])
    if (!words.has(key)) words.set(key, { ...item, last: 0, events: [], cards: new Set() })
    return words.get(key)
  }
  for (const card of state.items) if (card.kind === 'card') {
    const id = 'i:' + card.id
    bank.set(id, { word: card.title, gloss: card.text, source: 'کارت من' })
    const row = include(id)
    row.last = card.t || state.cards[id + '#W']?.last || 0
    row.cards.add(id + '#W')
  }
  for (const e of state.log) {
    if (e.familiar || e.previewed || !['wrong', 'helped', 'fixed', 'solo'].includes(e.s)) continue
    const row = include(e.c)
    if (!row) continue
    row.events.push(e)
    row.last = Math.max(e.t, row.last)
    if (state.cards[e.c + '#' + e.k]) row.cards.add(e.c + '#' + e.k)
  }
  for (const row of words.values()) {
    const independent = new Map()
    row.status = 'saved'
    for (const e of row.events.sort((a, b) => a.t - b.t)) {
      const key = e.c + '#' + e.k
      if (e.s !== 'solo') {
        independent.delete(key)
        row.status = 'practice'
      } else {
        const first = independent.get(key) ?? e.t
        independent.set(key, first)
        row.status = e.t - first >= DAY ? 'retained' : 'solo'
      }
    }
    row.due = [...row.cards].some(key => state.cards[key]?.due <= Date.now() && hasReviewAudio(key))
  }
  return [...words.values()].sort((a, b) => b.last - a.last)
}
function dueWordKeys(){
  return [...new Set(personalWords().flatMap(r=>[...r.cards]))].filter(k=>state.cards[k]?.due<=Date.now()&&attempt(()=>askCard(k)))
}
function mineReviewButton(){
  const keys=dueWordKeys()
  return keys.length?btn('مرور سررسیدها · '+fa(Math.min(keys.length,12))+' کارت','open',['wordReview','due'],'primary'):''
}
function personalLexicon() {
  return '<h1>واژه‌های من</h1>' + wordTabs('@mine') +
    '<p>هر واژه با معنی و منبعش جداست. «بازیابی پس از یک روز» یعنی دو پاسخ درستِ بدون کمک در همان تمرین و مهارت با دست‌کم ۲۴ ساعت فاصله و بدون لغزش بین آن‌ها. آخرین مهارت کنار واژه می‌آید.</p>' +
    '<div class="row" id="wordFilters"><input type="search" class="grow" placeholder="عربی، فارسی یا ریشه" aria-label="جست‌وجو در واژه‌های من">' +
    '<select aria-label="وضعیت"><option value="">همهٔ وضعیت‌ها</option>' +
    Object.entries(wordStates).map(([k, v]) => `<option value="${k}">${v}</option>`).join('') +
    '<option value="due">موعد مرور</option></select><select aria-label="گونه"><option value="">همهٔ منابع</option></select></div>' +
    '<div id="mine"></div>' + btn('افزودن کارت شخصی', 'cardFrom', ['', ''], 'quiet')
}
function filterMine() {
  const rows = personalWords(), controls = $('#wordFilters'), box = $('#mine')
  const [status, source] = $$('select', controls)
  for (const kind of new Set(rows.map(row => row.source))) source.add(new Option(kind, kind))
  function show(n = 0) {
    const key = lexKey($('input', controls).value)
    const list = rows.filter(r => (!source.value || r.source === source.value) &&
      (!status.value || (status.value === 'due' ? r.due : r.status === status.value)) &&
      (!key || [r.word, r.gloss, r.root || ''].some(v => lexKey(v).includes(key))))
    const start = n * 20
    box.innerHTML = '<p><b>' + fa(list.length) + ' واژه و تعبیر</b> · ' + fa(list.filter(x => x.due).length) + ' آمادهٔ مرور</p>' +
      (list.length ? list.slice(start, start + 20).map(row => {
        const event = row.events.at(-1)
        const key = [...row.cards].find(k => state.cards[k]?.due <= Date.now() && hasReviewAudio(k))
        return `<article class="line"><small class="word-status">${kitIcon(lisanArt.words[row.status])} ${row.source} · ${wordStates[row.status]}${event ? ' · آخرین پاسخ: ' + SKILLS[event.k] + '، ' + new Date(event.t).toLocaleDateString('fa-IR') : ''}</small>
          <div class="row">${ar(row.word)} ${row.root ? '<small>ریشه: ' + esc(row.root) + '</small>' : ''}
          ${key ? btn('مرور کن', 'open', ['wordReview', key], 'primary') : ''}
          ${wordLink(row.word)+bookLink(row.root||row.word)}</div>
          ${wordSamples(row.word)}<details><summary>معنی و بافت</summary><p>${esc(row.gloss)}</p>${row.context ? ar(row.context, 'small-ar') : ''}</details></article>`
      }).join('') : rows.length ? illustratedState('noResults', 'واژه‌ای با این فیلتر پیدا نشد.') :
        illustratedState('noWords', 'با پاسخ به تمرین واژه یا ساخت کارت در معجم، کتابخانه یا قرآن، اولین واژه اینجا می‌آید.')) +
      '<div class="row">' + (n ? '<button class="prev">قبلی</button>' : '') +
      (start + 20 < list.length ? '<button class="next">بعدی</button>' : '') + '</div>'
    const move = step => { show(n + step); controls.scrollIntoView() }
    $('.prev', box)?.addEventListener('click', () => move(-1))
    $('.next', box)?.addEventListener('click', () => move(1))
  }
  controls.oninput = () => show()
  show()
}
UNIT.wordReview = {
  ids: () => [], info: () => ({ title: 'مرور از معجم شخصی' }),
  steps(key) {
    if(key==='due'){
      const steps=dueWordKeys().slice(0,12).map(k=>({title:'مرور واژه',q:askCard(k)}))
      return steps.length?steps:[{title:'مرور',html:'فعلاً کارتی سررسید نشده است.'}]
    }
    const q = attempt(() => askCard(key))
    return q ? [{ title: 'تمرین همان واژه', q: { ...q, guided: true, extra: { ...q.extra, previewed: true } } }] :
      [{ title: 'واژه در دسترس نیست', html: 'کارت دیگری را انتخاب کن.' }]
  }
}
