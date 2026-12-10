# สถานะ "วันนี้ของสาขา" (js/today-status.js · เจ้าของร้านเจอ 10 ธ.ค. 2569)
# เลิกกะแล้วไม่ลงเวลา = ไม่ลงเวลาทั้งกะ · ลงเข้าหลังเลิกกะ = ผิดปกติ (ไม่ใช่สาย 596 นาที) · เลิกกะแล้วไม่ลงออก = เตือน
exec(open(__file__.replace('today_status_test.py', 'ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
import json as _j
urllib.request.urlopen('http://127.0.0.1:8798/reset')
P = {'start': '08:30', 'end': '17:30', 'code': 'B'}
def J(pg, r, now, grace=0): return pg.evaluate("([r,n,g])=>TodayStatus.judge(r,n,g)", [r, now, grace])
M = lambda h, m=0: h * 60 + m
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b, 'tok_owner', path='css/app.css')
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'}, body='{"ok":true,"positions":[],"departments":[]}'))
    pg.goto(BASE + 'index.html#today'); pg.wait_for_timeout(3500)
    ok('โหลด today-status แล้ว และ wrap todayRoster (ยังคงตัวกรองผู้บริหารเดิม)', pg.evaluate("!!window.TodayStatus && todayRoster.__status===1 && todayRoster.__exec===1"))
    base = {'e': {'id': 'X'}, 'p': P, 'st': 'ยังไม่ลงเวลา', 'cls': 'bad'}
    r = J(pg, base, M(18, 32)); ok('เลิกกะแล้ว ไม่ลงเวลา → ไม่ลงเวลาทั้งกะ', r['k'] == 'absent' and 'ทั้งกะ' in r['st'], r)
    r = J(pg, base, M(12)); ok('ระหว่างกะ ยังไม่มา → บอกว่าเลยเวลาเข้า 3 ชม. 30 นาที', r['k'] == 'notyet' and '3 ชม. 30 นาที' in r['st'], r)
    r = J(pg, {**base, 'st': 'ยังไม่ถึงเวลา', 'cls': ''}, M(8)); ok('ก่อนเวลาเข้า → ยังไม่ถึงเวลา (เหมือนเดิม)', r['k'] == 'wait' and r['st'] == 'ยังไม่ถึงเวลา', r)
    r = J(pg, {**base, 'st': 'ยังไม่ถึงเวลา', 'cls': ''}, M(8, 40), 15); ok('อยู่ในเวลาผ่อนผันมาสาย → ยังไม่แดง', r['k'] == 'wait', r)
    g = {**base, 'st': 'เข้า 18:26, สาย 596 นาที', 'cls': 'warn', 'a': {'inTime': '18:26', 'lateMin': 596}}
    r = J(pg, g, M(18, 32)); ok('ลงเข้า 18:26 กะเลิก 17:30 → ผิดปกติ ไม่ใช่สาย 596 นาที', r['k'] == 'odd' and r['cls'] == 'bad' and '596' not in r['st'] and 'หลังเลิกกะ' in r['st'], r)
    a = {**base, 'st': 'เข้า 08:38, สาย 8 นาที', 'cls': 'warn', 'a': {'inTime': '08:38', 'lateMin': 8}}
    r = J(pg, a, M(18, 32)); ok('เข้า 08:38 เลิกกะแล้วยังไม่ลงออก → เตือน "ยังไม่ลงเวลาออก" ยังนับว่ามา', r['k'] == 'late' and r['cls'] == 'warn' and 'ยังไม่ลงเวลาออก' in r['st'], r)
    r = J(pg, a, M(17, 50)); ok('เพิ่งเลิกกะ (ไม่เกิน 30 นาที) → ยังไม่เตือน', 'ยังไม่ลงเวลาออก' not in r['st'], r)
    r = J(pg, {**a, 'st': 'เข้า 08:38 ออก 17:35, สาย 8 นาที', 'a': {'inTime': '08:38', 'outTime': '17:35', 'lateMin': 8}}, M(18, 32)); ok('ลงออกแล้ว → ข้อความเดิม', r['st'] == 'เข้า 08:38 ออก 17:35, สาย 8 นาที' and r['k'] == 'late', r)
    r = J(pg, {**base, 'st': 'เข้า 08:20', 'cls': 'ok', 'a': {'inTime': '08:20', 'outTime': '17:31', 'lateMin': 0}}, M(18)); ok('ตรงเวลา → k=in คงสีเขียว', r['k'] == 'in' and r['cls'] == 'ok', r)
    n = {'e': {'id': 'N'}, 'p': {'start': '22:00', 'end': '06:00'}, 'st': 'เข้า 21:55', 'cls': 'ok', 'a': {'inTime': '21:55', 'lateMin': 0}}
    r = J(pg, n, M(23)); ok('กะข้ามคืน 22:00–06:00 เข้า 21:55 → ปกติ ไม่ใช่ผิดปกติ', r['k'] == 'in', r)
    r = J(pg, {'e': {'id': 'L'}, 'p': P, 'st': 'ลาพักร้อน', 'cls': ''}, M(18)); ok('ลา → คงเดิม', r['st'] == 'ลาพักร้อน' and r.get('k') is None, r)
    r = J(pg, {'e': {'id': 'O'}, 'p': {**P, 'off': True}, 'st': 'หยุด', 'cls': ''}, M(18)); ok('วันหยุด → คงเดิม', r['st'] == 'หยุด', r)
    r = J(pg, {'e': {'id': 'H'}, 'p': P, 'st': 'ไปช่วยสาขา B0002', 'cls': ''}, M(18)); ok('ไปช่วยสาขาอื่น → คงเดิม', r['st'] == 'ไปช่วยสาขา B0002', r)
    # หน้าจอจริง: ตั้งนาฬิกา 18:32 + เวลาเข้าหลังเลิกกะของ E1
    pg.evaluate("""(()=>{const T=today(), e=S.t.employees.find(x=>x.id==='E2'); S.t.attendance=S.t.attendance.filter(a=>a.date!==T);
      const p=planOf(e,T); S.t.attendance.push({id:'t1',empId:'E2',date:T,inTime:'23:59',lateMin:900}); S.rev++; App.render();})()""")
    pg.wait_for_timeout(1200); txt = pg.inner_text('#view')
    rows = pg.evaluate("todayRoster().map(r=>[r.e.id,r.k,r.st])")
    ok('หน้า Today: ทุกแถวผ่าน today-status (มี k)', rows and all(x[1] for x in rows if not x[2].startswith(('ลา', 'หยุด', 'ไปช่วย', 'ส่วนกลาง', 'Back Office'))), rows)
    ok('หน้า Today: E2 ลงเข้า 23:59 (หลังเลิกกะ) → แถวผิดปกติ + หัวข้อ "เวลาผิดปกติ 1"', any(x[0] == 'E2' and x[1] == 'odd' for x in rows) and 'เวลาผิดปกติ 1' in txt, [txt[:300], rows])
    c.close(); b.close()
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
