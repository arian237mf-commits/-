'use strict'
/* Conjugation of sound triliteral verbs, forms I–VIII and X. Checked against every matching verb in the
   Quran by tests/verbs.mjs. Selected weak verbs use explicit form I paradigms. */
const PERSONS = ['3MS', '3FS', '3MP', '3FP', '2MS', '2FS', '2MP', '2FP', '1S', '1P', '3MD', '3FD', '2D']
const PAST = { '3MS': 'َ', '3FS': 'َتْ', '3MD': 'َا', '3FD': 'َتَا', '3MP': 'ُوا', '3FP': 'ْنَ', '2MS': 'ْتَ', '2FS': 'ْتِ', '2D': 'ْتُمَا', '2MP': 'ْتُمْ', '2FP': 'ْتُنَّ', '1S': 'ْتُ', '1P': 'ْنَا' }
const PRE = { '3MS': 'ي', '3FS': 'ت', '3MD': 'ي', '3FD': 'ت', '3MP': 'ي', '3FP': 'ي', '2MS': 'ت', '2FS': 'ت', '2D': 'ت', '2MP': 'ت', '2FP': 'ت', '1S': 'أ', '1P': 'ن' }
function ending(p, mood) {
  if (p === '3FP' || p === '2FP') return 'ْنَ'
  const n = mood === 'IND'
  if (p === '2FS') return n ? 'ِينَ' : 'ِي'
  if (/D$/.test(p)) return n ? 'َانِ' : 'َا'
  if (/[23]MP/.test(p)) return n ? 'ُونَ' : 'ُوا'
  return { IND: 'ُ', SUBJ: 'َ', JUS: 'ْ' }[mood]
}
const isSound = r => r.length === 3 && !/[وياأءؤئىآ]/.test(r) && r[1] !== r[2] && r[0] !== r[1]
/** v = [past middle vowel, present middle vowel]; both only matter for form I. */
function conj(r, form, tense, p, v = ['َ', 'ُ'], mood = 'IND') {
  if (!isSound(r)) return null
  const [F, C, L] = r
  if (form === 8 && /[طصضظدذزت]/.test(F)) return null
  if (form === 7 && /[نلر]/.test(F)) return null
  const S = {
    1: [F + 'َ' + C + v[0] + L, F + 'ْ' + C + v[1] + L], 2: [F + 'َ' + C + 'َّ' + L, F + 'َ' + C + 'ِّ' + L], 3: [F + 'َا' + C + 'َ' + L, F + 'َا' + C + 'ِ' + L],
    4: ['أَ' + F + 'ْ' + C + 'َ' + L, F + 'ْ' + C + 'ِ' + L], 5: ['تَ' + F + 'َ' + C + 'َّ' + L, 'تَ' + F + 'َ' + C + 'َّ' + L], 6: ['تَ' + F + 'َا' + C + 'َ' + L, 'تَ' + F + 'َا' + C + 'َ' + L],
    7: ['اِنْ' + F + 'َ' + C + 'َ' + L, 'نْ' + F + 'َ' + C + 'ِ' + L], 8: ['اِ' + F + 'ْتَ' + C + 'َ' + L, F + 'ْتَ' + C + 'ِ' + L], 10: ['اِسْتَ' + F + 'ْ' + C + 'َ' + L, 'سْتَ' + F + 'ْ' + C + 'ِ' + L]
  }[form]
  if (!S) return null
  const join = (a, b) => assimilate((a + b).normalize('NFC'))
  if (tense === 'past') return join(S[0], PAST[p])
  if (tense === 'present') return join(PRE[p] + (form > 1 && form < 5 ? 'ُ' : 'َ') + S[1], ending(p, mood))
  if (tense === 'imperative') {
    if (p[0] !== '2') return null
    const head = form === 4 ? 'أَ' : [5, 6, 2, 3].includes(form) ? '' : form === 1 && v[1] === 'ُ' ? 'اُ' : 'اِ'
    return join(head + S[1], ending(p, 'JUS'))
  }
  return null
}
/** A final ت or ن merges in writing with a suffix that starts with the same letter. */
const assimilate = w => w.replace(/تْت/g, 'تّ').replace(/نْن/g, 'نّ')
const VERBS = [['كتب', 'َ', 'ُ', 'نوشت'], ['درس', 'َ', 'ُ', 'درس خواند'], ['دخل', 'َ', 'ُ', 'وارد شد'], ['خرج', 'َ', 'ُ', 'بیرون رفت'], ['ذهب', 'َ', 'َ', 'رفت'], ['فتح', 'َ', 'َ', 'باز کرد'], ['جلس', 'َ', 'ِ', 'نشست'], ['رجع', 'َ', 'ِ', 'برگشت'], ['علم', 'ِ', 'َ', 'دانست'], ['سمع', 'ِ', 'َ', 'شنید'], ['شرب', 'ِ', 'َ', 'نوشید'], ['عمل', 'ِ', 'َ', 'کار کرد'], ['فهم', 'ِ', 'َ', 'فهمید'], ['كرم', 'ُ', 'ُ', 'بزرگوار بود']]
// Form I, active voice. Rows follow PERSONS, with only second persons for commands.
const WEAK = {
  قول: {
    meaning: 'گفت', rule: 'در قُلْتُ و قُلْ مصوت بلند کوتاه می‌شود. به تفاوت قَالُوا و قُلْنَ دقت کن.',
    past: 'قَالَ قَالَتْ قَالُوا قُلْنَ قُلْتَ قُلْتِ قُلْتُمْ قُلْتُنَّ قُلْتُ قُلْنَا قَالَا قَالَتَا قُلْتُمَا',
    present: 'يَقُولُ تَقُولُ يَقُولُونَ يَقُلْنَ تَقُولُ تَقُولِينَ تَقُولُونَ تَقُلْنَ أَقُولُ نَقُولُ يَقُولَانِ تَقُولَانِ تَقُولَانِ',
    imperative: 'قُلْ قُولِي قُولُوا قُلْنَ قُولَا'
  },
  بيع: {
    meaning: 'فروخت', rule: 'در بَاعَ حرف میانی الف است و در يَبِيعُ یاء. با تاء فاعل می‌گویی بِعْتُ.',
    past: 'بَاعَ بَاعَتْ بَاعُوا بِعْنَ بِعْتَ بِعْتِ بِعْتُمْ بِعْتُنَّ بِعْتُ بِعْنَا بَاعَا بَاعَتَا بِعْتُمَا',
    present: 'يَبِيعُ تَبِيعُ يَبِيعُونَ يَبِعْنَ تَبِيعُ تَبِيعِينَ تَبِيعُونَ تَبِعْنَ أَبِيعُ نَبِيعُ يَبِيعَانِ تَبِيعَانِ تَبِيعَانِ',
    imperative: 'بِعْ بِيعِي بِيعُوا بِعْنَ بِيعَا'
  },
  وعد: {
    meaning: 'وعده داد', rule: 'واو اول وَعَدَ در مضارع يَعِدُ و امر عِدْ حذف می‌شود.',
    past: 'وَعَدَ وَعَدَتْ وَعَدُوا وَعَدْنَ وَعَدْتَ وَعَدْتِ وَعَدْتُمْ وَعَدْتُنَّ وَعَدْتُ وَعَدْنَا وَعَدَا وَعَدَتَا وَعَدْتُمَا',
    present: 'يَعِدُ تَعِدُ يَعِدُونَ يَعِدْنَ تَعِدُ تَعِدِينَ تَعِدُونَ تَعِدْنَ أَعِدُ نَعِدُ يَعِدَانِ تَعِدَانِ تَعِدَانِ',
    imperative: 'عِدْ عِدِي عِدُوا عِدْنَ عِدَا'
  },
  دعو: {
    meaning: 'فراخواند', rule: 'اصل الف پایانی دَعَا واو است. در دَعَوْتُ آشکار می‌شود و در امر مفرد مذکر اُدْعُ می‌افتد.',
    past: 'دَعَا دَعَتْ دَعَوْا دَعَوْنَ دَعَوْتَ دَعَوْتِ دَعَوْتُمْ دَعَوْتُنَّ دَعَوْتُ دَعَوْنَا دَعَوَا دَعَتَا دَعَوْتُمَا',
    present: 'يَدْعُو تَدْعُو يَدْعُونَ يَدْعُونَ تَدْعُو تَدْعِينَ تَدْعُونَ تَدْعُونَ أَدْعُو نَدْعُو يَدْعُوَانِ تَدْعُوَانِ تَدْعُوَانِ',
    imperative: 'اُدْعُ اُدْعِي اُدْعُوا اُدْعُونَ اُدْعُوَا'
  },
  رمي: {
    meaning: 'پرتاب کرد', rule: 'الف مقصورهٔ رَمَى در رَمَيْتُ به یاء برمی‌گردد. در امر مفرد مذکر اِرْمِ یاء حذف می‌شود.',
    past: 'رَمَى رَمَتْ رَمَوْا رَمَيْنَ رَمَيْتَ رَمَيْتِ رَمَيْتُمْ رَمَيْتُنَّ رَمَيْتُ رَمَيْنَا رَمَيَا رَمَتَا رَمَيْتُمَا',
    present: 'يَرْمِي تَرْمِي يَرْمُونَ يَرْمِينَ تَرْمِي تَرْمِينَ تَرْمُونَ تَرْمِينَ أَرْمِي نَرْمِي يَرْمِيَانِ تَرْمِيَانِ تَرْمِيَانِ',
    imperative: 'اِرْمِ اِرْمِي اِرْمُوا اِرْمِينَ اِرْمِيَا'
  },
  كون: {
    meaning: 'بود', rule: 'كَانَ در كُنْتُ کوتاه می‌شود. در مضارع يَكُونُ و در امر مفرد مذکر كُنْ داریم.',
    past: 'كَانَ كَانَتْ كَانُوا كُنَّ كُنْتَ كُنْتِ كُنْتُمْ كُنْتُنَّ كُنْتُ كُنَّا كَانَا كَانَتَا كُنْتُمَا',
    present: 'يَكُونُ تَكُونُ يَكُونُونَ يَكُنَّ تَكُونُ تَكُونِينَ تَكُونُونَ تَكُنَّ أَكُونُ نَكُونُ يَكُونَانِ تَكُونَانِ تَكُونَانِ',
    imperative: 'كُنْ كُونِي كُونُوا كُنَّ كُونَا'
  }
}
// The vowels of a simple triliteral are lexical. Never infer them from its translation.
for (const [vowels, entries] of [
  ['َُ', 'نصر:یاری_کرد طلب:درخواست_کرد سجد:سجده_کرد سكن:ساکن_شد ترك:ترک_کرد عبد:پرستید سكت:سکوت_کرد رسم:کشید قتل:کشت طبخ:پخت شكر:سپاس_گفت نشر:منتشر_کرد حكم:حکم_کرد'],
  ['َِ', 'ضرب:زد غسل:شست حمل:حمل_کرد كسر:شکست نزل:فرود_آمد غفر:بخشید عرف:شناخت حفر:کند كسب:به_دست_آورد'],
  ['ََ', 'صنع:ساخت جمع:گرد_آورد قطع:برید شرح:شرح_داد بحث:جست‌وجو_کرد دفع:پرداخت منع:جلوگیری_کرد نجح:موفق_شد سبح:شنا_کرد سحب:کشید زرع:کاشت'],
  ['َِ', 'لعب:بازی_کرد لبس:پوشید ركب:سوار_شد حفظ:حفظ_کرد فرح:شاد_شد تعب:خسته_شد مرض:بیمار_شد ضحك:خندید حزن:اندوهگین_شد خسر:زیان_کرد'],
  ['ُُ', 'حسن:نیکو_بود كبر:بزرگ_بود صغر:کوچک_بود قرب:نزدیک_بود بعد:دور_بود']
]) for (const pair of entries.split(' ')) {
  const [r, fa] = pair.split(':')
  VERBS.push([r, ...vowels, fa.replaceAll('_', ' ')])
}
// Substitute only template radicals that never occur in prefixes or endings.
// Each family shares one vocalization, not merely the position of a weak radical.
function family(base, letters, group, rule, entries) {
  for (const [r, meaning] of Object.entries(entries)) {
    const row = WEAK[r] = { meaning, group, rule }
    for (const t of ['past','present','imperative']) {
      row[t] = assimilate(WEAK[base][t].replace(new RegExp('[' + letters + ']', 'g'), c => r[base.indexOf(c)]))
    }
  }
}
family('قول','قل','اجوف واوی','در ماضی با تاء فاعل و در امر مفرد مذکر، مصوت بلند به ضمهٔ کوتاه تبدیل می‌شود. در امر مؤنث مفرد حرف مد می‌ماند.', {
  قوم:'برخاست', عود:'بازگشت', صوم:'روزه گرفت', زور:'دیدار کرد', دور:'چرخید', ذوق:'چشید', لوم:'سرزنش کرد', سوق:'راند'
})
family('بيع','بع','اجوف یایی','کسرهٔ کوتاه در ماضی متکلم و امر مفرد مذکر را با یاء کشیدهٔ مضارع مفرد مقایسه کن.', {
  سير:'حرکت کرد', طير:'پرواز کرد', غيب:'غایب شد', عيش:'زندگی کرد', ميل:'مایل شد', زيد:'افزود', كيل:'پیمانه کرد'
})
family('وعد','عد','مثال واوی','در این دسته واوِ ریشه در مضارع و امر می‌افتد. این حکم را به همهٔ فعل‌های واوآغاز تعمیم نده.', {
  وصل:'رسید', وزن:'وزن کرد', وصف:'توصیف کرد', وقف:'ایستاد', وجد:'یافت', ولد:'زایید', ورد:'وارد شد'
})
family('دعو','دع','ناقص واوی','به واو پیش از تاء فاعل و حذف حرف علّه در امر مذکر مفرد دقت کن. در مضارع، صورت جمع مذکر و مؤنث در این الگو یکسان است.', {
  سمو:'بلندی یافت', عفو:'بخشود', نجو:'رهایی یافت', تلو:'تلاوت کرد', شكو:'شکایت کرد', غزو:'یورش برد', نمو:'رشد کرد'
})
family('رمي','رم','ناقص یایی','در ماضی با تاء فاعل یاء برمی‌گردد. در امر مذکر مفرد کسره نشانهٔ یاء حذف‌شده است.', {
  جري:'دوید', بني:'ساخت', بكي:'گریست', مشي:'راه رفت', هدي:'هدایت کرد', قضي:'داوری کرد', روي:'روایت کرد', طوي:'تا کرد', شوي:'کباب کرد'
})
for (const r of ['روي','طوي','شوي']) {
  WEAK[r].group = 'لفیف مقرون'
  WEAK[r].rule = 'دو حرف علّه کنار هم‌اند. واو میانی را حفظ کن و حرف آخر را مانند رَمَى تغییر بده.'
}
Object.assign(WEAK, {
  وقي: {
    meaning:'حفظ کرد', group:'لفیف مفروق', rule:'واو اول در مضارع می‌افتد و در امر مفرد مذکر یاء آخر هم حذف می‌شود. قِ یک فعل کامل است.',
    past:'وَقَى وَقَتْ وَقَوْا وَقَيْنَ وَقَيْتَ وَقَيْتِ وَقَيْتُمْ وَقَيْتُنَّ وَقَيْتُ وَقَيْنَا وَقَيَا وَقَتَا وَقَيْتُمَا',
    present:'يَقِي تَقِي يَقُونَ يَقِينَ تَقِي تَقِينَ تَقُونَ تَقِينَ أَقِي نَقِي يَقِيَانِ تَقِيَانِ تَقِيَانِ',
    imperative:'قِ قِي قُوا قِينَ قِيَا'
  },
  سعي: {
    meaning:'کوشید', group:'ناقص یایی', rule:'در يَسْعَى حرف پیش از الف فتحه دارد. در امر اِسْعَ فتحه می‌ماند و در جمع مذکر واو پس از فتحه می‌آید.',
    past:'سَعَى سَعَتْ سَعَوْا سَعَيْنَ سَعَيْتَ سَعَيْتِ سَعَيْتُمْ سَعَيْتُنَّ سَعَيْتُ سَعَيْنَا سَعَيَا سَعَتَا سَعَيْتُمَا',
    present:'يَسْعَى تَسْعَى يَسْعَوْنَ يَسْعَيْنَ تَسْعَى تَسْعَيْنَ تَسْعَوْنَ تَسْعَيْنَ أَسْعَى نَسْعَى يَسْعَيَانِ تَسْعَيَانِ تَسْعَيَانِ',
    imperative:'اِسْعَ اِسْعَيْ اِسْعَوْا اِسْعَيْنَ اِسْعَيَا'
  },
  نوم: {
    meaning:'خوابید', group:'اجوف واوی', rule:'با وجود واو در ریشه، ماضیِ من نِمْتُ و امر نَمْ است. آن را با قُلْتُ و قُلْ مقایسه کن.',
    past:'نَامَ نَامَتْ نَامُوا نِمْنَ نِمْتَ نِمْتِ نِمْتُمْ نِمْتُنَّ نِمْتُ نِمْنَا نَامَا نَامَتَا نِمْتُمَا',
    present:'يَنَامُ تَنَامُ يَنَامُونَ يَنَمْنَ تَنَامُ تَنَامِينَ تَنَامُونَ تَنَمْنَ أَنَامُ نَنَامُ يَنَامَانِ تَنَامَانِ تَنَامَانِ',
    imperative:'نَمْ نَامِي نَامُوا نَمْنَ نَامَا'
  },
  مدد: {
    meaning:'کشید', group:'مضاعف', rule:'ادغام پیش از تاء فاعل و نون نسوه باز می‌شود. برای امر مفرد علاوه بر مُدَّ، اُمْدُدْ هم درست است.',
    past:'مَدَّ مَدَّتْ مَدُّوا مَدَدْنَ مَدَدْتَ مَدَدْتِ مَدَدْتُمْ مَدَدْتُنَّ مَدَدْتُ مَدَدْنَا مَدَّا مَدَّتَا مَدَدْتُمَا',
    present:'يَمُدُّ تَمُدُّ يَمُدُّونَ يَمْدُدْنَ تَمُدُّ تَمُدِّينَ تَمُدُّونَ تَمْدُدْنَ أَمُدُّ نَمُدُّ يَمُدَّانِ تَمُدَّانِ تَمُدَّانِ',
    imperative:'مُدَّ مُدِّي مُدُّوا اُمْدُدْنَ مُدَّا'
  },
  أكل: {
    meaning:'خورد', group:'مهموز', rule:'در مضارعِ من دو همزه به آ تبدیل می‌شوند. در امر این فعل همزه حذف می‌شود.',
    past:'أَكَلَ أَكَلَتْ أَكَلُوا أَكَلْنَ أَكَلْتَ أَكَلْتِ أَكَلْتُمْ أَكَلْتُنَّ أَكَلْتُ أَكَلْنَا أَكَلَا أَكَلَتَا أَكَلْتُمَا',
    present:'يَأْكُلُ تَأْكُلُ يَأْكُلُونَ يَأْكُلْنَ تَأْكُلُ تَأْكُلِينَ تَأْكُلُونَ تَأْكُلْنَ آكُلُ نَأْكُلُ يَأْكُلَانِ تَأْكُلَانِ تَأْكُلَانِ',
    imperative:'كُلْ كُلِي كُلُوا كُلْنَ كُلَا'
  }
})
family('أكل','كل','مهموز',WEAK.أكل.rule,{أخذ:'گرفت'})
family('مدد','مد','مضاعف','ادغام را در ماضی با تاء فاعل و در صیغه‌های نون نسوه باز کن.',{ردد:'برگرداند',شدد:'محکم کرد',عدد:'شمرد'})
family('وقي','ق','لفیف مفروق',WEAK.وقي.rule.replace('قِ','فِ'),{وفي:'وفا کرد'})
for (const [r,group] of Object.entries({قول:'اجوف واوی', كون:'اجوف واوی', بيع:'اجوف یایی', وعد:'مثال واوی', دعو:'ناقص واوی', رمي:'ناقص یایی'})) WEAK[r].group = group
const ninthRed = {
  past:'اِحْمَرَّ اِحْمَرَّتْ اِحْمَرُّوا اِحْمَرَرْنَ اِحْمَرَرْتَ اِحْمَرَرْتِ اِحْمَرَرْتُمْ اِحْمَرَرْتُنَّ اِحْمَرَرْتُ اِحْمَرَرْنَا اِحْمَرَّا اِحْمَرَّتَا اِحْمَرَرْتُمَا',
  present:'يَحْمَرُّ تَحْمَرُّ يَحْمَرُّونَ يَحْمَرِرْنَ تَحْمَرُّ تَحْمَرِّينَ تَحْمَرُّونَ تَحْمَرِرْنَ أَحْمَرُّ نَحْمَرُّ يَحْمَرَّانِ تَحْمَرَّانِ تَحْمَرَّانِ',
  imperative:'اِحْمَرَّ اِحْمَرِّي اِحْمَرُّوا اِحْمَرِرْنَ اِحْمَرَّا'
}
const COMMANDS = PERSONS.filter(p => p.startsWith('2'))
const TENSE = { past: 'ماضی', present: 'مضارع', imperative: 'امر' }
const verbOf = r => VERBS.find(v => v[0] === r)
const verbMeaning = r => WEAK[r]?.meaning || verbOf(r)?.[3]
// A learner may omit vowels. If supplied, check each one at its own position.
function verbSpelling(expected, typed) {
  const split = s => strict(s).match(/[^\p{M}]\p{M}*/gu) || []
  const a = split(expected), b = split(typed)
  return a.length === b.length && a.every((letter,i) =>
    letter[0] === b[i][0] && [...b[i].slice(1)].every(mark => letter.includes(mark)))
}
const drillTenses = {...TENSE, subj:'نصب با لَنْ', jus:'جزم با لَمْ'}
function moodWhy(r, form, tense, person) {
  const j = tense === 'jus'
  if (person.endsWith('FP')) return 'با نون نسوه فعل مبنی بر سکون است. پس از عامل در محل ' + (j ? 'جزم' : 'نصب') + ' قرار می‌گیرد و نون ضمیر می‌ماند.'
  if (person==='2FS' || person.endsWith('D') || person.endsWith('MP'))
    return 'از افعال پنج‌گانه است. در نصب و جزم نون رفع می‌افتد. ضمیرِ فاعلی را نگه دار.'
  if (form===1 && WEAK[r] && /[وي]$/.test(r)) return j ?
    'در جزم حرف علّهٔ پایانی می‌افتد و حرکت پیش از آن می‌ماند.' :
    'برای فعلِ پایان‌معتل، فتحهٔ نصب بر واو و یاء ظاهر است و بر الف مقدّر.'
  if (j && form===1 && WEAK[r]?.group.startsWith('اجوف')) return 'جزم با سکون آخر است. حرف مدِ وسط پیش از ساکن حذف می‌شود.'
  if (j && (form===9 || WEAK[r]?.group==='مضاعف')) return 'اینجا صورتِ فکّ ادغام با سکون را تمرین می‌کنیم. در مفرد صورتِ ادغام‌شده نیز ممکن است.'
  return j ? 'در این صورتِ صحیح‌الآخر جزم را با سکون نشان بده.' : 'در این صورتِ صحیح‌الآخر فتحه نشانهٔ نصب است.'
}
function explicitMood(r, form, rows, person, tense) {
  const forms=rows.present.split(' '), verb=forms[PERSONS.indexOf(person)]
  if (person.endsWith('FP')) return verb
  if (person.endsWith('MP')) return verb.replace(/نَ$/, 'ا')
  if (person==='2FS' || person.endsWith('D')) return verb.replace(/ن[َِ]$/, '')
  if (tense==='subj') return verb.endsWith('ى') ? verb : verb.replace(/ُ(ّ?)$/, '$1') + 'َ'
  if (form===1 && /[وي]$/.test(r)) return verb.slice(0,-1)
  if (form===1 && !rows.group.startsWith('اجوف') && rows.group!=='مضاعف') return verb.replace(/ُ$/, 'ْ')
  if (r==='كون') return verb[0] + 'َكُنْ'
  // The shortened stem before nūn al-niswa works for hollow and doubled roots too.
  return verb[0] + forms[PERSONS.indexOf('3FP')].slice(1,-2)
}
function inflect(r, form, tense, person) {
  const explicit = form === 9 && r === 'حمر' ? ninthRed : form === 1 && WEAK[r]
  const mood = {subj:'SUBJ',jus:'JUS'}[tense]
  if (explicit) {
    if (mood) return explicitMood(r, form, explicit, person, tense)
    const persons = tense === 'imperative' ? COMMANDS : PERSONS
    return explicit[tense].split(' ')[persons.indexOf(person)] || null
  }
  const v = verbOf(r)
  return conj(r, form, mood ? 'present' : tense, person, v && [v[1], v[2]], mood)
}
function askVerb(id) {
  const [r, form, tense, p, mode] = id.split(':')
  if (p === 'context') {
    const model = C.verbContext[r + '-' + tense]
    return {
      c: 'm:' + id, k: 'W', a: model.target, why: model.why,
      after: '<small>فصیح</small>' + ar(model.standard) + '<small>عراقی</small>' + ar(model.iraqi),
      ask: '<p>' + esc(model.meaning) + '</p>' +
        '<p>فعل فصیح را با ضمیرهای متصلش بنویس. حرکت لازم نیست.</p>' +
        ar(model.standard.replace(model.target, '…')) + '<small>' + TENSE[tense] + ' • ' + ar(rootLetters(r)) + '</small>'
    }
  }
  const f = person => inflect(r, +form, tense, person)
  const why = +form > 1 ? babInfo[form].note : WEAK[r]?.rule || {
    past: 'در ماضی این فعل به شناسهٔ پایانی دقت کن.',
    present: 'در مضارع هم آغاز و هم پایان را ببین.',
    imperative: 'امر از مضارع مجزوم ساخته می‌شود.'
  }[tense]
  const meaning = +form === 1 ? verbMeaning(r) : babInfo[form].meanings[r]
  const ask = `<p>${drillTenses[tense]}، «${PERSON[p]}» از ${meaning} • باب ${fa(form)}</p>${ar(rootLetters(r))}`
  if (tense==='subj' || tense==='jus') {
    if(mode==='write') return moodWriting(id,r,+form,tense,p,f(p))
    const pool = ['present','subj','jus'].map(t=>inflect(r,+form,t,p))
    const near = distract(f(p),pool,2,id)
    return { c:'m:'+id, k:'G', ask, a:f(p), optAr:true,
      opts:[...near,...distract(f(p), PERSONS.map(f).filter(v=>!near.includes(v)), 3-near.length,id)],
      why:moodWhy(r,+form,tense,p) }
  }
  if (mode === 'write') return { c: 'm:' + id, k: 'W', ask: ask + '<p>صورت فعل را بنویس. حرکت‌گذاری اختیاری است.</p>',
    a: f(p), checkMarks:true, why, also: tense === 'imperative' && p === '2MS' && WEAK[r]?.group === 'مضاعف' ? ['اُ' + r[0] + 'ْ' + r[1] + 'ُ' + r[2] + 'ْ'] : [] }
  return { c: 'm:' + id, k: 'G', ask,
    a: f(p), optAr: true, opts: distract(f(p), PERSONS.map(f).filter(Boolean), 3, id), why }
}
UNIT.verb = {
  track: 'form', min: 5, owns: c => /^m:/.test(c),
  ids: () => {
    const roots = VERBS.map(v => v[0])
    if (did('gram:18')) roots.push(...Object.keys(WEAK))
    return [['past', 9], ['present', 11], ['imperative', 13]].filter(([, id]) => did('gram:' + id))
      .flatMap(([tense]) => roots.map(r => r + '-' + tense).filter(id => C.verbContext[id]))
  },
  info: id => { const [r, t] = id.split('-'); return { title: 'صرف ' + TENSE[t] + ' • ' + verbMeaning(r) } },
  steps(id, round = 0) {
    const [r, t] = id.split('-'), P = t === 'imperative' ? COMMANDS : PERSONS
    const context = C.verbContext[id]
    if (!context) return conjugationSteps(r, 1, t, round)
    const model = '<div class="model"><small>کاربرد در جمله • فصیح</small>' +
      ar(context.standard, 'focus-word') + '<small>عراقی</small>' + ar(context.iraqi, 'focus-word') +
      '<p>' + esc(context.meaning) + '</p><small>' + esc(context.why) + '</small></div>'
    return [
      { title: UNIT.verb.info(id).title, html: model + conjTable(r, 1, [t]) },
      ...mix(P, id + round).slice(0, 5).map(p => ({ title: 'کدام شکل؟', q: askVerb(r + ':1:' + t + ':' + p) })),
      { title: 'از گفتار به جملهٔ فصیح', practiceOnly: true, q: askVerb(r + ':1:' + t + ':context') },
      production({ title: UNIT.verb.info(id).title, task: 'با این ریشه یک جملهٔ تازه در ' + TENSE[t] +
        ' بساز. پیام آن را برای یک دوست عراقی هم بگو.' }, '<details><summary>مقایسه با نمونه</summary>' + model + '</details>')
    ]
  }
}
function conjTable(r, form, tenses = ['past', 'present', 'imperative']) {
  return `<table><tr><th></th>${tenses.map(t => '<th>' + drillTenses[t] + '</th>').join('')}</tr>${PERSONS.map(p => `<tr><td>${PERSON[p]}</td>${tenses.map(t => '<td class="ar">' + esc(inflect(r, form, t, p) || '—') + '</td>').join('')}</tr>`).join('')}</table>`
}
const BAGHDADI = [['من', 'كِتَبِتْ', 'أَكْتِبْ', 'رِحِتْ', 'أَرُوحْ'], ['تو (مرد)', 'كِتَبِتْ', 'تِكْتِبْ', 'رِحِتْ', 'تْرُوحْ'], ['تو (زن)', 'كِتَبْتِي', 'تْكِتْبِينْ', 'رِحْتِي', 'تْرُوحِينْ'], ['او (مرد)', 'كِتَبْ', 'يِكْتِبْ', 'رَاحْ', 'يْرُوحْ'], ['او (زن)', 'كِتْبَتْ', 'تِكْتِبْ', 'رَاحَتْ', 'تْرُوحْ'], ['ما', 'كِتَبْنَا', 'نِكْتِبْ', 'رِحْنَا', 'نْرُوحْ'], ['شما', 'كِتَبْتُوا', 'تْكِتْبُونْ', 'رِحْتُوا', 'تْرُوحُونْ'], ['ایشان', 'كِتْبَوْا', 'يْكِتْبُونْ', 'رَاحَوْا', 'يْرُوحُونْ']]
const baghdadiVerbs = () => `<table><tr><th></th><th>نوشت</th><th>می‌نویسد</th><th>رفت</th><th>می‌رود</th></tr>${BAGHDADI.map(r => '<tr>' + r.map((x, i) => `<td class="${i ? 'ar' : ''}">${x}</td>`).join('') + '</tr>').join('')}</table><p>${ar('دَ')} + مضارع: همین الان در حال انجام. ${ar('رَاحْ')} + مضارع: آینده. نفی فعل با ${ar('مَا')}، نفی اسم و صفت با ${ar('مُو')}. مثنای فعل در گفتار نیست.</p><small>این جدول را من از دستور عمومی گویش نوشته‌ام و گویشور بومی هنوز آن را تأیید نکرده است.</small>`
