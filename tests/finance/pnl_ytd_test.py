# Accounting › YTD P&L (14 ธ.ค. 2569 · เจ้าของร้าน: "ไม่มี Dashboard P&L YTD หรอ")
# ต้องใช้สูตรเดียวกับ Monthly P&L (window.PNLM) · เดือนปิดแล้วใช้ snapshot · เดือนก่อนนับเฉพาะลงบัญชีแล้ว · เดือนนี้รวมอนุมัติแล้ว · ประมาณการไม่รวม
import json, copy, re
from playwright.sync_api import sync_playwright
exec(open('tests/finance/pnl_page_test.py', encoding='utf-8').read().split('\nwith sync_playwright() as p:\n')[0])   # BASE, fx, ctx, login, ok, R, ERR
R.clear()
CUR = '2026-12'
def fix_for(m):
    d = copy.deepcopy(BASE); d.update({'month': m, 'current': m == CUR, 'past': m < CUR, 'finance': [], 'sales': [], 'unclassified': [], 'recurring': [], 'saved': [], 'history': [], 'payroll': {'closed': 0, 'total': 0, 'sent': 'posted'}})
    if m == '2026-11': d['finance'] = copy.deepcopy(BASE['finance']); d['sales'] = copy.deepcopy(BASE['sales'])   # รายรับ 36,346 · ลงบัญชี 23,400 · รออนุมัติ 700 (ไม่นับ) · BO 2,100
    if m == '2026-10': d['saved'] = [{'branch_code': 'B0001', 'status': 'closed', 'snapshot': {'lines': [{'group': 'rev', 'code': '4010', 'label': 'ยอดขาย', 'amount': 30000, 'source': 'sales'}, {'group': 'occupancy', 'code': '5201', 'label': 'ค่าเช่า', 'amount': 20000, 'source': 'fin'}], 'totals': {'revenue': 30000, 'cost': 20000, 'profit': 10000}}}]
    if m == CUR: d['finance'] = [fx({'branch_code': 'B0001', 'account_code': '5201', 'account_name': 'ค่าเช่าพื้นที่', 'pnl_group': 'occupancy', 'account_type': 'expense', 'state': 'approved', 'amount': 1000})]
    return d
CALLS = []
def fin2(r):
    q = r.request
    if 'action=pnl-month' in q.url:
        m = re.search(r'month=(\d{4}-\d{2})', q.url).group(1); CALLS.append(m)
        return r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': fix_for(m)}))
    return fin(r)
