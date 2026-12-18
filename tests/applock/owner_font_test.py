# แอป Owner / ระบบ IT ใช้ฟอนต์เดียวกับหลังร้าน (js/owner-font-sync.js · เจ้าของร้านขอ 10 ธ.ค. 2569)
# เทียบฟอนต์ที่ใช้จริง (computed) ระหว่าง index.html กับ owner.html ทั้งหน้าตาแบบ B และแบบเดิม (ฟอนต์ที่เลือกใน Design)
import json
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
B={"preset":"forest","font":"IBM Plex Sans Thai","head":"Prompt","ui":"b"}
OLD={"preset":"forest","font":"Sarabun","head":"Kanit","ui":"classic"}
PROBE="""(()=>{const r=getComputedStyle(document.documentElement),f=s=>s.split(',')[0].replace(/["']/g,'').trim();
 const h=[...document.querySelectorAll('h1,h2,.h2')].find(e=>e.offsetParent&&e.textContent.trim())||document.body;
 return {h:(h.tagName||'')+' '+(h.textContent||'').trim().slice(0,20),font:f(r.getPropertyValue('--font')),display:f(r.getPropertyValue('--display')),body:f(getComputedStyle(document.body).fontFamily),head:f(getComputedStyle(h).fontFamily)}})()"""
NAV="""(([a,cur,h])=>{const g=q=>{const e=document.querySelector(q);if(!e)return null;const c=getComputedStyle(e);return [c.fontFamily.split(',')[0].replace(/["']/g,''),c.fontWeight,c.fontSize,c.textTransform].join(' ')};return {a:g(a),cur:g(cur),h:g(h)}})"""
def page(p, html, app, pkg, back, theme, path=''):
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':860}, service_workers='block')
    rows=[{"scope_key":"x","app_key":app,"surface":"web","device_class":"pc","theme_enabled":True,"theme_package":pkg,"theme_version":"1","version":1}]
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice', back))))
    c.route(SUPA+'it-control-center**',lambda r:r.fulfill(status=200,body=json.dumps({"ok":True,"rows":rows}),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("t=>{localStorage.clear();localStorage.setItem('amz.theme',JSON.stringify(t));sessionStorage.setItem('amz.tok','tok_owner')}", theme)
    if html=='owner.html': pg.goto('http://localhost:8767/owner.html'); pg.wait_for_timeout(2200)   # เข้าครั้งแรก (session) แล้วค่อยไปหน้าที่ต้องการ
    pg.goto('http://localhost:8767/'+html+path); pg.wait_for_timeout(2600); pg.evaluate("t=>applyTheme(t)", theme); pg.wait_for_timeout(300)
    return b,pg
with sync_playwright() as p:
    for name,th in [('หน้าตาแบบ B',B),('แบบเดิม (Sarabun/Kanit)',OLD)]:
        b,pg=page(p,'index.html','backoffice','prototype','http://127.0.0.1:8798/functions/v1/backoffice',th,'#today'); bo=pg.evaluate(PROBE); navbo=pg.evaluate(NAV+"(['.side .nav a:not([aria-current])','.side .nav a[aria-current=page]','.side .nav h4'])"); b.close()
        for pkg in ['owner','forest_owner']:
            b,pg=page(p,'owner.html','owner',pkg,'http://127.0.0.1:8797/x',th,'#control'); it=pg.evaluate(PROBE)
            ok(f'{name} · Theme {pkg}: ฟอนต์เนื้อหาหน้า IT = หลังร้าน ({bo["body"]})', it['body']==bo['body'] and it['font']==bo['font'] and it['h'].startswith(('H1','H2')), (bo,it))
            ok(f'{name} · Theme {pkg}: ฟอนต์หัวข้อหน้า IT = หลังร้าน ({bo["display"]})', it['display']==bo['display'] and it['head']==bo['display'], (bo,it))
            if pkg=='forest_owner':   # ตัวหนังสือแถบเมนูซ้าย (เจ้าของร้านเทียบ 11 ธ.ค.): น้ำหนัก ขนาดหัวกลุ่ม ไม่เป็นตัวพิมพ์ใหญ่
                on=pg.evaluate(NAV+"(['.oc-side a:not([aria-current])','.oc-side a[aria-current=\"page\"]','.oc-side .oc-navgroup'])")
                # หัวกลุ่มย่อ/ขยายได้ (owner-nav-fold.js · 18 ธ.ค. 2569) = แถวเมนูแบบ Finance & Accounting → ตัวหนังสือเท่าแถวเมนูของหลังร้าน
                ok(f'{name}: เมนูซ้ายหน้า IT ตัวหนังสือเท่าหลังร้าน', on['a']==navbo['a'] and on['cur']==navbo['cur'] and on['h']==navbo['a'], (navbo,on))
            b.close()
    b,pg=page(p,'owner.html','owner','forest_owner','http://127.0.0.1:8797/x',B,'#control')
    ok('หน้าตาแบบ B: โหลดฟอนต์ Anuphan', pg.locator('#theme-font-b').count()==1)
    css=pg.evaluate("""(()=>{const s=document.createElement('style');s.textContent='.zz{font:700 15px var(--display)}';document.head.appendChild(s);const d=document.createElement('div');d.className='zz';d.textContent='x';document.body.appendChild(d);return getComputedStyle(d).fontFamily})()""")
    ok('ตัวแปร --display ใช้ได้ในสไตล์ของหน้า IT (แผนผัง/ลิงก์เว็บ)', css.startswith('"Prompt"') or css.startswith('Prompt'), css)
    b.close()
import re, os
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
hard=[f for f in ['js/it-network.js','js/it-linkmap.js','js/link-web.js','js/web-host-owner.js','css/it-dialog.css'] if re.search(r"font(-family)?:[^;}'\"`]*\b(Prompt|sans-serif|monospace|IBM Plex)\b", open(os.path.join(ROOT,f)).read())]
ok('หน้า IT ไม่เขียนชื่อฟอนต์ตายตัว (ใช้ var(--font) / var(--display))', not hard, hard)
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
