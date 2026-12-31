'use strict'
/* Points, exams, error repair, live role-play, journal, sentence builder, one concept in four varieties. */
const xpOf = log => log.reduce((n, e) => n + ({ solo: 10, helped: 5, fixed: 5, self: 5 }[e.s] || 0), 0)
/* ---------- exams: one attempt, no feedback until the end, never turned into review cards ---------- */
const asExam = q => ({ ...q, exam: true, why: q.why, extra: { ...q.extra, noCard: true } })
const examStep = (q, title) => q && { title, q: asExam(q) }
const attempt = f => { try { return f() } catch { return null } }
function examResult() {
  const by = {}
  for (const x of run.exam) { if (x.status === 'flawed' && run.kind !== 'checkpoint') continue; const s = (by[x.q.k] ||= [0, 0]); s[1]++; x.ok && s[0]++ }
  return by
}
function assessmentLesson(c){
  const [tag,kind,id]=c.split(':')
  if(tag!=='assess'||kind==='field')return
  if(kind==='l2'&&+c.split(':')[3]>=2){
    const audio=l2Case(id,+c.split(':')[3])?.audio
    const key=l2Keys.find(k=>l2Clips(k).some(clip=>clip===audio||audio?.startsWith(clip+'_')))
    if(key)return key
  }
  const key=['l2','l3','l4'].includes(kind)?id.replace('.',':'):kind+':'+id
  return topicOf.has(key)?key:null
}
const answers = () => '<details><summary>پاسخ‌ها</summary>' + run.exam.map(x => {
  const q=x.q, practice=!x.ok && x.status!=='flawed' && grammarRepair(q.c)
  const detail=needsReader(x)?'':q.field&&!x.ok&&x.v?'<p>'+esc(txIssue(['',[q.a,...q.also].join('/').replace(/^/,q.txMarks?'*':''),'',q.c],x.v))+'</p>':practice && x.v ? '<p>'+esc(writingIssue(q,x.v))+'</p>' : ''
  const lesson=assessmentLesson(q.c)
  const link=q.wordTopic&&!x.ok?wordRepair(q):q.field&&!x.ok?fieldRepair(q.c):!x.ok&&lesson?
    btn('برگشت به درس · '+esc(short(lesson.split(':'))),'open',lesson.split(':'),'quiet'):practice ? btn('مرور قاعده و تمرین دیگر','go',['gram','g'+topicParent(...practice.c.split(':').slice(1))],'quiet') : ''
  const keys=modelAnswers(q)+(q.audio?say(q.audio,'بازشنوی'):'')
  return '<div class="line">'+q.ask+'<p>'+(x.status==='flawed'?'گزارش اشکال':x.ok?'✓':(needsReader(x)?'نیازمند ارزیابی · ':'✕ پاسخ تو · ')+esc(x.v||'نمی‌دانم'))+
    '</p>'+detail+keys+'<small>'+esc(q.why||'')+'</small>'+link+zeroRepair(q)+'</div>'
}).join('') + '</details>'
const table = by => '<table><tr><th>مهارت</th><th>درست</th><th>پرسش</th></tr>' + Object.entries(by).map(([k, s]) => '<tr><td>' + SKILLS[k] + '</td><td>' + fa(s[0]) + '</td><td>' + fa(s[1]) + '</td></tr>').join('') + '</table>'

const gramAt = lev => C.gram.filter(g => g.level === lev)
const PLACE = [
  { name: 'روخوانی', units: () => C.read.map(r => 'read:' + r.id), qs: () => [5, 9, 12].map(i => { const r = C.read[Math.min(i, C.read.length - 1)]; return askWord(r.words[0], 'R', r) }) },
  { name: 'دستور پایه', units: () => gramAt('L0').map(g => 'gram:' + g.id), qs: () => ['3', '6', '5'].map((id, i) => askGram(gramAt('L0').find(g => g.id === id) || gramAt('L0')[i], 0, 0)) },
  { name: 'دستور میانی', units: () => gramAt('L1').map(g => 'gram:' + g.id), qs: () => ['9', '12', '26', '14'].map((id, i) => askGram(gramAt('L1').find(g => g.id === id) || gramAt('L1')[i], 0, 0)) },
  { name: 'بغدادی، گفت‌وگوهای نخست', units: () => C.dlg.slice(0, 4).map(d => 'speak:' + d.id), qs: () => C.dlg.slice(0, 4).map(d => {
    const i = d.clips?.findIndex(Boolean)
    return i >= 0 ? askLine(d, i, 'L') : askVocab(allVocab().find(x => x.d === d), 'R', 0)
  }) }]
