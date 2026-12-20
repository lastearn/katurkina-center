import asyncio,sys,threading,http.server,os,functools
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,path):
        p=super().translate_path(path)
        return p+'.html' if not os.path.exists(p) and os.path.exists(p+'.html') else p
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8766),functools.partial(H,directory=os.path.abspath('out')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
from playwright.async_api import async_playwright
async def main(url,out,w,h,full):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        pg=await b.new_page(viewport={'width':w,'height':h})
        ext=[];fail=[];errs=[]
        pg.on('request',lambda r: ext.append(r.url) if not r.url.startswith('http://127.0.0.1') and not r.url.startswith('data:') else None)
        pg.on('requestfailed',lambda r: fail.append(r.url))
        pg.on('response',lambda r: fail.append(str(r.status)+' '+r.url) if r.status>=400 else None)
        pg.on('pageerror',lambda e: errs.append(str(e)[:200]))
        await pg.goto(url,wait_until='networkidle',timeout=60000)
        # scroll to trigger lazyload
        H=await pg.evaluate('document.body.scrollHeight')
        for y in range(0,H,600):
            await pg.evaluate(f'window.scrollTo(0,{y})');await pg.wait_for_timeout(120)
        await pg.evaluate('window.scrollTo(0,0)');await pg.wait_for_timeout(800)
        await pg.screenshot(path=out,full_page=full)
        print('EXT',sorted(set(u.split('?')[0] for u in ext))[:40]);print('FAIL',fail[:20]);print('ERR',errs[:10])
        await b.close()
a=sys.argv;asyncio.run(main(a[1],a[2],int(a[3]),int(a[4]),a[5]=='1'))
