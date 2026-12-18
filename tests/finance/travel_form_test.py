# คำขอเดินทาง ออกแบบใหม่ (17 ธ.ค. 2569 · เจ้าของร้าน)
#  - จุดหมาย ค้นหาอำเภอ/จังหวัด (data/th-districts.json) · สถานที่ไม่บังคับ
#  - "เดินทางโดย" (เครื่องบิน · รถยนต์ น้ำมัน/ไฟฟ้า/แก๊ส · รถบัส · เรือ) แทนหัวข้อ → รายการในเอกสารตั้งชื่อให้เอง
#  - ผู้เดินทาง ค่าเริ่มต้น = ผู้เบิก · Owner / Controller เลือกพนักงานเพิ่ม (เซิร์ฟเวอร์ตรวจซ้ำ)
#  - ประมาณการ 3 ช่อง รวมเป็นยอดขอเบิก · ซ่อน จ่ายให้ / ใบกำกับ / หัก ณ ที่จ่าย · แนบ "เอกสารประกอบประชุม"
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, os, re, shutil, subprocess, tempfile
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []; POSTS = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda p: open(p, encoding='utf-8').read()
tv, idx, xm, ef, mig = rd('supabase/functions/finance-api/travel.ts'), rd('supabase/functions/finance-api/index.ts'), rd('supabase/functions/finance-api/exec-map.ts'), rd('supabase/functions/finance-api/expense-flow.ts'), rd('supabase/migrations/20261217220000_travel_meeting_file.sql')
geo = json.load(open('modules/finance/data/th-districts.json', encoding='utf-8'))

# ---------- 0. ข้อมูลอำเภอ/จังหวัด ----------
ok('ข้อมูล 77 จังหวัด + 928 อำเภอ/เขต (ระบุที่มา + สัญญาอนุญาต)', len(geo['p']) == 77 and len(geo['d']) == 928 and 'CC-BY-4.0' in geo['note'])
ok('มีอำเภอกะทู้ ภูเก็ต / เมืองนครศรีธรรมราช', any(d[1] == 'กะทู้' and d[0].startswith('83') for d in geo['d']) and any(p[1] == 'นครศรีธรรมราช' for p in geo['p']))