def ctx2(p, b, dev=None):
    c, pg = ctx(p, b, dev); c.unroute(SUPA + 'finance-api**'); c.route(SUPA + 'finance-api**', fin2)
    c.clock.set_fixed_time('2026-12-20T05:00:00Z')   # ข้อมูลตัวอย่าง = ปี 2569 (CUR ธ.ค.) → ตรึงนาฬิกา ไม่ล้มเมื่อขึ้นปีใหม่ (1 ม.ค. 2570)
    return c, pg
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx2(p, b); login(pg, 'tok_owner', '#acct/pnlytd'); pg.wait_for_timeout(2500)
    nav = pg.inner_text('body')
    ok('เมนู Accounting มี YTD P&L ต่อจาก Monthly P&L', pg.evaluate("(()=>{const a=MODS.find(x=>x.key==='acct').subs.map(x=>x.key);return a.indexOf('pnlytd')===a.indexOf('pnlm')+1})()"))
    ok('โหลดทุกเดือนของปี ม.ค.–ธ.ค. 2569 (12 เดือน)', len(set(CALLS)) == 12 and min(CALLS) == '2026-01' and max(CALLS) == CUR, sorted(set(CALLS)))
    c0 = pg.evaluate("PNLYTD.calc()")
    t = c0['tot']
    ok('กำไรสะสมทั้งบริษัท = ต.ค. (ล็อก 10,000) + พ.ย. (36,346 − 23,400 − BO 2,100) + ธ.ค. (อนุมัติแล้วยังไม่ปิดงาน ไม่หัก · 17 ธ.ค. 2569) = 20,846', t['profit'] == 20846 and t['revenue'] == 66346 and t['cost'] == 45500, t)
    nov = [r for r in c0['rows'] if r['month'] == '2026-11'][0]
    ok('พ.ย. (เดือนก่อน): รายการรออนุมัติ 700 ไม่นับ · Back Office 2,100 อยู่หมวด bo', nov['cost'] == 25500 and nov['groups']['bo'] == 2100 and nov['groups']['occupancy'] == 23000, nov)
    oct_ = [r for r in c0['rows'] if r['month'] == '2026-10'][0]
    ok('ต.ค. ปิดงบแล้ว: ใช้ตัวเลขที่ล็อก', oct_['profit'] == 10000)
    ok('กำไรสะสมรายเดือนต่อเนื่อง (ธ.ค. = 20,846)', c0['rows'][-1]['cum'] == 20846)
    ok('ตรงกับ Monthly P&L ของเดือนเดียวกัน (สูตรเดียว)', pg.evaluate("(()=>{const d=PNLYTD.Y.data['2026-11'],B=PNLM.build('2026-11',d);const s=PNLM.shown(d,B,'B0001');return s.totals.profit})()") == 36346 - 23400)
    v = pg.inner_text('#view')
    ok('หน้าจอ: กำไรสะสม + รายรับ/ค่าใช้จ่าย + ปิดงบแล้ว 1/12 เดือน', '20,846' in v and '66,346' in v and 'ปิดงบแล้ว 1/12 เดือน' in v, v[:400])
    ok('ตาราง: หมวด × เดือน + รวม YTD + % รายรับ + แถวกำไรสะสม', 'กำไรขาดทุนตามหมวด' in v and 'รวม YTD' in v and 'กำไรสะสม' in v and pg.locator('.yt-tbl').count() == 2)
    ok('ตารางหน่วย: สาขา + Back Office + ทั้งบริษัท', 'Back Office · ต้นทุนบริษัท' in v and 'ทั้งบริษัท' in v)
    pg.click('[data-a="ytU:_"]'); pg.wait_for_timeout(400)
    cb = pg.evaluate("PNLYTD.calc().tot")
    ok('เลือก Back Office: ต้นทุนบริษัท 2,100 (ไม่มีรายรับ)', cb['cost'] == 2100 and cb['revenue'] == 0, cb)
    pg.click('[data-a="ytU:*"]'); pg.wait_for_timeout(300)
    ok('มีกราฟรายเดือน (รายรับ ค่าใช้จ่าย กำไรสะสม)', pg.locator('.yt-chart rect.yt-rev').count() == 12 and pg.locator('.yt-chart polyline').count() == 1)
    r = pg.evaluate("(()=>{const x=PNLYTD.report();return {k:x.key,s:x.sheets.length,rows:x.sheets[0].rows.length}})()")
    ok('ส่งออกรายงานได้ (ตามหมวด + สาขา/Back Office)', r['k'] == 'PLYTD' and r['s'] == 2 and r['rows'] >= 5, r)
    pg.screenshot(path='/tmp/ytd.png', full_page=True)
    c.close()
    c, pg = ctx2(p, b, 'iPhone 13'); login(pg, 'tok_owner', '#acct/pnlytd'); pg.wait_for_timeout(2500)
    ok('มือถือ: ไม่ล้นจอ (ตารางเลื่อนในกรอบ)', pg.locator('.yt-hero').count() == 1 and pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
    c.close()
    c, pg = ctx2(p, b); login(pg, 'tok_staff', '#acct/pnlytd'); pg.wait_for_timeout(1500)
    ok('พนักงาน (ไม่มีสิทธิ์ pnl) ไม่เห็นเมนู YTD P&L', 'YTD P&L' not in pg.inner_text('body'))
    c.close(); b.close()
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
