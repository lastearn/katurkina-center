"""Build a self-hosted mirror of katurkina.center from Tilda HTML.
Input: html/*.html (as served), dl/ (downloaded CDN assets)
Output: out/ (site root, all pages at top level, relative URLs)"""
import re,os,glob,shutil,json
from PIL import Image
SRC='html';DL='dl';OUT='out'
shutil.rmtree(OUT,ignore_errors=True);os.makedirs(OUT+'/assets',exist_ok=True)
pages=[os.path.basename(f)[:-5] for f in glob.glob(SRC+'/*.html')]
slugs=set(pages)-{'index'}
cdn=re.compile(r'https?:(\\?/)\1(static|thb|neo)\.tildacdn\.com((?:\\?/[^"\'\s)<>&\\?]*)+)(\?[^"\'\s)<>&\\]*)?')
thumbs=set()
def cdn_sub(m):
    esc=m.group(1)=='\\/'
    path=m.group(3).replace('\\/','/')
    tm=re.match(r'(/til[a-z0-9-]+)/-/([a-z]+)/(?:[0-9x]+/)?(.+)$',path)
    if tm:
        orig=tm.group(1)+'/'+tm.group(3)
        thumbs.add(orig)
        new='assets/thumb'+orig
    else:
        new='assets'+path
    return new.replace('/','\\/') if esc else new
def link_sub(m):
    attr,url=m.group(1),m.group(2)
    path,_,frag=url.partition('#')
    p=path.strip('/')
    if p=='' : new='./'
    elif p in slugs: new=p
    elif p.endswith('.html') and p[:-5] in slugs: new=p[:-5]
    else: return m.group(0)
    return f'{attr}="{new}'+('#'+frag if frag else '')+'"'
for name in pages:
    h=open(f'{SRC}/{name}.html',encoding='utf-8').read()
    # drop tilda fallback / stat scripts
    h=re.sub(r'<script[^>]*src="https://neo\.tildaapi\.com/js/tilda-fallback[^"]*"[^>]*>\s*</script>','',h)
    h=re.sub(r'<script[^>]*tilda-stat-1\.0\.min\.js[^>]*>\s*</script>','',h)
    h=re.sub(r'<link rel="dns-prefetch" href="https://(ws|static)\.tildacdn\.com">','',h)
    h=cdn.sub(cdn_sub,h)
    h=re.sub(r'(src|href)="/(tilda-blocks-page\d+\.min\.(?:css|js))(\?t=\d+)?"',r'\1="assets/local/\2"',h)
    # internal links (keep canonical / og:url absolute)
    h=re.sub(r'(href)="(?:https?://katurkina\.center)?(/[^"]*)"',link_sub,h)
    h=re.sub(r'(<link rel="canonical"|<meta property="og:url")[^>]*>',lambda m:m.group(0),h)
    open(f'{OUT}/{name}.html','w',encoding='utf-8').write(h)
# copy assets
for root,_,files in os.walk(DL):
    for f in files:
        src=os.path.join(root,f);rel=os.path.relpath(src,DL)
        dst=os.path.join(OUT,'assets',rel);os.makedirs(os.path.dirname(dst),exist_ok=True)
        ext=f.lower().rsplit('.',1)[-1]
        if ext in('jpg','jpeg') and os.path.getsize(src)>350_000:
            try:
                im=Image.open(src);im=im.convert('RGB')
                if max(im.size)>2000: im.thumbnail((2000,2000))
                im.save(dst,'JPEG',quality=82,optimize=True,progressive=True)
                if os.path.getsize(dst)>=os.path.getsize(src): shutil.copy2(src,dst)
                continue
            except Exception as e: print('img fail',rel,e)
        shutil.copy2(src,dst)
# tiny placeholders for lazyload thumbs
for orig in thumbs:
    src=DL+orig;dst=OUT+'/assets/thumb'+orig
    os.makedirs(os.path.dirname(dst),exist_ok=True)
    try:
        im=Image.open(src)
        if im.format=='SVG': raise Exception
        im.thumbnail((20,20*im.size[1]//max(1,im.size[0])+1))
        fmt='PNG' if orig.lower().endswith('.png') else 'JPEG'
        (im.convert('RGBA') if fmt=='PNG' else im.convert('RGB')).save(dst,fmt)
    except Exception: 
        if os.path.exists(src): shutil.copy2(src,dst)
print('pages',len(pages),'thumbs',len(thumbs))
