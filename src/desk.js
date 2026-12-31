'use strict'

const brand = '<span class="brand" role="img" aria-label="لسان"><span class="brand-full">' +
  LisanMotion.logo() + '</span><span class="brand-compact">' + LisanMotion.logo(true) + '</span></span>'
function navigation() {
  return brand + NAV.map(([v, f, a]) => btn(icon(v) + '<span>' + (state.set.arabic ? a : f) +
    '</span>', 'go', [v], (PARENT[view] || view) === v ? 'on' : '')).join('')
}
function topbar() {
  return '<header class="topbar">' + brand + '<div class="topbar-tools">' + themeSelect() +
    btn(icon('me') + '<span class="sr">من</span>', 'go', ['me'], 'quiet') +
    btn(icon('settings') + '<span class="sr">تنظیمات</span>', 'go', ['settings'], 'quiet') + '</div></header>'
}
function dayStamp(i) {
  const d = new Date()
  d.setDate(d.getDate() - (d.getDay() + 1) % 7 + i)
  const active = !!state.sessions[today(d)]
  const seal = '<span class="day-mark">' + kitIcon(lisanArt.days[i]) + '</span>'
  return '<div class="stamp' + (today(d) === today() ? ' current' : '') + (active ? ' studied' : '') + '">' +
    seal + '<span>' + d.toLocaleDateString('fa-IR', { weekday: 'long' }) + '<small>' +
    d.toLocaleDateString('fa-IR', { day: 'numeric', month: 'long' }) + (active ? ' ✓' : '') + '</small></span></div>'
}
function deskRow(title, example, extra, action, args, active = false) {
  return btn('<i></i><b>' + esc(title) + '</b><span>' + example + '</span><small>' + esc(extra) + '</small>',
    action, args, 'desk-row' + (active ? ' current' : ''))
}
function todayDesk(plan) {
  const time = Object.entries(state.study).reduce((ms, [key, v]) => key.startsWith(today() + '|') ? ms + v : ms, 0)
  const minutes = Math.floor(time / 60000), limit = dailyLimit(), due = dueCards()
  const goal = nextGoal(), session = goal && goalItem(goal)
  const next = plan[0]
  const title = next ? short([next.kind, next.id]) : 'تمرین آزاد'
  const head = next ? TRACKS[next.track].name : 'با انتخاب خودت'
  const action = next ? ['open', [next.kind, next.id]] : ['go', ['practice']]
  const period = '<span>' + fa(minutes) + (limit ? ' از ' + fa(limit) : '') + ' دقیقه</span>'
  const hero = `<div class="today-title"><h1>${state.set.arabic ? 'برنامج اليوم' : 'برنامهٔ امروز'}</h1>
    <time datetime="${today()}">${new Date().toLocaleDateString('fa-IR', { weekday: 'long', month: 'long', day: 'numeric' })}</time></div>
    ${zeroIndex(null,"فصل صفر • ۵۴ درس و ۷ اجرای عملی")}${oneIndex(null,"فصل یک • ۱۳۰ درس و ۱۶ اجرای عملی")}
    <section class="hero etching">${artImage(lisanArt.sections.home, 'city', lisanArt.sections.heritageHome[0])}<div class="hero-copy">
    <div class="rubric">${esc(head)}${next ? ' <i></i> ' + fa(next.min) + ' دقیقه' : ''}</div>
    <h2 class="${title.length > 18 ? 'long' : ''}">${esc(title)}</h2>
    ${btn((next ? next.resume ? 'ادامهٔ درس' : next.kind === 'checkpoint' ? 'شروع آزمون' : next.kind === 'review' ? 'شروع مرور' : 'شروع درس' : 'انتخاب تمرین') + icon('arrow'), ...action, 'primary')}</div></section>`
  const picks = plan.map((item, i) => {
    const { kind, id } = item
    const sample = kind === 'read' ? ar(C.read.find(r => r.id === id).syll.slice(0, 4).join('  ·  ')) :
      kind === 'speak' ? ar(C.dlg.find(d => d.id === id).lines[0][1]) : esc(item.why)
    return deskRow(short([kind, id]), sample, fa(item.min) + ' دقیقه', 'open', [kind, id], i === 0)
  })
  if (session) {
    const day = session.lesson
    const target = day && state.set.busy ? 'short-' + goal : goal
    picks.push(deskRow(day ? 'مسیر چهار خروجی' : 'سنجش و بازیابی', esc(goal.startsWith('recall-') ? 'بازیابی یک‌روزه' : session.title),
      day ? 'جلسهٔ ' + fa(goal) : 'ادامه', 'go', ['goals', target]))
  }
  picks.push(dailyListening())
  if (recallTurns().length) picks.push(deskRow('گفت‌وگوی عراقی', 'به‌جای گوینده پاسخ بده', 'نوبت تو', 'go', ['reply']))
  if (!foundationReady()) picks.push(deskRow('تمرین خط', ar('بَ   بُ   بِ'), 'نوشتن', 'go', ['writing']))
  if (!plan.some(a => a.kind === 'review') && due.length) picks.push(deskRow('مرور فعال', 'یادآوری از حافظه', fa(due.length) + ' کارت', 'open', ['review', 'due']))
  else picks.push(deskRow('واژه‌های من', 'یادآوری واژه در بافت', 'معجم', 'go', ['lexicon', '@mine']))
  const guide=journeyHome()
  return (guide?guide+'<details class="more-today"><summary>برنامهٔ کامل روز، تمرین آزاد و زمان مطالعه</summary>':hero) + (navigator.onLine ? '' : illustratedState('offline', 'حالت آفلاین')) + `<div class="home-grid">
    <section class="card home-schedule" aria-labelledby="schedule-title">
      <header><h2 id="schedule-title">صف تمرین امروز</h2>
        ${btn(state.set.busy ? 'برنامهٔ کامل' : 'امروز وقت کم دارم', 'busy', [], 'quiet')}</header>
      ${next ? '' : illustratedState('dailyDone', 'الان درس زمان‌بندی‌شده‌ای برای امروز نداری.')}
      <div class="schedule">${picks.join('')}</div>
    </section>
    <div class="home-side">
      <section class="card study-week" aria-labelledby="week-title">
        <header><h2 id="week-title">مطالعهٔ این هفته</h2>${icon('home')}</header>
        <div class="week-strip">${lisanArt.days.map((_, i) => dayStamp(i)).join('')}</div>
        <div class="meter">
          <div><span>زمان مطالعهٔ امروز</span>${period}</div>
          ${limit ? `<progress aria-label="زمان فعال امروز" value="${Math.min(limit, minutes)}" max="${limit}"></progress>` : ''}
        </div>
        ${btn(fa(streak()) + ' روز متوالی ' + icon('arrow'), 'go', ['progress'], 'quiet streak-link')}
      </section>
      <section class="card home-links" aria-label="سنجش">
        ${!state.log.length ? btn(icon('exam') + '<span>تعیین سطح</span>' + icon('arrow'), 'open', ['place', 'now'], 'quiet') : ''}
        ${btn(icon('path') + '<span>همهٔ سنجش‌ها</span>' + icon('arrow'), 'go', ['goals'], 'quiet')}
      </section>
    </div>
  </div>`+(guide?'</details>':'')
}