# ---------- 1. ฟังก์ชันจริงฝั่งเซิร์ฟเวอร์ ----------
STUB = r'''
const fail = (s: number, m: string) => { const e: any = new Error(m); e.status = s; throw e; };
const text = (v: unknown, m = 500) => String(v ?? '').trim().slice(0, m);
const date = (v: unknown, l: string) => { const s = text(v, 10); if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) fail(400, l + ' ไม่ถูกต้อง'); return s; };
let SELF: any = null; const db = () => null; type Tx = any; type User = any;
const sheetRows = async (_s: any, sheet: string) => sheet === 'พนักงาน' ? [{ id: 'E1', firstName: 'Pae', lastName: 'S', status: 'ประจำ' }, { id: 'E2', firstName: 'Kor', status: 'ประจำ' }] : [];
'''
src = re.sub(r'^import .*$', '', tv, flags=re.M)
js = STUB + src + r'''
const r: any = {};
const T = (f: () => any) => { try { return f(); } catch (e: any) { return 'ERR ' + e.status + ' ' + e.message; } };
const A = async (f: () => Promise<any>) => { try { return await f(); } catch (e: any) { return 'ERR ' + e.status + ' ' + e.message; } };
const base = { origin: 'อ.เมืองภูเก็ต จ.ภูเก็ต', origin_province: 'ภูเก็ต', destination: '', province: 'ภูเก็ต', district: 'อำเภอกะทู้', place: 'โรงแรม A', mode: 'plane', start_date: '2026-12-20', end_date: '2026-12-22', purpose: 'ประชุม', travelers: 'Pae S', traveler_ids: ['E1'] };
r.ok = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, estimate: { transport: 3000, lodging: 1500, allowance: 0 } } }));
r.noOrigin = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, origin: '', origin_province: '' } }));
r.badMode = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, mode: 'rocket' } }));
r.noEst = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, estimate: { transport: 0, lodging: 0, allowance: 0 } } }));
r.items = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, estimate_items: [{ code: '5901', name: 'ค่าขนส่ง', amount: 1000, note: '' }, { code: '5906', amount: 0 }, { code: '5907', amount: 400, note: 'x' }] } }));
r.itemsNoCode = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, estimate_items: [{ code: '', amount: 100 }] } }));
r.negEst = T(() => parseTravel({ expense_kind: 'travel', travel: { ...base, estimate: { transport: -5 } } }));
r.old = T(() => parseTravel({ expense_kind: 'travel', travel: { destination: 'เชียงใหม่', start_date: '2026-12-20', end_date: '2026-12-20', purpose: 'x', travelers: 'y' } }));
// applyTravel: ตรวจสิทธิ์เลือกผู้เดินทาง (tx จำลอง: ชีตผู้ใช้ u:S → E1)
const saved: any[] = [];
const tx: any = (s: TemplateStringsArray, ...v: any[]) => { const q = s.join('?');
  if (q.includes('update finance.documents')) { saved.push(v[1]); return Promise.resolve([]); }
  if (q.includes("r = 2")) return Promise.resolve([{ vals: ['id', 'username', 'name', 'role', 'empId'] }]);
  if (q.includes('as emp')) return Promise.resolve(v[2] === 'S' ? [{ emp: 'E1' }] : []);
  return Promise.resolve([]); };
tx.json = (x: any) => x;
const staff = { role: 'staff', cmsRole: 'staff', actorRef: 'u:S', displayName: 'pae_login' };
const owner = { role: 'owner', cmsRole: 'owner', actorRef: 'owner', displayName: 'Authority_Pae' };
const ctrl = { role: 'viewer', cmsRole: 'verifier', actorRef: 'u:H', displayName: 'h_x' };
const body = (ids: string[], names: string) => ({ expense_kind: 'travel', travel: { ...base, traveler_ids: ids, travelers: names } });
(async () => {
  r.staffOther = await A(() => applyTravel(tx, 'd1', 'expense', body(['E1', 'E2'], 'Pae S, Kor'), staff));
  r.staffSelf = await A(() => applyTravel(tx, 'd1', 'expense', body(['E1'], 'ชื่อปลอม'), staff)); r.staffSaved = saved[saved.length - 1];
  r.staffKeep = await A(() => applyTravel(tx, 'd1', 'expense', body(['E2', 'E1'], 'x'), staff, { traveler_ids: ['E1', 'E2'], travelers: 'Pae S, Kor' })); r.keepSaved = saved[saved.length - 1];
  r.ownerPick = await A(() => applyTravel(tx, 'd1', 'expense', body(['E2'], 'Kor'), owner)); r.ownerSaved = saved[saved.length - 1];
  r.ctrlPick = await A(() => applyTravel(tx, 'd1', 'expense', body(['E1', 'E2'], 'Pae S, Kor'), ctrl));
  r.pickFlags = [canPickTravelers(owner as any), canPickTravelers(ctrl as any), canPickTravelers({ role: 'verifier', cmsRole: 'verifier' } as any), canPickTravelers(staff as any), canPickTravelers({ role: 'manager', cmsRole: 'manager' } as any)];
  console.log(JSON.stringify(r));
})();
'''
f = os.path.join(tempfile.mkdtemp(), 'tv_test.ts'); open(f, 'w', encoding='utf-8').write(js)
out = subprocess.run(['deno', 'run', '--quiet', f] if shutil.which('deno') else ['node', f], capture_output=True, text=True)
try: T = json.loads(out.stdout.strip().splitlines()[-1])
except Exception: T = {}; print(out.stderr[:1500])
o = (T.get('ok') or {}).get('travel') or {}
ok('ข้อมูลเดินทางครบ: จังหวัด อำเภอ สถานที่ เดินทางโดย ผู้เดินทาง (รหัส) ประมาณการ', o.get('province') == 'ภูเก็ต' and o.get('district') == 'อำเภอกะทู้' and o.get('place') == 'โรงแรม A' and o.get('mode') == 'plane'
   and o.get('traveler_ids') == ['E1'] and o.get('estimate') == {'transport': 3000, 'lodging': 1500, 'allowance': 0} and o.get('destination') == 'อำเภอกะทู้ ภูเก็ต', T.get('ok'))
