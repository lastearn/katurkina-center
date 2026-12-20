import asyncio,sys,threading,http.server,os,functools,glob
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self,path):
        p=super().translate_path(path)
        return p+'.html' if not os.path.exists(p) and os.path.exists(p+'.html') else p
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8767),functools.partial(H,directory=os.path.abspath('out')))
threading.Thread(target=srv.serve_forever,daemon=True).start()
from playwright.async_api import async_playwright
async def main():
    pages=sorted(os.path.basename(f)[:-5] for f in glob.glob('out/*.html'))
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        for name in pages:
            pg=await b.new_page(viewport={'width':1300,'height':900})
            bad=[];errs=[]
            pg.on('response',lambda r: bad.append(str(r.status)+' '+r.url.replace('http://127.0.0.1:8767',''))if r.status>=400 and '127.0.0.1' in r.url else None)
            pg.on('pageerror',lambda e: errs.append(str(e)[:120]))
            url='http://127.0.0.1:8767/'+('' if name=='index' else name)
            try:
                await pg.goto(url,wait_until='load',timeout=30000)
                H=await pg.evaluate('document.body.scrollHeight')
                for y in range(0,H,800):
                    await pg.evaluate(f'window.scrollTo(0,{y})');await pg.wait_for_timeout(60)
                await pg.wait_for_timeout(500)
            except Exception as e: errs.append('GOTO '+str(e)[:80])
            print(name,'| 404s:',len(bad),bad[:3],'| errs:',errs[:2],flush=True)
            await pg.close()
        await b.close()
asyncio.run(main())