const mapColors = { speak: '#75bce6', quran: '#e493b2', form: '#ffcf76', read: '#85d5a3', review: '#a8abae' }
views.path = key => {
  const pending = state.set.gates && nextCheck()
  const current = pending || C.route.find(t => t.units.some(u => !did(u.join(':')))) || C.route[0]
  const topic = checkById.get(key) || current, level = +topic.level.slice(1)
  const options = stageTitles.map((title, n) => `<optgroup label="${esc(title)}">${checkpoints.filter(t => t.level === 'L' + n)
    .map(t => `<option value="${esc(t.id)}"${t === topic ? ' selected' : ''}>${passed(t.id) ? '✓ ' : ''}${esc(t.title)}</option>`).join('')}</optgroup>`).join('')
  const units = topic.final ? [] : topic.units
  const next = units.findIndex(u => !did(u.join(':')))
  const completed = next < 0 && passed(topic.id)
  const step = next === -1 ? ['checkpoint', topic.id] : units[next]
  const tasks = [...units, ['recap', topic.id], ['checkpoint', topic.id]]
  const locked = blockAfter(topic, pending)
  const nodes = tasks.map(([kind, id], i) => {
    const k = kind + ':' + id, track = kind === 'read' ? 'read' : UNIT[kind].track || 'review'
    const done = kind === 'checkpoint' ? passed(id) : state.done[k]
    const closed = prerequisite(k, kind, id)
    const active = !closed && !done && i === (next < 0 ? tasks.length - 1 : next)
    const title = kind === 'checkpoint' ? 'آزمون' : kind === 'recap' ? 'مرور' : short([kind, id])
    const marker = done ? icon('check') : closed ? icon('lock') : state.skip[k] ? 'م' : active ? '★' : ''
    const col = Math.floor(i / 3) % 2 ? 3 - i % 3 : i % 3 + 1
    const status = done ? 'تکمیل شد' : closed ? 'قفل' : state.skip[k] ? 'معاف' : active ? 'گام بعد' : ''
    const path = i === tasks.length - 1 ? '' : i % 3 === 2 ? 'down' : Math.floor(i / 3) % 2 ? 'right' : 'left'
    return `<div class="station ${path}" style="grid-area:${Math.floor(i / 3) + 1}/${col};--rail:${mapColors[track]}">` +
      btn(`<span class="station-label">${esc(title)}</span><i aria-hidden="true">${marker}</i><small>${status}</small>`, 'open', [kind, id],
        (active ? 'next-stop' : done ? 'arrived' : '')) + '</div>'
  }).join('')
  const ix = checkpoints.indexOf(topic)
  const move = delta => checkpoints[ix + delta] ? btn(delta === -1 ? 'قبلی' : 'بعدی', 'go', ['path', checkpoints[ix + delta].id], 'quiet') : ''
  const blocked = prerequisite(step.join(':'), ...step)
  const [desktop, mobile] = lisanArt.maps[level]
  const topicArt = lisanArt.route[topic.id]
  return `<div class="map-heading"><h1>${artImage([lisanArt.levels[level]], 'level-emblem')} نقشهٔ یادگیری <bdi>${topic.level}</bdi></h1>
    ${btn('چهار خروجی', 'go', ['goals'], 'quiet')}</div>
    ${!level ? zeroIndex(null,'فصل صفر • درسنامه‌ها و تمرین عملی') : ''}${level===1 ? oneIndex(null,'فصل یک • درسنامه و تمرین عملی') : ''}
    ${level===2 ? l2Index() : level===3 ? l3Index() : level===4 ? l4Index() : ""}
    ${level<2&&current.id===topic.id?routePanel(topic.level,true):''}
    <div class="row map-pick">${move(-1)}<select class="grow" aria-label="انتخاب مبحث" data-change="mapTopic">${options}</select>${move(1)}</div>
    <div class="railway"><section><div class="map-scene" style="--map-rows:${Math.ceil(tasks.length / 3)}">
    ${artImage([desktop, `MAP-${level}-D`, mobile, `MAP-${level}-M`], 'map-art')}
    <div class="stations" dir="ltr">${nodes}</div></div>
    <div class="keyline">${Object.entries({ read: 'خط', speak: 'گفتار', quran: 'قرآن', form: 'ساختار و واژه' }).map(([k, t]) =>
      `<span style="--rail:${mapColors[k]}">${t}</span>`).join('')}</div></section>
    <aside>${topicArt ? artImage(topicArt, 'topic-art') : ''}
    <small>${locked ? 'مبحث پیش‌رو' : completed ? 'مبحث تکمیل شد' : 'ایستگاه بعدی'}</small>
    <h2>${esc(next < 0 ? topic.title : short(step))}</h2>
    <p>${esc(locked ? 'پیش‌نیاز: ' + pending.title : completed ? 'برای یادآوری، مرور مبحث را انجام بده.' : next < 0 ? 'پس از تمرین، نتیجهٔ آزمون و کارنامه را بررسی کن.' : learningGoal(...step))}</p>
    ${next >= 0 ? '<p>' + fa(UNIT[step[0]].min) + ' دقیقه</p>' : ''}
    ${blocked ? btn('بازگشت به پیش‌نیاز', 'go', ['path', pending.id], 'primary') : completed ? btn('مرور', 'open', ['recap', topic.id], 'primary') : btn(next < 0 ? 'آزمون' : 'شروع تمرین', 'open', step, 'primary')}</aside></div>
    <div class="map-meta">${esc(stageTitles[level])} · ${fa(topic.units.filter(u => state.done[u.join(':')]).length)} از ${fa(topic.units.length)} درس
    ${checkControls(topic)}${level > 1 ? goalStage(level) : ''}${btn('جست‌وجوی درس', 'go', ['practice', 'search'], 'quiet')}
    ${btn('مبحث جاری', 'go', ['path'], 'quiet')}</div>`
}
changes.mapTopic = id => go('path', id)

