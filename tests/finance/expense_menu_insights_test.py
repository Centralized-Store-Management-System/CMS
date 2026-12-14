# 14 ธ.ค. 2569 (เจ้าของร้าน): 1) รวมเมนูค่าใช้จ่ายเหลือเมนูเดียว  2) Accounting › Cost Insights วิเคราะห์ค่าใช้จ่ายจริง + AI
import json
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []; ST = {'role': 'owner', 'configured': True}
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
MS = ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']
def ser(vals): return dict(zip(MS, vals))
INS = {'months': MS, 'done': MS[:-1], 'last_month': '2026-11', 'current_month': '2026-12', 'data_points': 12,
  'total': {'months': ser([25000, 25500, 26000, 26500, 31000, 9000]), 'sales': ser([0, 0, 0, 0, 100000, 20000]), 'ratio': ser([None, None, None, None, 31.0, 45.0]),
            'last': 31000, 'base': 25750, 'diff': 5250, 'pct': 20.39, 'spread': 500, 'unusual': True, 'slope': 1300, 'forecast': 31300, 'enough': True},
  'groups': [{'key': 'salary', 'label': 'salary', 'months': ser([20000, 20500, 21000, 21500, 22000, 0]), 'last': 22000, 'base': 20750, 'diff': 1250, 'pct': 6.02, 'unusual': False, 'slope': 500, 'forecast': 22500, 'enough': True, 'current': 0},
             {'key': 'occupancy', 'label': 'occupancy', 'months': ser([5000, 5000, 5000, 5000, 9000, 9000]), 'last': 9000, 'base': 5000, 'diff': 4000, 'pct': 80, 'unusual': True, 'slope': 800, 'forecast': 9800, 'enough': True, 'current': 9000}],
  'accounts': [{'key': '5301|ค่าไฟฟ้า', 'label': '5301 ค่าไฟฟ้า', 'months': ser([5000, 5000, 5000, 5000, 9000, 9000]), 'last': 9000, 'base': 5000, 'diff': 4000, 'pct': 80, 'unusual': True, 'slope': 800, 'forecast': 9800, 'enough': True, 'current': 9000}],
  'units': [{'key': 'B0001', 'label': 'B0001', 'months': ser([5000] * 6), 'sales': ser([0, 0, 0, 0, 100000, 20000]), 'last': 9000, 'base': 5000, 'diff': 4000, 'pct': 80, 'enough': True, 'slope': 0, 'forecast': 0},
            {'key': 'BO:D04', 'label': 'Back Office · D04 HR', 'months': ser([20000] * 6), 'sales': None, 'last': 22000, 'base': 20750, 'diff': 1250, 'pct': 6, 'enough': True, 'slope': 0, 'forecast': 0}],
  'history': [{'id': 'h1', 'created_at': '2026-12-01T03:00:00Z', 'months': 12, 'question': 'ค่าไฟ', 'model': 'm'}]}
