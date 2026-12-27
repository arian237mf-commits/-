/* LISAN · classic script. Mount once, before the data scripts. */
(() => {
  if (window.LisanMotion) return
  const body = 'M820 301C784 351 769 366 778 419C785 464 823 570 808 592C788 622 727 621 740 555C726 570 724 608 703 604Q690 602 695 569C673 625 625 630 639 575C612 623 489 669 500 584C501 570 507 551 507 523C506 449 481 356 512 300C478 346 461 356 467 402C472 448 491 523 483 612C473 699 561 682 617 618C615 660 656 667 679 614C678 642 704 655 722 605C722 649 760 666 790 635C821 604 839 553 833 516C826 446 784 375 820 301Z'
  const bowl = 'M436 476C418 510 411 519 419 538C430 563 444 590 436 614C388 663 265 703 228 633C209 593 224 556 268 502C200 565 174 640 212 685C263 746 390 704 441 620C484 550 439 527 436 476Z'
  const jewel = 'M309 487L340 455Q360 467 374 486L342 520Q328 502 309 487Z'
  let seq=0
  function logo(compact=false, animated=false) {
    const id='lisan-ink-'+(++seq)
    const trace=(shape,line,time,delay,width,key)=>animated?
      `<clipPath id="${id+key}"><path d="${shape}"/></clipPath><g clip-path="url(#${id+key})"><path class="ls-trace" style="--t:${time}ms;--d:${delay}ms" d="${line}" pathLength="1" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linejoin="round"/></g>`:`<path d="${shape}"/>`
    return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="${compact?'166 426 322 322':'170 274 688 468'}" fill="currentColor" style="display:block;width:100%;height:auto">
    ${compact?'':trace(body,'M834 278C713 419 892 520 788 626Q723 662 731 564Q697 683 687 589Q611 692 628 596C553 682 487 664 492 605C503 437 444 381 526 281',760,0,70,'a')}
    ${compact?'<path d="'+bowl+'"/>':trace(bowl,'M441 453C384 558 517 593 372 665C235 734 133 632 289 485',385,700,82,'b')}
    <path class="${animated?(compact?'ls-turn':'ls-drop'):''}" d="${jewel}" fill="var(--ls-gold,#DCA63F)"/></svg>`
  }
  const css=document.createElement('style')
  css.textContent=`
  .ls-motion{--ls-bg:#faf7e9;--ls-ink:#133530;--ls-gold:#dca63f;color:var(--ls-ink);display:grid;place-items:center;pointer-events:none}
  :root[data-theme=night] .ls-motion{--ls-bg:#051623;--ls-ink:#fcf4df;--ls-gold:#efbd5a}
  .ls-boot{position:fixed;inset:0;z-index:9999;background:var(--ls-bg);transition:opacity 140ms}
  .ls-boot>div{width:clamp(128px,38vw,228px)}
  .ls-compact>div{width:68px}
  .ls-inline{display:inline-grid;width:1.55em;vertical-align:middle}
  .ls-motion .ls-trace{stroke-dasharray:1 1;animation:ls-write var(--t) linear var(--d) both}
  .ls-motion .ls-drop,.ls-motion .ls-turn{transform-box:fill-box;transform-origin:center}
  .ls-motion .ls-drop{animation:ls-land 300ms 1040ms both,ls-breathe 1600ms 1600ms infinite}
  .ls-motion .ls-turn{animation:ls-roll 940ms cubic-bezier(.39,0,.24,1) infinite}
  @keyframes ls-write{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
  @keyframes ls-land{0%{opacity:0;transform:translateY(-56px) scale(.5)}70%{opacity:1;transform:translateY(4px) scale(1.05)}100%{opacity:1;transform:none}}
  @keyframes ls-breathe{50%{opacity:.55}}
  @keyframes ls-roll{0%,100%{transform:translateY(0)}50%{transform:translateY(-24px) rotate(90deg)}100%{transform:rotate(180deg)}}
  @media(prefers-reduced-motion:reduce){.ls-motion,.ls-motion *{transition:none!important;animation:none!important}}
  `
  document.head.append(css)
  let screen, timer
  function ready(){
    clearTimeout(timer)
    const el=screen
    if(!el)return
    screen=null
    el.style.opacity='0'
    el.setAttribute('aria-hidden','true')
    setTimeout(()=>el.remove(),160)
  }
  function boot(compact=performance.getEntriesByType?.('navigation')?.[0]?.type==='reload'){
    clearTimeout(timer)
    screen?.remove()
    const root = document.documentElement
    try {
      const saved = JSON.parse(localStorage.getItem('lisan.v2') || 'null')?.set
      root.dataset.theme = ['baghdad','heritage','night'].includes(saved?.theme) ? saved.theme :
        typeof saved?.dark === 'boolean' && saved?.theme !== 'auto' ? saved.dark ? 'night' : 'baghdad' :
        matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'baghdad'
    } catch { /* The app handles unavailable browser storage. */ }
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced) compact = false
    screen=document.createElement('div')
    screen.className='ls-motion ls-boot'+(compact?' ls-compact':'')
    screen.setAttribute('role','status')
    screen.setAttribute('aria-label',compact?'در حال تازه‌سازی':'در حال آماده‌سازی لسان')
    screen.innerHTML='<div>'+logo(compact,!reduced)+'</div>'
    document.body.append(screen)
    timer=setTimeout(ready,8000)
  }
  function fail() {
    ready()
    const app = document.getElementById('app')
    if (!app || app.querySelector('.startup-error')) return
    const message = 'بخشی از داده‌های لسان بارگذاری نشد. دوباره تلاش کن.'
    const panel = document.createElement('section')
    panel.className = 'card startup-error'
    panel.setAttribute('role','alert')
    const heading = document.createElement('h1')
    heading.textContent = 'لسان باز نشد'
    const retry = document.createElement('button')
    retry.className = 'primary'
    retry.textContent = 'تلاش دوباره'
    retry.onclick = () => location.reload()
    panel.append(heading)
    if (typeof illustratedState === 'function' && window.LISAN_ART) {
      panel.insertAdjacentHTML('beforeend', illustratedState('dataError', message))
    } else {
      const text = document.createElement('p')
      text.textContent = message
      panel.append(text)
    }
    panel.append(retry)
    app.replaceChildren(panel)
  }
  const active=new WeakMap()
  function busy(host){
    if(!host)return ()=>{}
    let state=active.get(host)
    if(!state){
      const node=document.createElement('span')
      node.className='ls-motion ls-inline'
      node.setAttribute('aria-hidden','true')
      node.innerHTML=logo(true,true)
      state={node,count:0,old:host.getAttribute('aria-busy')}
      active.set(host,state)
      host.setAttribute('aria-busy','true')
      host.append(node)
    }
    state.count++
    let ended=false
    return ()=>{
      if(ended)return
      ended=true
      if(--state.count)return
      state.node.remove()
      if(state.old===null)host.removeAttribute('aria-busy')
      else host.setAttribute('aria-busy',state.old)
      active.delete(host)
    }
  }
  window.LisanMotion={boot,ready,busy,logo,fail}
  addEventListener('error', event => {
    if (screen && (event.target instanceof HTMLScriptElement || event instanceof ErrorEvent)) {
      fail()
      addEventListener('DOMContentLoaded', fail, { once: true })
    }
  }, true)
  addEventListener('pageshow',e=>{if(e.persisted)ready()})
})()