const clockHours = ['','الواحدة','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة','الحادية عشرة','الثانية عشرة']
const clockTimes = Array.from({length: 144}, (_, i) => [1 + (i * 5 + Math.floor(i / 12) + 3) % 12, (i * 7 + 9) % 12 * 5])
const elapsed = ['', 'وخمس دقائق', 'وعشر دقائق', 'وخمس عشرة دقيقة', 'وعشرون دقيقة', 'وخمس وعشرون دقيقة', 'وثلاثون دقيقة', 'وخمس وثلاثون دقيقة', 'وأربعون دقيقة', 'وخمس وأربعون دقيقة', 'وخمسون دقيقة', 'وخمس وخمسون دقيقة']
const fractions = {0:'تمامًا', 15:'والربع', 20:'والثلث', 30:'والنصف', 35:'إلا خمسًا وعشرين دقيقة', 40:'إلا ثلثًا', 45:'إلا ربعًا', 50:'إلا عشر دقائق', 55:'إلا خمس دقائق'}
function clockPhrases(h, m) {
  const hour = 'الساعة ' + clockHours[h]
  const relative = (m > 30 ? 'الساعة ' + clockHours[h % 12 + 1] : hour) + ' ' + (fractions[m] || elapsed[m / 5])
  return [...new Set([relative, (hour + ' ' + elapsed[m / 5]).trim()])]
}
let clockQuestion = 0, clockMode = 'write'
const clockKey = s => norm(s).replace(/^الساعة/, '')
views.clock = () => {
  const [hours, minutes] = clockTimes[clockQuestion]
  const choices = mix([[hours, minutes], [hours % 12 + 1, minutes], [hours, (minutes + 30) % 60], [hours, minutes ? (minutes + 55) % 60 : 5]], 'clock' + clockQuestion)
  const write = clockMode === 'write'
  return `${btn('بازگشت به تمرین‌ها', 'go', ['practice'], 'quiet')}<h1>قرار به وقت عربی</h1>
    <div class="row">${['write','choose'].map((m,i)=>btn(['پاسخ کتبی','تشخیص عبارت'][i], 'clockMode', [m], m===clockMode?'primary':'quiet')).join('')}</div>
    <div class="card clock-practice">
      <div class="clock-dial" role="img" aria-label="ساعت عقربه‌ای برای تمرین">
        ${artImage(['TIME02','TIME01'])}
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path class="clock-hour" transform="rotate(${(hours % 12) * 30 + minutes / 2} 256 256)" d="M256 269V163"/>
          <path class="clock-minute" transform="rotate(${minutes * 6} 256 256)" d="M256 269V126"/>
          <circle cx="256" cy="256" r="8"/>
        </svg>
      </div>

      <div class="clock-form">
        <h2>${ar('كَمِ السَّاعَةُ الآنَ؟')}</h2>
        ${write ? `<form data-do="readClock"><label>زمان روی ساعت را با حروف عربی بنویس. حرکت‌گذاری اختیاری است.
        <input class="ar" name="time" placeholder="الساعة …" autocomplete="off" required></label><button class="primary">بررسی پاسخ</button></form>`
        : choices.map(([h,m])=>btn(ar(clockPhrases(h,m)[0]),'clockPick',[h,m],'line')).join('')}
        <div id="clock-feedback" aria-live="polite"></div>
        ${btn('ساعت بعدی', 'nextClock', [], 'quiet')}
        <details><summary>راهنمای بیان زمان در فصیح</summary><p>ساعت مؤنث است. برای یک می‌گوییم ${ar('الواحدة')} و از دو به بعد عدد ترتیبی مؤنث می‌آید، مثل ${ar('الثانية، الحادية عشرة')}. با «و» زمان گذشته از ساعت را اضافه کن. با «إلّا» از ساعت بعد کم کن.</p>
        <p>${ar('الثالثة والربع')} یعنی سه و ربع، ولی ${ar('الثالثة إلا ربعًا')} یعنی یک ربع به سه. در دومی «ربعًا» منصوب است. به تفاوت جمع و مفرد در ${ar('خمس دقائق')} و ${ar('عشرون دقيقة')} هم دقت کن.</p></details>
      </div>
    </div>
    <details class="card"><summary>از گفتار عراقی تا فصیح</summary>${say('d5_1_1','گوش کن')}<p>زمانی را که می‌شنوی به فصیح بگو.</p>${recorder('', 'گفتن ساعت')}<details><summary>مقایسه کن</summary>${ar('ثلاثة ونص وخمسة')} در این گفت‌وگو یعنی سه و سی‌وپنج دقیقه. در فصیح می‌توان گفت ${ar(clockPhrases(3,35)[1])}.</details></details>`
}
actions.clockMode = mode => { clockMode = mode; draw() }
actions.clockPick = (h,m) => checkClock(clockPhrases(h,m)[0])
actions.readClock = form => checkClock(form.get('time'))
function checkClock(value) {
  const [h,m] = clockTimes[clockQuestion], forms = clockPhrases(h,m)
  const accepted = forms.map(clockKey)
  if ([15,20,30].includes(m)) accepted.push(accepted[0].replace('وال','و'))
  const ok = accepted.includes(clockKey(value))
  const hint = m > 30 ? 'بعد از «إلّا» مقدار باقی‌مانده را می‌گوییم. نام ساعت را یک واحد جلو ببر.' :
    m ? 'دقیقه‌ها را با «و» به نام ساعت اضافه کن.' : 'برای ساعت کامل می‌توانی «تمامًا» بگذاری.'
  const feedback = $('#clock-feedback')
  feedback.className = ok ? 'note good' : 'note bad'
  feedback.innerHTML = (ok ? 'درست است.' : 'با این نمونه مقایسه کن. ' + hint) +
    forms.map(s=>ar(s,'focus-word')).join('') + '<p>حالا زمان قرار را در جمله بگو.</p>' +
    ar('مَوْعِدُنا في ' + forms[0] + '.') + recorder('', 'زمان قرار')
}
actions.nextClock = () => {
  clockQuestion = (clockQuestion + 1) % clockTimes.length
  draw()
  $('#app .clock-form input, #app .clock-form button').focus()
}

