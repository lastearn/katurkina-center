(() => {
  // Compute an alpha mask only. The original, full-resolution JPEG supplies all visible pixels.
  function frame(img,box){
    const c=document.createElement('canvas'), w=c.width=960,h=c.height=Math.round(w*img.height/img.width);
    const ctx=c.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0,w,h);
    const mask=ctx.getImageData(0,0,w,h), d=mask.data;

    const start=Math.round(h*.13),end=Math.floor(h*.762);
    const left=Math.round(w*.105),right=w-left;
    const ref=4*(Math.floor(h*.38)*w+Math.floor(w*.16));
    const r=d[ref],g=d[ref+1],b=d[ref+2];
    if(r>215||g<110||Math.abs(g-b)>32) return;
    const diff=i=>Math.max(Math.abs(d[i]-r),Math.abs(d[i+1]-g),Math.abs(d[i+2]-b));
    let top=end;
    const L=[],R=[];
    const pink=img.src.endsWith('/sokolova_card.jpg');
    const fineHair=img.src.endsWith('/IMG_9884.JPG');
    for(let y=0;y<h;y++){
      let a=left,z=right;
      if(y>=start&&y<end){
        // Only trace inward from the backdrop. Never key out eyes, skin or clothing inside the outline.
        const edge=(x,step)=>{
          const i=4*(y*w+x);
          if(pink && y<h*.4 && d[i]>208 && d[i+1]>208 && d[i+2]>208)return false;
          const threshold=fineHair&&y<h*.68?34:19;
          return diff(i)>threshold && diff(i+4*step)>threshold && diff(i+8*step)>threshold && diff(i+12*step)>16;
        };
        while(a<z&&!edge(a,1))a++;
        while(z>a&&!edge(z,-1))z--;

      }else a=z;
      L.push(a);R.push(z);
    }
    // A short median filter removes isolated JPEG flecks at the shoulders.
    function smooth(side,y){
      const samples=side.slice(Math.max(start,y-3),Math.min(end,y+4)).sort((a,b)=>a-b);
      return samples[Math.floor(samples.length/2)];
    }
    for(let y=0;y<h;y++){
      const visible=y>=start&&y<end;
      const a=visible?smooth(L,y):0,z=visible?smooth(R,y):0;
      if(z-a>10)top=Math.min(top,y);
      for(let x=0;x<w;x++){
        const i=4*(y*w+x);
        let inside=Math.min(x-a,z-x);
        if(!visible || (fineHair && y<h*.67 && inside<48 && diff(i)<27))inside=-1;
        if(pink && y<h*.45 && inside<10 && Math.min(d[i],d[i+1],d[i+2])>200)inside=-1;

        d[i+3]=inside<0?0:inside===0?70:inside===1?185:255;
      }
    }
    if(top>end-h*.32)return;
    // Feather the outside contour in both axes without keying interior features.
    const alpha=new Uint8Array(w*h);
    for(let i=0;i<alpha.length;i++)alpha[i]=d[4*i+3];
    const strides=[1,-1,-w,w];
    for(let y=top;y<end;y++)for(let x=L[y];x<=R[y];x++){
      const n=y*w+x,i=n*4;
      if(!alpha[n])continue;
      let k=0;
      for(const stride of strides){
        if(stride===w&&y>=end-4)continue;
        for(let j=1;j<=4;j++)if(!alpha[n+stride*j]){k+=5-j;break}
      }
      const edge=Math.min(x-L[y],R[y]-x);
      const delta=diff(i);
      const key=y<h*.60&&(edge<4||k||y<top+8)?Math.max(0,Math.min(1,(delta-17)/24)):1;
      d[i+3]=Math.round(alpha[n]*key*Math.max(0,1-k*.15));
    }
    for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=0;
    ctx.putImageData(mask,0,0);
    // Keep the bottom logo outside the photo and allow 9.5% headroom.
    const vh=(end-top-1)/.905, offset=end-1-vh;
    const centers=[];
    for(let y=top+Math.round(.19*vh);y<top+.32*vh;y++)centers.push((L[y]+R[y])/2);
    const mid=centers.sort((a,b)=>a-b)[Math.floor(centers.length/2)];
    box.style.setProperty('--portrait-x',(100*(mid-.75*vh)/(w-1.5*vh))+'%');
    box.style.setProperty('--portrait-size',(100*w/vh/1.5)+'% '+(100*h/vh)+'%');
    box.style.setProperty('--portrait-y',(100*offset/(h-vh))+'%');
    box.style.setProperty('--portrait-mask','url("'+c.toDataURL()+'")');
    box.style.setProperty('--portrait-image','url("'+img.src+'")');
    return true;
  }
  const lazy=new IntersectionObserver(items=>{
    for(const {target:node,isIntersecting} of items){
      if(!isIntersecting)continue;
      lazy.unobserve(node);
      const box=node.parentElement,img=new Image();
      const fallback=()=>box.classList.remove('kc-portrait');
      img.onerror=fallback;
      img.onload=()=>{try{if(!frame(img,box))fallback()}catch{fallback()}};
      img.src=node.dataset.original;
    }
  },{rootMargin:'500px'});
  document.querySelectorAll('.t776__imgwrapper .t776__bgimg[data-original]').forEach(node=>{
    node.parentElement.classList.add('kc-portrait');
    lazy.observe(node);
  });
})();