// A short diagnostic only supports recommendations for the sampled lessons.
// Existing drafts keep their original prompts, including partial old dictations.
const placementSamples = [
  ['read:9','read:6','read:12'], ['gram:3','gram:2','gram:6'],
  ['gram:9','gram:12','gram:7','gram:13'], ['speak:1.1','speak:2.1','speak:2.2']
]
function placementGrammar(part){
  const rows=part===1?[
    ['با هذا یا هذه و طبيبة بگو «این یک پزشک زن است».','هَذِهِ طَبِيبَةٌ','اشاره به زن با هذه می‌آید.'],
    ['با افزودن حرف تعریف به كتاب بگو «آن کتابِ مشخص». فقط یک کلمه بنویس.','الْكِتَابُ','ال به خود اسم وصل می‌شود.'],
    ['«در خانه» را با في و البيت بنویس. حرکت تاء را هم بگذار.','فِي الْبَيْتِ^','بعد از حرف جر، این اسم کسره می‌گیرد.']
  ]:[
    placementPrompts[3],
    ['با ما و ذَهَبَ بدون ضمیر جدا بگو «نرفتیم».','مَا ذَهَبْنَا','ما فعل ماضی را نفی می‌کند و نا شناسهٔ ماست.'],
    placementPrompts[1],
    ['به یک مرد با فَتَحَ و الباب بگو «در را باز کن».','اِفْتَحْ^ الْبَابَ','امرِ مخاطب مرد مفردِ این فعل به سکون ختم می‌شود.']
  ]
  return rows.map((args,i)=>writing('diagnostic:grammar:'+part+':'+i,...args))
}
function placementListening(){
  return [
    ['d1_1_0','سلام مربوط به چه زمانی از روز است؟ یک واژهٔ فارسی.','صبح/صبحگاه','صباح نشانهٔ صبح است.'],
    ['d2_1_1','پرسش مربوط به صبح چه روزی است؟ فارسی.','دیروز/صبح دیروز/دیروز صبح','البارحة الصبح به صبح دیروز اشاره دارد.'],
    ['d2_2_0','برندا چه نسبتی با گوینده دارد؟ فارسی.','همسر/همسرش/زن/زنش/همسر او','مرتي یعنی همسرم.'],
    ['d1_1_4','میزبان در پایان چه چیزی تعارف می‌کند؟ یک اسم کلی به فارسی.','نوشیدنی/نوشیدنی‌ها/یک نوشیدنی','تشرب فد شي یعنی چیزی می‌نوشی؟']
  ].map(([audio,prompt,forms,why],n)=>{
    const [a,...also]=forms.split('/')
    return {c:'diagnostic:message:'+n,k:'L',audio,ask:'<p>'+esc(prompt)+'</p>',a,also,why,contextual:true}
  })
}
UNIT.place = {
  ids: () => [], info: () => ({ title: 'تعیین سطح' }),
  steps(_id,_round,_legacy,_old,_layout,draft=state.quizzes.place) {
    const out = [{title:'از کجا شروع کنیم؟',html:'<p>۱۴ پرسش دربارهٔ خواندن، دستور و شنیدن. اگر نمی‌دانی همان را بزن. پس از خروج می‌توانی ادامه بدهی. در پایان خودت تصمیم می‌گیری کدام درس‌های نمونه را از پیشنهادهای روزانه کنار بگذاری. آزمون فصل و پیش‌نیازهایش سر جای خود می‌مانند.</p>'}]
    const updated=!draft||draft.questions?.[10]?.c?.startsWith('diagnostic:message:')
    const samples=updated?placementSamples:[placementSamples[0],['gram:8','gram:7','gram:14'],['gram:9','gram:12','gram:17','gram:13'],C.dlg.slice(0,4).map(d=>'speak:'+d.id)]
    PLACE.forEach((p,n)=>{
      const questions=draft?.questions?.[3]?.c.startsWith('g:') ? p.qs()
        : updated&&n===3 ? placementListening()
        : updated&&n>0 ? placementGrammar(n)
        : diagnostic(n,draft?.questions?.[0]?.c?.startsWith('assess:read:'))
      for(const q of questions)out.push(examStep({...q,part:n},p.name))
    })
    out.push({ title:'نتیجهٔ پیشنهادی',html:()=>{
      const rows=PLACE.map((p,n)=>run.exam.filter(x=>x.q.part===n))
      const pass=rows.map(r=>r.length>0&&r.every(x=>x.ok))
      if(!pass[1])pass[2]=false
      run.pass=pass
      run.samples=samples
      return PLACE.map((p,n)=>'<div class="line"><b>'+p.name+'</b> · '+fa(rows[n].filter(x=>x.ok).length)+' از '+fa(rows[n].length)+
        '<p>'+(pass[n]?'پیشنهاد برای رد کردن تمرینِ مقدماتی':'پیشنهاد برای مرور')+' · '+samples[n].map(k=>esc(short(k.split(':')))).join('، ')+'</p></div>').join('')+
        btn('اعمال پیشنهادها','applyPlace',[],'primary')+btn('همهٔ درس‌ها را نگه دار','step',[1],'quiet')+answers()
    }})
    return out
  }
}
actions.applyPlace=()=>{
  run.pass.forEach((ok,n)=>{if(ok)for(const k of run.samples[n])if(!did(k)&&!state.attempts[k])state.skip[k]=Date.now()})
  save()
  actions.step(1)
}

