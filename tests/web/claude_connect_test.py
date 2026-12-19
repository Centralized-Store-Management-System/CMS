# Owner App › Connections › CMS Connect Claude (18 ธ.ค. 2569 · เจ้าของร้าน)
#  สวิตช์เปิด/ปิด Claude (ปิดต้องมีเหตุผล) · บันทึกงานรายวัน 4 แหล่ง · เฉพาะ Owner (เมนู + เซิร์ฟเวอร์)
#  ฐานข้อมูล: ตารางผ่าน Edge Function เท่านั้น · ตัวจดการเปลี่ยนโครงสร้างฐานข้อมูลอัตโนมัติ · ข้อตรวจ IT Monitor · GitHub ไม่ให้ merge ตอนปิด
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
rd = lambda f: open(f, encoding='utf-8').read()

mig, fn, own, page, wf, agents = (rd('supabase/migrations/20261219_ai_agent_connect.sql'), rd('supabase/functions/ai-agent-api/index.ts'),
    rd('js/owner.js'), rd('js/owner-claude.js'), rd('.github/workflows/ai-switch.yml'), rd('AGENTS.md'))
ok('ตาราง 2 ตาราง: RLS เปิด + ปิดสิทธิ์ anon/authenticated', mig.count('enable row level security') == 2 and 'revoke all on public.ai_agent_state, public.ai_agent_activity from anon, authenticated' in mig)
ok('ตัวจดการเปลี่ยนโครงสร้างฐานข้อมูล: event trigger + พลาดไม่ทำงานจริงล้ม', 'create event trigger ai_ddl_audit on ddl_command_end' in mig and 'exception when others then null' in mig)
ok('จดว่าเกิดขณะปิดหรือไม่ (while_off) + ข้อตรวจ AI_WHILE_OFF เข้า IT Monitor', "'AI_WHILE_OFF'" in mig and 'private.iam_cycle_findings() || private.ai_agent_findings()' in mig)
ok('ฟังก์ชันในฐานข้อมูล: search_path ว่าง + ปิดสิทธิ์', mig.count("set search_path = ''") == 4 and 'from public, anon, authenticated' in mig)
ok('API: Owner เท่านั้น (ตรวจที่เซิร์ฟเวอร์) · สถานะสาธารณะส่งแค่ เปิด/ปิด', 'u.role !== "owner") throw new HttpError(403' in fn and re.search(r'data: \{ enabled: !!\(s && s\.enabled\), changed_at', fn))
ok('API: ปิดต้องมีเหตุผล · จดการเปิด/ปิดทุกครั้ง', 'กรุณาระบุเหตุผลที่ปิด' in fn and "values ('switch', 'switch'" in fn)
ok('เมนู Connections › CMS Connect Claude เฉพาะ Owner', "['claude', 'CMS Connect Claude'" in own and re.search(r"OC_OWNER_ONLY = \[[^\]]*'claude'", own))
ok('owner.html โหลด owner-claude.js', 'js/owner-claude.js?v=' in rd('owner.html'))
ok('GitHub: ล้ม PR ที่มีงานของ Claude ขณะปิด', 'ai-agent-api?action=status' in wf and 'Claude-Session' in wf and 'exit 1' in wf)
dec = rd('supabase/migrations/20261219_ai_agent_decide.sql')
ok('อนุมัติ/ไม่อนุมัติ: สถานะ approved / rejected + ผู้ตัดสิน + หมายเหตุ', "'approved', 'rejected'" in dec and 'decided_by' in dec and 'decision_note' in dec and "'owner'" in dec)
ok('API decide: Owner · เฉพาะรายการรออนุมัติของ Claude · ไม่อนุมัติต้องมีเหตุผล · จดเป็นรายการ owner', 'action === "decide"' in fn and 'รายการนี้ตัดสินใจไปแล้ว' in fn and 'กรุณาระบุเหตุผลที่ไม่อนุมัติ' in fn and "values ('owner', 'approval'" in fn)
ok('AGENTS.md: กติกาตรวจสวิตช์ก่อนเขียน + จดงาน', 'private.ai_agent_enabled()' in agents and 'private.ai_log(' in agents)

