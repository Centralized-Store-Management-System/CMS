# CMS Connect Claude: กล่อง "รอคุณอยู่หน้าจอ" (30 ธ.ค. 2569 · js/owner-claude-blocked.js)
#  งานของ Claude ที่ติดขัด (blocked) = กล่องก่อน "บันทึกรายวัน" · งานเดียวกันหลายบรรทัด = บรรทัดล่าสุด
#  มีรายการเสร็จของงานเดียวกันทีหลัง = ไม่แสดง · ไม่ใช่ของ Claude = ไม่แสดง · ไม่มี = หน้าเหมือนเดิม · ปุ่มคัดลอกใช้ได้
# รัน: python3 tests/web/claude_blocked_test.py (ไม่ต้องมีเซิร์ฟเวอร์)
import re
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda f: open(f, encoding='utf-8').read()
html, src = rd('owner.html'), rd('js/owner-claude-blocked.js')

pos = [re.search(r'<script src="js/%s\?v=' % f, html) for f in ('owner-claude\\.js', 'owner-claude-group\\.js', 'owner-claude-blocked\\.js')]
ok('owner.html โหลด owner-claude-blocked.js ต่อจาก owner-claude-group.js', all(pos) and pos[0].start() < pos[1].start() < pos[2].start())

ITEMS = [
  {'id': 20, 'at': '2026-12-30T00:20:00Z', 'source': 'claude', 'kind': 'migration', 'title': '[หลังร้าน] งานแก้รอบซิงก์ช้า (วันที่ 6)', 'detail': 'รอคนกดยืนยัน', 'ref': '330', 'status': 'blocked'},
  {'id': 19, 'at': '2026-12-30T00:10:00Z', 'source': 'claude', 'kind': 'fix', 'title': '[หลังร้าน] งานแก้รอบซิงก์ช้า (เก่า)', 'ref': '330', 'status': 'blocked'},
  {'id': 18, 'at': '2026-12-30T00:30:00Z', 'source': 'claude', 'kind': 'fix', 'title': 'งาน 400 เสร็จแล้ว', 'ref': '400', 'status': 'done'},
  {'id': 17, 'at': '2026-12-30T00:05:00Z', 'source': 'claude', 'kind': 'fix', 'title': 'งาน 400 ติด', 'ref': '400', 'status': 'blocked'},
  {'id': 16, 'at': '2026-12-30T00:04:00Z', 'source': 'ddl', 'kind': 'migration', 'title': 'ddl blocked?', 'status': 'blocked'},
  {'id': 15, 'at': '2026-12-30T00:03:00Z', 'source': 'claude', 'kind': 'note', 'title': 'ไอเดีย <b>', 'status': 'done'},
]
STUB = """<script>
var CLA = { data: null }; var COPIED = null;
Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { COPIED = t; return Promise.resolve(); } } });
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
function claTime(t) { return 'HH'; }
function claPage() { return '<section><div class="cla-pend">P</div><h3>บันทึกรายวัน</h3><ul>' + CLA.data.items.map(x => '<li>' + esc(x.title) + '</li>').join('') + '</ul></section>'; }
</script>"""
with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context()
    pg = ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('about:blank')
    pg.set_content('<html><body><div id="m"></div>' + STUB + '<script>' + src + '</script></body></html>')
    pg.evaluate('items => { CLA.data = { items: items } }', ITEMS)
    out = pg.evaluate('claPage()')
    ids = pg.evaluate('OC_CLAUDE_BLOCKED.blocked(CLA.data.items).map(x => x.id)')
    ok('งานติดขัดของ Claude ที่ยังไม่เสร็จ = 1 งาน (บรรทัดล่าสุดของ #330)', ids == [20], ids)
    ok('กล่องอยู่หลังกล่องรออนุมัติ ก่อน "บันทึกรายวัน"', 0 < out.find('cla-wait') < out.find('<h3>บันทึกรายวัน</h3>') and out.find('cla-pend') < out.find('cla-wait'), out[:300])
    ok('หัวกล่องบอกจำนวน', 'รอคุณอยู่หน้าจอ (1)' in out)
    ok('ข้อความให้พิมพ์บอก Claude (ตัดป้าย [หลังร้าน])', 'ขึ้นระบบงาน 330 — งานแก้รอบซิงก์ช้า (วันที่ 6)' in out, out)
    ok('ไม่แสดงงานที่เสร็จทีหลัง (#400) และของฐานข้อมูล', 'งาน 400 ติด' not in out.split('<h3>บันทึกรายวัน</h3>')[0] and 'ddl blocked?' not in out.split('<h3>บันทึกรายวัน</h3>')[0])
    ok('บันทึกรายวันเดิมยังครบ', out.split('<h3>บันทึกรายวัน</h3>')[1].count('<li>') == 6)
    pg.evaluate('document.getElementById("m").innerHTML = claPage()')
    pg.click('[data-cla-copy]')
    pg.wait_for_timeout(200)
    ok('ปุ่มคัดลอก: ได้ข้อความ + ป้ายเปลี่ยน', pg.evaluate('COPIED') == 'ขึ้นระบบงาน 330 — งานแก้รอบซิงก์ช้า (วันที่ 6)' and 'คัดลอกแล้ว' in pg.inner_text('[data-cla-copy]'))
    pg.evaluate('CLA.data = { items: [{id:1, at:"2026-12-30T00:00:00Z", source:"claude", kind:"fix", title:"A", status:"done"}] }')
    plain = '<section><div class="cla-pend">P</div><h3>บันทึกรายวัน</h3><ul><li>A</li></ul></section>'
    ok('ไม่มีงานติดขัด = หน้าเหมือนเดิมทุกตัวอักษร', pg.evaluate('claPage()') == plain)
    ok('ไม่มี error', not errs, errs)
    b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
