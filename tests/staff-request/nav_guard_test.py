# เมนูซ้ายไม่พังเมื่อส่วนเสริมเมนู error (11 ธ.ค. 2569): Staff Request ได้ข้อมูลไม่ครบจากเซิร์ฟเวอร์ → เดิมแถบเมนูหยุดวาดกลางทาง
import json
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block')
    c.route(SUPA+'**', lambda r: r.fulfill(status=200,body='{"ok":true}',headers={'access-control-allow-origin':'*','content-type':'application/json'}))   # เซิร์ฟเวอร์อื่นตอบไม่ครบ
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#req'); pg.wait_for_timeout(5000)
    for h in ['#today','#req','#hr','#fin','#req/mine','#set']:
        pg.evaluate(f"location.hash='{h}'"); pg.wait_for_timeout(500)
    n=pg.evaluate("document.querySelectorAll('#nav a').length")
    ok('ข้อมูล Staff Request ไม่ครบ → แถบเมนูยังวาดครบ', n>8, n)
    ok('หน้าเปลี่ยนตามเมนูได้ปกติ', pg.evaluate("S.route.mod")=='set')
    ok('ไม่มี error หลุดออกมา (ทำให้หน้าพัง)', not ERR, ERR[:3])
    b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
