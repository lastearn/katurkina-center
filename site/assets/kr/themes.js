(() => {
  const root=document.documentElement;
  const sun='<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
  const moon='<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>';
  function icon(mode){
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(mode==='light'?sun:moon)+'</svg>';
  }
  function button(parent,cls,title,content,action){
    const b=document.createElement('button');
    b.type='button'; b.className=cls; b.title=title; b.setAttribute('aria-label',title);
    b.innerHTML=content;b.onclick=action;parent.append(b);return b;
  }
  function preferences(){
    const css=document.querySelector('link[href*="css/winter.css"]');
    if(css&&!getComputedStyle(root).getPropertyValue('--kc-palette'))css.href='assets/css/winter.css?v=8';
    const bar=document.querySelector('#kr-cookie');
    const prefs=document.createElement('div');prefs.id='kc-prefs';
    const group=document.createElement('div');group.className='kc-options';
    group.setAttribute('role','group');group.setAttribute('aria-label','Тема сайта');
    prefs.append(group);
    let chosen=false;
    try{chosen=!!localStorage.getItem('kc-theme')}catch{}
    if(bar){
      prefs.append(bar);
      bar.querySelector('button').addEventListener('click',()=>{if(chosen||!group.isConnected)prefs.remove()});
    }
    if(bar||!chosen)document.body.append(prefs);
    const top=document.querySelector('.kc-top');
    let next;
    const toggle=button(top||document.body,'kc-mode','','',()=>select(next));
    if(top)top.insertBefore(toggle,top.querySelector('.kc-burger'));
    else toggle.style.cssText='position:fixed;right:14px;top:14px;z-index:9999;border-radius:50%;width:40px;height:40px;background:var(--panel);color:var(--sky);border:none';
    const options={};
    for(const [key,label] of [['dark','Тёмная'],['light','Светлая']]){
      options[key]=button(group,'kc-option',label+' тема',icon(key)+label,()=>select(key));
    }
    button(group,'kc-option kc-close','Закрыть выбор темы','×',()=>{
      select(root.dataset.theme||'dark');group.remove();
    });
    function render(mode){
      root.dataset.theme=mode;
      next=mode==='light'?'dark':'light';
      toggle.innerHTML=icon(next);
      toggle.title=next==='light'?'Включить светлую тему':'Включить тёмную тему';
      toggle.setAttribute('aria-label',toggle.title);
      for(const key in options)options[key].setAttribute('aria-pressed',String(key===mode));
    }
    function select(mode){
      chosen=true;render(mode);
      try{localStorage.setItem('kc-theme',mode)}catch{}
      if(!bar?.isConnected)prefs.remove();
    }
    render(root.dataset.theme||'dark');
    window.addEventListener('storage',e=>{if(e.key==='kc-theme')render(e.newValue==='light'?'light':'dark')});
  }
  // Limit the mask to the connected neutral studio backdrop in these catalog photos.
  function studio(node){
    const photo=new Image();
    photo.onload=()=>{
      const c=document.createElement('canvas'),w=c.width=Math.min(1000,photo.width),h=c.height=Math.round(w*photo.height/photo.width);
      const ctx=c.getContext('2d');ctx.drawImage(photo,0,0,w,h);
      const frame=ctx.getImageData(0,0,w,h),d=frame.data;
      const queue=new Int32Array(w*h),visited=new Uint8Array(w*h);
      let end=0;
      function visit(i){
        if(visited[i])return;
        visited[i]=1;
        const j=i*4,r=d[j],g=d[j+1],b=d[j+2],lo=Math.min(r,g,b);
        const delta=Math.max(r,g,b)-lo;
        if(lo<210||delta>18||d[j+3]!==255)return;
        d[j+3]=Math.min(255,Math.max(0,(225-lo)*17,(delta-9)*28));
        if(d[j+3]<165)queue[end++]=i;
      }
      for(let x=0;x<w;x++){visit(x);visit(w*(h-1)+x)}
      for(let y=0;y<h;y++){visit(y*w);visit(y*w+w-1)}
      for(let k=0;k<end;k++){
        const i=queue[k];
        if(i%w)visit(i-1);if(i%w<w-1)visit(i+1);
        if(i>=w)visit(i-w);if(i<w*(h-1))visit(i+w);
      }
      if(end<w*h*.18||end>w*h*.95)return;
      for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=0;
      ctx.putImageData(frame,0,0);
      node.style.setProperty('--silhouette','url("'+c.toDataURL()+'")');
      node.parentElement.classList.add('kc-studio');
    };
    photo.src=node.dataset.original;
  }
  window.addEventListener('DOMContentLoaded',()=>{
    preferences();
    document.querySelectorAll('.kc-picture img[src$="/_HV_.jpg"]').forEach(img=>img.parentElement.classList.add('kc-cutout'));
    document.querySelectorAll('.t778__bgimg[data-original]').forEach(n=>{
      if(/\/hypervibe_(boy_sit_ca|woman_card|boy)\.jpg$/.test(n.dataset.original))studio(n);
    });
  },{once:true});
})();