// Weekly tests rotate the learner's own material. Prefer fresh prompts and
// unrepresented skills, then cover different lessons before a second draw.
function weeklyForm(){
  const turn=state.exams.length
  const previous=new Set(state.exams.at(-1)?.items||[])
  const previousText=new Set([...previous].map(c=>attempt(()=>restoreQuestion({c}).q.ask)).filter(Boolean))
  const eligible=C.route.flatMap(t=>t.units.filter(u=>state.done[u.join(':')]?.length))
  const blocked=pendingExamItems()
  const pool=[]
  function add(step,key){
    if(step?.q&&!blocked.has(step.q.c))pool.push({step,key})
  }
  for(const [kind,id] of eligible){
    const key=kind+':'+id
    for(let i=0;i<3;i++){
      const q=sourceTask(kind,id,turn*3+i)
      if(q?.a)add(examStep(q,'مرور هفتگی · '+txSkill[q.k]),key)
    }
  }
  if(eligible.some(([kind])=>kind==='sura')){
    for(const step of UNIT.transfer.steps().filter(s=>s.q).slice(0,2))add(examStep(step.q,step.title),'transfer')
  }
  // Do not draw arbitrary free-speech clips from future chapters.
  const seed='weekly/'+turn
  const selected=[],seen=new Set(),concepts=new Set(),counts={},units={},audio=new Set()
  for(const item of pool){
    const q=item.step.q
    item.priority=()=> (previous.has(q.c)||previousText.has(q.ask)?40:0)+(units[item.key]||0)*8+
      (q.audio&&audio.has(q.audio)?15:0)+(counts[q.k]||0)*3
  }
  const candidates=mix(pool,seed)
  while(selected.length<12){
    let best,cost=Infinity
    for(const item of candidates){
      const q=item.step.q
      if(concepts.has(q.c)||seen.has(q.ask))continue
      const value=item.priority()
      if(value<cost){best=item;cost=value}
    }
    if(!best)break
    const q=best.step.q
    selected.push(best.step)
    seen.add(q.ask);concepts.add(q.c)
    if(q.audio)audio.add(q.audio)
    counts[q.k]=(counts[q.k]||0)+1
    units[best.key]=(units[best.key]||0)+1
  }
  return mix(selected,seed+'/order')
}
UNIT.exam = {
  ids: () => [], info: () => ({ title: 'آزمون هفتگی' }),
  steps() {
    const saved = state.quizzes.exam
    const qs = saved ? saved.questions.map(restoreQuestion) : weeklyForm()
    if (qs.length < 6) return [{ title: 'هنوز زود است', html: '<p>پس از تکمیل چند درس، وقتی دست‌کم شش سؤال متفاوت آماده باشد می‌توانی آزمون بدهی.</p>' }]
    return [{ title: 'آزمون هفتگی', html: '<p>' + fa(qs.length) + ' پرسش، بدون راهنما و با یک بار پاسخ. سؤال‌ها از درس‌های تکمیل‌شده انتخاب می‌شوند. مهارت‌های کم‌تمرین را در جدول پایان ببین. اگر خارج شوی، پاسخ‌ها ذخیره می‌شوند و از همان سؤال ادامه می‌دهی. نتیجه را در پایان می‌بینی.</p>' }, ...qs, { title: 'نتیجه', html: () => {
      const by = examResult(), last = state.exams.filter(e => e.id !== run.examId).at(-1)
      if (!run.examId) { run.examId = run.draft.examId = Date.now(); state.exams.push({ t: run.examId, id: run.examId, by, items:run.exam.map(x=>x.q.c) }); save() }
      const sum = b => Object.values(b).reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]), now = sum(by)
      return '<p class="big-fa"><b>' + fa(now[0]) + '</b> درست از ' + fa(now[1]) + '</p>' + table(by) + (last ? '<p><small>آزمون پیشین: ' + fa(sum(last.by)[0]) + ' از ' + fa(sum(last.by)[1]) + '. پرسش‌ها یکی نیستند، پس این مقایسه تقریبی است.</small></p>' : '') + answers()
    } }]
  }
}
// Store identifiers and plain answers only. Always rebuild markup from the course.
function restoreQuestion({ c, k, a, index, turn, round }) {
  const [type, id, n, pos] = c.split(':')
  if(type==='lex')return examStep(wordQuestion(c),'سنجش واژه')
  if(type==='assess') return examStep(sourceTask(id,n,+pos||0),'سنجش مستقل')
  if (Object.hasOwn(series, type)) return examStep(reconstructFollowUp(type, id, n), series[type].name)
  if (type === 'x' && C.suras.some(s => s.w.some(words => words.includes(a)))) {
    return examStep(transferStep(+id, +n, +pos, a).q, 'واژهٔ آشنا، آیهٔ تازه')
  }
  if (type === 'p') return examStep(askPair(C.pairs.find(p => p.k === id), turn, index), 'شنیدن')
  // Weekly tests store a random draw. Keep the original imperative question
  // for drafts saved before this slot became a question about the initial vowel.
  if (c === 'g:13:0' && a === 'اِفْتَحْ') {
    return examStep({ c, k: 'G', ask: '<p>امرِ «تَفْتَحُ»</p>', a, optAr: true,
      opts: ['تَفْتَحْ', 'فَتَحَ'], why: 'پیشوند افتاد و همزهٔ وصل آمد.' }, 'دستور')
  }
  if (type === 'g') return examStep(askGram(C.gram.find(g => g.id === id), +n, round,true), 'دستور')
  if (type === 'v') return examStep(askVocab(allVocab().find(v => v.id === c), k, round), 'بغدادی')
  if (type === 'h') return examStep({ ...askHeard(C.listen.find(x => x.id === id), 'q'), extra: { unseen: true } }, 'صدای تازه')
  throw Error('Unknown exam question')
}
// Honor the comparison used for already-submitted legacy answers only.
function quizCorrect(q,v,draft){
  return correct(q.rootMarks&&!draft.rootMarks?{...q,txMarks:false}:q,v)
}
function startQuiz() {
  const questions = run.steps.filter(s => s.q).map(({ q }) => ({
    c: q.c, k: q.k, a: q.a, index: q.index, turn: q.turn, round: state.cards[q.c + '#' + q.k]?.n || 0
  }))
  if (!questions.length) return
  run.quizKey = run.kind === 'checkpoint' ? run.key : run.kind
  const initial = { questions, responses: [], round: run.steps[0].round, rootMarks:1 }
  let draft = state.quizzes[run.quizKey] ||= initial
  if (draft.questions.length !== questions.length || questions.some((q, i) => q.c !== draft.questions[i].c || q.a !== draft.questions[i].a)) {
    preserveQuiz(state,run.quizKey,draft,[])
    draft = state.quizzes[run.quizKey] = initial
    toast('محتوای آزمون تغییر کرده است. از ابتدا شروع کن.')
  }
  run.draft = draft
  draft.responses.forEach(({ v, status, marked }, i) => {
    const q = run.steps[i + 1].q
    if (v.trim()) status = quizCorrect(q,v,marked?{rootMarks:1}:draft) ? 'solo' : 'wrong'
    run.exam.push({ q, v, ok: status === 'solo', status })
    run.results[i + 1] = status
  })
  if (run.exam.length) run.i = run.exam.length + 1
  run.examId = draft.examId
}
function submitQuiz(q, v, status) {
  run.results[run.i] = status
  run.exam.push({ q, v, ok: status === 'solo', status })
  run.draft.responses.push({ v, status, ...(q.rootMarks?{marked:true}:{}) })
  record(q.c, q.k, status, q.a, v, q.extra)
  actions.step(1)
}
const examDue = () => !!state.quizzes.exam || (state.log.length > 60 &&
  Date.now() - (state.exams.at(-1)?.t || 0) > 7 * DAY && UNIT.exam.steps().some(s => s.q))