const writingLetters = C.letters.slice(1).concat(C.letters[0])
function writingSounds(l) {
  if (l === 'ا') return ['بَ', 'بَا']
  return Object.keys(C.syllables).filter(s => s.length === 2 && (l === 'ء' ? 'أإ'.includes(s[0]) : s.startsWith(l)))
}
views.writing = arg => {
  const n = writingLetters.some(x => x.l === arg) ? writingLetters.findIndex(x => x.l === arg) : 0
  const letter = writingLetters[n]
  const sounds = writingSounds(letter.l)
  return `<div class="row writing-heading">${artImage(lisanArt.sections.writing)}<h1 class="grow">تمرین خط</h1>
    <select data-change="letter" aria-label="انتخاب حرف">${writingLetters.map((item, i) => `<option value="${item.l}"${i === n ? ' selected' : ''}>${item.name}</option>`).join('')}</select></div>
    <div class="row"><progress class="grow" max="${writingLetters.length}" value="${n + 1}" aria-label="جایگاه حرف"></progress>${fa(n + 1)} از ${fa(writingLetters.length)}</div>
    <div class="pad" data-letter="${letter.l}">${tracePad(letter.l)}
    <p>روی سرمشق بنویس، سپس هجا را بشنو و انتخاب کن.</p>
    <div class="row">${btn(icon('play') + ' بشنو', 'padPlay', [], 'say')}</div>
    <div class="pad-opts">${sounds.map(s => btn(ar(s), 'padSelect', [s])).join('')}</div>
    <p id="padFeedback" role="status"></p>${btn('بررسی هجا', 'padCheck', [], 'primary')}
    <small>فقط تشخیص صدا بررسی می‌شود. شکل خط را خودت با سرمشق بسنج.</small></div>`
}
changes.letter = l => go('writing', l)
actions.padPlay = async button => {
  const pad = button.closest('.pad')
  pad.dataset.answer ||= shuffle(writingSounds(pad.dataset.letter))[0]
  if (await play(C.syllables[pad.dataset.answer].id)) pad.dataset.heard = 'yes'
}
actions.padSelect = (sound, button) => {
  button.closest('.pad').dataset.picked = sound
  $$('.pad-opts button').forEach(b => b.setAttribute('aria-pressed', b === button))
}
actions.padCheck = button => {
  const pad = button.closest('.pad')
  const { answer, picked, heard, letter } = pad.dataset
  if (!heard) return toast('اول صدا را تا پایان بشنو.')
  if (!picked) return toast('یک هجا را انتخاب کن.')
  if (picked !== answer) {
    $('#padFeedback').textContent = 'دوباره بشنو و به حرکت توجه کن.'
    pad.dataset.retry = 'yes'
    return
  }
  record('writing:' + letter, 'L', pad.dataset.retry ? 'fixed' : 'solo', answer, picked, { noCard: true })
  $$('.pad-opts button').forEach(b => { b.disabled = true })
  const i = writingLetters.findIndex(x => x.l === letter)
  $('#padFeedback').innerHTML = 'درست شنیدی. ' + ar(answer) + ' · ' + esc(writingLetters[i].how)
  button.outerHTML = i + 1 < writingLetters.length ? btn('حرف بعد', 'go', ['writing', writingLetters[i + 1].l], 'primary') :
    btn('بازگشت به تمرین', 'go', ['practice'], 'primary')
}

