'use strict'
const stageTitles = [
  'از اولین صدا تا احوال‌پرسی', 'جملهٔ ساده و زندگی روزمره', 'فعل، اعراب و گفتار آزاد',
  'بلاغت و استدلال', 'متن کلاسیک و روایت امروز', 'نقد، مقایسه و پژوهش مستقل'
]
const STAGES = () => stageTitles.map((title, i) => {
  const level = 'L' + i
  return [level, title, C.route.filter(t => t.level === level).flatMap(t => t.units)]
})
const checkpoints = STAGES().flatMap(([level, title, units]) => [
  ...C.route.filter(t => t.level === level), { id: level, level, title: 'پایان فصل • ' + title, units, final: true }
])
const checkById = new Map(checkpoints.map(t => [t.id, t]))
const topicOf = new Map(C.route.flatMap(t => t.units.map(u => [u.join(':'), t])))
// Historical passes stay unlocked. New scores carry an explicit grading policy.
function skillFloor(score){
  return !!score.by&&Object.keys(score.by).length>0&&Object.values(score.by).every(([r,n])=>n>0&&2*r>=n)
}
function meetsPolicy(score,t){
  if(score.pending||score.total<=0||score.right*5<score.total*4)return false
  if(!['skills-1','skills-2'].includes(score.policy))return true
  if(['L3','L4'].includes(t.level)&&t.final&&score.policy==='skills-1')return skillFloor(score)
  return ['L2','L3','L4'].includes(t.level)&&t.final?txQualified(score,t):skillFloor(score)
}
const passed = id => ['L0','L1'].includes(checkById.get(id)?.level) ? txPass(checkById.get(id)) : state.scores.some(s => s.topic === id && meetsPolicy(s,checkById.get(id)))
const nextCheck = () => checkpoints.find(t => !studyCleared(t))
const blockAfter = (topic, pending) => pending && checkpoints.indexOf(topic) > checkpoints.indexOf(pending)
function prerequisite(key, kind, id) {
  if (!state.set.gates || did(key) || state.attempts[key] || state.quizzes[key]) return
  const topic = kind === 'checkpoint' || kind === 'recap' ? checkById.get(id) : topicOf.get(key)
  const pending = nextCheck()
  if (blockAfter(topic, pending)) return pending
}

function checkControls(t) {
  const draft = state.quizzes['checkpoint:' + t.id]
  const scores = state.scores.filter(x => x.topic === t.id)
  const best = Math.max(0, ...scores.map(x => x.right / x.total))
  const legacy = scores.some(s=>!s.policy&&s.right*5>=s.total*4)&&!scores.some(s=>s.policy&&meetsPolicy(s,t))
  const minimum = ['L2','L3','L4'].includes(t.level)&&t.final?'۴ از ۵ در هر مهارت':'۸۰٪ کل و دست‌کم نصف هر مهارت حاضر'
  const status = ['L0','L1'].includes(t.level) ? (passed(t.id)?'قبول':txWritten(t)?'کتبی قبول • الزامات عملی باقی است':'حداقل ۸۰٪ در هر مهارت آزمون') : scores.length ? 'بهترین نمره ' + fa(best * 100, 1) + '٪ • ' + (passed(t.id) ? (legacy?'قبولی نسخهٔ قبل':'قبول') : scores.at(-1).pending?'در انتظار بازبینی':'نیاز به مرور')+' · '+minimum : minimum
  return (['L0','L1'].includes(t.level)?'<div class="row">'+txMissing(t)+(t.final?'':crossLink(t))+txButton(t.level,'کارنامه و اجراها')+'</div>':'')+'<div class="check-panel"><small>' + (t.final ? 'پایان فصل' : 'پایان مبحث') + ' • ' + status + '</small><div class="row">' +
    btn('مرور ' + (t.final ? 'فصل' : 'مبحث'), 'open', ['recap', t.id], 'quiet') +
    btn(draft ? 'ادامهٔ آزمون • ' + fa(draft.responses.length) + ' پاسخ' : 'آزمون ' + (t.final ? 'فصل' : 'مبحث'),
      'open', ['checkpoint', t.id], 'primary') + '</div></div>'
}
views.locked = id => {
  const t = checkById.get(id)
  if (!t) return home()
  const next = t.units.find(u => !did(u.join(':')))
  return card('پیش‌نیاز ادامهٔ مسیر', illustratedState('blocked', 'برای دسترسی به درس‌های بعدی، در آزمون «' + esc(t.title) +
    '» شرایط قبولی را کامل کن. جزئیات سنجش عملی دو فصل اول در کارنامه است.') +
    (next && !t.final ? unitRow(...next, 'درس پیشنهادی') : '') + checkControls(t) +
    btn('نقشهٔ مسیر', 'go', ['path'], 'quiet') + btn('تنظیم قفل آزمون', 'go', ['settings'], 'quiet'))
}