PLUS = {'projection': {'month': '2026-12', 'total': 34500, 'sure': 14500, 'base': 25750, 'diff': 8750, 'pct': 33.98, 'ap': {'n': 2, 'amount': 4200},
    'lines': [{'kind': 'actual', 'label': 'อนุมัติ / ลงบัญชีแล้ว', 'amount': 9000}, {'kind': 'pending', 'label': 'รออนุมัติ (เอกสาร 2 ใบ)', 'amount': 2500},
              {'kind': 'recurring', 'label': 'บิลประจำเดือนที่ยังไม่ออก (1 รายการ)', 'amount': 3000}, {'kind': 'estimate', 'label': 'เงินเดือน (HR ยังไม่ส่ง · ประมาณจากค่ากลางของบริษัท)', 'amount': 20000}]},
  'economics': {'branches': [{'key': 'B0001', 'ready': True, 'month': '2026-11', 'months': 2, 'days': 30, 'days_in': 30, 'coverage': 100, 'sales': 100000, 'sales_day': 3333.33, 'cups': 2000, 'cups_day': 66.67,
      'ticket': 50, 'no_cups': 0, 'cost_total': 58500, 'cost_per_cup': 29.25, 'cost_per_cup_median': 30, 'per_cup': {'material': 15, 'labor': 10, 'place': 4.25, 'franchise': 0, 'other': 0},
      'pct': {'material': 30, 'labor': 20, 'place': 8.5, 'franchise': 0, 'other': 0}, 'fixed': 29250, 'variable_pct': 30, 'be_month': 41785.71, 'be_day': 1392.86, 'be_cups_day': 28, 'margin_pct': 58.21, 'basis': 'median'},
      {'key': 'B0002', 'ready': False, 'reason': 'ยังไม่มียอดขายในเดือนที่มีค่าใช้จ่าย', 'months': 1}],
    'company': {'be_month': 56071.43, 'fixed': 39250, 'bo_fixed': 10000, 'variable_pct': 30, 'sales_run_rate': 100000}},
  'follow': {'items': [{'action': 'ตั้งเวลาแอร์', 'code': '5301', 'where': 'สาขาตลาด', 'save_min': 1000, 'save_max': 2000, 'base_month': '2026-10', 'base': 10000, 'now': 8500, 'saved': 1500, 'status': 'done'}],
    'waiting': 3, 'measured_month': '2026-11', 'since': '2026-10-20T05:13:00Z'},
  'quality': {'score': 4, 'of': 6, 'checks': [{'key': 'generic', 'ok': False, 'title': 'ค่าใช้จ่ายลงรหัสที่ชัดเจน', 'detail': '58% อยู่ในรหัสกว้าง (5900 ค่าใช้จ่ายอื่น)', 'fix': '#fin/accounts', 'fix_label': 'ผังบัญชี'},
    {'key': 'sales_days', 'ok': True, 'title': 'ปิดยอดรายวันครบทุกวัน', 'detail': 'ครบ', 'fix': '#acct/sales', 'fix_label': 'Daily Sales'},
    {'key': 'sales_mtd', 'ok': False, 'title': 'ปิดยอดเดือนนี้ถึงเมื่อวาน', 'detail': 'B0001 ปิดยอดแล้ว 3/13 วัน', 'fix': '#acct/sales', 'fix_label': 'Daily Sales'},
    {'key': 'cups', 'ok': True, 'title': 'บันทึกจำนวนแก้วตอนปิดยอด', 'detail': 'ok', 'fix': '#acct/sales', 'fix_label': 'Daily Sales'},
    {'key': 'bo_dept', 'ok': True, 'title': 'ค่าใช้จ่าย Back Office ระบุแผนก', 'detail': 'ok', 'fix': '#fin/expflow', 'fix_label': 'ค่าใช้จ่าย'},
    {'key': 'history', 'ok': True, 'title': 'ประวัติพอให้เทียบ (≥ 3 เดือน)', 'detail': 'มี 5 เดือน', 'fix': '', 'fix_label': ''}]}}
INS['plus'] = PLUS
CARD = {'v': 2, 'overview': {'headline': 'ค่าใช้จ่ายรวมสูงกว่าปกติ 20%', 'points': ['ค่าไฟพุ่ง 80%', 'เงินเดือนขึ้นตามปกติ'], 'confidence': 'กลาง', 'confidence_reason': 'มี 5 เดือน'},
  'expenses': {'points': ['ค่าเช่าน้ำไฟเป็นตัวขับหลัก'], 'unusual': [{'item': '5301 ค่าไฟฟ้า', 'detail': '9,000 เทียบปกติ 5,000'}], 'forecast': {'low': 29000, 'high': 32000, 'note': 'ตามแนวโน้ม'},
    'savings': [{'action': 'ตั้งเวลาแอร์', 'save_min': 1000, 'save_max': 2000, 'owner': 'ผู้จัดการสาขา', 'where': 'สาขาตลาด', 'risk': 'ลูกค้าร้อน'}]},
  'units': [{'key': 'B0001', 'comment': 'ค่าไฟสูงผิดปกติ', 'action': 'เช็กแอร์'}, {'key': 'BO:D04', 'comment': 'เงินเดือนตามแผน', 'action': ''}], 'data_needed': ['มิเตอร์ไฟแยกสาขา']}
