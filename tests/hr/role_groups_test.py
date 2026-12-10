# กลุ่มพนักงาน (js/role-groups.js): ทุก Role × ทุกหน้า — ใครเห็นใคร
# พนักงานทดสอบ: E1 Manager B0001 · E2/E3 Staff B0001 · E9 HR (ไม่มีสาขา) · E8 Final Verifier
from playwright.sync_api import sync_playwright
import json, urllib.request
# เริ่มจากข้อมูลตั้งต้นเสมอ — ชุดก่อนหน้า (salary_privacy_test) เพิ่มพนักงานใหม่ไว้ใน mock ทำให้รายชื่อเกิน (แก้ 10 ธ.ค. 2569)
urllib.request.urlopen('http://127.0.0.1:8798/reset')
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
PROBE="""(()=>{const m=S.month, ids=a=>a.map(e=>e.id).sort().join(',');
 return {group: viewerGroup(), work: ids(activeEmps(true)), hr: ids(S.t.employees.filter(e=>empInScope(e,false,{exec:true}))),
  pay: ids(Calc.payrollEmps(S.t.employees.filter(e=>empInScope(e)),m,{})), roster: ids(homeEmps('B0001',m)), boTab: canSeeBO()}})()"""
VIEW={
 'Owner':      "S.me={...S.__me}",
 'Final':      "S.me={...S.__me, role:'verifier', uid:'U8', empId:'E8', scope:'*'}",
 'HR':         "S.me={...S.__me, role:'hr', uid:'U9', empId:'E9', scope:'*'}",
 'Admin(ไม่ผูกพนักงาน)': "S.me={...S.__me, role:'admin', uid:'A1', empId:'', scope:'*'}",
 'Manager ทุกสาขา': "S.me={...S.__me, role:'manager', uid:'U1', empId:'E1', scope:'*'}",
 'Manager B0001':   "S.me={...S.__me, role:'manager', uid:'U1', empId:'E1', scope:['B0001']}",
 'Staff':      "S.me={...S.__me, role:'staff', uid:'U2', empId:'E2', scope:['B0001']}",
}
BR='E1,E2,E3'
WANT={
 'Owner':      dict(group='exec',  work=BR+',E9', hr='E1,E2,E3,E8,E9', boTab=True),
 'Final':      dict(group='exec',  work=BR+',E9', hr='E1,E2,E3,E8,E9', boTab=True),
 'HR':         dict(group='bo',    work=BR+',E9', hr='E1,E2,E3,E8,E9', boTab=True),
 'Admin(ไม่ผูกพนักงาน)': dict(group='bo', work=BR+',E9', hr='E1,E2,E3,E8,E9', boTab=True),
 'Manager ทุกสาขา': dict(group='branch', work=BR, hr=BR, boTab=False),
 'Manager B0001':   dict(group='branch', work=BR, hr=BR, boTab=False),
 'Staff':      dict(group='branch', work=BR, hr=BR, boTab=False),
}
rows=[]
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1280,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3500)
    pg.evaluate("S.__me={...S.me}; S.branch=''")
    for name, js in VIEW.items():
        pg.evaluate(js); r=pg.evaluate(PROBE); w=WANT[name]
        good = all(r[k]==v for k,v in w.items()) and 'E8' not in r['work'] and 'E8' not in r['pay'] and 'E8' not in r['roster'] and 'E9' not in r['roster']
        ok(f'{name}: กลุ่ม {r["group"]}', good, json.dumps(r,ensure_ascii=False))
        rows.append((name,r))
    # หน้าจริง: Manager ทุกสาขา เปิดหน้าต่างๆ ไม่ error และไม่เห็นชื่อ FVX/Chacha
    pg.evaluate(VIEW['Manager ทุกสาขา'])
    for h in ['today','hr','payroll','time','sched']:
        pg.evaluate(f"location.hash='#{h}'; App.render()"); pg.wait_for_timeout(600)
        t=pg.inner_text('body'); ok(f'Manager ทุกสาขา › #{h}: ไม่เห็น FVX / Chacha', 'FVX' not in t and 'Chacha' not in t)
    # แถวข้อมูล (ใบลา · ลงเวลา · คำขอ OT) ของ Back Office / ผู้บริหาร
    pg.evaluate("(()=>{const T=today();S.t.leaves=[{id:'L1',empId:'E9',type:'ลาพักร้อน',status:'อนุมัติ',dateFrom:T,dateTo:T,days:1},{id:'L2',empId:'E2',type:'ลาป่วย',status:'อนุมัติ',dateFrom:T,dateTo:T,days:1},{id:'L3',empId:'E8',type:'ลากิจ',status:'รออนุมัติ',dateFrom:T,dateTo:T,days:1}];S.t.attendance=[{empId:'E9',date:T,branch:'B0001',inTime:'09:00'},{empId:'E2',date:T,branch:'B0001',inTime:'07:00'}];S.rev++})()")
    for name in ['Manager ทุกสาขา','Staff','HR','Owner']:
        pg.evaluate(VIEW[name]); r=pg.evaluate("({lv:S.t.leaves.filter(empRowIn).map(l=>l.empId).sort().join(','), att:S.t.attendance.filter(attInBr).map(a=>a.empId).sort().join(',')})")
        want = ('E2','E2') if 'Manager' in name or name=='Staff' else ('E2,E8,E9','E2,E9')
        ok(f'{name}: ใบลา/ลงเวลา ของ Back Office ตามกลุ่ม', (r['lv'],r['att'])==want, r)
    for name, see in [('Manager ทุกสาขา', False), ('HR', True)]:
        pg.evaluate(VIEW[name]); pg.evaluate("location.hash='#time/leave'; App.render()"); pg.wait_for_timeout(600)
        t=pg.inner_text('body'); ok(f'{name} › Time › Leave: {"เห็น" if see else "ไม่เห็น"} Chacha', ('การลาและขาดงาน' in t) and (('Chacha' in t) == see), t[:200])
    pg.evaluate(VIEW['HR']); pg.evaluate("location.hash='#hr'; App.render()"); pg.wait_for_timeout(600)
    t=pg.inner_text('body'); ok('HR › #hr: เห็น Chacha (Back Office) และ FVX (ข้อมูล HR ผู้บริหาร)', 'Chacha' in t and 'FVX' in t)
    ok('ไม่มี error ในหน้าเว็บ', not errs, errs[:3])
print('\nตารางผล:')
for n,r in rows: print(f'{n:22} กลุ่ม={r["group"]:6} รายชื่อทำงาน={r["work"]:14} HR={r["hr"]:16} เงินเดือน={r["pay"]:14} Roster={r["roster"]:9} BO={r["boTab"]}')
print(f'ผ่าน {sum(R)} / {len(R)}')
