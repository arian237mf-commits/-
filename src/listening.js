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
// Prefer stable publisher media URLs. Keep the original RSS enclosure for recovery.
function streamRoutes(x) {
  const url = new URL(x.stream)
  if (url.hostname === 'anchor.fm') {
    const direct = decodeURIComponent(url.pathname.split('/').pop())
    if (direct.startsWith('https://d3ctxlq1ktw2nl.cloudfront.net/')) return [direct, x.stream]
  }
  if (url.hostname === 'news.un.org') url.pathname = url.pathname.replace(/^\/feed\/listen\/\d+\//, '/')
  else if (['traffic.omny.fm','injector.simplecastaudio.com'].includes(url.hostname)) url.search = ''
  return [...new Set([url.href, x.stream])]
}
// An alternative exercise is never substituted for the actual episode.
const earCompanions = {
  ip25:'d1_1', ip24:'o_2c055', ip23:'ear_265', ip22:'o_3c083', ip21:'o_3c024', ip20:'d1_1',
  ip19:'d13_2', ip18:'o_2r030', ip17:'o_3i007', ip16:'d5_1', ip15:'o_1p006', ip14:'o_2r030',
  ip13:'d2_1', ip12:'ear_61', ip11:'o_2c067', ip10:'o_1n003', ip9:'d4_1',
  ip8:'o_3n013', ip7:'d10_2', ip6:'d10_1', ip5:'d7_1', ip4:'o_1c015', ip3:'o_2c024',
  ip2:'d5_1', ip1:'ear_68', ip0:'o_3c074', sp2:'ear_65', sp5:'f213', sp69:'ear_72',
  ap537:'d6_2', ap633:'o_3c077', ap260:'f505', ap302:'o_2p034', un44:'o_3c051',
  un36:'o_2c082', un60:'f261', un46:'f1310', un37:'o_3c038', un56:'ear_72',
  un40:'f1659', un58:'ear_73', un91:'ear_79', un17:'f94', un48:'f213', un74:'f1548'
}
const attached = new Set()
const fileKey = id => 'episode:' + id
async function listAttachments() {
  const keys = await vault.run('readonly', s => s.getAllKeys()).catch(() => [])
  attached.clear()
  for (const k of keys) if (typeof k === 'string' && k.startsWith('episode:')) attached.add(k.slice(8))
  if ($('#earResults')) earResults()
}
const earFilter = { kind: '', level: '', search: '', saved: false, offline: false }
const earTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0')
const earMeta = x => ['L' + x.level, x.dialect, x.seconds ? earTime(x.seconds) : '', attached.has(x.id) ? 'نسخهٔ دستگاه' : x.clip ? 'آفلاین' : x.date || 'آنلاین'].filter(Boolean).join(' · ')
const earEntry = id => state.set.listening?.[id] || {}
function earSave(id, patch) {
  state.set.listening ||= {}
  state.set.listening[id] = { ...earEntry(id), ...patch }
  save()
}
function dailyListening() {
  const resume = earLibrary.filter(x => x.stream && earEntry(x.id).at && !earEntry(x.id).done)
    .sort((a,b) => (earEntry(b.id).updated || 0) - (earEntry(a.id).updated || 0))[0]
  return resume ? deskRow('ادامهٔ شنیدن', esc(resume.title), earTime(earEntry(resume.id).at), 'go', ['listening',resume.id]) :
    deskRow('شنیدار سطح‌بندی‌شده', 'گوش کن و با صدای خودت بازگو کن', 'تمرین', 'go', ['listening'])
}
function lessonListening(key) {
  const x = earLibrary.find(x => x.lesson?.join(':') === key)
  if (!x) return ''
  const related = earLibrary.filter(episode => earCompanions[episode.id] === x.id)
  return '<div class="card"><h2>از شنیدن تا گفتن</h2><p>یک جمله را انتخاب کن. بدون متن تکرارش کن و صدایت را با نمونه بسنج.</p>' +
    btn('تکرار بازه و ضبط • ' + esc(x.title), 'go', ['listening', x.id]) +
    related.map(ep => '<div class="row"><small>شنیدن بیشتر • اینترنت • L' + ep.level + '</small>' +
      btn(esc(ep.title), 'go', ['listening', ep.id], 'quiet') + '</div>').join('') + '</div>'
}
function earMatches() {
  const q = norm(earFilter.search)
  const target = +(nextCheck()?.level.slice(1) || 0)
  return earLibrary.filter(x => (!earFilter.kind || earFilter.kind === x.kind) &&
    (!earFilter.level || x.level === +earFilter.level) && (!earFilter.saved || earEntry(x.id).saved) &&
    (!earFilter.offline || x.clip || attached.has(x.id)) && (!q || norm([x.title, x.source, x.original, x.dialect, x.phrase].join(' ')).includes(q)))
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
    '<div id="earDeck"' + (local ? ' hidden' : '') + '><div id="earMedia"></div><div id="earError" role="status"></div><div class="row">' +
    btn('۵ ثانیه عقب', 'earJump', [-5]) + btn('۵ ثانیه جلو', 'earJump', [5]) +
    '<label>سرعت <select id="earSpeed">' + [0.6,0.7,0.75,0.85,1,1.15,1.25,1.5].map(r =>
      '<option value="' + r + '"' + (state.set.rate === r ? ' selected' : '') + '>' + r + '×</option>').join('') + '</select></label></div>' +
    '<div class="row">' + btn('آغاز بازه', 'earPoint', ['a']) + btn('پایان و تکرار', 'earPoint', ['b']) + btn('لغو بازه', 'earPoint', ['clear'], 'quiet') +
    '</div><small id="earRange" role="status"></small></div>'
}
function episodeTools(x) {
  const alt = earById.get(earCompanions[x.id])
  return '<div class="row">' + link(streamRoutes(x)[0], 'باز کردن مستقیم صوت ↗') +
    btn('تغییر مسیر پخش', 'earRoute', [], 'quiet') + '</div>' +
    '<details id="episodeFiles"><summary>نسخهٔ آفلاین همین قسمت</summary><p>اگر فایل این قسمت را داری، اینجا انتخاب کن. پس از تأیید پخش، می‌توانی آن را فقط در همین مرورگر نگه داری. فایل در پشتیبان لسان نمی‌آید.</p>' +
    '<input aria-label="فایل همین قسمت" id="earFile" type="file" accept="audio/*"><div id="episodeActions"></div></details>' +
    '<small>تمرین جداگانهٔ آفلاین</small> ' + btn(esc(alt.title) + ' · L' + alt.level, 'go', ['listening',alt.id], 'quiet')
}
function voicePractice(x) {
  return '<details class="ear-voice"><summary>نوبت تو • ضبط و مقایسه</summary><p>' +
    (x?.kind === 'iraq' || x?.takes ? 'یک بار گوش کن و با همان مکث‌ها تکرار کن. بعد سرمشق و صدای خودت را پشت سر هم بشنو.' :
    'یک عبارت کوتاه را تقلید کن. سپس اصل پیام را با یک جملهٔ عربی از خودت بگو.') +
    '</p><div id="earPractice">' + (x?.clip && x.kind !== 'talk' ? echoDrill(x.clip, x.title) : recorder('', x?.title || 'بازگویی شخصی')) + '</div></details>'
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
    (x.scene ? '' : earPlayer(x)) + (x.stream ? episodeTools(x) : '') + source + task + voicePractice(x) +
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
    (x ? earLesson(x) : '<h1>شنیدن با فایل شخصی</h1><div class="card">' + earPlayer(null) + voicePractice(null) + '</div>') +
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
  clearTimeout(deck.timer)
  deck = null
  media.pause()
  media.removeAttribute('src')
  media.load()
  if (objectURL) URL.revokeObjectURL(objectURL)
}
function mountDeck(item, file, clip, route = 0, saved = false) {
  stopAudio()
  releaseDeck()
  const media = document.createElement(file?.type.startsWith('video/') ? 'video' : 'audio')
  const objectURL = file && URL.createObjectURL(file)
  const id = item?.id || 'local'
  const remember = () => {
    if (!item?.stream || !Number.isFinite(media.duration) || (!deck.started && !media.currentTime)) return
    const at = media.ended ? 0 : Math.floor(media.currentTime)
    if (at !== earEntry(id).at) earSave(id, { at, updated: Date.now() })
  }
  deck = { media, objectURL, remember, item, route, file, saved, name: file?.name || item.title, id, a: 0, b: 0, clip, seek: null }
  const active = () => deck?.media === media
  $('#earDeck').hidden = false
  if (file) $('#earFile').value = ''
  const panel = $('#earError')
  panel.replaceChildren()
  if (item?.takes) $('#earPractice').innerHTML = echoDrill(clip, item.title)
  if (item?.stream) showEpisodeFile()
  $('#earRange').textContent = 'برای تکرار، هنگام شنیدن ابتدا و انتهای جمله را مشخص کن.'
  media.controls = true
  media.playsInline = true
  media.preload = item?.stream ? 'none' : 'metadata'
  media.dir = 'ltr'
  media.setAttribute('aria-label', deck.name)
  media.defaultPlaybackRate = media.playbackRate = +$('#earSpeed').value
  const remote = item?.stream && !file
  if (remote) panel.textContent = navigator.onLine ?
    'با زدن پخش، صدا از ناشر دریافت می‌شود.' : 'آفلاین هستی. می‌توانی فایل همین قسمت را پایین‌تر انتخاب کنی.'
  const clearWait = () => { if (active()) clearTimeout(deck.timer) }
  const waiting = () => {
    if (!active() || !remote || media.paused) return
    clearWait()
    panel.textContent = route ? 'در حال اتصال از مسیر دوم…' : 'در حال دریافت صدا…'
    deck.timer = setTimeout(() => {
      if (active() && !media.paused && media.readyState < 3) fail('زمان انتظار تمام شد.')
    }, 25000)
  }
  media.onwaiting = waiting
  media.onplay = () => {
    if (!active() || media.paused) return
    if (rec) { media.pause(); return toast('اول ضبط را تمام کن.') }
    stopFeedback(); stopAudio(); waiting()
  }
  media.onplaying = () => {
    if (!active()) return
    clearWait()
    deck.started = true
    panel.textContent = ''
    if (file && item) showEpisodeFile()
  }
  media.onloadedmetadata = () => {
    if (!active()) return
    const at = deck.seek ?? (item?.stream && earEntry(id).at)
    if (at && at < media.duration - 1) media.currentTime = at
    deck.seek = null
  }
  media.ontimeupdate = () => {
    if (active() && deck.b && media.currentTime >= deck.b) media.currentTime = deck.a
  }
  media.onended = () => {
    if (!active()) return
    if (deck.b) { media.currentTime = deck.a; media.play().catch(() => {}) }
    else remember()
  }
  media.onpause = () => {
    if (!active()) return
    clearWait()
    if (!media.error && !panel.querySelector('button')) panel.textContent = ''
    remember()
  }
  function fail(reason) {
    if (!active()) return
    clearWait()
    if (remote && !route && navigator.onLine && streamRoutes(item).length > 1) return switchRoute(1)
    media.pause()
    panel.innerHTML = (file ? 'این فایل خوانده نشد. فایل دیگری انتخاب کن.' :
      remote ? (navigator.onLine ? reason + ' فایل مستقیم یا نسخهٔ دستگاه را امتحان کن.' : 'اینترنت قطع است. فایل همین قسمت یا تمرین آفلاین را انتخاب کن.') :
      'فایل صوتی در دسترس نیست. نسخهٔ تک‌فایلی را امتحان کن.') + btn('تلاش دوباره', 'earRetry', [], 'quiet')
  }
  media.onerror = () => fail(media.error?.code === 3 ? 'مرورگر نتوانست صدا را بخواند.' : 'دریافت صدا از ناشر ناموفق بود.')
  $('#earMedia').replaceChildren(media)
  media.src = objectURL || (remote ? streamRoutes(item)[route] : src(clip || item.clip))
  renderEarNotes()
}
function switchRoute(route, retry = false) {
  if (!deck) return
  if (rec) return toast('اول ضبط را تمام کن.')
  const { item, file, clip, saved, media, a, b, seek } = deck
  const at = media.currentTime || seek
  mountDeck(item, retry ? file : null, clip, route, retry && saved)
  const current = deck
  Object.assign(current, { a, b, seek: at || null })
  if (b) $('#earRange').textContent = 'تکرار از ' + earTime(a) + ' تا ' + earTime(b)
  current.media.play().catch(e => {
    if (current === deck && e.name === 'NotAllowedError') $('#earError').textContent = 'برای شروع، پخش را بزن.'
  })
}
actions.earRetry = () => switchRoute(0, true)
actions.earRoute = () => switchRoute(deck.file ? 0 : 1 - deck.route)
function showEpisodeFile() {
  const { id, file, saved, started } = deck
  $('#episodeActions').innerHTML = (file ? '<small>' + (saved ? 'پخش از دستگاه • ' : 'فایل انتخابی • ') +
    esc(file.name) + '</small>' + (!saved && started ? btn('نگه‌داری در مرورگر', 'earKeep') : '') : '') +
    (attached.has(id) ? btn('حذف نسخهٔ ذخیره‌شده', 'earForget', [], 'quiet') : '')
  if (file) $('#episodeFiles').open = true
}
actions.earKeep = async () => {
  const current = deck
  if (!current?.file || !current.started) return
  try {
    await vault.put({ id:fileKey(current.id), kind:'episode', blob:current.file })
    attached.add(current.id)
    current.saved = true
    if (deck === current) showEpisodeFile()
  } catch { toast('فضای ذخیره‌سازی در دسترس نیست. تا خروج از این صفحه می‌توانی گوش کنی.') }
}
actions.earForget = async () => {
  const current = deck
  await vault.del(fileKey(current.id))
  attached.delete(current.id)
  current.saved = false
  if (deck === current) showEpisodeFile()
}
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
  if (!deck || !note || !Number.isFinite(note.at) || rec) return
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
    listAttachments()
    return
  }
  const item = earById.get(id)
  if ($('#earFile')) $('#earFile').onchange = e => {
    const file = e.target.files[0]
    if (rec) { e.target.value = ''; return toast('اول ضبط را تمام کن.') }
    if (file) mountDeck(item, file)
  }
  if ($('#earTake')) $('#earTake').onchange = e => {
    if (rec) { e.target.value = deck.clip; return toast('اول ضبط را تمام کن.') }
    mountDeck(item, null, e.target.value)
  }
  if ($('#earSpeed')) $('#earSpeed').onchange = e => { if (deck) deck.media.playbackRate = +e.target.value }
  if (item && !item.scene) mountDeck(item, null, item.clip)
  else renderEarNotes()
  if (item?.stream) {
    const initial = deck
    vault.run('readonly', s => s.get(fileKey(id))).then(row => {
      if (!row || deck !== initial || initial.media.networkState === 2 || !initial.media.paused || initial.started) return
      attached.add(id)
      mountDeck(item, row.blob, null, 0, true)
    }).catch(() => {})
  }
}
addEventListener('pagehide', () => { deck?.media.pause(); deck?.remember() })