ANS = {'id': 'n1', 'created_at': '2026-12-14T05:00:00Z', 'months': 12, 'question': '', 'model': 'm', 'answer': '## สรุปผู้บริหาร\n- ค่าไฟ **สูงขึ้น 80%**\n<script>window.__x=1</script>\n---\n| หมวด | ยอด |\n|---|---|\n| ค่าไฟ | 9,000 |\n## ทางลดค่าใช้จ่าย\n1. ตั้งเวลาแอร์'}
H = {'access-control-allow-origin': '*'}
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        b = json.loads(q.post_data or '{}'); POSTS.append(b)
        return J(ANS)
    if 'action=cost-insights' in q.url and 'item' not in q.url: return J({**INS, 'ai': {'configured': ST['configured'], 'provider': 'cloudflare', 'model': '@cf/openai/gpt-oss-120b'}, 'latest': ST.get('latest')})
    if 'action=session' in q.url:
        caps = {'admin': ST['role'] == 'owner', 'approve': ST['role'] == 'owner', 'write': ST['role'] == 'owner', 'request': True, 'read': True}
        return J({'company': {'name': 'PJD', 'environment': 'uat'}, 'actor': {'displayName': 'x', 'role': ST['role'], 'ref': 'owner' if ST['role'] == 'owner' else 'u:1'}, 'capabilities': caps})
    if 'action=expense-flow' in q.url: return J({'counts': {'todo': 0}, 'items': []})
    if 'action=documents' in q.url: return J({'items': [{'id': 'd1', 'document_number': 'BIL-202611-0001', 'document_type': 'bill', 'document_date': '2026-11-21', 'branch_code': 'B0001', 'department': '', 'grand_total': 20000, 'paid_total': 5000, 'partner_name': 'เจ้าของที่'}]})
    return J({})
