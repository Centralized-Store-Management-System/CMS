# ตัวกันคำขอไป Supabase จริงระหว่างทดสอบ (tests/_guard/sitecustomize.py · 18 ธ.ค. 2569)
# ต้องรันผ่าน tools/run-tests.sh (ตั้ง PYTHONPATH) หรือ PYTHONPATH=tests/_guard python3 tests/_guard/guard_test.py
import json, sys
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
ok('โหลดตัวกันแล้ว (sitecustomize)', 'sitecustomize' in sys.modules and hasattr(sys.modules['sitecustomize'], 'BLOCKED'))
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
JS = """async u => { try { const r = await fetch(u, {method:'POST', headers:{'content-type':'application/json'}, body:'{}'}); return {s:r.status, b:await r.text()}; } catch(e) { return {s:0, b:String(e)}; } }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(); pg = c.new_page()
    pg.route('http://local.test/**', lambda r: r.fulfill(status=200, body='<html></html>', content_type='text/html'))
    pg.goto('http://local.test/')
    x = pg.evaluate(JS, SUPA + 'staff-request-api?action=meta')
    ok('คำขอที่ไม่ได้จำลอง → 403 จากตัวกัน (ไม่ออกไปเซิร์ฟเวอร์จริง)', x['s'] == 403 and 'blocked by test guard' in x['b'], x)
    c.route(SUPA + 'finance-api**', lambda r: r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps({'ok': True, 'data': 'mock'})))
    y = pg.evaluate(JS, SUPA + 'finance-api?action=session')
    ok('ของจำลองที่ชุดทดสอบลงทะเบียนเองยังมาก่อนตัวกัน', y['s'] == 200 and 'mock' in y['b'], y)
    pg2 = b.new_page()
    pg2.route('http://local.test/**', lambda r: r.fulfill(status=200, body='<html></html>', content_type='text/html'))
    pg2.goto('http://local.test/')
    z = pg2.evaluate(JS, SUPA + 'backoffice?action=login')
    ok('browser.new_page() ก็ถูกกันด้วย', z['s'] == 403 and 'blocked by test guard' in z['b'], z)
    c.close(); pg2.context.close(); b.close()
blocked = sum(sys.modules['sitecustomize'].BLOCKED.values())
ok('นับจำนวนที่กันได้ (รายงานท้ายการทดสอบ)', blocked == 2, blocked)
sys.modules['sitecustomize'].BLOCKED.clear()   # ไม่ต้องพิมพ์รายงานของชุดนี้
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
