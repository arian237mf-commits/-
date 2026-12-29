// Compares generated conjugations with every sound verb form in the Quran corpus.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const root = new URL('..', import.meta.url), rd = f => fs.readFileSync(new URL(f, root), 'utf8')
const w = {}; vm.runInNewContext(rd('data/quran.js'), { window: w })
const code = rd('src/verbs.js')
const { conj, isSound, PERSONS, COMMANDS, WEAK, inflect } = vm.runInNewContext(
  code + ';({conj,isSound,PERSONS,COMMANDS,WEAK,inflect})', { UNIT: {} })
for (const root of Object.keys(WEAK)) {
  for (const tense of ['past', 'present', 'imperative']) {
    const people = tense === 'imperative' ? COMMANDS : PERSONS
    assert.equal(WEAK[root][tense].split(' ').length, people.length)
    for (const person of people) assert.ok(inflect(root, 1, tense, person))
  }
  assert.equal(inflect(root, 1, 'imperative', '3MS'), null)
}
for (const [root, past, present, command] of [
  ['قول', 'قُلْتُ', 'يَقُولُ', 'قُلْ'], ['بيع', 'بِعْتُ', 'يَبِيعُ', 'بِعْ'],
  ['وعد', 'وَعَدْتُ', 'يَعِدُ', 'عِدْ'], ['دعو', 'دَعَوْتُ', 'يَدْعُو', 'اُدْعُ'],
  ['رمي', 'رَمَيْتُ', 'يَرْمِي', 'اِرْمِ'], ['كون', 'كُنْتُ', 'يَكُونُ', 'كُنْ']
]) {
  assert.equal(inflect(root, 1, 'past', '1S'), past)
  assert.equal(inflect(root, 1, 'present', '3MS'), present)
  assert.equal(inflect(root, 1, 'imperative', '2MS'), command)
}
const Q = w.QURAN, real = x => /[\u0621-\u064a\u0671]/.test(x)
// NFC orders a short vowel before shadda. Ignore word-initial liaison
// doubling in the Quran spelling in either order, keeping the vowel.
const n = s => s.normalize('NFC').replace(/ٱ/g, 'ا').replace(/آ$/, 'ا').replace(/ى/g, 'ي').replace(/^(.[َُِ]?)ّ/, '$1').replace(/دت/g, 'تت').replace(/تّ(?=ُم|َ|ُ)/g, 'تت').replace(/ـٰ|ٰ/g, 'َا').replace(/ََا/g, 'َا').replace(/[\u06d6-\u06ed\u0653\u0640]/g, '').replace(/ْ/g, '').replace(/([\u064b-\u0650])ّ/g, 'ّ$1').replace(/^ا[َُِ]?/, 'ا').replace(/[أإ]/g, 'ء')
const unmatched = []
let ok = 0, total = 0; const bad = {}
Q.suras.forEach((S, s) => S.forEach(([t, skip, , an, positions], a) => {
  const words = t.split(' ').slice(skip).filter(real)
  words.forEach((word, index) => {
    const i = positions?.[index] ?? index
    if (positions && positions[index - 1] === i) return
    const r = Q.roots[an[i * 3]], [m, pre, suf] = Q.tags[an[i * 3 + 2]].split('~'), f = m.split('|')
    if (f[0] !== 'V' || !r || !isSound(r) || pre || f.includes('PASS') || /,|^[A-Z0-9]+$/.test(suf) && suf && !f.includes(suf)) return
    const p = f.find(x => PERSONS.includes(x)), form = +(f.find(x => x.startsWith('VF:')) || 'VF:1').slice(3)
    const tense = f.includes('PERF') ? 'past' : f.includes('IMPF') ? 'present' : 'imperative', mood = (f.find(x => x.startsWith('MOOD:')) || 'MOOD:IND').slice(5)
    const V = ['َ', 'ِ', 'ُ'], made = V.flatMap(x => V.map(y => conj(r, form, tense, p, [x, y], mood))).filter(Boolean)
    if (!made.length) return
    total++
    // The last vowel may change before a following word (liaison), so it is ignored.
    const end = x => n(x).replace(/[\u064b-\u0650]$/, '')
    // Object pronouns that the packed tag does not separate, and the dropped second ت of forms V and VI, are not conjugation errors.
    const obj = /^[\u064b-\u0650]?(هُ?|هَا|كَ|كُمُ?|نَّ?)$/, same = x => end(x) === end(word) || (n(word).startsWith(end(x)) && obj.test(n(word).slice(end(x).length))) || (form > 4 && n(x).replace(/^تَتَ/, 'تَ').replace(/[\u064b-\u0650]$/, '') === end(word))
    if (made.some(same)) ok++
    else {
      unmatched.push([s + 1, a + 1, index + 1].join(':'))
      ;(bad[form + tense + p] ||= []).push(word + '≠' + made[0] + ' ' + (s + 1) + ':' + (a + 1))
    }
  })
}))
console.log(ok + '/' + total); for (const [k, v] of Object.entries(bad)) console.log(k, v.length, v.slice(0, 3).join(' | '))
if (ok / total < 0.97) process.exit(1)