// One question per lesson first. Finals sample across topics before revisiting any topic.
function checkQuestions(t, round, review = false, previous = false) {
  if(!review&&!previous&&['L2','L3','L4'].includes(t.level)&&!t.final)return pairedTopicForm(t,round)
  if(t.final&&!review&&!previous&&['L0','L1','L2','L3','L4'].includes(t.level))return fieldExam(t,round)
  const poolFor=t.level==='L0'&&!previous ? zeroPool : t.level==='L1' ? onePool : independentPool
  const seed = t.id + '/' + round + (review ? '/practice' : '/test')
  let units = t.units
  if (t.final) {
    const groups = C.route.filter(x => x.level === t.level).map(x => mix(x.units, seed + x.id))
    const candidates = Array.from({ length: Math.max(...groups.map(g=>g.length)) }, (_, i) => mix(groups.map(g => g[i]).filter(Boolean), seed + i)).flat()
    units = candidates.slice(0,20)
    if (!review) {
      // Reserve a distinct source for each skill, keeping the topic spread where possible.
      const reserved = new Map()
      for (const skill of ['L','R','G','W']) {
        const unit = candidates.find(u=>!reserved.has(u) && poolFor(...u,round).some(s=>s.q.k===skill))
        if (!unit) continue
        if (!units.includes(unit)) {
          const index = units.findLastIndex(u=>!reserved.has(u))
          units[index]=unit
        }
        reserved.set(unit,skill)
      }
      units=units.map(u=>[...u,reserved.get(u)])
    }
  }
  const pools = units.map(([kind, id, skill]) => {
    if(!review&&!previous&&!t.final&&t.level==='L0'&&slotMap.has(kind+'.'+id))return zeroPool(kind,id,round)
    if (!review) return mix(poolFor(kind,id,round).filter(s=>!skill||s.q.k===skill),seed + kind + id)
    const steps = UNIT[kind].steps(id, round + 1)
    if(t.level==='L0'||t.level==='L1') zeroAdapt(kind+':'+id,steps)
    return mix(steps.filter(s => s.q && !s.q.guided && (review || !s.practiceOnly)), seed + kind + id)
  })
  // Take the least flexible lessons first. Break skill ties in the seeded order
  // so a saved test can be rebuilt even after the learner practises other cards.
  const skillCount = pool => new Set(pool.map(step => step.q.k)).size
  pools.sort((a, b) => skillCount(a) - skillCount(b))
  const selected = [], used = new Set(), prompts = new Set(), counts = {}
  const limit = t.final ? 20 : review ? units.length : 10
  while (selected.length < limit) {
    const before = selected.length
    for (const pool of pools) {
      const available = pool.filter(s => !used.has(s.q.c + '#' + s.q.k) && (review || !prompts.has(s.q.ask)))
      const step = available.find(s=>s.variant) || available.sort((a, b) => (counts[a.q.k] || 0) - (counts[b.q.k] || 0))[0]
      if (!step) continue
      const q = step.q
      used.add(q.c + '#' + q.k)
      prompts.add(q.ask)
      counts[q.k] = (counts[q.k] || 0) + 1
      selected.push(review ? step : examStep(q, step.title))
      if (selected.length === limit) break
    }
    if (selected.length === before) break
  }
  return mix(selected, seed)
}