ST = {'enabled': True, 'posts': [], 'hdr': []}
ITEMS = [
  {'id': 3, 'at': '2026-12-18T15:30:00Z', 'source': 'claude', 'kind': 'fix', 'title': 'กันชุดทดสอบยิงเข้า Supabase จริง', 'detail': 'ลดคำขอ ~19,000/วัน', 'ref': '278', 'status': 'done', 'while_off': False},
  {'id': 2, 'at': '2026-12-18T15:20:00Z', 'source': 'ddl', 'kind': 'migration', 'title': 'เปลี่ยนโครงสร้างฐานข้อมูล: CREATE TABLE', 'detail': 'public.ai_agent_state', 'ref': None, 'status': 'done', 'while_off': True},
  {'id': 1, 'at': '2026-12-18T15:10:00Z', 'source': 'claude', 'kind': 'approval', 'title': 'ลบประวัติงานตั้งเวลา', 'detail': None, 'ref': '279', 'status': 'pending_approval', 'while_off': False}]
def api(route):
    rq = route.request; ST['hdr'].append(rq.headers.get('x-cms-session'))
    H = {'access-control-allow-origin': '*'}
    if rq.method == 'OPTIONS': return route.fulfill(status=204, headers={**H, 'access-control-allow-headers': '*'})
    if rq.method == 'POST':
        b = json.loads(rq.post_data or '{}'); ST['posts'].append(b)
        if b.get('action') == 'decide':
            ITEMS[2]['status'] = b['decision']; ITEMS[2]['decision_note'] = b.get('note')
            return route.fulfill(status=200, headers=H, content_type='application/json', body=json.dumps({'ok': True, 'data': {'id': b['id'], 'status': b['decision']}}))
        ST['enabled'] = b['enabled']
        return route.fulfill(status=200, headers=H, content_type='application/json', body=json.dumps({'ok': True, 'data': {'enabled': ST['enabled']}}))
    day = (re.search(r'day=([\d-]+)', rq.url) or [None, '2026-12-18'])[1]
    data = {'state': {'enabled': ST['enabled'], 'reason': None if ST['enabled'] else 'พักก่อน', 'changed_by': 'Owner', 'changed_at': '2026-12-18T14:00:00Z'}, 'day': day,
            'days': [{'day': '2026-12-18', 'n': 3, 'claude': 2, 'ddl': 1, 'deploy': 0, 'switch': 0, 'pending': 1, 'while_off': 1}, {'day': '2026-12-17', 'n': 0, 'claude': 0, 'ddl': 0, 'deploy': 0, 'switch': 0, 'pending': 0, 'while_off': 0}],
            'items': ITEMS if day == '2026-12-18' else [], 'pending': [x for x in ITEMS if x['status'] == 'pending_approval'],
            'decided': [x for x in ITEMS if x['status'] in ('approved', 'rejected')]}
    route.fulfill(status=200, headers=H, content_type='application/json', body=json.dumps({'ok': True, 'data': data}))
def ctx(b, tok):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.add_init_script('window.__OS_TEST = true;')
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort()); c.route('**/cdn.jsdelivr.net/**', lambda r: r.abort())
    c.route(SUPA + '**', lambda r: api(r) if 'ai-agent-api' in r.request.url else (r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, content_type='application/json', body='{"ok":true,"data":{}}')))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css')
    if tok: pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg
def open_claude(pg):
    pg.goto(BASE + 'owner.html#claude'); pg.wait_for_timeout(4000)
    if pg.locator('.oc-land [data-land=it]').count(): pg.click('.oc-land [data-land=it]'); pg.wait_for_timeout(1500)
    if pg.locator('[data-oc=claude]').count(): pg.evaluate("ocGo('claude')"); pg.wait_for_timeout(1500)

