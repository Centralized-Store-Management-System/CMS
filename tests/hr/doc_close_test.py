# หน้าเอกสารที่เปิดเป็นหน้าต่างใหม่ (หนังสือรับรอง · รายงาน · ตาราง · สลิป · Finance) มีปุ่ม "ปิด ✕" (js/doc-close.js · เจ้าของร้านเจอ 10 ธ.ค. 2569)
exec(open(__file__.replace('doc_close_test.py', 'ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
urllib.request.urlopen('http://127.0.0.1:8798/reset')
def popup(pg, js):
    with pg.context.expect_page() as pi: pg.evaluate(js)
    w = pi.value; w.wait_for_timeout(1200); return w
with sync_playwright() as p:
    b = p.chromium.launch()
    for page in ['index.html#today', 'clock.html', 'owner.html']:
        c = b.new_context(**p.devices['iPhone 13'], service_workers='block')
        c.route(SUPA + '**', lambda r: r.fulfill(status=200, body='{"ok":false}', headers={'access-control-allow-origin': '*', 'content-type': 'application/json'}))
        c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
        c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/static.line-scdn.net/**', lambda r: r.abort())
        pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
        pg.goto(BASE + page); pg.wait_for_timeout(2000)
        ok(f'{page}: โหลด doc-close แล้ว', pg.evaluate("!!window.DocClose"))
        c.close()
    c, pg = ctx(p, b, 'tok_owner', path='css/app.css')
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'}, body='{"ok":true,"positions":[],"departments":[]}'))
    pg.goto(BASE + 'index.html#today'); pg.wait_for_timeout(3000)
    # แบบหนังสือรับรอง (staff-request): เขียนเอกสารลงหน้าต่างว่าง มีแต่ปุ่มพิมพ์
    w = popup(pg, "window.__w=window.open('', '_blank'); __w.document.write('<!DOCTYPE html><html lang=\"th\"><body><h1>หนังสือรับรองเงินเดือน</h1><p><button onclick=\"print()\">พิมพ์ / บันทึกเป็น PDF</button></p></body></html>'); __w.document.close()")
    ok('หนังสือรับรอง: มีปุ่ม "ปิด ✕"', w.locator('[data-doc-close].doc-close-x').count() == 1 and 'ปิด' in w.inner_text('.doc-close-x'))
    ok('ปุ่มปิดซ่อนตอนพิมพ์', 'display:none' in w.evaluate("[...document.querySelectorAll('style[data-doc-close]')].map(s=>s.textContent).join('')").replace(' ', ''))
    w.emulate_media(media='print'); ok('ตอนพิมพ์มองไม่เห็นปุ่มปิด', not w.locator('.doc-close-x').is_visible()); w.emulate_media(media='screen')
    # ปุ่มปิดหน้าต่างตัวเอง → Playwright อาจโยน TargetClosedError ระหว่างรอหลังคลิก (ทดสอบล้มสุ่ม 19 ธ.ค. 2569) · ผลจริงตรวจด้วย __w.closed
    try: w.click('.doc-close-x', no_wait_after=True)
    except Exception as e:
        if 'closed' not in str(e): raise
    pg.wait_for_timeout(800)
    ok('กด "ปิด" → หน้าต่างปิด', pg.evaluate("__w.closed"))
    # เอกสารภาษาอังกฤษ
    w = popup(pg, "window.__w=window.open(''); __w.document.write('<html lang=\"en\"><body><p>Salary certificate</p></body></html>'); __w.document.close()")
    ok('เอกสารภาษาอังกฤษ: ปุ่ม Close', 'Close' in w.inner_text('.doc-close-x')); w.close()
    # เขียนเอกสารใหม่ทับ (กำลังโหลด… → เอกสารจริง) → ปุ่มยังอยู่
    w = popup(pg, "window.__w=window.open('', '_blank'); __w.document.write('<p>กำลังเตรียมเอกสาร…</p>'); setTimeout(()=>{__w.document.open();__w.document.write('<html><body><h1>รายงาน</h1></body></html>');__w.document.close()},600)")
    w.wait_for_timeout(1500)
    ok('เอกสารที่เขียนใหม่ทับ: ปุ่มปิดกลับมา', w.locator('.doc-close-x').count() == 1 and 'รายงาน' in w.inner_text('body')); w.close()
    # หน้าที่มีปุ่มปิดของตัวเอง (onboard-docs / recruit-online) → ไม่ใส่ซ้ำ
    w = popup(pg, "window.__w=window.open('', '_blank'); __w.document.write('<body><button onclick=\"closeDoc()\">ปิด</button><p>ใบสมัคร</p></body>'); __w.document.close()")
    ok('หน้าที่มีปุ่มปิดของตัวเองแล้ว: ไม่ใส่ซ้ำ', w.locator('.doc-close-x').count() == 0); w.close()
    # เปิดหน้าที่มีที่อยู่ (ไม่ใช่หน้าต่างว่าง) → ไม่ยุ่ง
    w = popup(pg, "window.__w=window.open('css/app.css', '_blank')")
    ok('เปิดลิงก์ปกติ (มีที่อยู่): ไม่ใส่ปุ่ม', w.locator('.doc-close-x').count() == 0); w.close()
    # เอกสารจริงของระบบ: รายงาน PDF (report-export) ถ้าเรียกได้
    c.close(); b.close()
import os
src = open(os.path.join(os.path.dirname(__file__), '..', '..', 'js/staff-request.js'), encoding='utf-8').read()
ok('หนังสือรับรอง (staff-request) เปิดผ่าน window.open(\'\') ซึ่ง doc-close ดูแล', "window.open('', '_blank')" in src)
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