// A saved test stores responses as a prefix. Match each answer to at most one
// current question, then put replacements after the retained answers.
function checkpointSteps(topic, round, draft, owner=state) {
  if(draft&&['L2','L3','L4'].includes(topic.level)){
    const old=earlierDraft(topic,draft)
    if(old)return old
  }
  if(draft&&topic.final&&['L0','L1','L2','L3','L4'].includes(topic.level)&&draft.questions?.length===20){
    const items=draft.questions.map(q=>attempt(()=>restoreQuestion(q)))
    const own=new Set(topic.units.map(u=>u.join(':')))
    const valid=items.every((s,i)=>{
      const old=draft.questions[i]
      if(!s||s.q.c!==old.c||s.q.a!==old.a||s.q.k!==old.k)return false
      const [tag,kind,ref]=old.c.split(':')
      return tag==='assess'&&(kind==='field'?ref===topic.level:own.has(['l0','l1'].includes(kind)?ref.replace('.',':'):kind+':'+ref))
    })
    // Fully restorable old quizzes remain playable for history only. Never mix
    // legacy multiple-choice evidence into a current no-options grade.
    if(valid&&(!['L2','L3','L4'].includes(topic.level)||items.every(x=>x.q.field))&&new Set(items.map(x=>x.q.c)).size===20&&
       (items.every(x=>x.q.field)||items.every(x=>!x.q.field)))return items
  }
  if(draft&&topic.final&&['L0','L1','L2','L3','L4'].includes(topic.level)){
    const pool=fieldExam(topic,round), answered=[], kept=[], used=new Set()
    draft.responses.forEach((response,i)=>{
      const old=draft.questions[i], q=attempt(()=>restoreQuestion(old))?.q
      if(!q?.field||q.c!==old.c||!q.c.startsWith('assess:field:'+topic.id+':')||q.a!==old.a||q.k!==old.k||used.has(q.c))return
      const exact=pool.findIndex(s=>s.q.c===q.c)
      const slot=exact>=0?exact:pool.findIndex(s=>s.q.k===q.k&&!draft.questions.slice(0,draft.responses.length).some(v=>v.c===s.q.c))
      if(slot<0)return
      pool.splice(slot,1);answered.push(examStep(q,'پاسخ منتقل‌شده'));kept.push(i);used.add(q.c)
    })
    preserveQuiz(owner,'checkpoint:'+topic.id,draft,kept)
    const ordered=answered.concat(pool)
    draft.responses=kept.map(i=>draft.responses[i])
    draft.questions=ordered.map(({q})=>({c:q.c,k:q.k,a:q.a,round:0}))
    return ordered
  }
  if(topic.level==='L1' && draft){const old=oneRestoreDraft(topic,draft);if(old)return old}
  const previous=topic.level==='L0'&&draft?.questions.some(q=>/^assess:(read|listen|speak|text):/.test(q.c))
  const steps = checkQuestions(topic, round,false,previous)
  // Rebuild an older draft from its actual identifiers. The order of units in
  // the source route can change which questions a generated final would draw.
  if(previous){
    const members=new Set(topic.units.map(u=>u.join(':')))
    const old=draft.questions.map(({c,k,a})=>{
      const [,kind,id]=c.split(':')
      if(!members.has(kind+':'+id)||!c.startsWith('assess:'))return null
      const step=attempt(()=>restoreQuestion({c,k,a}))
      return step?.q.c===c&&step.q.a===a&&step.q.k===k?step:null
    })
    if(old.every(Boolean)&&new Set(old.map(s=>s.q.c)).size===old.length)return old
  }
  if (!draft) return steps
  // Older odd-round drafts used the first syntax variant. Keep those prompts
  // (including unanswered ones) when resuming an existing test.
  const original = new Set(draft.questions.map(q=>q.c))
  const pending = steps.map(s=>{
    const [,kind,id,variant]=s.q.c.split(':')
    if(kind==='syntax' && variant==='1' && original.has('assess:syntax:'+id))
      return examStep(sourceTask(kind,id,0),s.title)
    return s
  })
  const answered = [], responses = [], kept=[]
  draft.responses.forEach((response, i) => {
    const saved = draft.questions[i]
    const concept = listeningConcept(saved.c)
    const index = pending.findIndex(({ q }) => q.c === concept && q.k === saved.k && q.a === saved.a)
    if (index < 0) return
    answered.push(...pending.splice(index, 1))
    responses.push(response);kept.push(i)
  })
  const ordered = [...answered, ...pending]
  // A changed lesson can also replace a question without renaming its concept.
  if (ordered.some(({ q }, i) => {
    const old = draft.questions[i]
    return !old || old.c !== q.c || old.k !== q.k || old.a !== q.a
  })) {
    if(kept.length!==draft.responses.length)preserveQuiz(owner,'checkpoint:'+topic.id,draft,kept)
    draft.questions = ordered.map(({ q }) => ({ c: q.c, k: q.k, a: q.a, index: q.index, turn: q.turn, round: 0 }))
    draft.responses = responses
  }
  return ordered
}

