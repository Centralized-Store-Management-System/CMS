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
hub = F('apps.html'); oa = F('js/owner-apps.js'); own = F('js/owner.js')
ok('apps.html: ย้ายเข้า IT แล้ว (พาไปลิงก์หลัก · CSP เดียวกับหน้าอื่น)', "location.replace('index.html')" in hub and csp in hub)
ok('Owner App › Setup › App Downloads: Owner เท่านั้น · ลิงก์ + QR + คัดลอก ครบ 4 (ลิงก์หลัก · Staff Portal · Finance · HR)', "'apps'" in own and "['apps', 'App Downloads'" in own and all(p in oa for p in ['index.html', 'staff-portal.html', 'finance-controller.html', 'hr-controller.html']) and 'data-oapp-copy' in oa and 'qrcode' in oa)
sp = F('staff-portal.html'); sm = json.loads(F('staff-portal.webmanifest'))
ok('Staff Portal App: manifest ของตัวเอง · CSP · ติดตั้งแยก · เปิดแล้วไปลิงก์หลัก', 'href="staff-portal.webmanifest"' in sp and csp in sp and sm['id'] == './staff-portal.html' and sm['display'] == 'standalone' and 'data-ctrl-app="staff"' in sp and "app === 'staff'" in ca and "location.replace('index.html'" in ca)
ok('ไม่ใช้ชื่อร้านในแอป/หน้าใหม่', all('Café Amazon' not in F(p) for p in ['apps.html', 'js/owner-apps.js', 'staff-portal.html', 'staff-portal.webmanifest']))
print(f'ผ่าน {n - bad} / {n}')
raise SystemExit(1 if bad else 0)
