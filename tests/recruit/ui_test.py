# ใบสมัครงานออนไลน์ (10 ธ.ค. 2569): apply.html กรอก → ส่ง · HR › Recruitment: ลิงก์+QR · ดูใบสมัครเต็ม · รับเข้าทำงานเติมข้อมูล
exec(open(__file__.replace('recruit/ui_test.py', 'hr/ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
import json as _j
urllib.request.urlopen('http://127.0.0.1:8798/reset')
SENT = []
FORM = {'ok': True, 'branches': [{'code': 'B0001', 'name': 'ตลาดทวีสมาน'}], 'positions': ['บาริสต้า', 'พาร์ทไทม์'], 'types': ['ประจำ', 'พาร์ทไทม์'],
        'days': ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'], 'shifts': ['เช้า', 'บ่าย', 'เย็น'], 'edu': ['ม.6 / ปวช.', 'ปริญญาตรี'], 'sources': ['หน้าร้าน', 'LINE'],
        'consent': {'version': 'recruit-test', 'text': 'ยินยอมให้ใช้ข้อมูลเพื่อพิจารณารับสมัคร'}}
APP = {'id': 'webTEST123456', 'created_at': '2026-12-10T08:00:00Z', 'branch': 'B0001', 'position': 'บาริสต้า', 'consent_version': 'recruit-test', 'consent_at': '2026-12-10T08:00:00Z', 'photo': '', 'resume': '',
       'data': {'firstName': 'สมชาย', 'lastName': 'ใจดี', 'nickname': 'ชาย', 'birthDate': '2004-05-01', 'phone': '0812345678', 'address': '12 ถ.ทวีสมาน', 'position': 'บาริสต้า', 'branch': 'B0001',
                'type': 'ประจำ', 'days': ['จ', 'อ'], 'shifts': ['เช้า'], 'eduLevel': 'ม.6 / ปวช.', 'experience': [{'company': 'ร้าน A', 'role': 'พนักงาน', 'period': '1 ปี'}],
                'emergencyName': 'แม่', 'emergencyRelation': 'แม่', 'emergencyPhone': '0891112222', 'barista': 'เคยบ้าง'}}
def ra(route):
    u = route.request.url
    if 'action=form' in u: body = FORM
    elif 'action=apply' in u: SENT.append(_j.loads(route.request.post_data)); body = {'ok': True, 'no': 'ABC123'}
    elif 'action=detail' in u: body = {'ok': True, 'app': APP} if route.request.headers.get('x-cms-session') else {'ok': False, 'error': 'เฉพาะ HR'}
    else: body = {'ok': False}
    route.fulfill(status=200, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'}, body=_j.dumps(body))
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={'width': 390, 'height': 844}); c.route(SUPA + 'recruit-api**', ra); c.route('**/fonts.g*/**', lambda r: r.abort())
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'apply.html'); pg.wait_for_timeout(1500)
    ok('ยังไม่เปิดร้านจริง: ไม่มีคำว่า Café Amazon ทั้งชื่อแท็บและหน้าเว็บ', 'Amazon' not in pg.title() and 'Amazon' not in pg.inner_text('body'), pg.title())
    ok('หน้าสมัคร: โหลดตำแหน่ง/สาขาจากระบบ', pg.locator('#position option').count() == 3 and pg.locator('#branch option').count() == 2)
    pg.select_option('#position', 'บาริสต้า'); pg.select_option('#branch', 'B0001'); pg.check('input[name=type][value="ประจำ"]')
    for d in ['จ', 'อ']: pg.check(f'input[name=days][value="{d}"]')
    pg.fill('#firstName', 'สมชาย'); pg.fill('#lastName', 'ใจดี'); pg.fill('#birthDate', '2004-05-01'); pg.fill('#phone', '0812345678'); pg.fill('#address', '12 ถ.ทวีสมาน')
    pg.fill('#company0', 'ร้าน A'); pg.click('#addExp'); pg.fill('#company1', 'ร้าน B')
    pg.fill('#emergencyName', 'แม่'); pg.fill('#emergencyPhone', '0891112222'); pg.check('#consent'); pg.check('#truth')
    pg.wait_for_timeout(300); pg.click('#send'); pg.wait_for_timeout(1200)
    s = SENT[-1] if SENT else {}
    ok('ส่งใบสมัคร: ข้อมูลครบ + ยินยอม + เวลากรอก', s.get('firstName') == 'สมชาย' and s.get('days') == ['จ', 'อ'] and s.get('consent') is True and s.get('truth') is True and len(s.get('experience', [])) == 2 and s.get('elapsed', 0) > 0, s)
    ok('ไม่ส่งเลขบัตร / บัญชี', 'idCard' not in s and 'bankAcct' not in s)
    ok('ส่งแล้วแสดงเลขอ้างอิง', 'ABC123' in pg.inner_text('#app'))
    ok('หน้าสมัครไม่มี error', not ERR, ERR); c.close()
    # HR
    c, pg = ctx(p, b, 'tok_hr', path='css/app.css'); c.route(SUPA + 'recruit-api**', ra)
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'}, body='{"ok":true,"positions":[],"departments":[]}'))
    pg.goto(BASE + 'index.html#hr'); pg.wait_for_timeout(3500)
    pg.evaluate("DB.upsert('applicants', { id: 'webTEST123456', name: 'สมชาย ใจดี', phone: '0812345678', position: 'บาริสต้า', branch: 'B0001', appliedDate: today(), source: 'สมัครออนไลน์', status: 'ใหม่' })"); pg.wait_for_timeout(800)
    pg.evaluate("S.hrTab = 'app'; App.render()"); pg.wait_for_timeout(500)
    html = pg.evaluate("pApp()")
    ok('Recruitment: มีปุ่มลิงก์สมัครงาน', 'data-a="recruitLink"' in html)
    pg.evaluate("modBy('hr').acts.recruitLink()"); pg.wait_for_timeout(1500)
    ok('ลิงก์สมัครงานชี้ apply.html', pg.locator('.sheet .ra-url').input_value().endswith('/apply.html'))
    pg.evaluate("closeSheet()"); pg.evaluate("openApp('webTEST123456')"); pg.wait_for_timeout(600)
    ok('ผู้สมัครออนไลน์: มีปุ่มดูใบสมัครเต็ม', 'ดูใบสมัครเต็ม' in pg.inner_text('.sheet'))
    pg.click('.sheet button:has-text("ดูใบสมัครเต็ม")'); pg.wait_for_timeout(1000)
    t = pg.inner_text('.sheet')
    ok('ใบสมัครเต็ม: ประสบการณ์ · ผู้ติดต่อฉุกเฉิน · ความยินยอม + ปุ่มพิมพ์', 'ร้าน A' in t and 'แม่' in t and 'ยินยอมแล้ว' in t and 'พิมพ์' in t, t[:300])
    pg.evaluate("window.print = () => {}")
    with c.expect_page() as np: pg.click('.sheet [data-ra="print"]')
    w = np.value; w.wait_for_load_state(); wt = w.inner_text('body')
    ok('พิมพ์ / PDF: เปิดเอกสารใบสมัครในแท็บใหม่ (ใช้ได้บน iPad) มีข้อมูลครบ', 'ใบสมัครงาน · สมชาย ใจดี' in wt and 'ร้าน A' in wt and 'ยินยอมแล้ว' in wt and 'พิมพ์ / บันทึก PDF' in wt, wt[:300])
    ok('เอกสารพิมพ์มีปุ่มปิด และกดแล้วแท็บปิดจริง', w.locator('button.close').count() == 1)
    # รอให้แท็บปิดจริง (ไม่ใช่รอเวลาตายตัว · CI ช้ากว่าเครื่อง) · no_wait_after = ไม่รอหน้าที่กำลังปิด
    try:
        with w.expect_event('close', timeout=8000): w.locator('button.close').click(no_wait_after=True)
    except Exception: pass
    ok('กดปิดแล้วกลับหน้าเดิม', w.is_closed(), 'ยังไม่ปิด')
    if not w.is_closed(): w.close()
    pg.evaluate("closeSheet()"); pg.evaluate("openApp('webTEST123456')"); pg.wait_for_timeout(600)
    pg.click('.sheet button:has-text("รับเข้าทำงาน")'); pg.wait_for_timeout(1500)
    v = pg.evaluate("(() => { const g = k => { const el = document.querySelector('.sheet [data-k=\"' + k + '\"]'); return el ? el.value : null }; return [g('nickname'), g('birthDate'), g('address'), g('emergency')] })()")
    ok('รับเข้าทำงาน: เติมชื่อเล่น วันเกิด ที่อยู่ ผู้ติดต่อฉุกเฉิน', v[0] == 'ชาย' and v[1] == '2004-05-01' and v[2] == '12 ถ.ทวีสมาน' and 'แม่' in (v[3] or ''), v)
    pg.evaluate("closeSheet()"); pg.evaluate("openApp(null)"); pg.wait_for_timeout(500)
    ok('ผู้สมัครที่ HR เพิ่มเอง: ไม่มีปุ่มใบสมัครเต็ม', 'ดูใบสมัครเต็ม' not in pg.inner_text('.sheet'))
    ok('ฝั่ง HR ไม่มี error', not ERR, ERR); c.close(); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