ok('ต้นทาง → ปลายทาง: เก็บต้นทาง + จังหวัดต้นทาง · ฟอร์มใหม่ไม่มีต้นทาง → 400', o.get('origin') == 'อ.เมืองภูเก็ต จ.ภูเก็ต' and o.get('origin_province') == 'ภูเก็ต' and str(T.get('noOrigin', '')).startswith('ERR 400'), T.get('noOrigin'))
ok('ประมาณการแยกหมวด: เก็บแถวที่มียอด (ตัดแถว 0) · ไม่มีหมวด → 400', [x['code'] for x in ((T.get('items') or {}).get('travel') or {}).get('estimate_items', [])] == ['5901', '5907'] and str(T.get('itemsNoCode', '')).startswith('ERR 400'), T.get('items'))
ok('วิธีเดินทางไม่อยู่ในรายการ → 400 · ประมาณการติดลบ → 400', str(T.get('badMode', '')).startswith('ERR 400') and str(T.get('negEst', '')).startswith('ERR 400'))
ok('ประมาณการเป็น 0 ทั้งหมด → ไม่เก็บ · เอกสารเดิม (ไม่มี mode) ยังอ่านได้', 'estimate' not in ((T.get('noEst') or {}).get('travel') or {'estimate': 1}) and ((T.get('old') or {}).get('travel') or {}).get('destination') == 'เชียงใหม่')
ok('สิทธิ์เลือกผู้เดินทาง: Owner · Finance/HR Controller ได้ · Staff/Manager ไม่ได้', T.get('pickFlags') == [True, True, True, False, False], T.get('pickFlags'))
ok('Staff ใส่คนอื่น → 403', str(T.get('staffOther', '')).startswith('ERR 403'), T.get('staffOther'))
ok('Staff ใส่ตัวเอง → ชื่อจากทะเบียนพนักงาน (แก้ชื่อเองไม่ได้)', (T.get('staffSaved') or {}).get('travelers') == 'Pae S' and (T.get('staffSaved') or {}).get('traveler_ids') == ['E1'], T.get('staffSaved'))
ok('Staff แก้คำขอที่ Owner ใส่หลายคนไว้ → คงรายชื่อเดิม', (T.get('keepSaved') or {}).get('travelers') == 'Pae S, Kor', T.get('keepSaved'))
ok('Owner / Controller เลือกพนักงานคนอื่นได้', (T.get('ownerSaved') or {}).get('traveler_ids') == ['E2'] and isinstance(T.get('ctrlPick'), dict))

# ---------- 2. ตรวจโค้ด ----------
ok('API travel.people ลงทะเบียน + Executive Access (expflow) + Staff/Manager/Viewer อ่านได้', '"travel.people": TV.travelPeople' in idx and '"travel.people": F("expflow")' in xm and idx.count('"travel.people"') >= 4)
ok('travel.people ส่งแค่ ชื่อ ชื่อเล่น ตำแหน่ง สาขา (ไม่ส่งเงินเดือน/เลขบัตร/โทร)', 'toEmp = (e: Record<string, string>): Emp => ({ id: e.id, name: empName(e), nickname: e.nickname || "", position: e.position || "", branch: e.branch || "" })' in tv
   and not re.search(r'idCard|rate|bankAcct|phone', tv.split('toEmp')[1].split('\n')[0]))
ok('อ่านชีตผู้ใช้เฉพาะ id + empId (ไม่โหลดคอลัมน์อื่น)', 'vals->>${iEmp}::int as emp' in tv and 'sheetRows(sql, "ผู้ใช้ระบบ (Users)")' not in tv)
ok('แนบ "เอกสารประกอบประชุม" (meeting): เซิร์ฟเวอร์ + ฐานข้อมูล', '"meeting"' in ef and "'meeting'" in mig)

# ---------- 3. หน้าจอ ----------
ST = {'role': 'owner', 'pick': True}
H = {'access-control-allow-origin': '*'}
PEOPLE = [{'id': 'E1', 'name': 'Pae S', 'nickname': 'แป๊ะ', 'position': 'Store Manager', 'branch': 'B0001'}, {'id': 'E2', 'name': 'Kor K', 'nickname': '', 'position': 'Barista', 'branch': 'B0001'},
          {'id': 'E4', 'name': 'Jannarong', 'nickname': '', 'position': 'Finance Controller', 'branch': ''}]
