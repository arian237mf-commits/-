'use strict'

// Public streams stay at their publishers. Only ids and the learner's notes enter progress.
const earKinds = { iraq: 'عراقی', talk: 'مکالمه', standard: 'فصیح', pod: 'پادکست', news: 'خبر و مصاحبه', scene: 'فیلم و سریال' }
const earLibrary = [
  ...window.LISTENING,
  ...C.listen.map(x => ({
    id: 'o_' + x.id, kind: 'iraq', level: +x.level, title: x.title, clip: 'o_' + x.id,
    ask: x.q, answer: x.a, wrong: x.opts[0], hint: x.fa, dialect: 'عراقی', source: 'Omnilingual ASR', lesson: ['listen', x.id]
  })),
  ...C.dlg.filter(d => d.clips).map(d => ({
    id: 'd' + d.id.replace('.', '_'), kind: 'talk', level: +topicOf.get('speak:' + d.id).level.slice(1),
    title: d.title, clip: 'd' + d.id.replace('.', '_'), ask: 'چه کسی گفت‌وگو را شروع می‌کند؟ خواستهٔ او را با یک جملهٔ فارسی بگو.',
    hint: d.ctx, dialect: 'بغدادی', source: 'DLI · ۱۹۸۳ · برش تقریبی', lesson: ['speak', d.id]
  })),
  ...C.texts.filter(t => t.takes?.length).map(t => ({
    id: t.id, kind: 'standard', level: +t.level.slice(1), title: t.title, clip: t.takes[0], takes: t.takes,
    ask: 'موضوع جمله را حدس بزن و دو واژهٔ آشنا با فارسی را پیدا کن.', hint: t.lines[0][1],
    dialect: 'فصیح', source: 'FLEURS · ar_eg', lesson: ['text', t.id]
  }))
]
const earById = new Map(earLibrary.map(x => [x.id, x]))
const earFilter = { kind: '', level: '', search: '', saved: false, offline: false }
const earTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const earMeta = x => ['L' + x.level, x.dialect, x.seconds ? earTime(x.seconds) : '', x.clip ? 'آفلاین' : x.date || 'آنلاین'].filter(Boolean).join(' · ')
const earEntry = id => state.set.listening?.[id] || {}
function earSave(id, patch) {
  state.set.listening ||= {}
  state.set.listening[id] = { ...earEntry(id), ...patch }
  save()
}
function earMatches() {
  const q = norm(earFilter.search)
  const target = +(nextCheck()?.level.slice(1) || 0)
  return earLibrary.filter(x => (!earFilter.kind || earFilter.kind === x.kind) &&
    (!earFilter.level || x.level === +earFilter.level) && (!earFilter.saved || earEntry(x.id).saved) &&
    (!earFilter.offline || x.clip) && (!q || norm([x.title, x.source, x.original, x.dialect, x.phrase].join(' ')).includes(q)))
    .sort((a, b) => Math.abs(a.level - target) - Math.abs(b.level - target))
}
function earResults() {
  const rows = earMatches()
  $('#earCount').textContent = fa(rows.length) + ' انتخاب'
  $('#earResults').innerHTML = rows.length ? rows.map(x => {
    const progress = earEntry(x.id)
    return btn('<small>' + esc(earMeta(x)) + '</small><strong>' + (progress.saved ? '★ ' : '') + esc(x.title) +
      '</strong><small>' + (progress.done ? '✓ مرور شد · ' : '') + esc(x.source) + '</small>', 'go', ['listening', x.id], 'ear-choice')
  }).join('') : illustratedState('noResults', 'با این فیلترها چیزی پیدا نشد.', btn('نمایش همه', 'earReset'))
}
actions.earReset = () => {
  Object.assign(earFilter, { kind: '', level: '', search: '', saved: false, offline: false })
  draw()
}
changes.earFilter = (value, el) => {
  earFilter[el.dataset.k] = value
  earResults()
}
function earIndex() {
  const select = (key, label, all, options) => '<label>' + label + '<select data-change="earFilter" data-k="' + key + '">' +
    Object.entries({ '': all, ...options }).map(([id, name]) => '<option value="' + id + '"' +
      (earFilter[key] === id ? ' selected' : '') + '>' + name + '</option>').join('') + '</select></label>'
  return btn('← تمرین', 'go', ['practice'], 'quiet') +
    sectionBanner('practice', 'شنیدار', '<p>از یک سؤال شروع کن. بار اول فقط معنی کلی را بگیر. بار دوم جواب را با صدای خودت بگو.</p>',
      btn('فایل صوتی یا فیلم خودم', 'go', ['listening', 'local'], 'primary')) +
    '<div class="ear-filters">' + select('level','سطح','همهٔ سطح‌ها',stageTitles.map((t, i) => 'L' + i + ' · ' + t)) +
    select('kind','نوع','همهٔ منابع',earKinds) + '<label>جست‌وجو<input id="earSearch" type="search" value="' + esc(earFilter.search) +
    '" placeholder="مثلاً فرح، عراقی یا خلاص"></label></div>' +
    '<div class="row"><label class="chk"><input type="checkbox" data-change="earFilter" data-k="offline" ' + (earFilter.offline ? 'checked' : '') +
    '> آفلاین</label><label class="chk"><input type="checkbox" data-change="earFilter" data-k="saved" ' + (earFilter.saved ? 'checked' : '') +
    '> نشان‌شده</label>' + btn('همه', 'earReset', [], 'quiet') + '<small id="earCount" role="status"></small></div>' +
    '<small>نزدیک‌ترین سطح به مسیر تو اول می‌آید. خبرها آرشیوی‌اند. سطح پادکست و خبر بر اساس تکلیف شنیدن است.</small>' +
    '<div id="earResults"></div>'
}

