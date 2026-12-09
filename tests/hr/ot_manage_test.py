# Payroll › Manage OT: แก้ไข / ลบ / เพิ่ม OT โดยอ้างอิงเวลางานจริงของพนักงาน (กะตามตาราง + เวลาเข้า-ออก)
# · ปัดนาทีลงทีละ 15 เหมือนแอปพนักงาน · ซ้อนกับ OT อื่น = บันทึกไม่ได้ · ไม่ตรงเวลางาน = ต้องติ๊กยืนยัน
# · เดือนที่ปิดงวดเงินเดือนแล้ว = แก้/ลบไม่ได้ · แก้แล้วหน้าเงินเดือน (calcPayroll) ใช้ค่าใหม่ทันที
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
SEED = """(()=>{const m=S.month, d=n=>m+'-'+String(n).padStart(2,'0');
 S.t.otreq=[
  {id:'a1',empId:'E2',branch:'B0001',date:d(5),startTime:'16:00',endTime:'19:00',minutes:180,otOk:'',reason:'ปิดร้าน',status:'อนุมัติ',decidedBy:'สมชาย'},
  {id:'a2',empId:'E1',branch:'B0001',date:d(6),startTime:'18:00',endTime:'21:00',minutes:180,otOk:'',reason:'นับสต็อก',status:'อนุมัติ',decidedBy:'Owner'},
  {id:'a3',empId:'E3',branch:'B0001',date:d(7),startTime:'16:00',endTime:'17:00',minutes:60,otOk:'',reason:'',status:'รออนุมัติ'}];
 S.t.attendance=[
  {id:'t1',empId:'E2',date:d(5),branch:'B0001',inTime:'07:00',outTime:'19:05',planStart:'07:00',planEnd:'16:00',workMin:600},
  {id:'t2',empId:'E1',date:d(6),branch:'B0001',inTime:'09:00',outTime:'19:00',planStart:'09:00',planEnd:'18:00',workMin:540}];
 S.t.schedule=[{id:'s5',date:d(5),empId:'E2',branch:'B0001',shift:'M',start:'07:00',end:'16:00'},{id:'s6',date:d(6),empId:'E1',branch:'B0001',shift:'M',start:'09:00',end:'18:00'}];
 S.rev++; App.render();})()"""
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#pay/otm'); pg.wait_for_timeout(2500); pg.evaluate(SEED); pg.wait_for_timeout(600)
    tabs=pg.evaluate("[...document.querySelectorAll('#view nav.tabs a')].map(a=>a.textContent.trim())")
    ok('Payroll มีแท็บ Manage OT', tabs==['Payroll','OT Report','Manage OT'], tabs)
    ok('แสดงคำขอ OT ทุกสถานะ 3 รายการ', pg.locator('#view .otr-t tbody tr').count()==3)
    row=pg.locator('#view .otr-t tbody tr:has-text("ชาย")')
    ok('รายการที่เลยเวลาออกงาน → ป้าย "ตรวจเวลา"', 'ตรวจเวลา' in row.inner_text(), row.inner_text())
    ok('รายการที่ตรงเวลางาน → "ตรงเวลางาน"', 'ตรงเวลางาน' in pg.locator('#view .otr-t tbody tr:has-text("หญิง")').inner_text())
    # แก้ไข: เห็นเวลางานจริง + เตือน → ต้องยืนยัน / แก้ให้ตรงแล้วบันทึกได้
    pg.click('[data-a="otEdit:a2"]'); pg.wait_for_timeout(500)
    wk=pg.inner_text('.otm-wk')
    ok('ฟอร์มแก้ไขแสดงกะตามตาราง + เวลาเข้า-ออกจริง', '09:00–18:00' in wk and '09:00 – 19:00' in wk, repr(wk))
    ok('เตือน OT หลังเวลาออกงานจริง', 'หลังเวลาออกงานจริง 19:00' in wk, wk)
    pg.fill('.sheet [data-k="decideNote"]','ออกงาน 19:00'); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(500)
    ok('ไม่ตรงเวลางาน + ไม่ติ๊กยืนยัน → บันทึก "อนุมัติ" ไม่ได้', 'ยืนยัน' in pg.inner_text('.sheet .err, .sheet') and pg.locator('.sheet').count()==1)
    pg.fill('.sheet [data-k="endTime"]','19:00'); pg.wait_for_timeout(300)
    ok('แก้เวลาแล้วข้อเตือนหาย', 'ตรงกับเวลางาน' in pg.inner_text('.otm-wk'), pg.inner_text('.otm-wk'))
    pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(900)
    a2=pg.evaluate("S.t.otreq.find(r=>r.id==='a2')")
    ok('บันทึกแล้ว: นาที = 60 · บันทึกชื่อผู้แก้', a2 and a2['minutes']==60 and 'แก้ไขโดย' in a2['decideNote'], a2)
    otm=pg.evaluate("calcPayroll(S.month).find(r=>r.emp.id==='E1').otMin")
    ok('หน้าเงินเดือนใช้ค่าใหม่ทันที (OT ของชาย = 60 นาที)', otm==60, otm)
    # ปัดนาทีทีละ 15 เหมือนแอปพนักงาน
    pg.click('[data-a="otEdit:a1"]'); pg.wait_for_timeout(400); pg.fill('.sheet [data-k="endTime"]','18:52'); pg.wait_for_timeout(200)
    ok('นาทีปัดลงทีละ 15 (16:00–18:52 = 2.75 ชม.)', '2.75 ชม.' in pg.inner_text('.otm-wk'), pg.inner_text('.otm-wk')); pg.click('.sheet [data-act="cancel"]')
    # เพิ่ม OT ซ้อนรายการเดิม → บันทึกไม่ได้
    pg.click('[data-a="otEdit:"]'); pg.wait_for_timeout(400)
    opts=pg.evaluate("[...document.querySelectorAll('.sheet [data-k=\"empId\"] option')].map(o=>o.textContent)")
    ok('รายการพนักงาน: ตัวเลือกว่างมีบรรทัดเดียว + แสดงตำแหน่ง', sum(1 for o in opts if o.startswith('เลือก'))==1 and any('E002 หญิง — บาริสต้า' in o and o.endswith('· สาขาตลาด') for o in opts), opts)
    pg.select_option('.sheet [data-k="empId"]','E2'); pg.fill('.sheet [data-k="date"]', pg.evaluate("S.month+'-05'")); pg.fill('.sheet [data-k="startTime"]','17:00'); pg.fill('.sheet [data-k="endTime"]','18:00')
    pg.click('.sheet [data-k="confirm"]') if pg.locator('.sheet [data-k="confirm"]').is_visible() else None
    pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(400)
    ok('เพิ่ม OT ซ้อนกับรายการเดิม → บันทึกไม่ได้', 'ซ้อนกับ OT' in pg.inner_text('.sheet')); pg.click('.sheet [data-act="cancel"]')
    # ลบ
    pg.click('[data-a="otEdit:a3"]'); pg.wait_for_timeout(400); pg.click('.sheet [data-act="del"]'); pg.click('.sheet [data-act="del"]'); pg.wait_for_timeout(800)
    ok('ลบรายการได้', pg.evaluate("!S.t.otreq.some(r=>r.id==='a3')"))
    # ปิดงวดแล้ว → แก้ไม่ได้
    pg.evaluate("S.t.payroll=[{id:S.month+'_E2',period:S.month,empId:'E2',status:'ปิดงวดแล้ว',otMin:180,otPay:150}];App.render()"); pg.wait_for_timeout(400)
    r1=pg.locator('#view .otr-t tbody tr:has-text("หญิง")')
    ok('เดือนที่ปิดงวดแล้ว → ไม่มีปุ่มแก้ไข', 'ปิดงวด' in r1.inner_text() and r1.locator('[data-a^="otEdit"]').count()==0, r1.inner_text())
    # OT Report: ข้อเตือน OT ไม่ตรงเวลางาน + ปุ่มแก้ไขจากรายการรายครั้ง
    pg.evaluate("S.t.otreq.push({id:'a4',empId:'E3',branch:'B0001',date:S.month+'-08',startTime:'18:00',endTime:'20:00',minutes:120,otOk:'',status:'อนุมัติ'});App.render()")
    pg.goto('http://localhost:8767/index.html#pay/ot'); pg.wait_for_timeout(800)
    ok('OT Report เตือน OT อนุมัติแล้วแต่ไม่ตรงเวลางาน', 'เวลาไม่ตรงกับเวลางาน' in pg.inner_text('.otr-g'), pg.inner_text('.otr-g')[:400])
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