def fin(r):
    q = r.request
    if q.method == 'OPTIONS': return r.fulfill(status=200, headers={**H, 'access-control-allow-headers': '*'})
    J = lambda d: r.fulfill(status=200, content_type='application/json', headers=H, body=json.dumps({'ok': True, 'data': d}))
    if q.method == 'POST':
        if 'multipart' in (q.headers.get('content-type') or ''): POSTS.append({'action': 'upload', 'cat': (q.post_data_buffer or b'').decode('utf-8', 'ignore').count('meeting')}); return J({'id': 'f1'})
        b = json.loads(q.post_data or '{}'); POSTS.append(b); return J({'id': 'doc5', 'document_number': 'EXP-202612-0040'})
    own = ST['role'] == 'owner'
    if 'action=session' in q.url:
        return J({'company': {'name': 'PJD', 'environment': 'uat', 'vatRegistered': True}, 'actor': {'displayName': 'Authority_Pae' if own else 'pae', 'role': ST['role'], 'ref': 'owner' if own else 'u:S'},
                  'capabilities': {'admin': own, 'approve': own, 'write': own, 'request': True, 'read': True, 'verify': own}})
    if 'action=travel.people' in q.url:
        return J({'me': None if own else {'id': 'E1', 'name': 'Pae S'}, 'self_name': 'Authority_Pae' if own else 'Pae S', 'can_pick': ST['pick'], 'people': PEOPLE if ST['pick'] else []})
    if 'action=accounts' in q.url:
        return J({'items': [{'id': 'a1', 'account_code': '5003', 'account_name': 'ซื้อวัตถุดิบด่วน', 'account_type': 'expense', 'allow_post': True, 'is_active': True, 'wht_rate': 3},
                            {'id': 'a2', 'account_code': '5901', 'account_name': 'ค่าขนส่ง/เดินทาง', 'account_type': 'expense', 'allow_post': True, 'is_active': True},
                            {'id': 'a3', 'account_code': '5906', 'account_name': 'ค่าที่พัก (เดินทาง)', 'account_type': 'expense', 'allow_post': True, 'is_active': True},
                            {'id': 'a4', 'account_code': '5907', 'account_name': 'เบี้ยเลี้ยง (เดินทาง)', 'account_type': 'expense', 'allow_post': True, 'is_active': True}]})
    return J({'items': [], 'counts': {}})
