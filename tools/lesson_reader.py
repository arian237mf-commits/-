"""Portable, offline lesson reader. Usage: python3 tools/lesson_reader.py OUTPUT.html"""
import base64
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
def read(path):
    return (root/path).read_text(encoding="utf-8")

data = json.loads(read('data/course.js').removeprefix('window.COURSE='))
# Keep only the data the reader uses. Examples of speech are authored text, not audio.
rows = {'gram':[{k:g[k] for k in ('id','title','level','text','work')} for g in data['gram']],
        'syntax':data['syntax']}
order = [k+':'+i for t in data['route'] for k,i in t['units'] if k in rows]
assert len(set(order))==len(order)==168
fonts = ''
for family,filename in [('Vaz','vaz'),('Naskh','naskh')]:
    content=base64.b64encode((root/f'vendor/{filename}.woff2').read_bytes()).decode()
    fonts+=f'@font-face{{font-family:{family};src:url(data:font/woff2;base64,{content})}}'
css=fonts+read('style.css').split('/* Lesson pages share')[1].split('*/',1)[1]
css+="""
*{box-sizing:border-box}
:root{--ink:#1d3430;--card:#fffef9;--line:#d3dcd4;--main:#12644f;--on:#fff;--paper:#f0f3ed;--muted:#546f65;--ochre:#966023}
body{margin:0;background:var(--paper);color:var(--ink);font:16px/2 Vaz,Tahoma,sans-serif}
header{background:#123e34;color:#fff9e7;border-bottom:3px solid #c09856}
header>div,main{max-width:860px;margin:auto;padding:1rem clamp(.8rem,3vw,2rem)}
header>div,.row{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap}
header>div{justify-content:space-between}
header b{font-size:1.55rem;font-weight:600;letter-spacing:.02em}
button,input{font:inherit;font-size:.92rem;color:var(--main);background:var(--card);border:1px solid var(--line);border-radius:11px;cursor:pointer;padding:.38rem .8rem;max-width:100%}
button:focus-visible,summary:focus-visible,input:focus-visible{outline:3px solid #d99a37;outline-offset:3px}
button:hover,.on{background:var(--main);color:var(--on)}
header button{background:transparent;color:#fff9e7;border-color:#759887}
input{display:block;width:100%;cursor:text;padding:.66rem 1rem;margin-bottom:.6rem;font-size:1rem}
article,.catalog{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:clamp(.85rem,3vw,2rem);margin:.75rem 0 1.5rem}
h1,h2,h3,p{margin:.5rem 0}
h1{font-size:clamp(1.65rem,5vw,2.1rem);line-height:1.55}
h2{font-size:1.22rem;color:var(--main);margin-block-start:1.4rem}
h3{font-size:1.07rem}
small{color:var(--muted)}
.ar{font:1.33rem/2 Naskh,serif}
.t-label{color:var(--ochre)}
.t-group{border-top:1px solid var(--line);padding:.6rem 0}
.t-group small{display:inline-block;width:6rem}
summary{cursor:pointer;color:var(--main);font-weight:bold}
details{border-inline-start:2px solid var(--line);padding-inline-start:.85rem;margin:.75rem 0}
.t-terms summary{font-weight:normal}
.t-trap{margin:1rem 0}
.note{padding:.86rem;border-right:3px solid var(--main);margin:.8rem 0}
.note.bad{border-color:var(--ochre)}
.t-check .row,.t-gender .row{margin-top:.7rem}
mark{background:#f8e0a5;color:#2c2d1f;border-radius:.2rem;padding:0 .2rem}
footer{padding-block:1.1rem;color:var(--muted);font-size:.87rem}
@media (prefers-color-scheme:dark){
:root{--ink:#e0eae4;--card:#142f2b;--line:#37554c;--main:#90dcb9;--on:#15342e;--paper:#0e211e;--muted:#afc5bd;--ochre:#d7b574}
}
"""
base=read('src/core.js')
code=base[base.index('const $ ='):base.index('const DAY')]+base[base.index('const HARAKAT'):base.index('const norm')]+'''
const norm=s=>strip(s).replace(/[ٱأإآ]/g,'ا').replace(/[یى]/g,'ي').replace(/ک/g,'ك').replace(/[^\\p{L}\\p{N}]+/gu,'')
const actions={}
'''
code+='\n'.join(line for line in base.splitlines() if line.startswith(('const ar =','const btn =')))+'\n'
code+='const C='+json.dumps(rows,ensure_ascii=False)+'\nconst order='+json.dumps(order)+'\n'
code+='const topicData=(kind,id)=>C[kind].find(t=>t.id===id)\n'
code+=read('data/teaching.js')+'\n'+read('data/gender.js')+'\n'
teacher=read('src/teaching.js')
code+=teacher[:teacher.index('function introduce(')]
code+=teacher[teacher.index('const readLesson='):teacher.index('function teacherView(')]
code+="""
const readerRoot=document.querySelector('main')
const menu=()=>btn('فهرست و جست‌وجو','visit',['index'])
const gotoLesson=(k,name)=>btn(esc(name),'visit',[k])
actions.go=(section,arg)=>actions.visit(arg?.replace('read.','').replace('.',':')||'gram:3')
actions.visit=key=>{
 if(location.hash==='#'+key)render();else location.hash=key
}
function showLesson(key){
 const {kind,id}=teacherPages.get(key),g=topicData(kind,id),i=order.indexOf(key)
 const next=(k,title)=>k?gotoLesson(k,title+' · '+topicData(...k.split(':')).title):''
 const examples=kind==='gram'?
   '<h2>از فارسی به فصیح و گفتار عراقی</h2>'+teacherExample(g.work.model,g.work.meaning)+
   '<p>'+esc(g.work.cue)+'</p>'+teacherExample(g.work.standard,g.work.analysis)+
   '<small>گفتار عراقی · مثال تألیفی</small>'+teacherExample(g.work.iraqi,g.work.note)+
   '<h2>نوبت تو</h2><p>'+esc(g.work.task)+'</p>'+
   '<h2>ادامهٔ همین موضوع</h2><div class="row">'+C.syntax.filter(x=>x.parent===id).map(x=>gotoLesson('syntax:'+x.id,x.title)).join('')+'</div>':
   '<h2>دو بافت را مقایسه کن</h2>'+g.models.map(({parts:[l,t,r],fa:m})=>
     '<div class="t-example"><div lang="ar" dir="rtl" class="ar">'+esc(l)+'<mark>'+esc(t)+'</mark>'+esc(r)+'</div>'+esc(m)+'</div>').join('')+
   '<h2>با راهنما حل کن</h2><p>'+esc(g.ask)+'</p><details><summary>پاسخ و دلیل</summary>'+
   ar(g.answer)+'<p>'+esc(g.why)+'</p></details><p><b>نوبت تو</b> · '+esc(g.task)+'</p>'
 return '<small>درس '+fa(i+1)+' از '+fa(order.length)+' · '+g.level+' · '+(kind==='gram'?'آموزش اصلی':'ریزدرس')+'</small>'+
   '<article><h1>'+esc(g.title)+'</h1>'+(kind==='syntax'?next('gram:'+g.parent,'پیش‌نیاز'):'')+lessonText(key)+
   '<h2>مرور نکته</h2><p>'+esc(g.text||g.note)+'</p>'+examples+'</article><div class="row">'+next(order[i-1],'قبلی')+menu()+next(order[i+1],'بعدی')+'</div>'
}
function render(){
 const key=location.hash.slice(1)||'gram:3'
 const catalog=!teacherPages.has(key)
 readerRoot.innerHTML=(catalog?'<div class="catalog">'+teacherIndex()+'</div>':showLesson(key))+
   '<footer>لِسان · نسخهٔ مطالعهٔ آفلاین · تمرین‌های این فایل نمره ندارند. برای ثبت پیشرفت و شنیدن صدا از برنامهٔ کامل استفاده کن.</footer>'
 scrollTo(0,0)
 if(catalog)$('#teacher-search').focus({preventScroll:true})
}
window.addEventListener('hashchange',render)
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]')
 if(b && Object.hasOwn(actions,b.dataset.do))actions[b.dataset.do](...JSON.parse(b.dataset.a||'[]'),b)
})
$('header .row').innerHTML=menu()+gotoLesson('gram:1','شروع از صفر')+gotoLesson('gram:3','انواع مؤنث')
render()
"""
code=code.replace("btn('بازگشت به دستور','go',['gram'],'quiet')","btn('بازگشت به درس نمونه','visit',['gram:3'],'quiet')")
target=Path(sys.argv[1])
target.parent.mkdir(exist_ok=True,parents=True)
target.write_text('''<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>لِسان | ۱۶۸ درسنامهٔ دستور عربی</title>
<style>'''+css+'''</style>
<header><div><b>لِسان　·　درسنامهٔ عربی</b><div class="row"></div></div></header>
<main></main><script>'''+code.replace('</script','<\\/script')+'</script><!--\n'+read('LICENSES.txt').replace('--','- -')+'\n--></html>',encoding='utf-8')
print(target, target.stat().st_size)
