# 19 ธ.ค. 2569 (เจ้าของร้าน): "ฝากเช็ค font ทุกหน้าจอ ให้ใช้ font เดียวกัน … หน้าพนักงานใหม่ Password management"
#   + "โหลด App icon ยังโผล่มา … เช็คทุกหน้าจอ"
#  1. ทุกหน้า html โหลด js/font-standard.js ใน <head> · ตัวหนังสือที่เห็นบนจอ = Anuphan / Prompt เท่านั้น (ไม่มี IBM Plex / Sarabun / ระบบ)
#     ครอบ: หน้าเข้าสู่ระบบ · ตั้ง PIN ครั้งแรก · แอป Owner · แอปลงเวลา · สมัครงาน · หลังร้านหลายเมนู (รวม Finance)
#  2. ปุ่มติดตั้งแอปไม่เป็นปุ่มตัวหนังสือ "📲 …" อีก: หน้าเข้าสู่ระบบ/ตั้ง PIN = ไอคอนมุมขวาบน (lh-install) · หน้าอื่น = แคปซูลไอคอนแอป (pwa-icon.js)
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import glob, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)

pages = [f for f in glob.glob('*.html') + glob.glob('modules/*/*.html')]
miss = [f for f in pages if not re.search(r'<script src="(\.\./\.\./)?js/font-standard\.js\?v=[\d.]+"></script>\s*</head>', open(f, encoding='utf-8').read())]
ok('ทุกหน้า html โหลด font-standard.js ท้าย <head>', not miss, miss)
miss = [f for f in pages if 'js/pwa.js' in open(f, encoding='utf-8').read() and 'js/pwa-icon.js' not in open(f, encoding='utf-8').read()]
ok('หน้าที่มี pwa.js โหลด pwa-icon.js ด้วย', not miss, miss)

SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
FONTS = """() => { const m = {}; document.querySelectorAll('body *').forEach(el => { if (!el.offsetParent) return;
  if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
  const f = getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim();
  if (/mono|menlo|consolas|courier/i.test(f)) return; m[f] = (m[f] || 0) + 1; }); return m; }"""
PWA = """() => { if (typeof PWA === 'undefined' || typeof pwaButtons !== 'function') return 'nopwa'; PWA.prompt = { prompt() {}, userChoice: Promise.resolve({}) }; pwaButtons(); return 'ok'; }"""
BTN = """() => [...document.querySelectorAll('[data-pwa]')].filter(b => !b.hidden && b.offsetParent).map(b => ({ cls: b.className, txt: (b.textContent || '').trim() }))"""

def open_page(b, url, tok=None, mobile=False):
    c = b.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1366, 'height': 900}, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice')))
            if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}'))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(url + ': ' + str(e)[:160]))
    if tok:
        pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/' + url); pg.wait_for_timeout(3000)
    return c, pg

CASES = [('หน้าเข้าสู่ระบบ', 'index.html', None, False), ('ตั้ง PIN ครั้งแรก (PC)', 'index.html?shr=pastel', None, False),
         ('ตั้ง PIN ครั้งแรก (มือถือ)', 'index.html?shr=cup', None, True), ('แอป Owner', 'owner.html', None, False),
         ('แอปลงเวลา', 'clock.html', None, True), ('สมัครงาน', 'apply.html', None, True),
         ('หลังร้าน Today', 'index.html#today', 'tok_owner', False), ('หลังร้าน HR', 'index.html#hr', 'tok_owner', False),
         ('หลังร้าน Finance', 'index.html#fin', 'tok_owner', False), ('หลังร้านมือถือ', 'index.html#today', 'tok_hr', True)]
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, url, tok, mob in CASES:
        c, pg = open_page(b, url, tok, mob)
        fonts = pg.evaluate(FONTS)
        ok(f'{name}: ตัวหนังสือ Anuphan / Prompt เท่านั้น', fonts and set(fonts) <= {'Anuphan', 'Prompt'}, fonts)
        if pg.evaluate(PWA) == 'ok':
            pg.wait_for_timeout(500); btns = pg.evaluate(BTN)
            ok(f'{name}: ปุ่มติดตั้งแอปเป็นไอคอน ไม่มีตัวหนังสือ', all(('lh-install' in x['cls'] or 'pwa-ico' in x['cls']) and not x['txt'] for x in btns), btns)
            if 'shr=' in url:
                ok(f'{name}: ปุ่มติดตั้ง = ไอคอนมุมขวาบนแบบหน้าเข้าสู่ระบบ', any('lh-install' in x['cls'] for x in btns), btns)
        c.close()
    # แอปพนักงาน (มือถือ): ปุ่มไม่ตกบรรทัด · มีชื่อให้โปรแกรมอ่านหน้าจอ
    c, pg = open_page(b, 'clock.html', None, True); pg.evaluate(PWA); pg.wait_for_timeout(500)
    h = pg.evaluate("() => { const b = document.querySelector('#pwa-clock'); return b && !b.hidden ? [b.getBoundingClientRect().height, b.getAttribute('aria-label')] : null }")
    ok('แอปลงเวลา: ปุ่มติดตั้งสูงบรรทัดเดียว + มีชื่ออ่านหน้าจอ', h and h[0] <= 44 and h[1], h); c.close()
    b.close()
ok('ไม่มี error ในหน้าเว็บ', not ERR, ERR[:5])
print(f'ผ่าน {sum(R)} / {len(R)}'); raise SystemExit(0 if all(R) else 1)