const folioNotes = {
  hikma2: [
    ['قوم', 'اسم، مبتدا', 'قِيمَةُ', 'ارزش'],
    ['كلل', 'اسم، مضاف‌الیه و مضاف', 'كُلِّ', 'هر'],
    ['مرء', 'اسم، مضاف‌الیه', 'امْرِئٍ', 'شخص'],
    ['', 'اسم موصول، خبر', 'مَا', 'آنچه'],
    ['حسن', 'فعل مضارع، باب إفعال', 'يُـ + حْسِنُ + ـهُ', 'آن را نیکو انجام می‌دهد', 'أَحْسَنَ']
  ],
  hikma1: [
    ['قنع', 'اسم، مبتدا', 'الـ + قَنَاعَةُ', 'قناعت'],
    ['مول', 'اسم، خبر', 'مَالٌ', 'دارایی'],
    ['', 'حرف نفی', 'لَا', 'نه'],
    ['نفد', 'فعل مضارع', 'يَـ + نْفَدُ', 'پایان می‌یابد', 'نَفِدَ']
  ],
  hikma3: [
    ['أنس', 'اسم جمع، مبتدا', 'النَّاسُ', 'مردم'],
    ['عدو', 'جمع مکسّر، خبر', 'أَعْدَاءُ', 'دشمنان'],
    ['', 'اسم موصول، مضاف‌الیه', 'مَا', 'آنچه'],
    ['جهل', 'فعل ماضی، جمع مذکر', 'جَهِلَ + واو جمع', 'ندانستند', 'جَهِلَ']
  ]
}
function studyReader(t) {
  if (!t) return '<h1>این متن پیدا نشد.</h1>' + btn('کتابخانه', 'go', ['library'])
  const heading = t.ref.split('،')
  const lines = t.lines.map(([text, translation], line) => {
    const tokens = text.split(/\s+/)
    return `<section class="folio"><div class="ar ${tokens.length <= 9 ? 'short-quote' : ''}" lang="ar">` +
      tokens.map((w, i) => btn(esc(w), 'studyToken', [line, i], 'w')).join(' ') +
      '</div><div class="rosette" aria-hidden="true">۞</div><details><summary>ترجمه</summary><p>' +
      esc(translation) + '</p></details></section>'
  }).join('')
  const opening = t.id === 'hikma2' ? 4 : 0
  return `<div class="reader-tools row">${btn('کتابخانه', 'go', ['library'], 'quiet')}
    <h1 class="grow">مطالعه</h1>${btn('A−', 'scaleReader', [-1])}${btn('A+', 'scaleReader', [1])}
    ${btn('یادداشت', 'noteOn', [t.title], 'quiet')}</div>
    <div class="spread" data-text="${t.id}" data-opening="${opening}"><article>
    <div class="book-heading"><div><h2>${esc(heading.shift())}</h2><span>${esc(heading.join('، ') || t.title)}</span></div></div>
    ${lines}<div class="row">${(t.takes || []).map((clip, i) => say(clip, 'خوانش ' + fa(i + 1))).join('')}
    ${btn('تمرین این متن', 'open', ['text', t.id], 'primary')}
    ${t.dua ? btn('دعای کامل', 'go', ['library', 'sahifa/' + (t.dua - 1)], 'quiet') : ''}</div>
    <p><small>${esc(t.date)} · ${esc(t.src)} ${t.url ? link(t.url, t.comparison ? 'مقابله با متن عربی' : 'بررسی منبع') : ''} · تحلیل زبان به معنای تأیید سند نیست.</small></p>
    </article><aside><div class="tabs lex-tabs">${['واژه', 'نحو', 'یادداشت'].map((s, i) => btn(s, 'studyTab', [i], i ? '' : 'on')).join('')}</div>
    <div id="margin"></div></aside></div>`
}
actions.scaleReader = delta => changes.font(clamp(state.set.font + delta, 14, 24))
actions.studyToken = (line, i, button, scroll = true) => {
  const spread = $('.spread')
  spread.dataset.line = line
  spread.dataset.token = i
  $$('.folio .w').forEach(el => el.classList.toggle('on', button === el))
  actions.studyTab(0)
  if (scroll && matchMedia('(max-width: 800px)').matches) $('.spread aside').scrollIntoView({ block: 'center' })
}
actions.studyTab = tab => {
  const { text, line, token } = $('.spread').dataset
  const t = C.texts.find(x => x.id === text)
  const word = t.lines[line][0].split(/\s+/)[token]
  $$('.spread .tabs button').forEach((el, i) => el.classList.toggle('on', i === tab))
  const note = 'مطالعه · ' + t.ref
  const box = $('#margin')
  if (tab === 1) {
    box.innerHTML = ar(word) + '<p>' + esc(t.lines[line][2]) + '</p>'
  } else if (tab === 2) {
    box.innerHTML = state.items.filter(n => n.kind === 'note' && n.title === note).map(n => '<p>' + esc(n.text) + '</p>').join('') +
      '<form data-do="marginNote"><label>برداشت من<textarea required name="text" maxlength="4000"></textarea></label><button class="primary">ثبت در دفتر</button></form>'
  } else {
    const [root, type, pieces, gloss, past] = folioNotes[text]?.[token] || []
    const pair = [...(t.preview || []), [t.term, t.gloss]].find(([w]) => w && norm(w) === norm(word))
    const meaning = gloss || pair?.[1] || ''
    box.innerHTML = '<div class="selected-word">' + ar(word) + '</div>' +
      (pieces ? '<div class="segments">' + ar(pieces) + '</div>' : '') +
      '<dl>' + (root ? '<dt>ریشه</dt><dd>' + ar(rootLetters(root)) + '</dd>' : '') +
      (type ? '<dt>نوع</dt><dd>' + esc(type) + '</dd>' : '') +
      (past ? '<dt>ماضی</dt><dd>' + ar(past) + '</dd>' : '') + '</dl>' +
      (meaning ? '<details><summary>معنی در این جمله</summary>' + esc(meaning) + '</details>' : '') +
      '<div class="row">' + btn('افزودن به مرور', 'cardFrom', [word, meaning], 'primary') +
      btn('معجم عربی', 'go', ['lexicon', root || word], 'quiet') +
      wordLink(word)+btn('هم‌شکل‌ها', 'lookup', [word], 'quiet') + '</div><small>برای بررسی، واژه‌ای از متن را انتخاب کن.</small>'
  }
  typesetExamples(box)
}
actions.marginNote = data => {
  const t = C.texts.find(x => x.id === $('.spread').dataset.text)
  const text = data.get('text').trim()
  if (!text) return
  state.items.push({ id: uid(), kind: 'note', title: 'مطالعه · ' + t.ref, text, t: Date.now() })
  save()
  actions.studyTab(2)
}