/* ---------- error map: groups mistakes by what they have in common, then builds a repair session ---------- */
function family(c) {
  const p = c.split(':')
  if (p[0] === 'z0'||p[0]==='z1') return [foundation.get(p.slice(1).join(':'))?.goal || 'فصل صفر', c]
  if (p[0] === 'assess') return null
  if (p[0] === 'compose') {
    if(p[1]==='clinic') {
      const item=clinics[p[2]?.split('.')[0]]
      return item ? [item.title,c.split('.')[0]] : null
    }
    if(p[1]==='marks') return [markingLabs[+p[2].split('.')[0]][0],c.split('.')[0]]
    if(p[1]==='bridge') return ['سه مسیر • '+registerPaths[+p[2].split('.')[0]].name,c.split('.').slice(0,1).join('')]
    return family((p[1]==='syntax'?'syntax:':'g:')+(p[1]==='past'?'9':p[1]==='target'?'24':p[2]))
  }
  if (p[0] === 'recital') return ['تجوید در بافت', 'recital']
  if (Object.hasOwn(series, p[0])) {
    const item = followUp(p[0], p[1])
    return item && [series[p[0]].name + ' • ' + item.title, p.slice(0, 2).join(':')]
  }
  if (p[0] === 'h' && p[2] === 'analysis') {
    const x = listeningItem(p[1])
    return x && family('syntax:' + x.analysis.focus)
  }
  if (p[0] === 'cv') return ['تشخیص هجاها', 'cv']
  if (p[0] === 'blend') return ['ترکیب صداها و روخوانی', 'blend']
  if (p[0] === 'tone' || p[0] === 'context') return ['لحن و موقعیت در عراقی', 'tone']
  if (p[0] === 'g') { const g = C.gram.find(x => x.id === p[1]); return g && ['دستور: ' + g.title, 'g:' + g.id] }
  return { study: ['مقایسهٔ شواهد', 'study'], p: ['تقابل صدای ' + p[1], 'p:' + p[1]], h: ['شنیدن گفتار آزاد', 'h'], d: ['شنیدن و ساختن جملهٔ بغدادی', 'd'], v: ['واژهٔ بغدادی', 'v'], w: ['روخوانی واژه', 'w'], q: ['واژهٔ قرآنی', 'q'], r: ['ریشه و وزن', 'r'], m: ['صرف فعل', 'm'], t: ['فهم متن', 't'], b: ['مقایسهٔ گونه‌ها', 'b'], j: ['تجوید', 'j'], z: ['تغییر جمله', 'z'] }[p[0]] || null
}
// Keep held-out prompts out of review. A missed test item opens its sibling
// production task, and only a later unaided success closes the gap.
function grammarRepair(c) {
  if(!c.startsWith('assess:')) return
  const [,kind,id]=c.split(':')
  if(!['syntax','gram'].includes(kind)) return
  if(!(kind==='gram'?lessonCases:miniCases).has(id)) return
  return newCase(kind,id)
}
function pendingExamItems() {
  return new Set(Object.values(state.quizzes).filter(d=>d.responses.length<d.questions.length)
    .flatMap(d=>d.questions.map(q=>q.c)))
}
function weakSpots() {
  const F = {}, pending=pendingExamItems()
  for (const e of state.log) {
    if (!['solo', 'helped', 'fixed', 'wrong'].includes(e.s)) continue
    if(pending.has(e.c)) continue
    const sibling=e.c.startsWith('assess:l1:') ? onePractice(e.c.split(':')[2]?.replace('.',':')) : e.c.startsWith('assess:l0:') ? zeroPractice(e.c.split(':')[2]?.replace('.',':')) : grammarRepair(e.c)
    const c=sibling?.c || e.c, key=c+'#'+(sibling?.k || e.k)
    if (!hasReviewAudio(key)) continue
    if (e.noCard && !sibling && !attempt(() => askCard(key))) continue
    const f = family(c); if (!f) continue
    const x = (F[f[1]] ||= { key: f[1], name: f[0], wrong: 0, all: 0, open: {}, why: {} })
    x.all++
    if (e.s === 'wrong') { x.wrong++; x.open[key] = e.t }
    // An unaided answer on a later day closes the gap; fixing it right away does not.
    else if (e.s === 'solo' && e.t - (x.open[key] ?? e.t) >= DAY) delete x.open[key]
    if (e.why) x.why[e.why] = (x.why[e.why] || 0) + 1
  }
  return Object.values(F).filter(x => Object.keys(x.open).length).sort((a, b) => (b.wrong + 1) / (b.all + 4) - (a.wrong + 1) / (a.all + 4))
}
UNIT.repair = {
  ids: () => [], info: () => ({ title: 'تعمیر خطا' }),
  steps(key) {
    const W = weakSpots(), list = key === 'all' ? W.slice(0, 3) : W.filter(x => x.key === key), out = []
    for (const x of list) {
      const g = x.key.startsWith('g:') && C.gram.find(y => 'g:' + y.id === x.key), ids = Object.keys(x.open).slice(-6)
      if (g) out.push({ title: g.title, html: '<p>' + esc(g.text) + '</p>' + g.tab.map(gramTable).join('') + '<p>حالا همان‌هایی که غلط شد، و چند تای دیگر از همین قاعده.</p>' })
      const more = g ? g.q.map((_, i) => 'g:' + g.id + ':' + i + '#' + g.q[i].k).filter(k => !ids.includes(k)).slice(0, 2) : []
      for (const id of [...ids, ...more]) { const q = attempt(() => askCard(id)); q && out.push({ title: esc(x.name), q }) }
    }
    return out.length ? out : [{ title: 'خطای بازی نداری', html: '<p>هر وقت چیزی غلط شود، اینجا جمع می‌شود.</p>' }]
  }
}
views.errors = () => {
  const W = weakSpots()
  return btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>نقشهٔ خطاهای من</h1><p>خطاها بر اساس موضوع کنار هم آمده‌اند. یک خطا وقتی بسته می‌شود که همان تمرین را دست‌کم ۲۴ ساعت بعد بدون کمک درست جواب بدهی.</p>' + (W.length ? btn('تمرین ترمیمی روی سه ضعف اول', 'open', ['repair', 'all'], 'primary big-btn') + W.map(x => { const why = Object.entries(x.why).sort((a, b) => b[1] - a[1])[0]; return '<div class="item"><div class="grow"><b>' + esc(x.name) + '</b><small>' + fa(x.wrong) + ' خطا در ' + fa(x.all) + ' پاسخ' + (why ? ' • بیشتر به گفتهٔ خودت: ' + esc(CAUSES[why[0]]) : '') + '</small><progress max="1" value="' + x.wrong / x.all + '"></progress></div>' + btn('تعمیر', 'open', ['repair', x.key]) + '</div>' }).join('') : '<p class="note">هنوز خطای بازی ثبت نشده است.</p>')
}

