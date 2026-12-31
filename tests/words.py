"""Exercise word lookup, contrastive forms, offline sources, assessment and recall."""
from pathlib import Path
import shutil
import sys

from playwright.sync_api import sync_playwright

portable = (Path(__file__).resolve().parents[1] / 'Lisan.html').as_uri()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for url in [*sys.argv[1:], portable]:
        errors = []
        page = browser.new_page(viewport={'width': 360, 'height': 780},
                                offline=url == portable, service_workers='block')
        page.on('pageerror', lambda exc: errors.append(str(exc)))
        page.goto(url + '#lexicon', timeout=90000)
        page.wait_for_selector('#nav button')
        page.set_default_timeout(7000)
        page.evaluate("""()=>{
          state=fresh();state.set.gates=false;state.set.effects=false;go('lexicon')
        }""")
        page.fill('#wordQ', 'کتابخانه')
        page.click('#studySearch button')
        assert 'مَكْتَبَة' in page.inner_text('#studyMatches')
        page.locator('.word-entry summary').first.click()
        page.locator('.word-entry [data-do=cardFrom]').first.click()
        assert 'کتابخانه' in page.input_value('#sheet [name=text]')
        page.click('#sheet .close')
        page.evaluate("go('lexicon','@family/علم')")
        for answer, ok in [('معلم', False), ('مُعَلَّم', False), ('مُعَلِّم', True)]:
            page.fill('[data-do=wordTry] input', answer)
            page.click('[data-do=wordTry] .primary')
            assert bool(page.locator('#wordFeedback .good').count()) == ok
        page.evaluate("""()=>{
          for(const w of ['وَبِكِتَابِهِمْ','باچر','پس‌فردا','وين','عالم'])
            if(!wordSearch(w).length)throw Error(w)
          if(!plausibleRoots('وَبِكِتَابِهِمْ').includes('كتب'))throw Error('segmentation')
          if(wordSearch('عَالَم')[0].row.word!=='عَالَم')throw Error('diacritic rank')
          for(const mode of ['root','literal']){
            const list=lexMatches('كتب','',mode).exact
            if(!list.length||list.some(x=>x[mode==='root'?'rootKey':'headKey']!=='كتب'))throw Error(mode)
          }
          go('lexicon','كتب')
        }""")
        page.locator('.lex-entry summary').first.click()
        page.wait_for_selector('.definition mark.current', state='attached')
        page.evaluate("""async()=>{
          const text='مَكْتَبٌ وَكِتابٌ',[[a,b]]=lexPositions(text,'كتاب')
          if(text.slice(a,b)!=='كِتابٌ')throw Error('offset')
          const entries=$$('.lex-entry')
          for(const x of entries.slice(0,2))actions.lexPick(+x.dataset.entry)
          if($$('.lex-comparison article').length!==2)throw Error('compare')
          actions.closeSheet()
          await lexFullSearch($('#lexResults'),'الكتاب','mukhtar')
          const hits=$$('.lex-entry')
          if(!hits.length||hits.some(el=>lexIndex()[el.dataset.entry].book[0]!=='mukhtar'))throw Error('full text')
        }""")
        result = page.evaluate("""()=>{
          const assert=(v,msg)=>{if(!v)throw Error(msg)}
          let total=0,marked=0
          for(const x of C.lex){
            const seen=new Set()
            for(let i=0;i<x.fam.length;i++){
              for(const {q} of UNIT.root.steps(x.root,i).slice(1))seen.add(q.c)
              const q=sourceTask('root',x.root,i)
              assert(correct(q,q.a),q.c)
              if(q.rootMarks){
                marked++
                assert(!correct(q,strip(q.a))&&quizCorrect(q,strip(q.a),{}),q.a)
              }
            }
            assert(seen.size===x.fam.length,x.root)
            total+=seen.size
          }
          for(const k of usages.keys()){
            const guided=guidedWord(k),exam=wordQuestion('lex:G:'+k)
            assert(correct(guided,guided.a)&&!correct(exam,guided.a),k)
          }
          const ids=Object.values(wordPool).flat()
          assert(ids.length===120&&marked>0,'coverage')
          for(const c of ids){
            const q=restoreQuestion({c}).q
            assert(q.c===c&&[q.a,...q.also].every(v=>correct(q,v))&&!correct(q,'جواب اشتباه'),c)
          }
          state.wordTests=[]
          const drawn=new Set()
          for(let i=0;i<6;i++){
            const items=wordDraw().map(q=>[q.c,true])
            assert(validWordSet(items)&&wordTotals(items).ok,'form')
            for(const [c] of items){assert(!drawn.has(c),c);drawn.add(c)}
            state.wordTests.push({id:uid(),items,t:Date.now()})
          }
          state.wordTests=[]
          const backup=()=>validateBackup(JSON.parse(JSON.stringify(state)))
          openRun('words','now');actions.step(1)
          let misses=0
          function answer(){
            const q=current()
            run.heard=true
            actions.answer(q.k==='G'&&misses++<2?'پاسخ اشتباه':q.a)
          }
          for(let i=0;i<3;i++)answer()
          const next=current().c
          actions.leave();state=backup();openRun('words','now')
          assert(run.exam.length===3&&current().c===next,'resume')
          while(current())answer()
          const scores=wordTotals(state.wordTests[0].items)
          assert(scores.right===10&&!scores.ok&&!wordDue().length,'skill floor')
          state=merge(backup(),backup())
          assert(state.wordTests.length===1&&!state.quizzes.words,'history')
          state.wordTests[0].t-=DAY+100
          assert(wordDue().length===2,'due')
          openRun('wordRecall','due');actions.step(1)
          actions.answer('اشتباه');actions.answer(current().a)
          assert(state.log.at(-1).s==='fixed'&&wordDue().length===1,'correction')
          actions.step(1);actions.answer(current().a)
          assert(!wordDue().length&&wordDue(Date.now()+DAY+10).length===1,'recall')
          backup()
          return {total,marked,questions:ids.length,drawn:drawn.size,usages:studyWords().length}
        }""")
        assert not errors, errors
        print(url, result)
        page.close()
    browser.close()