UNIT.recap = {
  info: id => ({ title: 'مرور • ' + checkById.get(id).title }),
  steps(id) {
    const t = checkById.get(id)
    return [{ title: 'از حافظه بازیابی کن', html: '<p>' + esc(t.title) + '</p><p>اول خودت جواب بده. سپس دلیل پاسخ را بخوان و موارد دشوار را دوباره تمرین کن.</p>' },
      ...checkQuestions(t, state.scores.filter(s => s.topic === id).length, true)]
  }
}
UNIT.checkpoint = {
  info: id => ({ title: 'آزمون • ' + checkById.get(id).title }),
  steps(id) {
    const t = checkById.get(id)
    const draft = state.quizzes['checkpoint:' + id]
    const round = draft?.round ?? state.scores.filter(s => s.topic === id).length
    const steps = checkpointSteps(t, round, draft)
    const legacyFinal=t.final&&['L0','L1','L2','L3','L4'].includes(t.level)&&!steps.every(s=>s.q.field)
    return [{ title: t.title, round, html: '<p>' + fa(steps.length) + ' سؤال • حد قبولی ۸۰٪، دست‌کم ' +
      fa(Math.ceil(.8 * steps.length)) + ' پاسخ درست.</p>'+(['L2','L3','L4'].includes(t.level)&&t.final?
        '<p>'+(legacyFinal?'این نوبت قدیمی فقط در سابقه ثبت می‌شود. برای سنجش تازه دوباره آزمون بده.':'خواندن، شنیدن، دستور و نوشتن هر کدام ۵ سؤال دارند. برای قبولی در هر چهار مهارت همین نوبت ۴ پاسخ درست لازم است. در پاسخ‌های چندجمله‌ای فاصله و ترتیب واژه‌ها را رعایت کن.')+'</p>':
        ['L0','L1'].includes(t.level)?'<p>هر مهارتِ آزمون باید جداگانه دست‌کم ۸۰٪ باشد.'+(legacyFinal?' این آزمون از نسخهٔ قبل باقی مانده است. نتیجه ذخیره می‌شود و برای تکمیل فصل آزمون تازه هم لازم است.':t.final?' از هر مهارت ۵ سؤال بدون گزینه داری. برای هر مهارت ۴ جواب درست لازم است.':'')+' شرط نهایی فصل شامل اجراهای تأییدشده و بازیابی تأخیری است.</p>':'<p>دست‌کم نصف سؤال‌های هر مهارت حاضر را هم درست پاسخ بده.</p>')+'<p>برای هر سؤال یک فرصت داری. رد کردن و گزارش اشکال امتیاز ندارند. پاسخ‌ها تا پایان آزمون ذخیره می‌شوند.</p>' },
      ...steps, { title: 'نتیجهٔ آزمون', html: checkpointResult }]
  }
}
function checkpointResult() {
  const right = run.exam.filter(x => x.ok).length
  const total = run.steps.length - 2
  const by=examResult(), topic=checkById.get(run.id), enhanced=['L0','L1'].includes(topic.level)
  const fieldFinal=topic.final&&(enhanced||['L2','L3','L4'].includes(topic.level))
  const format=fieldFinal&&run.exam.every(x=>x.q.field)?'field-2':undefined
  const held=run.exam.filter(x=>needsReader(x))
  const pending=held.length
  const result={topic:run.id,by,right,total,format,pending,policy:['L3','L4'].includes(topic.level)?'skills-2':'skills-1'}
  const ok = enhanced ? txQualified(result,topic) : meetsPolicy(result,topic)
  if (!run.scored && run.exam.length === total) {
    const repair=format?run.exam.filter(x=>!x.ok).map(x=>x.q.c):undefined
    const scoreId=uid()
    for(const x of held)keepWork(run.id,x.q.ask.replace(/<[^>]+>/g,' '),x.v,'',{scoreId,question:x.q.c})
    state.scores.push({id:scoreId,t:Date.now(),...result,repair})
    run.scored = true
    delete state.quizzes[run.key]
    save()
    feedbackSound((enhanced?passed(run.id):ok) ? 'finish' : 'retry')
  }
  const notice=pending?'<p class="note">نیازمند ارزیابی · '+fa(pending)+' نوشته در کارنامه ثبت شد. عدد زیر فقط پاسخ‌های قطعی را می‌شمارد. این نوبت قبولی خودکار ندارد.</p>':''
  return notice+'<p class="big-fa">' + fa(right * 100 / total, 1) + '٪ • ' + (fieldFinal&&!format?'آزمون قدیمی ثبت شد. آزمون جامع تازه را هم انجام بده.':pending?'منتظر ارزیابی نوشته':enhanced?(ok?passed(run.id)?'قبول شدی':'کتبی قبول • تکمیل کارنامه لازم است':'حداقل ۸۰٪ در هر مهارت آزمون لازم است'):(ok?'قبول شدی':fieldFinal?'۴ پاسخ درست از ۵ در هر مهارت لازم است':'حد نصاب کل یا یکی از مهارت‌ها کامل نشده است')) + '</p>' +
    '<p>' + fa(right) + ' پاسخ درست از ' + fa(total) + '</p>' + table(by) + (format?latestFocus(topic.level):'') + (enhanced?txMissing(topic)+(topic.final?'':crossLink(topic))+btn('ادامهٔ مسیر','go',[topic.level.toLowerCase()],'primary')+txButton(topic.level,'کارنامهٔ عملی'):'') + (topic.level==='L4'?l4Index():topic.level==='L3'?l3Index():topic.level==='L2'?l2Index(null,pending?'بازبینی نوشته‌ها در فصل دو':'درس‌ها و مرورهای فصل دو'):'') + answers() +
    '<div class="row">' + btn('مرور', 'open', ['recap', run.id]) + btn('آزمون دوباره', 'open', ['checkpoint', run.id]) + '</div>'
}