/* ---------- spoken recall after a delay ---------- */
function recallTurns(now = Date.now()) {
  const last = new Map()
  for (const entry of state.log) if (entry.c.startsWith('reply:')) last.set(entry.c, entry)
  const turns = []
  for (const d of C.dlg) {
    const learned = state.done['speak:' + d.id]?.[0]
    if (!learned || now - learned < DAY) continue
    for (let i = 1; i < d.lines.length; i++) {
      if (!lineClip(d, i - 1) || !lineClip(d, i) || d.lines[i][0] === d.lines[i - 1][0]) continue
      const id = 'reply:' + d.id + ':' + i
      const previous = last.get(id)
      const due = previous ? previous.t + (previous.g === 'روان' ? 7 : 1) * DAY : learned + DAY
      if (due <= now) turns.push({ d, i, id, due, retry: previous?.g === 'گیر' })
    }
  }
  return turns.sort((a, b) => Number(b.retry) - Number(a.retry) || a.due - b.due)
}
function recallCard() {
  const n = recallTurns().length
  return n ? card('پاسخ از حافظه', '<p>در گفت‌وگوهای روزهای قبل ' + fa(n) +
    ' نوبت برای پاسخ شفاهی داری. فقط صدای طرف مقابل را بشنو و با جملهٔ خودت جواب بده.</p>' +
    btn('تمرین گفتاری', 'go', ['reply'], 'primary')) : ''
}
views.reply = arg => {
  const turns = recallTurns()
  const examples = C.dlg.flatMap(d => d.lines.map((line, i) => ({ d, i }))
    .filter(({ i }) => i && lineClip(d, i - 1) && lineClip(d, i) && d.lines[i - 1][0] !== d.lines[i][0]))
  const n = clamp(Number.parseInt(arg, 10) || 0, 0, examples.length - 1)
  const { d, i, id } = turns[0] || examples[n]
  const question = d.lines[i - 1], answer = d.lines[i]
  const clip = lineClip(d, i - 1)
  return '<div class="speaking"><h1>نوبت تو</h1>' + artImage(lisanArt.sections.reply, 'river') + '<small>' +
    (id ? 'پاسخ از حافظه · ' + fa(turns.length) + ' نوبت مانده' : 'تمرین آزاد · ' + fa(n + 1) + ' از ' + fa(examples.length)) +
    '</small><h2>' + esc(d.title) + '</h2><p>به ' + esc(question[0]) + ' گوش بده و به جای ' + esc(answer[0]) + ' جواب بده.</p>' +
    '<div class="player-line">' + btn(icon('play') + '<span class="sr">پخش</span>', 'hearTurn', [clip], 'say') +
    '<canvas width="440" height="96" aria-hidden="true" data-wave="' + clip + '"></canvas>' +
    '<select aria-label="سرعت پخش"><option value="1">۱×</option><option value="0.85">۰٫۸۵×</option><option value="0.7">۰٫۷×</option></select></div>' +
    recorder('', 'پاسخ از حافظه • ' + d.title) +
    '<details class="speech-help"><summary>نمایش راهنما</summary>' + ar(question[1]) + '<p>' + esc(question[2]) + '</p></details>' +
    btn('جواب دادم، مقایسه با نمونه', 'showReply', [], 'primary') +
    '<div hidden class="answer-model">' + ar(answer[1]) + '<p>' + esc(answer[2]) + '</p>' + say(lineClip(d, i)) +
    (id ? '<p>تکرار دقیق متن لازم نیست. توانستی منظورت را بدون راهنما برسانی؟</p><div class="row">' +
      btn('روان گفتم، مرور هفتهٔ بعد', 'rateReply', [id, 'روان'], 'primary free-reply') +
      btn('با کمک یا مکث، مرور فردا', 'rateReply', [id, 'گیر']) + '</div>' :
      btn('نمونهٔ بعد', 'go', ['reply', String((n + 1) % examples.length)], 'primary')) +
    '</div><p><small>عراقی آموزشی · DLI، ۱۹۸۳ · ضبط صدا اختیاری است.</small></p></div>'
}
after.reply = async () => {
  const cv = $('[data-wave]')
  const help = $('.speech-help')
  help.addEventListener('toggle', () => {
    if (help.open && $('.free-reply')) $('.free-reply').hidden = true
  })
  try {
    const samples = await pcm(await (await fetch(src(cv.dataset.wave))).arrayBuffer())
    if (!cv.isConnected) return
    const ctx = cv.getContext('2d')
    ctx.fillStyle = getComputedStyle(cv).color
    const peaks = Array.from({ length: 44 }, (_, i) => {
      let peak = 0
      for (let j = Math.floor(samples.length * i / 44); j < samples.length * (i + 1) / 44; j++) peak = Math.max(peak, Math.abs(samples[j]))
      return peak
    })
    const max = Math.max(...peaks, .01)
    peaks.forEach((v, i) => { const h = 6 + v / max * 88; ctx.fillRect(i * 10, 48 - h / 2, 6, h) })
  } catch { cv.hidden = true }
}
actions.hearTurn = async (clip, button) => {
  const el = button.closest('.speaking')
  if (await play(clip, { rate: +$('select', el).value })) el.dataset.heard = 'yes'
}
actions.showReply = b => {
  if (rec) return toast('اول ضبط را تمام کن.')
  if (!b.closest('.speaking').dataset.heard) return toast('اول تا پایان گوش بده.')
  b.hidden = true
  $('.answer-model').hidden = false
  $('.answer-model').scrollIntoView({ block: 'center' })
}
actions.rateReply = (id, rating) => {
  if (view !== 'reply' || !recallTurns().some(turn => turn.id === id)) return
  record(id, 'S', 'self', '', rating)
  go('reply')
}

