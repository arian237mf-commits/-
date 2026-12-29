"""Integration checks for hosted and standalone builds. Serve the repository on localhost."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for path in ['', 'Lisan.html']:
        page = browser.new_page(viewport={'width':360,'height':800}, service_workers='block')
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
        page.goto(base+path+'#clock')
        page.wait_for_selector('.clock-form input')
        page.fill('.clock-form input','4:45')
        page.press('.clock-form input','Enter')
        page.wait_for_selector('#clock-feedback.bad')
        for answer in ['السّاعة الخامسة إلّا ربعًا','الرابعة وخمس وأربعون دقيقة']:
            page.fill('.clock-form input',answer)
            page.press('.clock-form input','Enter')
            page.wait_for_selector('#clock-feedback.good')
        page.click('[data-do=nextClock]')
        page.locator('[data-do=clockMode]').last.click()
        assert page.locator('[data-do=clockPick]').count()==4
        page.locator('[data-do=clockPick]').first.click()
        page.wait_for_selector('#clock-feedback .ar')
        print(path or 'hosted', page.evaluate("""() => {
          state=fresh()
          state.set.gates=false
          const check=(ok,msg)=>{if(!ok) throw Error(msg)}
          check(new Set(clockTimes.map(x=>x.join(':'))).size===144,'clock cycle')
          const phrases=new Map()
          for (const [h,m] of clockTimes) for (const s of clockPhrases(h,m)) {
            const k=clockKey(s)
            check(k && !s.includes('undefined') && !phrases.has(k), s)
            phrases.set(k,[h,m])
          }
          check(clockPhrases(12,45)[0]==='الساعة الواحدة إلا ربعًا','rollover')
          const fit=()=>check(document.documentElement.scrollWidth<=innerWidth+1,view+'/'+viewArg)
          const ids=[...C.gram.map(g=>'g'+g.id),...chapterNames.map((_,i)=>'ch'+i),...stageTitles.map((_,i)=>'L'+i)]
          for (const arg of ids) {
            go('gram',arg);fit()
            if(arg[0]!=='L') check($$('.handout .subtopic').length===reviewGroups(arg).flat().filter(u=>u[0]==='syntax').length,arg)
            for(const i of reviewGroups(arg).keys()) {
              for(const round of [0,1,2,3,4]) {
                const steps=UNIT.focus.steps('r.'+arg+'.'+i,round)
                check(steps.length>=1&&steps.length<=6&&steps.every(s=>askCard(s.q.c+'#'+s.q.k)?.a),arg)
              }
            }
          }
          for(const g of C.gram) {
            const steps=UNIT.gram.steps(g.id,0), counts={}
            for(const s of steps.filter(s=>s.q)) counts[s.part]=(counts[s.part]||0)+1
            check(steps.at(-1).part>=2 && Math.max(...Object.values(counts))<=3,g.title)
          }
          check(findVerb('عَلَّمَ')[1]===2 && findVerb('عَلِمَ')[1]===1,'marked search')
          const first=askVerb('قول:1:past:1S:write')
          check(correct(first,'قلت') && correct(first,'قُلْتُ') && !correct(first,'قُلْتَ'),'typed vowels')
          let drills=0
          for(const [verb] of SAND.verb.entries()) for(const [who] of SAND.who.entries()) {
            for(const [time] of SAND.time.entries()) for(const [obj] of sandObjects(verb).entries()) {
              const sentence=buildSentence({verb,who,time,obj})
              check(!/undefined|null/.test(sentence.text),sentence.text)
            }
          }
          check(buildSentence({verb:6,who:0,time:3,obj:0}).text==='لَمْ أَبِعِ الْكِتَابَ','hollow liaison')
          check(buildSentence({verb:9,who:1,time:3,obj:0}).text==='لَمْ تَرْمِ الْكُرَةَ','defective')
          go('lab','sand');fit()

          for(let f=1;f<=10;f++) for(const r of f===1?bankRoots:Object.keys(babInfo[f].meanings)) {
            for(const t of Object.keys(drillTenses)) {
              const key=['v',r,f,t].join('.'), all=new Set()
              for(let i=0;i<3;i++) {
                const qs=UNIT.focus.steps(key,i).filter(s=>s.q).map(s=>s.q)
                check(qs.length===5 && (t in TENSE ? qs.some(q=>!q.opts) : qs.every(q=>q.writing&&!q.opts)),key)
                for(const q of qs) {
                  check(q.a && askCard(q.c+'#'+q.k)?.a===q.a && !q.ask.includes('undefined'),q.c)
                  check(!q.opts || (q.opts.length && !q.opts.includes(q.a)),q.c)
                  all.add(q.c.split(':')[4])
                }
              }
              check(all.size===(t==='imperative'?5:13),key)
              drills++
            }
          }
          check(findVerb('قُلْ')[0]==='قول' && findVerb('یرمي')[0]==='رمي' && findVerb('اِحْمَرَّ')[1]===9,'verb lookup')
          for(const [r,f] of [['حمر',9],['وقي',1],['كتب',1],['علم',2],['خرج',10]]) {
            actions.openVerb(r,f);fit()
            check($('#app .tablewrap') && $('#app [data-do=open][data-a*=focus]'),r)
          }
          go('gram')
          openRun('gram','10')
          while(!run.steps[run.i+1].partTitle) {
            if(current()) actions.answer(current().a)
            actions.step(1)
          }
          actions.answer(current().a)
          return [drills,phrases.size]
        }"""))
        page.click('button[data-do=restGram]')
        assert page.evaluate("""() => {
          const key='gram:10', i=state.pos[key]
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          openRun('gram','10')
          return i>0 && run.i===i && run.steps[i].part===2 && !state.done[key]
        }""")
        page.evaluate("actions.openVerb('حمر',9)")
        page.locator('[data-do=open][data-a*=focus]').first.click()
        page.click('.step .primary')
        page.locator('.opt').first.click()
        page.evaluate("""() => {
          validateBackup(JSON.parse(localStorage.getItem(KEY)))
          for(let guard=0;run&&guard<12;guard++) {
            if(current() && run.state!=='closed')actions.answer(current().a)
            actions.step(1)
          }
          if(!state.done['focus:v.حمر.9.past']) throw Error('drill completion')
          go('gram','ch1')
        }""")
        assert len(page.pdf(format="A4"))>10000
        assert not errors,errors[:5]
        page.close()