def ctx(p, b):
    c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
    c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, body='{"ok":true,"positions":[]}'))
    c.route(SUPA + 'finance-api**', fin)
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200])); return c, pg
def go(pg, h):
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html' + h); pg.wait_for_timeout(3500)
def last(action): return next((x for x in reversed(POSTS) if x.get('action') == action), None)
vis = lambda pg, sel: pg.locator(sel).first.is_visible()
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b); go(pg, '#fin/expflow/travel')
    ok('ฟอร์มเดินทาง: ซ่อน ซื้อ/จ่ายค่าอะไร · จ่ายให้ · ใบกำกับ · หัก ณ ที่จ่าย', not vis(pg, '[name=description]') and not vis(pg, '[name=reference]') and not vis(pg, '[name=vat]') and not vis(pg, '[name=wht_rate]'))
    ok('ช่องใหม่: เดินทางโดย 6 แบบ + สถานที่ + ประมาณการ 1 แถว (หมวด 5901) + ปุ่ม ＋ เพิ่มรายการ', pg.locator('[name=tv_mode] option').count() == 7 and vis(pg, '[name=tv_place]') and pg.locator('.tv-est-row').count() == 1
       and pg.locator('.tv-est-row [data-k=code]').first.input_value() == '5901' and vis(pg, '.tv-est-add')
       and 'รถยนต์ - ไฟฟ้า' in pg.inner_text('[name=tv_mode]'))
    ok('หมวดค่าเริ่มต้น 5901 · ไฟล์แนบค่าเริ่มต้น "เอกสารประกอบประชุม"', pg.input_value('[name=account_code]') == '5901' and pg.input_value('[name=cat]') == 'meeting')
    ok('มีช่องต้นทาง (จาก) ก่อนปลายทาง', vis(pg, '[name=tv_origin]') and 'ต้นทาง (จาก)' in pg.inner_text('#tvBox'))
    pg.fill('[name=tv_origin]', 'เมืองภู'); pg.wait_for_timeout(800)
    ok('ต้นทางค้นหาได้เหมือนปลายทาง ("เมืองภู" → อ.เมืองภูเก็ต)', 'อ.เมืองภูเก็ต จ.ภูเก็ต' in pg.locator('.tv-from .tv-sug').inner_text())
    pg.locator('.tv-from .tv-sug button').first.dispatch_event('mousedown'); pg.wait_for_timeout(200)
    pg.fill('[name=tv_destination]', 'กะทู'); pg.wait_for_timeout(800)
    sug = pg.inner_text('.tv-dest:not(.tv-from) .tv-sug')
    ok('พิมพ์ "กะทู" → แนะนำ อ.กะทู้ จ.ภูเก็ต', 'อ.กะทู้ จ.ภูเก็ต' in sug, sug)
    pg.locator('.tv-dest:not(.tv-from) .tv-sug button').first.dispatch_event('mousedown'); pg.wait_for_timeout(200)
    ok('เลือกแล้ว: จุดหมาย + จังหวัด/อำเภอ ถูกเก็บ', pg.input_value('[name=tv_destination]') == 'อ.กะทู้ จ.ภูเก็ต' and pg.input_value('[name=tv_province]') == 'ภูเก็ต' and pg.input_value('[name=tv_district]') == 'อำเภอกะทู้')
    pg.fill('[name=tv_destination]', 'นครศรี'); pg.wait_for_timeout(600)
    ok('ค้นด้วยชื่อจังหวัด "นครศรี" → จ.นครศรีธรรมราช มาก่อน', pg.locator('.tv-dest:not(.tv-from) .tv-sug button').first.inner_text().startswith('จ.นครศรีธรรมราช'))
    pg.fill('[name=tv_destination]', 'phuket'); pg.wait_for_timeout(600)
    ok('ค้นภาษาอังกฤษ "phuket" ได้', 'ภูเก็ต' in pg.inner_text('.tv-dest:not(.tv-from) .tv-sug'))
    pg.locator('.tv-dest:not(.tv-from) .tv-sug button').first.dispatch_event('mousedown'); pg.wait_for_timeout(200)
    ok('ผู้เดินทางค่าเริ่มต้น = ผู้เบิก + Owner เห็นช่องเลือกพนักงาน (แยกสาขา)', 'Authority_Pae' in pg.inner_text('.tv-chips') and vis(pg, '.tv-add') and pg.locator('.tv-add optgroup').count() == 2)
    pg.select_option('.tv-add', 'E2'); pg.select_option('.tv-add', 'E1'); pg.wait_for_timeout(200)
    ok('เลือก 2 คน → แทนค่าเริ่มต้น (ไม่มีรหัสพนักงาน) + ลบออกได้', pg.inner_text('.tv-chips').count('×') == 2 and 'Kor K' in pg.inner_text('.tv-chips') and 'Authority_Pae' not in pg.inner_text('.tv-chips'))
    pg.fill('[name=tv_start]', '2026-12-20'); pg.fill('[name=tv_end]', '2026-12-22'); pg.wait_for_timeout(100)
    ok('นับระยะเวลา 3 วัน 2 คืน', pg.inner_text('.tv-span') == '3 วัน 2 คืน')
    R_ = lambda i, k: pg.locator('.tv-est-row').nth(i).locator(f'[data-k={k}]')
    R_(0, 'amount').fill('3200'); pg.click('.tv-est-add'); R_(1, 'amount').fill('1800'); pg.click('.tv-est-add'); R_(2, 'amount').fill('600'); R_(2, 'note').fill('3 วัน'); pg.wait_for_timeout(200)
    ok('＋ เพิ่มรายการ → แนะนำหมวดถัดไป 5906 / 5907', R_(1, 'code').input_value() == '5906' and R_(2, 'code').input_value() == '5907')
    pg.click('.tv-est-add'); R_(3, 'code').select_option(''); R_(3, 'amount').fill('99'); pg.wait_for_timeout(100)
    ok('มียอดแต่ไม่เลือกหมวด → แถวขึ้นสีเตือน', 'tv-est-bad' in (pg.locator('.tv-est-row').nth(3).get_attribute('class') or ''))
    pg.locator('.tv-est-row').nth(3).locator('.tv-est-rm').click(); pg.wait_for_timeout(100)
    ok('ลบแถวได้ · เหลือ 3 แถว · รวม ฿5,600', pg.locator('.tv-est-row').count() == 3 and '5,600' in pg.inner_text('.tv-est-sum'))
    ok('ประมาณการรวม → ยอดขอเบิก 5,600 (ล็อกช่องยอด)', pg.input_value('[name=amount]') == '5600.00' and pg.locator('[name=amount]').evaluate('e => e.readOnly'))
    pg.fill('[name=tv_purpose]', 'ประชุมแฟรนไชส์'); pg.fill('[name=tv_place]', 'โรงแรม A')
    pg.click('[data-save=submit]'); pg.wait_for_timeout(600)
    ok('ไม่เลือก "เดินทางโดย" → เตือน ไม่ส่ง', last('document.create') is None and 'เดินทางโดย' in pg.inner_text('body'))
    pg.select_option('[name=tv_mode]', 'car_ev'); pg.click('[data-save=submit]'); pg.wait_for_timeout(1500)
    cr = last('document.create') or {}; t = cr.get('travel') or {}
    ok('ส่งคำขอ: จุดหมาย + จังหวัด + เดินทางโดย + ผู้เดินทาง 2 คน + ประมาณการ', t.get('province') == 'ภูเก็ต' and t.get('mode') == 'car_ev' and t.get('traveler_ids') == ['E2', 'E1']
       and t.get('travelers') == 'Kor K, Pae S' and [(x['code'], x['amount'], x['note']) for x in t.get('estimate_items') or []] == [('5901', 3200, ''), ('5906', 1800, ''), ('5907', 600, '3 วัน')]
       and (t.get('estimate_items') or [{}])[1].get('name') == 'ค่าที่พัก (เดินทาง)' and 'estimate' not in t and t.get('destination') == 'จ.ภูเก็ต · โรงแรม A' and t.get('origin') == 'อ.เมืองภูเก็ต จ.ภูเก็ต', t)
    ln = (cr.get('lines') or [{}])[0]
    ok('รายการในเอกสารตั้งชื่อให้: "เดินทาง อ.เมืองภูเก็ต จ.ภูเก็ต → จ.ภูเก็ต (โรงแรม A) · รถยนต์ - ไฟฟ้า" · 5901 · ไม่หัก ไม่ VAT', ln.get('description') == 'เดินทาง อ.เมืองภูเก็ต จ.ภูเก็ต → จ.ภูเก็ต (โรงแรม A) · รถยนต์ - ไฟฟ้า' and ln.get('account_code') == '5901'
       and cr.get('wht_rate') == 0 and cr.get('vat_rate') == 0 and ln.get('unit_price') == 5600, cr)
    c.close()
    # เปิดฟอร์มใหม่ในเครื่องเดิม → ต้นทางเดิมเติมให้ (แก้ได้)
    c, pg = ctx(p, b); go(pg, '#fin/expflow/travel'); pg.evaluate("localStorage.setItem('amz.fin.tvOrigin', JSON.stringify({label:'อ.หาดใหญ่ จ.สงขลา', prov:'สงขลา', district:'อำเภอหาดใหญ่'}))"); go(pg, '#fin/expflow/travel')
    ok('คำขอใหม่: ต้นทางค่าเริ่มต้น = ต้นทางครั้งก่อนของเครื่องนี้', pg.input_value('[name=tv_origin]') == 'อ.หาดใหญ่ จ.สงขลา' and pg.input_value('[name=tv_o_province]') == 'สงขลา')
    c.close()
    # Staff: ผู้เดินทาง = ตัวเอง เลือกคนอื่นไม่ได้ · ฟอร์มทั่วไปแสดงช่องเดิมครบ
    ST.update(role='staff', pick=False); c, pg = ctx(p, b); go(pg, '#fin/expflow/travel')
    ok('Staff: ผู้เดินทาง = ชื่อจากทะเบียนพนักงาน · ไม่มีช่องเลือก + บอกให้ Owner/Controller ยื่นแทน', pg.inner_text('.tv-chips').strip() == 'Pae S' and not vis(pg, '.tv-add') and 'Controller' in pg.inner_text('.tv-pnote'))
    pg.check('[name=expense_kind][value=general]'); pg.wait_for_timeout(200)
    ok('สลับเป็นค่าใช้จ่ายทั่วไป → ช่องเดิมกลับมา (ซื้อ/จ่ายค่าอะไร ว่าง · จ่ายให้ · หัก ณ ที่จ่าย)', vis(pg, '[name=description]') and pg.input_value('[name=description]') == '' and vis(pg, '[name=reference]') and vis(pg, '[name=wht_rate]'))
    c.close()
    ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
    b.close()
print(f'ผ่าน {sum(R)} / {len(R)}'); raise SystemExit(0 if all(R) else 1)
