# บัญชีที่ไม่มีสิทธิ์ HR: positions-sync ต้องไม่ยิง hr-position-api + วาดหน้าใหม่ซ้ำทุก 0.7 วิ (หน้าจอ/รูปโปรไฟล์กระพริบ)
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; N={'pos':0}
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def pos(r):
    if r.request.method != 'OPTIONS': N['pos'] += 1
    r.fulfill(status=403, body='{"ok":false,"error":"ไม่มีสิทธิ์ HR"}', headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'hr-position-api**', pos); c.route(SUPA+'finance-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_staff')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
    pg.evaluate("window.__hello=0; new MutationObserver(ms=>{for(const m of ms) for(const n of m.addedNodes) if(n.nodeType===1&&(n.matches('section.hello')||n.querySelector&&n.querySelector('section.hello'))) window.__hello++}).observe(document.body,{childList:true,subtree:true})")
    n0 = N['pos']; pg.wait_for_timeout(7000)
    ok('7 วิ: ไม่ยิง hr-position-api ซ้ำ', N['pos'] - n0 <= 1, N['pos'] - n0)
    ok('7 วิ: หน้า Today ไม่ถูกวาดใหม่ซ้ำ (ไม่กระพริบ)', pg.evaluate('window.__hello') <= 1, pg.evaluate('window.__hello'))
print(f'ผ่าน {sum(R)} / {len(R)}')