function earPlayer(x) {
  const local = !x
  const resume = x?.stream && earEntry(x.id).at
  return (resume ? '<small>ادامه از ' + earTime(resume) + '</small>' : '') + (local ? '<label>انتخاب از دستگاه<input id="earFile" type="file" accept="audio/*,video/*"></label><small>فایل روی دستگاهت می‌ماند. برای پخش دوباره پس از خروج، آن را دوباره انتخاب کن.</small>' : '') +
    (x?.takes?.length > 1 ? '<label>گوینده <select id="earTake">' + x.takes.map((v, i) => '<option value="' + v + '">خوانش ' + fa(i + 1) + '</option>').join('') + '</select></label>' : '') +
    '<div id="earDeck"' + (local ? ' hidden' : '') + '><div id="earMedia"></div><div class="row">' +
    btn('۵ ثانیه عقب', 'earJump', [-5]) + btn('۵ ثانیه جلو', 'earJump', [5]) +
    '<label>سرعت <select id="earSpeed">' + [0.6,0.7,0.75,0.85,1,1.15,1.25,1.5].map(r =>
      '<option value="' + r + '"' + (state.set.rate === r ? ' selected' : '') + '>' + r + '×</option>').join('') + '</select></label></div>' +
    '<div class="row">' + btn('آغاز بازه', 'earPoint', ['a']) + btn('پایان و تکرار', 'earPoint', ['b']) + btn('لغو بازه', 'earPoint', ['clear'], 'quiet') +
    '</div><small id="earRange" role="status"></small><div id="earError" role="alert"></div></div>'
}
function earLesson(x) {
  const p = earEntry(x.id)
  const goal = x.kind === 'news' || x.kind === 'pod' ? '<small>برای شروع ' + fa([20,30,45,60,90,120][x.level]) + ' ثانیه از گفتار اصلی را انتخاب کن. مقدمه را رد کن.</small>' : ''
  const source = x.url ? '<p>' + link(x.url, x.scene ? 'دیدن صحنه در Playaling ↗' : 'صفحهٔ ناشر ↗') +
    (x.scene ? ' · کلیپ ' + fa(x.scene) + ' در مقالهٔ عمومی. نسخهٔ کامل ممکن است ورود بخواهد.' : ' · ' + esc(x.original)) + '</p>' : ''
  const task = x.answer ? '<div class="row" id="earQuiz">' +
    mix([x.answer,x.wrong],x.id).map(a => btn(esc(a), 'earAnswer', [a])).join('') + '</div><p id="earFeedback" role="status"></p>' : ''
  return '<div><small>' + esc(earMeta(x)) + ' · ' + esc(x.source) + '</small></div><h1>' + esc(x.title) + '</h1>' +
    '<div class="card ear-lesson">' + (x.scene ? ar(x.phrase, 'focus-word') : '') + '<p>' + esc(x.ask) + '</p>' + goal +
    (x.scene ? '' : earPlayer(x)) + source + task +
    (x.hint ? '<details id="earHint"><summary>سرنخ فارسی و بازگویی</summary><p>' + esc(x.hint) + '</p></details>' : '') +
    (x.lesson ? btn('تمرین اصلی', 'open', x.lesson, 'quiet') : '') +
    '<div class="row">' + btn(p.saved ? '★ نشان‌شده' : '☆ نشان کن', 'earToggle', ['saved']) +
    btn(p.done ? '✓ مرور شد' : 'مرور کردم', 'earToggle', ['done']) +
    btn('بعدی', 'earNext', [], 'primary') + '</div><small>مرور این بخش خودسنجی است و نمرهٔ مسیر را تغییر نمی‌دهد.</small></div>'
}
views.listening = id => {
  const x = earById.get(id)
  if (!x && id !== 'local') return earIndex()
  return btn('← همهٔ شنیدنی‌ها', 'go', ['listening'], 'quiet') +
    (x ? earLesson(x) : '<h1>شنیدن با فایل شخصی</h1><div class="card">' + earPlayer(null) + '</div>') +
    '<div class="card"><h2>دفتر اصطلاحات</h2><form data-do="earNote"><label>عبارت یا برداشت من<input name="note" required maxlength="500" placeholder="مثلاً شكو؟ یعنی چی شده؟"></label>' +
    '<button>ثبت در دفتر با زمان پخش</button></form><div id="earNotes"></div></div>' +
    '<form class="card" data-do="earSearchVideo"><label>جست‌وجوی عبارت در ویدئوهای عربی<input name="phrase" required maxlength="100" value="' +
    esc(x?.phrase) + '"></label><button>جست‌وجو در YouGlish ↗</button><small> فقط عبارت جست‌وجو ارسال می‌شود.</small></form>'
}
actions.earSearchVideo = form => {
  const q = form.get('phrase').trim()
  if (q) window.open('https://youglish.com/pronounce/' + encodeURIComponent(q) + '/arabic', '_blank', 'noopener,noreferrer')
}
actions.earToggle = (key, b) => {
  const value = !earEntry(viewArg)[key]
  earSave(viewArg, { [key]: value })
  b.textContent = key === 'saved' ? (value ? '★ نشان‌شده' : '☆ نشان کن') : (value ? '✓ مرور شد' : 'مرور کردم')
}
actions.earNext = () => {
  const rows = earMatches(), i = rows.findIndex(x => x.id === viewArg)
  go('listening', rows[i + 1]?.id || null)
}
actions.earAnswer = answer => {
  const x = earById.get(viewArg)
  $('#earFeedback').textContent = answer === x.answer ? 'درست است.' : 'دوباره گوش کن و یک بار دیگر جواب بده.'
  if (answer === x.answer) $('#earHint').open = true
}

