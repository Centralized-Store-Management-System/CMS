# HR ออกรหัสเปิดใช้งานใหม่ เลือกพนักงาน (19 ธ.ค. 2569 · js/hr-issue-code.js · เซิร์ฟเวอร์ gas-overlay.ts GAS_OVERLAY_HR_CODE)
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
def ctx(b, tok, w=1366):
    c = b.new_context(viewport={'width': w, 'height': 900}, service_workers='block')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}'))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg
STUB = """() => { window.__W = []; const w0 = API.write; API.write = async p => { if (p.op !== 'hrEmpAccess') return w0(p); window.__W.push(p);
  return {id: 'u-' + p.empId, empId: p.empId, username: 'staff_x', setupCode: '482916', days: 7, sentLine: false, reissued: true}; }; }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b, 'tok_hr'); pg.goto(BASE + 'index.html#hr'); pg.wait_for_timeout(4500)
    pg.evaluate(STUB)
    ok('HR › Employees: ปุ่ม "ออกรหัสเปิดใช้งาน" อยู่ข้างเพิ่มพนักงาน', pg.locator('[data-a="hrIssueCode"]').count() == 1 and pg.locator('[data-a="newEmp"]').count() == 1, pg.inner_text('#view')[:200])
    pg.click('[data-a="hrIssueCode"]'); pg.wait_for_timeout(400)
    names = pg.locator('.hic-row').all_inner_texts()
    ok('รายชื่อ: Staff / Manager · ไม่มี Controller · ไม่มีตัวเอง', len(names) >= 2 and any('สมชาย' in n for n in names) and not any('ไฟนอล' in n for n in names), names)
    pg.fill('[data-hic-q]', 'มานะ'); pg.wait_for_timeout(150)
    vis = [r for r in pg.locator('.hic-row').all() if r.is_visible()]
    ok('ค้นหาชื่อ → เหลือคนเดียว', len(vis) == 1 and 'มานะ' in vis[0].inner_text())
    vis[0].click(); pg.wait_for_timeout(300)
    ok('หน้ายืนยัน: เตือน PIN เดิมใช้ไม่ได้ทันที', 'PIN เดิมจะใช้ไม่ได้ทันที' in pg.inner_text('.sheet') and pg.locator('[data-hic-ok]').count() == 1)
    pg.click('[data-hic-ok]'); pg.wait_for_timeout(600)
    W = pg.evaluate('window.__W')
    ok('ส่งคำสั่งออกรหัสใหม่ (hrEmpAccess + reissue) ของคนที่เลือก', W and W[-1] == {'op': 'hrEmpAccess', 'empId': 'E3', 'reissue': 1}, W)
    ok('แสดงรหัสให้ยื่นเจ้าตัว + ปุ่มคัดลอก', '482916' in pg.inner_text('.sheet') and 'staff_x' in pg.inner_text('.sheet') and pg.locator('[data-act="copy"]').count() == 1)
    c.close()
    c, pg = ctx(b, 'tok_staff'); pg.goto(BASE + 'index.html#hr'); pg.wait_for_timeout(3500)
    ok('พนักงานทั่วไป (ไม่มีสิทธิ์ HR) ไม่เห็นปุ่ม', pg.locator('[data-a="hrIssueCode"]').count() == 0)
    c.close(); b.close()
js = re.sub(r'/\*.*?\*/|//.*', '', open('js/hr-issue-code.js', encoding='utf-8').read(), flags=re.S)
ok('ไม่ใช้ชื่อ Café Amazon บนหน้าเว็บ', not re.search(r'caf[eé]\s*amazon', js, re.I))
ok('index.html โหลดไฟล์', 'js/hr-issue-code.js?v=' in open('index.html', encoding='utf-8').read())
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
