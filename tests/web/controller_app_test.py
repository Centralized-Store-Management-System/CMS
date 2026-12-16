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
ok('เข้าได้เฉพาะ Controller (verifier) / Owner', "S.me.role === 'verifier' || S.me.role === 'owner'" in cp and 'logout()' in cp)
ok('ชื่อแอปบนหน้า Sign in + ชื่อแท็บ', "NAME + ' App'" in cp and "NAME + ' Portal'" in cp)
ok('ไม่ใช้ชื่อร้านบนหน้าเว็บ', all('Café Amazon' not in F(p) for p in ['finance-controller.html', 'hr-controller.html', 'finance-controller.webmanifest', 'hr-controller.webmanifest']))
print(f'ผ่าน {n - bad} / {n}')
raise SystemExit(1 if bad else 0)