/* ---------- live role-play ---------- */
actions.roleAfter = id => {
  run.roleAfter = id
  actions.step(1)
}
let scene = null
views.role = id => {
  const d = C.dlg.find(x => x.id === id), who = [...new Set(d.lines.map(l => l[0]))]
  return btn('← گفت‌وگوها', 'go', ['baghdad'], 'quiet') + '<h1>نقش‌آفرینی: ' + esc(d.title) + '</h1><p>' + esc(d.ctx) + '</p>' + artImage(lisanArt.dialogues[d.id], 'dialogue-art') + '<p>طرف مقابل حرف می‌زند، تو فقط معنای جواب را به فارسی می‌بینی و باید پیش از تمام شدن نوار، بلند بگویی. اگر برش صوتی موجود باشد، بعد از پاسخ صدای گوینده را می‌شنوی. برای سطرهای دیگر متن را می‌بینی.</p><label><input type="checkbox" id="untimed"> بدون محدودیت زمان</label><div class="row">' + who.map(w => btn('من ' + esc(w) + ' هستم', 'scene', [id, w], 'primary')).join('') + '</div><div id="stage"></div>'
}
const pause = ms => new Promise(ok => setTimeout(ok, ms))
actions.scene = async (id, me) => {
  const d = C.dlg.find(x => x.id === id), mine = (scene = {}), box = () => $('#stage'), live = () => scene === mine && view === 'role' && box()
  stopAudio()
  const untimed = $('#untimed').checked
  box().setAttribute('aria-live', 'polite')
  for (const [i, l] of d.lines.entries()) {
    if (!live()) return
    const clip = lineClip(d, i)
    if (l[0] === me) {
      const sec = Math.max(3, Math.round(l[1].split(' ').length * 0.9))
      box().innerHTML = '<div class="hero turn"><small>نوبت تو</small><h2>' + esc(l[2]) + '</h2>' + (untimed ? '' : '<div class="timer"><i style="animation-duration:' + sec + 's"></i></div>') + btn('گفتم', 'said', [], 'primary') + '</div>'
      const said = new Promise(ok => (mine.said = ok))
      await (untimed ? said : Promise.race([pause(sec * 1000), said]))
      if (!live()) return
      box().innerHTML = '<div class="hero"><small>گوینده می‌گوید</small>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></div>'
    } else box().innerHTML = '<div class="hero"><small>' + esc(l[0]) + '</small>' + (clip ? '<h2>گوش کن…</h2>' : ar(l[1])) + '<details><summary>متن و معنا</summary>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></details></div>'
    const played = clip && await play(clip)
    if (!live()) return
    if (!played) {
      box().innerHTML = '<div class="hero"><small>' + esc(l[0]) + '</small>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></div>'
      await pause(1200 + l[1].length * 60)
    }
    await pause(500)
  }
  if (live()) box().innerHTML = '<div class="hero"><h2>چطور بود؟</h2><p>خودت داور باش؛ برنامه گفتارت را نمره نمی‌دهد.</p><div class="row">' + btn('روان گفتم', 'sceneDone', [id, 'روان'], 'primary') + btn('گیر کردم', 'sceneDone', [id, 'گیر'], '') + btn('دوباره', 'scene', [id, me], 'quiet') + '</div></div>'
}
actions.said = () => scene?.said?.()
actions.sceneDone = (id, how) => { record('role:' + id, 'S', 'self', '', how); toast('ثبت شد.'); go('baghdad') }

