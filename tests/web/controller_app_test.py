# Finance Controller App / HR Controller App (16 ธ.ค. 2569 · เจ้าของร้าน) — python3 tests/web/controller_app_test.py
import json, os, re
R = os.path.join(os.path.dirname(__file__), '..', '..')
F = lambda p: open(os.path.join(R, p), encoding='utf-8').read()
n = bad = 0
def ok(name, c):
    global n, bad
    n += 1; bad += 0 if c else 1
    print(('✓ ' if c else '✗ ') + name)
csp = re.search(r'<meta http-equiv="Content-Security-Policy"[^>]*>', F('owner.html')).group(0)
for key, page, ic in [('fin', 'finance-controller', 'ctrl-fin'), ('hr', 'hr-controller', 'ctrl-hr')]:
    h = F(page + '.html'); m = json.loads(F(page + '.webmanifest'))
    ok(f'{page}: มี manifest ของตัวเอง + ไอคอน', f'href="{page}.webmanifest"' in h and f'icons/{ic}-apple.png' in h)
    ok(f'{page}: CSP เดียวกับหน้าอื่น', csp in h)
    ok(f'{page}: ติดตั้งแยกได้ (id/start_url ของตัวเอง · standalone)', m['id'] == f'./{page}.html' and m['start_url'].startswith(f'./{page}.html') and m['display'] == 'standalone')
    ok(f'{page}: ไอคอนมีไฟล์จริง', all(os.path.exists(os.path.join(R, i['src'])) for i in m['icons']) and os.path.exists(os.path.join(R, f'icons/{ic}-apple.png')))
    ok(f'{page}: เปิดแล้วไปหลังร้าน (หน้าจอชุดเดียวกับ Owner)', f'data-ctrl-app="{key}"' in h and 'js/controller-app.js' in h)
    ok(f'{page}: ไม่มีระบบ IT', 'it-' not in h and 'owner.js' not in h)
ca = F('js/controller-app.js'); cp = F('js/controller-portal.js'); idx = F('index.html')
ok('ตัวเปิดแอปส่งไป index.html?app=', "location.replace('index.html?app=' + app" in ca)
ok('หลังร้านโหลด controller-portal.js ต่อจาก portal-title.js', re.search(r'portal-title\.js\?v=[\d.]+"></script>\s*<script src="js/controller-portal\.js\?v=', idx) is not None)
ok('ลิงก์เดียว: เข้าระบบแล้วพาไป Portal ของตำแหน่ง (Controller ?app=fin|hr · คนอื่น Staff Portal) ไม่ออกจากระบบ', 'function route()' in cp and 'history.replaceState' in cp and "searchParams.delete('app')" in cp and 'logout()' not in cp)
ok('ชื่อแอปบนหน้า Sign in + ชื่อแท็บ', "NAMES[fromApp] + ' App'" in cp and "NAMES[g] + ' Portal'" in cp)
# 17 ธ.ค. 2569: Controller เข้าทางไหนก็ได้ป้ายของ Controller (ไม่ใช่ Staff Portal) · ไม่มีปุ่มระบบ IT · ติดตั้ง = แอป Controller
ok('Controller ทุกทางเข้า = ป้าย Controller Portal (ฝ่ายจาก Executive Access / ตำแหน่ง)', 'EXEC_ACCESS' in cp and "role === 'verifier'" in cp)
ok('Controller ไม่เห็นปุ่มเข้าสู่ระบบ IT', 'body.ctrl-portal .side [data-ob]{display:none}' in cp)
ok('ติดตั้งแอปจากหลังร้าน = manifest ของ Controller', "'finance-controller.webmanifest'" in cp and "'hr-controller.webmanifest'" in cp)
ok('ไม่ใช้ชื่อร้านบนหน้าเว็บ', all('Café Amazon' not in F(p) for p in ['finance-controller.html', 'hr-controller.html', 'finance-controller.webmanifest', 'hr-controller.webmanifest']))
# 17 ธ.ค. 2569: เปิดจากลิงก์/QR = หน้าติดตั้ง (ติดตั้งจากหน้านี้ได้ไอคอนของ Controller) · เปิดจากไอคอนแอป = เข้าหลังร้านทันที
ok('หน้าเปิดแอป: standalone / ?src=app → เข้าหลังร้าน · เบราว์เซอร์ → หน้าติดตั้ง + QR', "display-mode: standalone" in ca and "q.get('src') === 'app'" in ca and 'ca-install' in ca and 'qrcode' in ca)
hub = F('apps.html'); hj = F('js/apps-hub.js')
ok('apps.html: CSP เดียวกับหน้าอื่น', csp in hub)
ok('apps.html: ลิงก์ + QR 3 แอป (ไม่แจก Owner App)', all(p in hj for p in ['finance-controller.html', 'hr-controller.html', 'clock.html']) and "page: 'owner.html'" not in hj and 'qrcode' in hj)
ok('Owner App › Executive Access มีลิงก์หน้าติดตั้งแอป', 'apps.html' in F('js/owner-exec-access.js'))
ok('apps.html ไม่ใช้ชื่อร้าน', 'Café Amazon' not in hub and 'Café Amazon' not in hj)
print(f'ผ่าน {n - bad} / {n}')
raise SystemExit(1 if bad else 0)
