# CMS Connect Claude: รวมรายการ "ฐานข้อมูล (จดอัตโนมัติ)" ที่เกิดพร้อมกันเป็นบรรทัดเดียว (23 ธ.ค. 2569 · js/owner-claude-group.js)
#  รายการ ddl ติดกัน + เวลาเดียวกัน = 1 บรรทัด · คนละเวลา/คั่นด้วยงานของ Claude = แยก · ขณะปิดตัวใดตัวหนึ่ง = ทั้งกลุ่มเตือน
#  ข้อมูลจริงใน CLA.data.items ไม่เปลี่ยนหลังวาด · ปุ่มอนุมัติของ Claude ไม่หาย
# รัน: python3 tests/web/claude_group_test.py (ไม่ต้องมีเซิร์ฟเวอร์)
import json, re
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda f: open(f, encoding='utf-8').read()
html, src, page_js = rd('owner.html'), rd('js/owner-claude-group.js'), rd('js/owner-claude.js')

m1, m2 = re.search(r'js/owner-claude\.js\?v=', html), re.search(r'js/owner-claude-group\.js\?v=', html)
ok('owner.html โหลด owner-claude-group.js ต่อจาก owner-claude.js', m1 and m2 and m2.start() > m1.start())
ok('ไม่แก้ owner-claude.js (ห่อ claPage จากไฟล์ใหม่)', 'function claPage()' in page_js and 'claPage = function' in src)

T = '2026-12-20T03:11:52.874629+00:00'
ITEMS = [
  {'id': 9, 'at': '2026-12-20T04:00:00Z', 'source': 'claude', 'kind': 'fix', 'title': 'งาน A', 'status': 'pending_approval', 'while_off': False},
  {'id': 8, 'at': T, 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: REVOKE', 'detail': 'FUNCTION', 'status': 'done', 'while_off': False},
  {'id': 7, 'at': T, 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: CREATE FUNCTION', 'detail': 'private.wx_tick()', 'status': 'done', 'while_off': True},
  {'id': 6, 'at': T, 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: CREATE INDEX, CREATE TABLE', 'detail': 'public.login_wx · public.login_wx_pkey', 'status': 'done', 'while_off': False},
  {'id': 5, 'at': T, 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: ALTER TABLE', 'detail': 'public.login_wx', 'status': 'done', 'while_off': False},
  {'id': 4, 'at': '2026-12-20T02:00:00Z', 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: ALTER TABLE', 'detail': 'public.x', 'status': 'done', 'while_off': False},
  {'id': 3, 'at': '2026-12-20T01:00:00Z', 'source': 'claude', 'kind': 'note', 'title': 'งาน B', 'status': 'done', 'while_off': False},
  {'id': 2, 'at': '2026-12-20T00:00:00Z', 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: CREATE TABLE', 'detail': 'public.y', 'status': 'done', 'while_off': False},
]
STUB = """<script>
var CLA = { data: null }; var SEEN = null;
function claPage() { SEEN = CLA.data.items.map(x => Object.assign({}, x)); return '<ul>' + CLA.data.items.map(x => '<li data-id="' + x.id + '">' + x.title + '</li>').join('') + '</ul>'; }
</script>"""
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.set_content('<html><body>' + STUB + '<script>' + src + '</script></body></html>')
    pg.evaluate('items => { CLA.data = { items: items } }', ITEMS)
    out = pg.evaluate('claPage()')
    seen = pg.evaluate('SEEN'); after = pg.evaluate('CLA.data.items')
    ok('8 รายการ → 5 บรรทัด (4 คำสั่งชุดเดียวกันรวมเป็น 1)', len(seen) == 5, [x['title'] for x in seen])
    g = seen[1]
    ok('หัวข้อกลุ่มบอกจำนวนคำสั่ง', g['title'] == 'เปลี่ยนโครงสร้างฐานข้อมูล 4 คำสั่ง (ชุดเดียวกัน)' and g.get('grouped') == 4, g)
    ok('รายละเอียด: ชื่อที่เปลี่ยน (ไม่ซ้ำ · ไม่เอาคำว่า FUNCTION เปล่าๆ) + คำสั่ง', g['detail'] == 'ที่เปลี่ยน: private.wx_tick() · public.login_wx · public.login_wx_pkey\nคำสั่ง: REVOKE · CREATE FUNCTION · CREATE INDEX · CREATE TABLE · ALTER TABLE', g['detail'])
    ok('ตัวใดตัวหนึ่งทำขณะปิด = ทั้งกลุ่มขึ้นเตือน', g['while_off'] is True)
    ok('คนละเวลา / คั่นด้วยงานของ Claude = ไม่รวม', [x['id'] for x in seen] == [9, 8, 4, 3, 2] and seen[2]['title'].endswith('ALTER TABLE') and seen[4]['title'].endswith('CREATE TABLE'), [x['id'] for x in seen])
    ok('งานของ Claude (รออนุมัติ) ไม่ถูกแตะ', seen[0] == ITEMS[0])
    ok('ข้อมูลจริงในหน้าเหมือนเดิมหลังวาด (8 รายการ)', after == ITEMS)
    ok('ผลวาดผ่าน claPage เดิม', out.count('<li') == 5)
    pg.evaluate('CLA.data = { items: [] }')
    ok('ไม่มีรายการ = ไม่ล้ม', pg.evaluate('claPage()') == '<ul></ul>')
    ok('ไม่มี error', not errs, errs)
    b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