// Keep raw agreement independent of commentary. Flag new or stale review locations.
const course = JSON.parse(rd('data/course.js').slice('window.COURSE='.length))
assert.deepEqual(unmatched.sort(), Object.keys(course.verbNotes).sort())

// Separate fixtures: the corpus test above tries every vowel pair, and does not
// test the dictionary vowel choices or the irregular paradigms.
for (const [r,form,t,p,expected] of [
  ['حمل',1,'present','3MS','يَحْمِلُ'], ['كتب',1,'subj','2FS','تَكْتُبِي'],
  ['كتب',1,'jus','3MD','يَكْتُبَا'], ['كتب',1,'subj','3FP','يَكْتُبْنَ'],
  ['كتب',1,'jus','3MP','يَكْتُبُوا'], ['خرج',4,'imperative','2MS','أَخْرِجْ'],
  ['علم',2,'present','3MS','يُعَلِّمُ'], ['علم',5,'past','1S','تَعَلَّمْتُ'],
  ['جمع',8,'present','1P','نَجْتَمِعُ'], ['غفر',10,'imperative','2MP','اِسْتَغْفِرُوا'],
  ['حمر',9,'past','1S','اِحْمَرَرْتُ'], ['حمر',9,'subj','3MS','يَحْمَرَّ'],
  ['حمر',9,'jus','3MS','يَحْمَرِرْ'], ['حمر',9,'present','3FP','يَحْمَرِرْنَ'],
  ['وقي',1,'imperative','2MS','قِ'], ['وقي',1,'imperative','2MP','قُوا'],
  ['وفي',1,'jus','3MS','يَفِ'], ['طوي',1,'imperative','2MS','اِطْوِ'],
  ['نوم',1,'past','1S','نِمْتُ'], ['نوم',1,'jus','1S','أَنَمْ'],
  ['قول',1,'jus','3MS','يَقُلْ'], ['قول',1,'jus','3MP','يَقُولُوا'],
  ['كون',1,'jus','1S','أَكُنْ'], ['كون',1,'subj','3FP','يَكُنَّ'],
  ['بيع',1,'jus','3MS','يَبِعْ'], ['بيع',1,'subj','3MS','يَبِيعَ'],
  ['دعو',1,'subj','3MS','يَدْعُوَ'], ['دعو',1,'jus','3MP','يَدْعُوا'],
  ['دعو',1,'jus','3FP','يَدْعُونَ'], ['دعو',1,'jus','3MS','يَدْعُ'],
  ['سعي',1,'subj','3MS','يَسْعَى'], ['سعي',1,'jus','3MP','يَسْعَوْا'],
  ['سعي',1,'jus','3MS','يَسْعَ'], ['سعي',1,'jus','2FS','تَسْعَيْ'],
  ['رمي',1,'jus','3MS','يَرْمِ'], ['رمي',1,'subj','3MS','يَرْمِيَ'],
  ['بني',1,'imperative','2FS','اِبْنِي'], ['مشي',1,'past','3MP','مَشَوْا'],
  ['سير',1,'imperative','2FP','سِرْنَ'], ['وزن',1,'jus','1S','أَزِنْ'],
  ['وصف',1,'imperative','2MS','صِفْ'], ['وصل',1,'present','3MS','يَصِلُ'],
  ['ردد',1,'past','1S','رَدَدْتُ'], ['مدد',1,'jus','3MS','يَمْدُدْ'],
  ['أكل',1,'jus','1S','آكُلْ'], ['أخذ',1,'imperative','2FS','خُذِي']
]) assert.equal(inflect(r,form,t,p).normalize(), expected.normalize(), [r,form,t,p].join(' '))
console.log('Lexical and mood fixtures passed')