/* ---------- journal ---------- */
const TOPICS = ['خودت را معرفی کن: نام، شهر، کار.', 'امروز صبح چه خوردی؟', 'خانه‌ات را در سه جمله توصیف کن.', 'یک نفر از خانواده‌ات را معرفی کن.', 'دیروز کجا رفتی؟', 'فردا چه خواهی کرد؟', 'چه چیزی را دوست نداری و چرا؟', 'راه خانه تا کارت را توضیح بده.', 'یک آیه که خواندی را با واژه‌های خودت بگو.', 'یک گفت‌وگوی کوتاه در بازار بنویس.', 'اگر وقت داشتی چه می‌کردی؟', 'بهترین معلمی که داشتی که بود؟', 'خلاصهٔ آخرین درس دستور را به عربی بنویس.', 'یک خاطرهٔ کودکی.']
/** Only flags patterns that Persian speakers commonly carry over; silence is not proof of correctness. */
function lint(t) {
  const out = [], has = (r, m) => { const x = t.match(r); x && out.push([x[0].trim(), m]) }
  has(/\S*[پژ]\S*/, 'در نگارش فصیح، املای این واژهٔ احتمالیِ وام‌گرفته را بررسی کن.')
  has(/(^|\s)ال\S*[ًٌٍ](?=\s|$)/, '«ال» و تنوین با هم نمی‌آیند.')
  has(/(^|\s)هذا\s+(ال)?\S+ة(?=\s|$|[.،])/, 'اسمِ پایان‌یافته به ة معمولاً مؤنث است: هذه.')
  has(/(^|\s)عندي\s+\S+ًا?(?=\s|$)/, 'آنچه داری مبتداست و مرفوع می‌آید، نه منصوب.')
  has(/(^|\s)لم\s+[^أاتين\s]\S+ت(?=\s|$)/, 'بعد از لم فعل حال می‌آید، نه گذشته.')
  has(/(^|\s)(است|هست|را|که|از|برای)(?=\s|$)/, 'این واژه فارسی است.')
  has(/(ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)\s+(كتاب|رجل|يوم|بيت|ولد|طالب)(?=\s|$)/, 'بعد از ۳ تا ۱۰ معدود جمع می‌آید.')
  has(/(?:^|\s)هذه\s+(?:ال)?(?:ولد|رجل|كتاب|بيت)(?=\s|$|[.،])/, 'برای اسم مذکر در مفرد معمولاً هذا می‌آید.')
  has(/(?:^|\s)(?:لن|لم)\s+(?:يكتبون|تكتبون|تكتبين|يذهبان|يذهبون)(?=\s|$|[.،])/, 'بعد از لن و لم نونِ افعال پنج‌گانه را حذف کن.')
  return out
}
views.journal = () => {
  const J = state.items.filter(x => x.kind === 'journal').reverse(), t = TOPICS[Math.floor(Date.now() / DAY) % TOPICS.length]
  return btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>دفتر روزانه</h1>' + card('موضوع امروز', '<p class="big-fa">' + esc(t) + '</p><p>دو تا پنج جمله کافی است. فصیح یا بغدادی، ولی یکی را نگه دار.</p><form data-do="saveJournal"><input type="hidden" name="t" value="' + esc(t) + '"><textarea name="v" class="ar" dir="rtl" required></textarea><button class="primary">ثبت</button></form><div id="lint"></div><h2>یا بگو</h2>' + recorder('', 'دفتر صوتی: ' + t)) + card('نوشته‌های من', J.map(x => '<div class="line"><small>' + new Date(x.t).toLocaleDateString('fa-IR') + ' • ' + esc(x.title) + '</small><div class="ar">' + esc(x.text) + '</div>' + btn('حذف', 'delItem', [x.id], 'quiet') + '</div>').join('') || '<p>هنوز چیزی ننوشته‌ای.</p>') + '<p><small>ضبط‌ها در آزمایشگاه تلفظ نگه داشته می‌شوند.</small></p>'
}
actions.saveJournal = f => {
  const v = f.get('v').trim(), L = lint(v)
  if (!v) return toast('اول جمله‌ات را بنویس.')
  state.items.push({ id: uid(), kind: 'journal', title: f.get('t'), text: v, t: Date.now() })
  record('journal', 'W', 'self', '', v); draw()
  $('#lint').innerHTML = '<div class="note"><b>ثبت شد.</b> ' + (L.length ? 'این‌ها را دوباره نگاه کن:<ul>' + L.map(x => '<li>' + ar(x[0]) + ' ' + esc(x[1]) + '</li>').join('') + '</ul>' : 'الگوی خطای رایجی پیدا نشد. این بررسی ساده است و درستی جمله را تأیید نمی‌کند.') + '</div>'
}

/* ---------- one concept in four varieties ---------- */
function bridgeQuestion(index) {
  const row = C.bridge[index]
  return { c: 'b:' + index, k: 'R', ask: '<p>این عبارت بغدادی با کدام تعبیر فصیح هم‌معناست؟</p>' + ar(row[2]),
    a: row[1], opts: distract(row[1], C.bridge.map(x => x[1]), 3, row[0]), optAr: true,
    why: row[0] + ' • ' + row[6], after: ar(row[3]) + ' ' + esc(row[4]) }
}
UNIT.bridge = {
  ids: () => [], info: () => ({ title: 'از بغدادی به فصیح' }),
  steps: () => shuffle(C.bridge.map((_, i) => i)).slice(0, 6).map(i => ({ title: 'معادل فصیح', q: bridgeQuestion(i) }))
}
const labBridge = () => btn('شش تمرین مقایسه‌ای', 'open', ['bridge', 'now'], 'primary') +  '<p>هر ردیف یک مفهوم است در گفتار بغداد، فصیح امروز، قرآن و ریشه.</p>' + C.bridge.map(x => { const [s, a] = x[4].split(':'); return '<section class="card four"><h2>' + esc(x[0]) + '</h2><div class="quad"><div><small>بغدادی</small>' + ar(x[2]) + '</div><div><small>فصیح</small>' + ar(x[1]) + '</div><div><small>قرآن • ' + SURA[s - 1] + ' ' + fa(a) + '</small>' + ar(x[3]) + '</div><div><small>ریشه</small>' + ar(rootLetters(x[5])) + '</div></div><p>' + esc(x[6]) + '</p>' + btn('آیه', 'go', ['quran', x[4]], 'quiet') + (roots().get(x[5]) ? btn('خانوادهٔ ریشه', 'go', ['lab', 'root/' + x[5]], 'quiet') : '') + '</section>' }).join('')

