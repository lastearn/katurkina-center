(() => {
  const one = (q, root=document) => root.querySelector(q);
  const all = (q, root=document) => Array.from(root.querySelectorAll(q));
  const el = (name,cls,parent,txt) => {
    const n=document.createElement(name);
    n.className=cls;
    if(txt) n.textContent=txt;
    parent.append(n);
    return n;
  };
  function lights(parent) {
    const box=el('div','kc-lights',parent);
    box.setAttribute('aria-hidden','true');
    const draw=()=>{
      const count=Math.max(2,Math.round(box.clientWidth/280));
      box.replaceChildren();
      for(let j=0;j<count;j++){
        const wire=el('div','kc-wire',box);
        wire.innerHTML='<svg viewBox="0 0 300 36" preserveAspectRatio="none"><path d="M0 1 Q150 45 300 1" stroke="#688896" stroke-width="1.3" fill="none"/></svg>';
        for(let i=0;i<8;i++){
          const x=(i+.5)/8;
          const bulb=el('i','',wire);
          bulb.style.cssText='left:'+x*100+'%;top:'+(1+88*x*(1-x))+'px;--delay:-'+(j*8+i)*.73+'s;--tilt:'+(x-.5)*36+'deg';
        }
      }
    };
    draw();
    let w=box.clientWidth;
    window.addEventListener('resize',()=>{if(w!==box.clientWidth){w=box.clientWidth;draw()}});
    box.onpointerdown=e=>{
      const wire=e.target.closest('.kc-wire');
      if(wire && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        wire.animate([{transform:'translateY(0)'},{transform:'translateY(6px)'},{transform:'translateY(-2px)'},{transform:'translateY(0)'}],{duration:760});
    };
  }
  function header(old){
    const head=el('div','kc-head',old.parentNode);
    const top=el('div','kc-top',head);
    const brand=one('.tmenu-mobile__burgerlogo a',old).cloneNode(true);
    brand.className='kc-brand';
    const logo=one('img',brand);
    logo.removeAttribute('style');logo.className='';logo.alt='Katurkina Center';
    top.append(brand);
    const contact=one('.t967__additional-descr div',old);
    const address=el('div','kc-address',top,contact.firstChild.textContent.trim());
    const phone=one('a[href^="tel"]',old).cloneNode(true);
    phone.className='kc-phone';top.append(phone);
    const messages=one('.kr-msg',old);
    if(messages){const group=el('div','kc-social',top);group.append(...messages.children)}
    const callback=one('.t967__button',old);
    const call=el('button','kc-action',top,one('.t-btnflex__text',callback).textContent.trim());
    call.onclick=()=>callback.click();
    const burger=el('button','kc-burger',top);
    burger.setAttribute('aria-label','Меню');
    const nav=el('nav','kc-nav',head);
    nav.id='kc-nav';burger.setAttribute('aria-controls',nav.id);
    nav.setAttribute('aria-label','Навигация');
    const closeSub=()=>all('button',nav).forEach(b=>b.setAttribute('aria-expanded','false'));
    function close(){
      closeSub();burger.setAttribute('aria-expanded','false');nav.classList.remove('kc-open');
    }
    burger.onclick=()=>{
      closeSub();burger.setAttribute('aria-expanded',String(nav.classList.toggle('kc-open')));
    };
    all('.t967__desktoplist .t967__list-item',old).forEach((li,i)=>{
      const row=el('div','kc-row',nav);
      const a=one('a',li),links=all('.t-menusub__link-item',li);
      if(!links.length){el('a','',row,a.textContent.trim()).href=a.getAttribute('href');return}
      const b=el('button','',row,a.textContent.trim());
      const list=el('div','kc-drop',row);
      list.id='kc-drop-'+i;b.setAttribute('aria-controls',list.id);
      links.forEach(l=>el('a','',list,l.textContent.trim()).href=l.getAttribute('href'));
      b.onclick=()=>{
        const open=b.getAttribute('aria-expanded')!=='true';
        closeSub();b.setAttribute('aria-expanded',String(open));
      };
    });
    const details=el('div','kc-details',nav);
    details.append(address.cloneNode(true),phone.cloneNode(true),call.cloneNode(true));
    details.lastChild.onclick=()=>{close();callback.click()};
    close();
    document.addEventListener('click',e=>{if(!head.contains(e.target)||e.target.closest('a'))close()});
    document.addEventListener('focusin',e=>{if(!head.contains(e.target))close()});
    head.addEventListener('keydown',e=>{
      if(e.key==='Escape'){
        const active=one('button[aria-expanded=true]',nav);
        if(active){closeSub();active.focus()}else{close();burger.focus()}
      }
    });
    matchMedia('(max-width: 980px)').addEventListener('change',close);
    lights(head);
    old.classList.add('kc-legacy');
    document.body.prepend(head);
    document.body.classList.add('kc-ready');
  }
  function hero(original){
    const ids=['2453617591','830346312','571739612','532974828','657004797','478191251'];
    const slides=ids.map(id=>{
      const r=one('#rec'+id);
      return {photo:one('[data-original]',r).dataset.original,copy:one('h2',r).innerHTML};
    });
    const section=document.createElement('section');
    section.className='kc-hero';section.setAttribute('aria-label','Направления центра');
    const photo=el('img','kc-photo',section);photo.alt='';photo.fetchPriority='high';
    const wrap=el('div','kc-wrap',section);
    const label=el('div','kc-label',wrap);
    label.innerHTML='<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">'+[0,60,120].map(a=>'<path transform="rotate('+a+' 16 16)" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" d="M16 1V31M11 5L16 10L21 5M11 27L16 22L21 27"/>').join('')+'</svg>Katurkina Center';
    const title=el('h2','kc-title',wrap);
    title.setAttribute('aria-live','polite');
    const actions=el('div','kc-actions',wrap);
    el('a','kc-action',actions,'Цены на услуги').href=one('a[href="prices"]').getAttribute('href');
    el('a','kc-secondary',actions,'Наши специалисты').href='#specialists';
    const control=el('div','kc-control',wrap);
    let current=0;
    function arrow(d){
      const b=el('button','kc-arrow',control);
      b.setAttribute('aria-label',d<0?'Предыдущий слайд':'Следующий слайд');
      b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="transform:rotate('+(d<0?180:0)+'deg)"><path d="M3 12H21M14 5L21 12L14 19"/></svg>';
      b.onclick=()=>show(current+d);
    }
    arrow(-1);arrow(1);
    const dots=slides.map((_,i)=>{
      const b=el('button','kc-dot',control);
      b.setAttribute('aria-label','Перейти к слайду '+(i+1));b.onclick=()=>show(i);return b;
    });
    function show(i){
      current=(i+slides.length)%slides.length;
      const item=slides[current];
      title.innerHTML=item.copy;section.dataset.slide=current;photo.src=item.photo;
      dots.forEach((b,k)=>b.setAttribute('aria-current',String(k===current)));
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        title.animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:350});
    }
    let start;
    section.ontouchstart=e=>start=e.touches[0];
    section.ontouchend=e=>{
      const end=e.changedTouches[0], dx=start.clientX-end.clientX;
      if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(start.clientY-end.clientY))show(current+Math.sign(dx));
    };
    show(0);
    original.before(section);
    document.body.classList.add('kc-home');
  }
  function compactPrices(){
    const page=one('#allrecords[data-tilda-page-id="57369143"]');
    if(!page)return;
    const left=n=>Number(n.dataset.fieldLeftValue);
    const top=n=>Number(n.dataset.fieldTopValue);
    for(const id of ['818428771','820666648','821080609','852978452','821572160','910821160','1271718661','2016341441','821608592']){
      const record=one('#rec'+id,page);
      if(!record)continue;
      const shapes=all('[data-elem-type="shape"]',record).sort((a,b)=>left(a)-left(b));
      const texts=all('[data-elem-type="text"]',record).filter(n=>n.textContent.trim()).sort((a,b)=>top(a)-top(b));
      // Preserve the original left-to-right columns and vertical reading order.
      const columns=shapes.map((shape,i)=>texts.filter(t=>left(t)>=left(shape)&&(!shapes[i+1]||left(t)<left(shapes[i+1]))));
      if(!columns.length || columns.some(c=>c.length<2)||columns.flat().length!==texts.length)continue;
      const grid=document.createElement('div');
      grid.className='kc-rates';
      columns.forEach(items=>{
        const card=el('article','kc-rate',grid);
        items.forEach((item,i)=>{
          const line=el(i?'div':'h3',i&&item.textContent.includes('₽')?'kc-cost':'',card);
          line.innerHTML=one('.tn-atom',item).innerHTML;
        });
      });
      record.append(grid);
      record.classList.add('kc-compact');
    }
  }
  // Use the existing copy, images and link targets. Only replace known layouts.
  function flowPanels(){
    const groups={
      intro:[609733220,661802931,655415226],
      offer:[707452068,655415233],
      spec:[615613075],
      story:[615598884,665063651,615754095,693725173,615779314,693251481,618628843,696358085],
      audience:[527880530,527890675,527891990,527892656],
      person:[808666885,528340190,523366330,704450081,910639918,528340226,544011730,809656484,808582184,809636848,553631451],
      promo:[695379754]
    };
    const byTop=(a,b)=>a.dataset.fieldTopValue-b.dataset.fieldTopValue;
    const atom=n=>one('.tn-atom',n);
    for(const [kind,ids] of Object.entries(groups))for(const id of ids){
      const r=one('#rec'+id);
      if(!r || r.classList.contains('kc-flow'))continue;
      const nodes=all('.tn-elem',r);
      const get=type=>nodes.filter(n=>n.dataset.elemType===type).sort(byTop);
      const words=get('text').filter(t=>atom(t)?.textContent.trim());
      const media=one('[data-original]',r);
      if(!words.length || (!media && id!==696358085))continue;
      const box=document.createElement('div');
      box.className='kc-panel kc-'+kind;
      const body=el('div','kc-copy',box);
      const addText=(t,root=body,cls='')=>{
        const src=atom(t);
        const dest=el(/^H[1-6]$/.test(src.tagName)?src.tagName:'div','kc-line '+cls,root);
        dest.innerHTML=src.innerHTML;
        all('[style]',dest).forEach(n=>{
          for(const k of ['background','background-color','color','font-size','line-height','font-family','letter-spacing'])n.style.removeProperty(k);
        });
        while(dest.lastElementChild?.matches('br') && !dest.lastElementChild.nextSibling?.textContent.trim())dest.lastElementChild.remove();
      };
      if(media){
        const picture=el('div','kc-picture',box);
        const img=el('img','',picture);
        img.alt=media.getAttribute('aria-label')||media.alt||'';
        img.loading=['intro','person'].includes(kind)?'eager':'lazy';
        img.src=media.dataset.original;
        if(/\.png$/i.test(img.src)||kind==='spec'||kind==='offer')picture.classList.add('kc-cutout');
      }else box.classList.add('kc-no-image');
      if(kind==='spec'){
        const columns=[words.filter(t=>+t.dataset.fieldLeftValue<600),words.filter(t=>+t.dataset.fieldLeftValue>=600)];
        const manual=columns[0].pop();
        if(columns.some(c=>c.length!==8)||!one('a',manual))continue;
        columns.forEach(col=>col.forEach((t,i)=>{
          if(i%2)return;
          const pair=el('div','kc-pair',body);
          addText(t,pair);addText(col[i+1],pair);
        }));
        addText(manual,box,'kc-manual');
      }else{
        words.forEach((t,i)=>{
          let cls='';
          if(!i && (['intro','audience','promo','offer'].includes(kind)||atom(t).matches('h1,h2')||[665063651,618628843,693251481].includes(id)))cls='kc-lead';
          if(kind==='person')cls='kc-quote';
          if(kind==='offer' && atom(t).textContent.includes('₽') && !atom(t).textContent.includes('залог'))cls='kc-amount';
          addText(t,body,cls);
        });
      }
      const buttons=get('button');
      if(buttons.length){
        const row=el('div','kc-links',body);
        buttons.forEach(n=>{
          const link=atom(n);
          const btn=el('a','kc-link',row,link.textContent.trim());
          btn.setAttribute('href',link.getAttribute('href'));
          if(link.target)btn.target=link.target;
          if(link.getAttribute('href')?.startsWith('#popup:')){
            btn.onclick=e=>{e.preventDefault();e.stopPropagation();link.click()};
          }
        });
        if(kind==='story'&&buttons.length>1)body.prepend(row);
      }
      if(kind==='story' && media)body.prepend(one('.kc-picture',box));
      r.append(box);r.classList.add('kc-flow');
    }
    const audience=all('.kc-audience');
    if(audience.length===4){
      const grid=document.createElement('div');
      grid.className='kc-audiences';
      audience[0].parentNode.before(grid);
      grid.append(...audience);
    }
  }
  function init(){
    compactPrices();
    if(one('.kc-head') && (!one('#rec478050473') || one('.kc-hero')))return;
    if(one('.kc-head'))one('.kc-head').remove();
    const old=one('[data-record-type="967"]');
    if(old && one('.t967__desktoplist',old) && one('.t967__button .t-btnflex__text',old) && one('.t967__additional-descr div',old) && one('a[href^="tel"]',old))header(old);
    const gift=one('#rec556001028 a');
    if(gift)gift.setAttribute('aria-label','Подарочный сертификат');
    const original=one('#rec478050473');
    if(original && one('#rec2453617591'))hero(original);
    const footer=one('#t-footer');
    if(footer)lights(footer);
    flowPanels();
    const observer=new IntersectionObserver(entries=>entries.forEach(({target:t,isIntersecting})=>{
      if(!isIntersecting)return;
      observer.unobserve(t);
      const url=t.dataset.original;
      if(!url.startsWith('assets/')||url.includes('thumb/'))return;
      if(t.tagName==='IMG')t.src=url;
      else t.style.backgroundImage='url("'+url+'")';
    }),{rootMargin:'350px'});
    all('.t-img[data-original],.t-bgimg[data-original]').forEach(t=>observer.observe(t));
  }
  if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();