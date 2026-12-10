# CSP (ความปลอดภัยรอบ 1, 10 ธ.ค. 2569): ทุกหน้ามี CSP · หน้าจอหลักเปิดได้ไม่มีสคริปต์ถูกบล็อก · สคริปต์จากโดเมนแปลกถูกบล็อก
exec(open(__file__.replace('security/csp_test.py', 'hr/ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
urllib.request.urlopen('http://127.0.0.1:8798/reset')
PAGES = ['index.html', 'owner.html', 'clock.html', 'line.html', 'apply.html', 'register.html']
for f in PAGES:
    s = open(f, encoding='utf-8').read()
    ok(f'{f}: มี CSP (object-src none · base-uri self)', 'Content-Security-Policy' in s and "object-src 'none'" in s and "base-uri 'self'" in s)
INIT = "window.__csp=[];document.addEventListener('securitypolicyviolation',e=>window.__csp.push(e.violatedDirective+' '+e.blockedURI))"
def csp(pg): return pg.evaluate('window.__csp||[]')
def ext(r): r.abort()
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = None, None
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block'); c.add_init_script(INIT)
    c.route(SUPA + '**', lambda r: r.fulfill(status=200, body='{"ok":false}', headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}))
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}', headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json'})); c.route(SUPA + 'backoffice**', bo_route)
    c.route(SUPA + 'finance-api**', lambda r: r.fulfill(status=403, body='{"ok":false}', headers={'access-control-allow-origin': '*'}))
    for h in ['**/fonts.g*/**', '**/static.line-scdn.net/**', '**/cdnjs.cloudflare.com/**', '**/cdn.jsdelivr.net/**', '**/evil.example.com/**']: c.route(h, ext)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    for v in ['', '#hr/employees', '#hr/positions', '#schedule', '#payroll', '#settings', '#approve']:
        pg.goto(BASE + 'index.html' + v); pg.wait_for_timeout(2500)
    ok('หลังร้าน (Owner): เปิดหลายหน้าจอ ไม่มีสคริปต์ถูก CSP บล็อก', not csp(pg), csp(pg))
    ok('หลังร้าน: หน้าจอโหลดจริง (มีเมนู)', pg.locator('nav, #nav, .nav, aside').count() > 0)
    pg.evaluate("for (const u of ['https://cdn.jsdelivr.net/npm/qrcode-generator/qrcode.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js','https://static.line-scdn.net/liff/edge/2/sdk.js']) { const s=document.createElement('script'); s.src=u; document.head.appendChild(s); }")
    pg.wait_for_timeout(800)
    ok('ไลบรารีที่ใช้จริง (jsDelivr · cdnjs · LINE SDK) ไม่ถูกบล็อก', not csp(pg), csp(pg))
    pg.evaluate("const s=document.createElement('script'); s.src='https://evil.example.com/x.js'; document.head.appendChild(s); const o=document.createElement('object'); o.data='https://evil.example.com/a.swf'; document.body.appendChild(o)")
    pg.wait_for_timeout(800)
    v = csp(pg)
    ok('สคริปต์จากโดเมนแปลกถูกบล็อก', any('script-src' in x and 'evil.example.com' in x for x in v), v)
    ok('object/embed ถูกบล็อก', any('object-src' in x for x in v), v)
    w = pg.evaluate("new Promise(r=>{try{const w=new Worker(URL.createObjectURL(new Blob(['postMessage(1)'],{type:'text/javascript'})));w.onmessage=()=>r(true);setTimeout(()=>r(false),1500)}catch(e){r(false)}})")
    ok('Worker แบบ blob (นาฬิกาหน้า Live) ยังทำงาน', w)
    for f in ['owner.html', 'clock.html', 'line.html', 'apply.html', 'register.html']:
        pg2 = c.new_page(); pg2.goto(BASE + f); pg2.wait_for_timeout(2000)
        ok(f'{f}: เปิดได้ ไม่มีสคริปต์ถูก CSP บล็อก', not csp(pg2), csp(pg2)); pg2.close()
    b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