with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b, 'tok_owner'); open_claude(pg)
    nav = pg.locator('.oc-side').inner_text() if pg.locator('.oc-side').count() else ''
    ok('Owner: เมนู CMS Connect Claude อยู่ในกลุ่ม Connections', pg.locator('[data-oc=claude]').count() == 1 and nav.index('Connections') < nav.index('CMS Connect Claude') < nav.index('Setup'), nav[:300])
    t = pg.inner_text('#oc-main') if pg.locator('#oc-main').count() else pg.inner_text('body')
    ok('สถานะเปิด + คำอธิบาย เปิด / ปิด / ตัดสิทธิ์ถาวร', 'เปิดอยู่' in t and 'เปิด (ON)' in t and 'ปิด (OFF)' in t and 'ตัดสิทธิ์ถาวร' in t, t[:300])
    ok('บันทึกวันนี้: 3 รายการ แยกแหล่ง Claude / ฐานข้อมูล (จดอัตโนมัติ) + ลิงก์งาน #278', pg.locator('.cla-list li').count() >= 3 and 'ฐานข้อมูล (จดอัตโนมัติ)' in t and pg.locator('a[href$="/pull/278"]').count() == 1)
    ok('รายการที่เกิดขณะปิด ติดป้าย "ทำขณะปิด" + รออนุมัติแสดงแยก', 'ทำขณะปิด' in t and 'รอคุณอนุมัติ (1)' in t)
    ok('งานรออนุมัติมีปุ่ม อนุมัติ / ไม่อนุมัติ (เฉพาะกล่องรออนุมัติ + รายการวันนี้)', pg.locator('[data-cla-ok="1"]').count() >= 1 and pg.locator('[data-cla-no="1"]').count() >= 1 and pg.locator('[data-cla-ok="3"]').count() == 0)
    ANS = ['  ']
    def dlg(d): d.accept(ANS.pop(0)) if d.type == 'prompt' and ANS else d.accept()
    pg.on('dialog', dlg)
    pg.locator('.cla-pend [data-cla-no="1"]').click(); pg.wait_for_timeout(600)
    ok('ไม่อนุมัติโดยไม่ใส่เหตุผล → ไม่ส่ง', not [x for x in ST['posts'] if x.get('action') == 'decide'])
    ANS.append('ใช้รหัส 5302 ค่าโทรศัพท์')
    pg.locator('.cla-pend [data-cla-ok="1"]').click(); pg.wait_for_timeout(1200)
    pg.remove_listener('dialog', dlg)
    dz = [x for x in ST['posts'] if x.get('action') == 'decide']
    ok('อนุมัติพร้อมหมายเหตุ → ส่ง decide approved + หมายเหตุ', dz and dz[-1] == {'action': 'decide', 'id': 1, 'decision': 'approved', 'note': 'ใช้รหัส 5302 ค่าโทรศัพท์'}, dz[-1:])
    t2 = pg.inner_text('#oc-main')
    ok('หลังอนุมัติ: กล่องรออนุมัติหาย · ย้ายไป "ตัดสินใจแล้ว" + หมายเหตุ', 'รอคุณอนุมัติ' not in t2 and 'ตัดสินใจแล้ว' in t2 and pg.locator('.cla-list .badge', has_text='อนุมัติแล้ว').count() >= 1, t2[:600])
    ST['posts'].clear()
    pg.on('dialog', lambda d: d.accept('') if d.type == 'prompt' else d.accept())
    pg.click('#cla-sw'); pg.wait_for_timeout(500)
    ok('ปิดโดยไม่ใส่เหตุผล → ไม่ส่ง', not [x for x in ST['posts'] if x.get('action') == 'toggle'])
    c.close()
    c, pg = ctx(b, 'tok_owner'); open_claude(pg)
    pg.on('dialog', lambda d: d.accept('ตรวจงานก่อน') if d.type == 'prompt' else d.accept())
    pg.click('#cla-sw'); pg.wait_for_timeout(1200)
    ITEMS[2]['status'] = 'pending_approval'
    ok('ปิดพร้อมเหตุผล → ส่ง toggle enabled=false + session Owner', ST['posts'] and ST['posts'][-1] == {'action': 'toggle', 'enabled': False, 'reason': 'ตรวจงานก่อน'} and 'tok_owner' in ST['hdr'], ST['posts'][-1:])
    ok('หน้าแสดงสถานะปิด', 'ปิดอยู่' in pg.inner_text('#oc-main') and pg.locator('#cla-sw.on').count() == 0)
    pg.click('#cla-sw'); pg.wait_for_timeout(1200)
    ok('เปิดกลับ (ยืนยัน) → enabled=true', ST['posts'][-1]['enabled'] is True)
    pg.click('.cla-days [data-day="2026-12-17"]'); pg.wait_for_timeout(800)
    ok('เลือกวันอื่น → ขอข้อมูลวันนั้น', 'วันนี้ยังไม่มีรายการ' in pg.inner_text('#oc-main'))
    c.close()
    c, pg = ctx(b, 'tok_admin'); pg.goto(BASE + 'owner.html'); pg.wait_for_timeout(4000)
    ok('บัญชีที่ไม่ใช่ Owner ไม่เห็นเมนู CMS Connect Claude', pg.locator('[data-oc=claude]').count() == 0)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
