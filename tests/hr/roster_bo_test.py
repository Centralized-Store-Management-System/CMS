# Schedule › Roster: ตาราง Back Office รายเดือน (js/roster-backoffice.js) — mock หลังร้าน :8798 (tests/hr/mock.py) + hr-position-api :8000
import json, urllib.request
exec(open(__file__.replace('roster_bo_test.py', 'ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b, 'tok_owner', path='index.html#sched/month'); pg.wait_for_selector('#view table.roster', timeout=20000); pg.wait_for_timeout(800)
    txt = pg.inner_text('#view')
    ok('Roster มีส่วน ตารางงาน Back Office', 'ตารางงาน Back Office' in txt)
    ok('คนไม่สังกัดสาขาอยู่ในตาราง Back Office ไม่อยู่ในตารางสาขา',
       pg.locator('.roster-wrap.bo td.rname:has-text("Chacha")').count() == 1 and pg.locator('.roster-wrap:not(.bo) td.rname:has-text("Chacha")').count() == 0)
    sel = pg.locator('.roster-wrap.bo select[data-bocell]').first
    opts = sel.evaluate('s=>[...s.options].map(o=>o.value)')
    ok('ตัวเลือกกะเป็นกะกลาง (ไม่ผูกสาขา) + หยุด', 'BO' in opts and 'OFF' in opts and 'M' not in opts, opts)
    cellid = sel.get_attribute('data-bocell'); sel.select_option('BO'); pg.wait_for_timeout(300)
    ok('เลือกกะแล้วขึ้นแถบบันทึก', 'แก้ไขแล้ว 1 ช่อง' in pg.inner_text('#view'))
    pg.click('[data-a="boRosterSave"]'); pg.wait_for_timeout(1500)
    emp, d = cellid.split('/')
    rows = [r for r in json.loads(urllib.request.urlopen('http://127.0.0.1:8798/state').read())['db'].get('schedule', []) if r['empId'] == emp and r['date'] == d]
    ok('บันทึกแล้ว: ตารางไม่มีสาขา (branch ว่าง) กะ BO', len(rows) == 1 and rows[0]['branch'] == '' and rows[0]['shift'] == 'BO', rows)
    ok('ช่องแสดงกะ BO หลังบันทึก', 'BO' in pg.locator(f'select[data-bocell="{cellid}"]').evaluate('s=>s.value'))
    c.close()
    c, pg = ctx(p, b, 'tok_mgrhr', path='index.html#sched/month'); pg.wait_for_timeout(5000)
    ok('Manager สาขา ไม่เห็นตาราง Back Office', 'ตารางงาน Back Office' not in pg.inner_text('#view'))
    c.close()
    c, pg = ctx(p, b, 'tok_owner', 'iPhone 13', path='index.html#sched/month'); pg.wait_for_selector('.roster-wrap.bo', timeout=20000)
    over = pg.evaluate("document.documentElement.scrollWidth-innerWidth"); ok('มือถือ: หน้าไม่ล้นจอ (ตารางเลื่อนในกรอบ)', over <= 1, over)
    pg.locator('.roster-wrap.bo').scroll_into_view_if_needed(); pg.screenshot(path='/tmp/hrt/m_bo_roster.png')
    c.close()
    ok('ไม่มี error ในหน้าเว็บ', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