def ctx(p, b, dev=None):
    c = b.new_context(**(p.devices[dev] if dev else {'viewport': {'width': 1366, 'height': 900}}), service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def go(pg, tok, h):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html' + h); pg.wait_for_timeout(3200)
ins = open('supabase/functions/finance-api/insights.ts', encoding='utf-8').read()
mig = open('supabase/migrations/20261214_fin_ai_insights_cron.sql', encoding='utf-8').read()
ok('AI: ใช้ Cloudflare Workers AI เมื่อตั้ง CF_ACCOUNT_ID + CF_AI_TOKEN (gpt-oss-120b)', 'CF_ACCOUNT_ID && CF_AI_TOKEN ? "cloudflare"' in ins and '/ai/v1/responses' in ins and '@cf/openai/gpt-oss-120b' in ins)
ok('อัตโนมัติรายวัน: pg_cron + กุญแจลับตรวจทุกครั้ง', "cron.schedule('finance-ai-insights'" in mig and 'x-fin-cron' in mig and 'key !== String(k.key)' in ins and 'revoke all on private.fin_cron' in mig)
ok('กันเรียกซ้ำ: ผลอัตโนมัติไม่เกิน 6 ชม. ใช้ของเดิม', "interval '6 hours'" in ins)
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. เมนูค่าใช้จ่ายเมนูเดียว ----------
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#fin/expflow')
    nav = pg.inner_text('#nav')
    ok('เมนู Finance: ไม่มี รายรับ / ลูกหนี้ และ รายจ่าย / เจ้าหนี้ แล้ว', 'รายรับ / ลูกหนี้' not in nav and 'รายจ่าย / เจ้าหนี้' not in nav, nav[:400])
    ok('เมนู Finance: "ค่าใช้จ่าย" เมนูเดียว', 'ค่าใช้จ่าย (เบิก–เคลียร์ · บิล)' in nav)
    ok('Owner: ปุ่ม ＋ บิลผู้ขาย + ＋ ขอเบิกใหม่', pg.locator('[data-go="#expense/new"]').count() >= 1 and pg.locator('[data-go="#expflow/new"]').count() >= 1)
    pg.click('#ffTabs [data-tab="ap"]'); pg.wait_for_timeout(700)
    v = pg.inner_text('#ffList')
    ok('แท็บค้างจ่าย: เห็นบิลที่ค้าง + ยอดค้าง', 'BIL-202611-0001' in v and '15,000' in v, v[:300])
    c.close()
    ST['role'] = 'staff'
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#fin/expflow')
    ok('Staff: ไม่เห็นปุ่มบิลผู้ขาย / แท็บค้างจ่าย', pg.locator('[data-go="#expense/new"]').count() == 0 and pg.locator('#ffTabs [data-tab="ap"]').count() == 0)
    c.close(); ST['role'] = 'owner'
    # ---------- 2. Cost Insights ----------
    for dev in [None, 'iPhone 13']:
        w = ' มือถือ' if dev else ''
        c, pg = ctx(p, b, dev); go(pg, 'tok_owner', '#acct/insights')
        v = pg.inner_text('#view')
        ok(f'Cost Insights{w}: เมนูย่อยต่อจาก Monthly P&L · YTD P&L', pg.evaluate("(MODS.find(m=>m.key==='acct').subs||[]).map(s=>s.key).join(',')").endswith('pnlm,pnlytd,insights'))
        ok(f'Cost Insights{w}: ค่าใช้จ่ายจริง เทียบค่ากลางของบริษัทเอง + คาดการณ์', '31,000' in v and 'ค่ากลางของบริษัทเอง' in v and 'คาดการณ์เดือนหน้า' in v, v[:400])
        ok(f'Cost Insights{w}: จุดผิดปกติ (ค่าไฟ) + ตามสาขา/แผนก', '5301 ค่าไฟฟ้า' in v and 'Back Office · D04 HR' in v)
        ok(f'Cost Insights{w}: กราฟ 6 เดือน', pg.locator('.ci-col').count() == 6)
        ok(f'Cost Insights{w}: ไม่ล้นจอ', pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        if not dev:
            ai = [x for x in POSTS if x.get('action') == 'cost-insights.ai']
            ok('AI อัตโนมัติ: เปิดหน้าแล้ววิเคราะห์ให้เองโดยไม่ต้องกด (ยังไม่มีผล)', ai and ai[0].get('auto') is True and ai[0].get('question') == '', ai)
            ok('AI อัตโนมัติ: ไม่มีปุ่มใหญ่ให้กด · ใช้ Cloudflare', pg.locator('.ci-ai .btn.primary').count() == 0 and 'Cloudflare' in pg.inner_text('.ci-ai'))
            pg.click('.ci-more summary'); pg.fill('#ciQ', 'ค่าไฟสาขาไหนควรลดก่อน'); pg.click('[data-a="ciAI"]'); pg.wait_for_timeout(1500)
            ai = [x for x in POSTS if x.get('action') == 'cost-insights.ai']
            ok('ถามเพิ่ม (ไม่บังคับ): ส่งคำถาม + ช่วงเดือน', ai[-1].get('question') == 'ค่าไฟสาขาไหนควรลดก่อน' and ai[-1].get('months') == 12 and not ai[-1].get('auto'), ai[-1:])
            a = pg.inner_text('.ci-ans')
            ok('AI: แสดงผลเป็นหัวข้อ/รายการ', pg.locator('.ci-ans h4').count() == 2 and pg.locator('.ci-ans li').count() == 2 and 'สูงขึ้น 80%' in a, a[:200])
            ok('AI: ตารางจาก AI แสดงเป็นตาราง', pg.locator('.ci-ans table tr').count() == 2 and '|' not in pg.inner_text('.ci-ans'))
            ok('AI: ข้อความจาก AI ไม่รันเป็นสคริปต์', pg.evaluate("window.__x") is None and pg.locator('.ci-ans script').count() == 0)
            ok('AI: มีประวัติผลวิเคราะห์ก่อนหน้า', 'ผลวิเคราะห์ก่อนหน้า' in pg.inner_text('#view'))
            ok('Export: Excel / PDF', pg.locator('#rx-bar [data-rx="pdf"]').count() == 1)
            pg.screenshot(path='/tmp/ci_desk.png', full_page=True)
        else: pg.screenshot(path='/tmp/ci_m.png', full_page=True)
        c.close()
    # ผลอัตโนมัติยังใหม่ (< 1 วัน) → แสดงเลย ไม่เรียก AI ซ้ำ
    import datetime
    # ผลแบบข้อความเดิม (ก่อนมีการ์ด) แม้ยังใหม่ → วิเคราะห์ใหม่ให้เป็นการ์ดทันที (เจ้าของร้าน: "AI ไม่เห็นเป็น Card")
    ST['latest'] = {**ANS, 'id': 'old1', 'created_by': 'system', 'created_at': datetime.datetime.utcnow().isoformat() + 'Z'}
    n1 = len([x for x in POSTS if x.get('action') == 'cost-insights.ai'])
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#acct/insights'); pg.wait_for_timeout(800)
    ok('ผลข้อความเดิมยังใหม่ → วิเคราะห์ใหม่อัตโนมัติ (auto)', any(x.get('auto') for x in POSTS[n1:] if x.get('action') == 'cost-insights.ai'), POSTS[n1:])
    c.close()
    ST['latest'] = {**ANS, 'id': 'auto1', 'created_by': 'system', 'created_at': datetime.datetime.utcnow().isoformat() + 'Z', 'answer': json.dumps(CARD, ensure_ascii=False)}
    n0 = len([x for x in POSTS if x.get('action') == 'cost-insights.ai'])
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#acct/insights'); pg.wait_for_timeout(800)
    t = pg.inner_text('.ci-ai')
    ok('ผลอัตโนมัติยังใหม่: แสดงทันที ไม่เรียก AI ซ้ำ', 'ค่าใช้จ่ายรวมสูงกว่าปกติ 20%' in t and len([x for x in POSTS if x.get('action') == 'cost-insights.ai']) == n0)
    ok('การ์ด AI 4 ใบ: ภาพรวม · ค่าใช้จ่าย · รายสาขา · ติดตามผล', pg.locator('.ci-ac').count() == 4 and 'ติดตามผลคำแนะนำ' in t and 'ลดได้ตามคาด' in t and 'ลดได้จริง 1,500 บาท' in t and all(k in t for k in ['วิเคราะห์ภาพรวม', 'วิเคราะห์ค่าใช้จ่าย', 'รายสาขา และ Back Office']), t[:300])
    ok('การ์ดค่าใช้จ่าย: ผิดปกติ + คาดการณ์ + ทางลด (บาท/เดือน · ผู้รับผิดชอบ)', '5301 ค่าไฟฟ้า' in t and '29,000 – 32,000' in t and 'ตั้งเวลาแอร์' in t and '1,000–2,000 บาท/เดือน' in t and 'ผู้จัดการสาขา' in t)
    ok('การ์ดรายสาขา: ตัวเลขจากระบบ + ความเห็น AI ต่อหน่วย', pg.locator('.ci-unit').count() == 2 and 'ค่าไฟสูงผิดปกติ' in t and 'Back Office · D04 HR' in t and '→ เช็กแอร์' in t)
    v = pg.inner_text('#view')
    ok('เดือนนี้จะจบที่: ยอดรวม + แยก ยืนยันแล้ว/รออนุมัติ/บิลประจำ/ประมาณ + ค้างจ่ายผู้ขาย', '34,500' in v and 'ยืนยันแล้ว/อยู่ในระบบ 14,500' in v and 'ประมาณเพิ่ม 20,000' in v and pg.locator('.cip-lines li').count() == 4 and 'ค้างจ่ายผู้ขาย 2 ใบ' in v, v[:600])
    ok('จุดคุ้มทุน: บาท/วัน + แก้ว/วัน + ส่วนเผื่อ · ต้นทุนต่อแก้ว', '1,393 บาท/วัน' in v and '≈ 28 แก้ว' in v and 'ยอดขายลดได้อีก 58.21%' in v and 'ต้นทุน/แก้ว 29.25' in v and 'เหลือ/แก้ว 20.75' in v and '(ปกติ 30.00)' in v)
    ok('สาขาที่ข้อมูลไม่พอ: บอกเหตุผล ไม่คำนวณมั่ว · ทั้งบริษัทรวม Back Office', 'ยังไม่มียอดขายในเดือนที่มีค่าใช้จ่าย' in v and 'ต้องมียอดขาย ≥ 56,071 บาท/เดือน' in v)
    ok('ความครบของข้อมูล 4/6 + ปุ่มไปแก้เฉพาะข้อที่ยังไม่ครบ', '4/6' in v and pg.locator('.cip-ql li.warn a').count() == 2 and pg.locator('.cip-ql li.ok a').count() == 0)
    pg.screenshot(path='/tmp/ci_cards.png', full_page=True)
    for dev in ['iPhone 13']:
        c2, pg2 = ctx(p, b, dev); go(pg2, 'tok_owner', '#acct/insights'); pg2.wait_for_timeout(800)
        ok('การ์ด มือถือ: ไม่ล้นจอ', pg2.locator('.ci-ac').count() == 4 and pg2.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        pg2.screenshot(path='/tmp/ci_cards_m.png', full_page=True); c2.close()
    c.close(); ST['latest'] = None
    ST['configured'] = False
    c, pg = ctx(p, b); go(pg, 'tok_owner', '#acct/insights')
    ok('AI ยังไม่ตั้งค่า: บอกให้ตั้ง Cloudflare (CF_ACCOUNT_ID / CF_AI_TOKEN) · ตัวเลขยังแสดง', 'CF_ACCOUNT_ID' in pg.inner_text('#view') and pg.locator('[data-a="ciAI"]').count() == 0 and '31,000' in pg.inner_text('#view'))
    c.close()
    c, pg = ctx(p, b); go(pg, 'tok_mgrhr', '#acct/insights')
    ok('Manager: ไม่เห็น Cost Insights', 'Cost Insights' not in pg.inner_text('body'))
    c.close()
    b.close()
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