// Each verb has a small set of compatible direct objects. All start with the article.
const SAND = {
  verb: [
    ['كتب','نوشتن','الرِّسَالَةَ|نامه','الدَّرْسَ|درس','الْكِتَابَ|کتاب'],
    ['درس','درس خواندن','الدَّرْسَ|درس','اللُّغَةَ|زبان'],
    ['فهم','فهمیدن','السُّؤَالَ|پرسش','الدَّرْسَ|درس','الرِّسَالَةَ|نامه'],
    ['فتح','باز کردن','الْبَابَ|در','الْكِتَابَ|کتاب','النَّافِذَةَ|پنجره'],
    ['شرح','توضیح دادن','الْفِكْرَةَ|ایده','الدَّرْسَ|درس'],
    ['قول','گفتن','الْحَقَّ|حقیقت','الْجَوَابَ|پاسخ'],
    ['بيع','فروختن','الْكِتَابَ|کتاب','الْبَيْتَ|خانه'],
    ['وصف','توصیف کردن','الطَّرِيقَ|راه','الْمَكَانَ|مکان'],
    ['وزن','وزن کردن','التُّفَّاحَ|سیب','الْحَقِيبَةَ|کیف'],
    ['رمي','پرتاب کردن','الْكُرَةَ|توپ','الْحَجَرَ|سنگ'],
    ['دعو','دعوت کردن','الْمُعَلِّمَ|معلم','الْجَارَ|همسایه'],
    ['بني','ساختن','الْبَيْتَ|خانه','الْمَدْرَسَةَ|مدرسه'],
    ['طوي','تا کردن','الْوَرَقَةَ|کاغذ','الثَّوْبَ|لباس'],
    ['أخذ','گرفتن','الْقَلَمَ|قلم','الْمِفْتَاحَ|کلید'],
    ['ردد','برگرداندن','الْكِتَابَ|کتاب','الْمَالَ|پول']
  ],
  who: [['أَنَا','1S'],['أَنْتَ','2MS'],['أَنْتِ','2FS'],['نَحْنُ','1P'],['الطَّالِبُ','3MS'],['الطَّالِبَةُ','3FS'],['الطُّلَّابُ','3MP'],['الطَّالِبَاتُ','3FP'],['الطَّالِبَانِ','3MD'],['الطَّالِبَتَانِ','3FD']],
  time: [['past','گذشته',''],['present','حال',''],['present','آینده','سَ'],['jus','نفی گذشته','لَمْ '],['present','نفی حال','لَا '],['subj','نفی آینده','لَنْ ']]
}
let sand = {verb:0,who:0,time:0,obj:0}
const sandObjects = i => SAND.verb[i].slice(2).map(s=>s.split('|'))
function buildSentence({verb,who,time,obj}) {
  const r=SAND.verb[verb][0], [noun,p]=SAND.who[who], [t,label,particle]=SAND.time[time]
  const object=sandObjects(verb)[obj][0], pro=who<4
  const word=inflect(r,1,t,p)
  const joined=word.replace(/ْ$/,'ِ')
  let explanation=label + ' • ' + (t in TENSE ? WEAK[r]?.rule || TENSE[t] : moodWhy(r,1,t,p))
  if (joined!==word) explanation+=' • صورت جدا '+word+' است. کسره برای وصل به ال می‌آید.'
  if (pro) explanation+=' • فاعل را از خود فعل بشناس.'
  const parts=pro ? [] : [[noun,'مبتدای مرفوع، جملهٔ فعلی پس از آن خبر است.']]
  parts.push([particle+joined,explanation],[object,'مفعول مستقیم، منصوب'])
  return {text:parts.map(x=>x[0]).join(' '),parts}
}
const labSand = () => {
  const s=buildSentence(sand)
  const sel=(k,title,labels)=>'<label>'+title+'<select data-change="sand" data-k="'+k+'">'+labels.map((x,i)=>
    '<option value="'+i+'" '+(i===sand[k]?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
  return '<p>بین نفی گذشته و نفی آینده جابه‌جا شو. آخر فعل و اگر معتل است، حرف علّه را بررسی کن.</p><div class="sandbox">' +
    sel('who','چه کسی',SAND.who.map(([n,p])=>n+' • '+PERSON[p])) + sel('verb','فعل',SAND.verb.map(v=>v[1])) +
    sel('time','زمان و نفی',SAND.time.map(v=>v[1])) + sel('obj','چه چیزی',sandObjects(sand.verb).map(v=>v[1])) +
    '</div><section class="hero center">'+ar(s.text)+translit(s.text)+'</section><table>'+s.parts.map(x=>'<tr><td class="ar">'+esc(x[0])+'</td><td>'+esc(x[1])+'</td></tr>').join('')+
    '</table><p><small>در ترتیب فعل و سپس فاعل جمع، معمولاً فعل مفرد می‌آید. اینجا اسم پیش از فعل آمده و فعل با آن مطابق است.</small></p>' +
    btn('جدول و تمرین همین فعل','openVerb',[SAND.verb[sand.verb][0],1]) + btn('جزوهٔ حالت‌های مضارع','go',['gram','g26'],'quiet')
}
changes.sand = (v,e) => { if (e.dataset.k==='verb') sand.obj=0; sand[e.dataset.k]=+v; draw() }
