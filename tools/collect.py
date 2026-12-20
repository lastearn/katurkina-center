import re,glob,json,os
pat=re.compile(r'https?:(?:\\?/){2}(static|thb|neo)\.tildacdn\.com((?:\\?/[^"\'\s)<>&\\?]*)+)(\?[^"\'\s)<>&\\]*)?')
assets=set()
def norm(path):
    path=path.replace('\\/','/')
    m=re.match(r'(/til[a-z0-9-]+)/-/[a-z]+/(?:[0-9x]+/)?(.+)$',path)
    if m: path=m.group(1)+'/'+m.group(2)
    return path
for f in glob.glob('html/*.html'):
    h=open(f).read()
    for m in pat.finditer(h):
        assets.add(norm(m.group(2)))
assets=sorted(a for a in assets if a.count('/')>=2 and '.' in a.rsplit('/',1)[-1])
json.dump(assets,open('assets.json','w'),indent=0)
print(len(assets));print([a for a in assets if not a.startswith('/til')][:80])