let deck = null
function releaseDeck() {
  if (!deck) return
  const { media, objectURL, remember } = deck
  remember()
  deck = null
  media.pause()
  media.removeAttribute('src')
  media.load()
  if (objectURL) URL.revokeObjectURL(objectURL)
}
function mountDeck(item, file, clip) {
  releaseDeck()
  const media = document.createElement(file?.type.startsWith('video/') ? 'video' : 'audio')
  const objectURL = file && URL.createObjectURL(file)
  const id = item?.id || 'local'
  const remember = () => {
    if (!item?.stream || !Number.isFinite(media.duration) || !media.currentTime) return
    const at = media.ended ? 0 : Math.floor(media.currentTime)
    if (at !== earEntry(id).at) earSave(id, { at })
  }
  deck = { media, objectURL, remember, name: file?.name || item.title, id, a: 0, b: 0, clip, seek: null }
  const active = () => deck?.media === media
  $('#earDeck').hidden = false
  if (file) $('#earFile').value = ''
  $('#earError').replaceChildren()
  $('#earRange').textContent = 'برای تکرار، هنگام شنیدن ابتدا و انتهای جمله را مشخص کن.'
  media.controls = true
  media.playsInline = true
  media.preload = item?.stream ? 'none' : 'metadata'
  media.dir = 'ltr'
  media.setAttribute('aria-label', deck.name)
  media.defaultPlaybackRate = media.playbackRate = +$('#earSpeed').value
  media.onplay = () => { if (active()) { stopFeedback(); stopAudio() } }
  media.onloadedmetadata = () => {
    if (!active()) return
    const at = deck.seek ?? (item?.stream && earEntry(id).at)
    if (at && at < media.duration - 1) media.currentTime = at
  }
  media.ontimeupdate = () => {
    if (active() && deck.b && media.currentTime >= deck.b) media.currentTime = deck.a
  }
  media.onended = () => {
    if (!active()) return
    if (deck.b) { media.currentTime = deck.a; media.play().catch(() => {}) }
    else remember()
  }
  media.onpause = () => { if (active()) remember() }
  media.onerror = () => {
    if (!active()) return
    $('#earError').innerHTML = (file ? 'این قالب در مرورگر پخش نمی‌شود. فایل دیگری انتخاب کن.' :
      item.stream ? 'پخش از ناشر در دسترس نیست. اتصال یا صفحهٔ ناشر را بررسی کن.' : 'فایل صوتی در دسترس نیست.') +
      btn('تلاش دوباره', 'earRetry', [], 'quiet')
  }
  $('#earMedia').replaceChildren(media)
  media.src = objectURL || item.stream || src(clip || item.clip)
  renderEarNotes()
}
actions.earRetry = () => deck?.media.load()
actions.earJump = delta => {
  if (!deck || !Number.isFinite(deck.media.duration)) return toast('ابتدا پخش را شروع کن.')
  deck.media.currentTime = Math.max(0, Math.min(deck.media.duration, deck.media.currentTime + delta))
}
actions.earPoint = side => {
  if (!deck) return
  const { media } = deck
  if (side === 'clear') {
    deck.a = deck.b = 0
    $('#earRange').textContent = 'تکرار خاموش است.'
    return
  }
  if (!Number.isFinite(media.duration)) return toast('ابتدا پخش را شروع کن.')
  if (side === 'a') {
    deck.a = media.currentTime
    deck.b = 0
    $('#earRange').textContent = 'آغاز در ' + earTime(deck.a) + ' • حالا پایان را بزن.'
    return
  }
  if (media.currentTime < deck.a + 0.4) return toast('پایان باید دست‌کم ۰٫۴ ثانیه بعد از آغاز باشد.')
  deck.b = media.currentTime
  media.currentTime = deck.a
  $('#earRange').textContent = 'تکرار از ' + earTime(deck.a) + ' تا ' + earTime(deck.b)
  media.play().catch(() => toast('برای تکرار، پخش را بزن.'))
}
function renderEarNotes() {
  const box = $('#earNotes')
  if (!box) return
  box.innerHTML = state.items.filter(x => x.kind === 'note' && x.listening === viewArg &&
    (viewArg !== 'local' || x.file === deck?.name)).map(x =>
    '<div class="line">' + (deck && Number.isFinite(x.at) ? btn(earTime(x.at), 'earSeek', [x.id], 'quiet') : '') +
    ' ' + esc(x.text) + '</div>').join('')
}
actions.earSeek = id => {
  const note = state.items.find(n => n.id === id && n.listening === viewArg)
  if (!deck || !note || !Number.isFinite(note.at)) return
  if (note.take && $('#earTake') && earById.get(viewArg)?.takes.includes(note.take)) {
    $('#earTake').value = note.take
    if (deck.clip !== note.take) mountDeck(earById.get(viewArg), null, note.take)
  }
  actions.earPoint('clear')
  deck.seek = note.at
  deck.media.currentTime = note.at
  deck.media.play().catch(() => toast('پخش در دسترس نیست.'))
}
actions.earNote = (data, form) => {
  const text = data.get('note').trim()
  if (!text || (viewArg === 'local' && !deck)) return toast('اول منبع را انتخاب کن و یک یادداشت بنویس.')
  const at = deck?.media.currentTime
  state.items.push({ id: uid(), kind: 'note', listening: viewArg, at, take: deck?.clip,
    file: deck?.objectURL ? deck.name : undefined, text, t: Date.now(),
    title: 'شنیدار · ' + (deck?.name || earById.get(viewArg).title) + (deck ? ' · ' + earTime(at) : '') })
  save()
  form.reset()
  renderEarNotes()
}
after.listening = id => {
  if ($('#earResults')) {
    $('#earSearch').oninput = e => { earFilter.search = e.target.value; earResults() }
    earResults()
    return
  }
  const item = earById.get(id)
  if ($('#earFile')) $('#earFile').onchange = e => {
    const file = e.target.files[0]
    if (file) mountDeck(null, file)
  }
  if ($('#earTake')) $('#earTake').onchange = e => mountDeck(item, null, e.target.value)
  if ($('#earSpeed')) $('#earSpeed').onchange = e => { if (deck) deck.media.playbackRate = +e.target.value }
  if (item && !item.scene) mountDeck(item, null, item.clip)
  else renderEarNotes()
}
addEventListener('pagehide', () => { deck?.media.pause(); deck?.remember() })
