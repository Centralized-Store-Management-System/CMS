# เอกสารรับเข้าทำงาน (js/onboard-docs.js · 10 ธ.ค. 2569): พิมพ์ใบสมัคร/สัญญา/ข้อบังคับ → แนบฉบับเซ็น → สถานะ · ตั้งค่าแบบฟอร์ม (Owner/HR Manager)
exec(open(__file__.replace('onboard/ui_test.py', 'hr/ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
import json as _j, re as _re
urllib.request.urlopen('http://127.0.0.1:8798/reset')
FORMS = {'employer': {}, 'rules': None}; DOCS = []; SAVES = []; EDIT = {'v': True}
H = {'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
def hf(route):
    r = route.request
    if r.method == 'OPTIONS': return route.fulfill(status=200, headers=H, body='')
    if r.method == 'POST':
        b = _j.loads(r.post_data); SAVES.append(b)
        if b['k'] == 'employer': FORMS['employer'] = b['v']
        else: FORMS['rules'] = {**b['v'], 'version': (FORMS['rules'] or {}).get('version', 0) + 1}
        return route.fulfill(status=200, headers=H, body=_j.dumps({'ok': True}))
    route.fulfill(status=200, headers=H, body=_j.dumps({'ok': True, 'employer': FORMS['employer'], 'rules': FORMS['rules'], 'canEdit': EDIT['v']}))
def hd(route):
    r = route.request
    if r.method == 'OPTIONS': return route.fulfill(status=200, headers=H, body='')
    if r.method == 'POST':
        raw = r.post_data_buffer.decode('utf-8', 'ignore')
        lab = _re.search(r'name="label"\r\n\r\n([^\r]*)', raw).group(1); cat = _re.search(r'name="category"\r\n\r\n([^\r]*)', raw).group(1)
        DOCS.insert(0, {'id': 'd%d' % len(DOCS), 'label': lab, 'category': cat, 'original_name': 'x.pdf', 'size_bytes': 10, 'created_at': '2026-12-10T10:00:00Z'})
        return route.fulfill(status=200, headers=H, body=_j.dumps({'ok': True}))
    route.fulfill(status=200, headers=H, body=_j.dumps({'ok': True, 'documents': DOCS}))
def open_as(p, b, tok):
    c, pg = ctx(p, b, tok, path='css/app.css')
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, headers=H, body='{"ok":true,"positions":[],"departments":[]}'))
    c.route(SUPA + 'hr-forms**', hf); c.route(SUPA + 'hr-documents**', hd)
    pg.goto(BASE + 'index.html#hr'); pg.wait_for_timeout(3500); return c, pg
def popup(pg, click):
    with pg.context.expect_page() as pi: click()
    w = pi.value; w.wait_for_timeout(900); t = w.inner_text('body'); w.close(); return t
st = lambda pg, k: pg.inner_text(f'.od-panel .od-row[data-k="{k}"] [data-st]')
PDF = {'name': 'signed.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 test'}
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = open_as(p, b, 'tok_owner')
    pg.evaluate("openEmp('E1')"); pg.wait_for_timeout(1500)
    ok('Owner: โปรไฟล์พนักงานมีแผง "เอกสารรับเข้าทำงาน" 3 รายการ', pg.locator('.od-panel .od-row[data-k]').count() == 3)
    ok('ยังไม่แนบ · ยังไม่ได้ตั้งข้อบังคับ', st(pg, 'app') == 'ยังไม่แนบ' and 'ยังไม่ได้ตั้งข้อบังคับ' in st(pg, 'rules'), st(pg, 'rules'))
    ok('Owner เห็นปุ่มตั้งค่าแบบฟอร์ม', pg.locator('.od-panel [data-od-setup]').is_visible())
    ok('แผงอยู่ก่อนเอกสารประจำตัว (ไม่ทับของเดิม)', pg.evaluate("(()=>{const a=document.querySelector('.od-panel'),b=document.querySelector('.hr-doc-panel');return !b||!!(a.compareDocumentPosition(b)&4)})()"))
    pg.click('.od-panel [data-od-setup]'); pg.wait_for_selector('.od-ov')
    pg.fill('.od-ov [data-e="legalName"]', 'บริษัท ทดสอบกาแฟ จำกัด'); pg.fill('.od-ov [data-e="signerName"]', 'นายเจ้าของ ร้าน'); pg.fill('.od-ov [data-e="payday"]', 'ทุกวันสุดท้ายของเดือน')
    pg.click('.od-ov [data-od-save-e]'); pg.wait_for_timeout(600)
    ok('บันทึกข้อมูลนายจ้าง → ส่งไปเซิร์ฟเวอร์', SAVES and SAVES[-1]['k'] == 'employer' and SAVES[-1]['v']['legalName'] == 'บริษัท ทดสอบกาแฟ จำกัด', SAVES[-1:])
    pg.click('.od-ov [data-od-draft]'); txt = pg.input_value('.od-ov [data-r="text"]')
    ok('ร่างข้อบังคับ: ครบ 8 หมวดตามมาตรา 108 + ชื่อนายจ้าง + วันจ่ายค่าจ้าง', all(f'หมวด {i}' in txt for i in range(1, 9)) and 'บริษัท ทดสอบกาแฟ จำกัด' in txt and 'ทุกวันสุดท้ายของเดือน' in txt, txt[:200])
    ok('ร่างข้อบังคับ: มีการร้องทุกข์ ค่าชดเชย 400 วัน ไม่อ้าง Google Sheet', 'การร้องทุกข์' in txt and '400 วัน' in txt and 'Google' not in txt and 'Apps Script' not in txt)
    pg.click('.od-ov [data-od-save-r]'); pg.wait_for_timeout(900)
    ok('บันทึกข้อบังคับ → ฉบับที่ 1 · ปิดหน้าตั้งค่า', FORMS['rules'] and FORMS['rules']['version'] == 1 and pg.locator('.od-ov').count() == 0)
    ok('สถานะข้อบังคับเปลี่ยนเป็น ยังไม่แนบ', st(pg, 'rules') == 'ยังไม่แนบ', st(pg, 'rules'))
    t = popup(pg, lambda: pg.click('.od-panel [data-od-print="app"]'))
    ok('พิมพ์ใบสมัคร: ชื่อพนักงาน ชื่อนายจ้าง คำรับรอง ช่องเซ็น', 'สมชาย ใจดี' in t and 'บริษัท ทดสอบกาแฟ จำกัด' in t and 'คำรับรอง' in t and 'ผู้สมัคร' in t, t[:300])
    ok('ใบสมัคร: ไม่มีคำว่า Café Amazon', 'Amazon' not in t)
    pg.click('.od-panel [data-od-print="contract"]'); pg.wait_for_selector('.od-ov [data-od-go]')
    ok('สัญญา: ค่าจ้างเติมจากโปรไฟล์ (Owner เห็น) · ทดลองงาน 119 วัน', pg.input_value('.od-ov [data-x="wage"]') == '20,000' and pg.input_value('.od-ov [data-x="probationDays"]') == '119', pg.input_value('.od-ov [data-x="wage"]'))
    t = popup(pg, lambda: pg.click('.od-ov [data-od-go]'))
    ok('พิมพ์สัญญา: คู่สัญญา ค่าจ้าง ทดลองงาน อ้างข้อบังคับฉบับที่ 1 พยาน 2 คน', 'สัญญาจ้างงาน' in t and '20,000' in t and 'ทดลองงาน 119 วัน' in t and 'ฉบับที่ 1' in t and t.count('พยาน') >= 2 and 'นายเจ้าของ ร้าน' in t, t[:400])
    t = popup(pg, lambda: pg.click('.od-panel [data-od-print="rules"]'))
    ok('พิมพ์ข้อบังคับ + ใบรับทราบ ฉบับที่ 1', 'หมวด 8' in t and 'ใบรับทราบข้อบังคับ' in t and 'ฉบับที่ 1' in t and 'สมชาย ใจดี' in t)
    pg.set_input_files('.od-panel [data-od-file="contract"]', PDF); pg.wait_for_timeout(1200)
    ok('แนบสัญญาที่เซ็นแล้ว → ประเภท สัญญาจ้าง · สถานะ แนบแล้ว', DOCS and DOCS[0]['category'] == 'contract' and DOCS[0]['label'].startswith('สัญญาจ้าง (ลงนาม)') and st(pg, 'contract').startswith('แนบแล้ว'), (DOCS[:1], st(pg, 'contract')))
    pg.set_input_files('.od-panel [data-od-file="rules"]', PDF); pg.wait_for_timeout(1200)
    ok('แนบใบรับทราบ → ระบุฉบับที่ 1 · แนบแล้ว', 'ฉบับที่ 1' in DOCS[0]['label'] and st(pg, 'rules').startswith('แนบแล้ว'), (DOCS[0]['label'], st(pg, 'rules')))
    FORMS['rules']['version'] = 11
    pg.evaluate("closeSheet()"); pg.evaluate("OnboardDocs && 0"); pg.evaluate("openEmp('E1')"); pg.wait_for_timeout(300)
    pg.evaluate("location.reload()"); pg.wait_for_timeout(3500); pg.evaluate("openEmp('E1')"); pg.wait_for_timeout(1500)
    ok('ประกาศข้อบังคับฉบับใหม่ (11) → ใบรับทราบฉบับ 1 = เซ็นฉบับเก่า (ไม่สับสน 1 กับ 11)', 'ฉบับเก่า' in st(pg, 'rules'), st(pg, 'rules'))
    c.close()
    EDIT['v'] = False
    c, pg = open_as(p, b, 'tok_hr')
    pg.evaluate("openEmp('E8')"); pg.wait_for_timeout(1500)
    ok('HR ทั่วไป: มีแผง แต่ไม่เห็นปุ่มตั้งค่าแบบฟอร์ม', pg.locator('.od-panel').count() == 1 and not pg.locator('.od-panel [data-od-setup]').is_visible())
    pg.click('.od-panel [data-od-print="contract"]'); pg.wait_for_selector('.od-ov [data-od-go]')
    ok('HR ไม่มีสิทธิ์เห็นเงินเดือน Back Office → ช่องค่าจ้างว่าง (เขียนมือ)', pg.input_value('.od-ov [data-x="wage"]') == '', pg.input_value('.od-ov [data-x="wage"]'))
    c.close()
    c, pg = open_as(p, b, 'tok_staff')
    pg.evaluate("typeof openEmp==='function' && openEmp('E2')"); pg.wait_for_timeout(1200)
    ok('Staff: ไม่มีแผงเอกสารรับเข้าทำงาน', pg.locator('.od-panel').count() == 0)
    c.close(); b.close()
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
