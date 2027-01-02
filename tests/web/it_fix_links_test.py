# ระบบ IT › Background IT Monitor: ปุ่ม "ไปหน้าที่ต้องแก้ ›" ต่อท้ายข้อค้นพบ (2 ม.ค. 2570 · js/it-fix-links.js)
#  รหัสที่รู้จัก = มีลิงก์ข้ามแอปไปหลังร้าน (index.html?from=owner#…) · รหัสอื่น = ไม่มีปุ่ม · ไม่มีรหัสที่รู้จัก/ไม่มีข้อค้นพบ = หน้าเดิมทุกตัวอักษร
#  ปลายทางทุกลิงก์ต้องมีจริง (เมนู/เมนูย่อยของหลังร้าน · หน้า Finance)
# รัน: python3 tests/web/it_fix_links_test.py (ไม่ต้องมีเซิร์ฟเวอร์)
import re
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda f: open(f, encoding='utf-8').read()
html = rd('owner.html')
pos = [re.search(r'<script src="js/%s\?v=' % f, html) for f in ('it-ai\\.js', 'it-fix-links\\.js')]
ok('owner.html โหลด it-fix-links.js ต่อจาก it-ai.js', all(pos) and pos[0].start() < pos[1].start())

STUB = """<script>
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
const empty = t => `<p class="empty">${t}</p>`;
const ocDot = s => `<span class="oc-dot ${s}"></span>`;
const ocChip = s => `<span class="chip ${s}">${s}</span>`;
</script>"""
F = [
  {'level': 'warning', 'code': 'OT_WORKTIME_MISMATCH', 'title': 'OT ไม่ตรง', 'detail': '2 รายการ', 'action': 'ตรวจที่ Payroll'},
  {'level': 'info', 'code': 'IAM_CYCLE_SLOW', 'title': 'ช้า <b>', 'detail': 'x', 'action': 'y'},
  {'level': 'critical', 'code': 'FA_GL_COST_DIFF', 'title': 'สินทรัพย์ไม่ตรง', 'detail': 'd', 'action': 'a'},
]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.set_content('<html><body>' + STUB + '<script>' + rd('js/it-ai.js') + '</script><script>window.ORIG = ocAiBackgroundHtml;</script><script>' + rd('js/it-fix-links.js') + '</script></body></html>')
    row = {'status': 'warning', 'risk_score': 30, 'checked_at': '2027-01-02T00:00:00Z', 'metrics': {}, 'findings': F}
    out = pg.evaluate('r => ocAiBackgroundHtml(r)', row)
    ok('OT ไม่ตรง → Payroll › Manage OT', 'href="index.html?from=owner#pay/otm"' in out, out)
    ok('สินทรัพย์ไม่ตรง → Finance › สินทรัพย์ถาวร', 'href="index.html?from=owner#fin/assets"' in out)
    ok('รหัสที่ไม่มีหน้าแก้ = ไม่มีปุ่ม (มีปุ่ม 2 ปุ่ม)', out.count('data-it-fix=') == 2, out.count('data-it-fix='))
    ok('ลำดับ + ข้อความเดิมครบ (escape เหมือนเดิม)', out.find('OT ไม่ตรง') < out.find('ช้า &lt;b&gt;') < out.find('สินทรัพย์ไม่ตรง') and 'ไม่มีข้อค้นพบ' not in out)
    ok('ส่วนอื่นของกล่องยังอยู่ (Risk Score · ปุ่มตรวจระบบ)', 'Risk Score 30/100' in out and 'data-ai-run-now' in out)
    same = lambda r: pg.evaluate('r => ocAiBackgroundHtml(r) === ORIG(r)', r)
    ok('ไม่มีรหัสที่รู้จัก = หน้าเดิมทุกตัวอักษร', same(dict(row, findings=[F[1]])))
    ok('ไม่มีข้อค้นพบ / ยังไม่มีรอบตรวจ = หน้าเดิม', same(dict(row, findings=[])) and pg.evaluate('ocAiBackgroundHtml(null) === ORIG(null)'))
    fix = pg.evaluate('IT_FIX_LINKS.FIX')
    ok('ไม่มี error', not errs, errs)
    b.close()

# ปลายทางต้องมีจริง: #<เมนู>/<เมนูย่อย> ของหลังร้าน · #fin/<หน้า> ของ Finance
import glob
js = '\n'.join(rd(f) for f in glob.glob('js/*.js'))
fin = rd('modules/finance/js/fin-core.js')
bad = []
for code, h in fix.items():
    m, _, s = h.lstrip('#').partition('/')
    if m == 'fin':
        if ("'%s'" % s) not in fin: bad.append(code)
    elif not re.search(r"key: *'%s'" % re.escape(m), js) or (s and not re.search(r"key: *'%s'" % re.escape(s), js)):
        bad.append(code)
ok('ปลายทางทุกลิงก์มีจริง (%d รหัส)' % len(fix), not bad, bad)
# รหัสในตารางต้องเป็นรหัสที่ฐานข้อมูลใช้จริง (กันพิมพ์ผิด)
sql = '\n'.join(rd(f) for f in glob.glob('supabase/migrations/*.sql'))
miss = [c for c in fix if ("'%s'" % c) not in sql]
ok('ทุกรหัสมีในข้อตรวจฝั่งฐานข้อมูล', not miss, miss)
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
