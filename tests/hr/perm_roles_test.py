# Settings › Permissions แบบ Role: ทุกแผนกมี Manager + Staff · ตรวจโครงสร้าง · แก้ Role แล้วตำแหน่งในระดับนั้นเปลี่ยนตาม
# · Supervisory = Assistant Manager (ไม่บังคับ) · ตำแหน่งพิเศษไม่ถูกแตะ · ข้อมูลอ่อนไหวต้องยืนยัน · หน้าเดิมยังอยู่ในตั้งค่าขั้นสูง
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]; POSTS=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
D={'OPS':'d0000000-0000-0000-0000-000000000001','HR':'d0000000-0000-0000-0000-000000000002','FIN':'d0000000-0000-0000-0000-000000000003','IT':'d0000000-0000-0000-0000-000000000004'}
def pid(n): return 'aaaaaaaa-0000-0000-0000-00000000000'+str(n)
POS={'ok':True,'sync':[],
 'departments':[{'id':D['OPS'],'name':'MGR Shop','department_code':'OPERATIONS','status':'active'},{'id':D['HR'],'name':'HR','department_code':'HR','status':'active'},
                {'id':D['FIN'],'name':'Finance','department_code':'FINANCE','status':'active'},{'id':D['IT'],'name':'IT Advance','department_code':'IT_ADVANCE','status':'active'}],
 'positions':[{'id':pid(1),'position_code':'MANAGER','name_th':'ผู้จัดการร้าน','status':'active','department_id':D['OPS'],'level':'Management'},
              {'id':pid(2),'position_code':'BARISTA','name_th':'บาริสต้า','status':'active','department_id':D['OPS'],'level':'Staff'},
              {'id':pid(3),'position_code':'ASST','name_th':'ผู้ช่วยผู้จัดการ','status':'active','department_id':D['OPS'],'level':'Supervisory'},
              {'id':pid(4),'position_code':'HR_MANAGER','name_th':'Human Resources Manager','status':'active','department_id':D['HR'],'level':'Management'},
              {'id':pid(5),'position_code':'HR','name_th':'Human Resources','status':'active','department_id':D['HR'],'level':'Staff'},
              {'id':pid(6),'position_code':'FINAL_VERIFIER','name_th':'Final Verifier','status':'active','department_id':D['FIN'],'level':'Financial Control'}],
 'permissions':[
  {'position_id':pid(1),'application_key':'cms','status':'active','permission_codes':['role:manager','time','schedule_edit','schedule_view','stock','sales','orders','catalog'],'branch_scope':'assigned'},
  {'position_id':pid(2),'application_key':'cms','status':'active','permission_codes':['role:staff','schedule_view','orders'],'branch_scope':'assigned'},
  {'position_id':pid(3),'application_key':'cms','status':'active','permission_codes':['role:manager','time','schedule_view','stock','orders'],'branch_scope':'assigned'},
  {'position_id':pid(4),'application_key':'cms','status':'active','permission_codes':['role:hr','hr','payroll','approve_time','time','schedule_edit','schedule_view'],'branch_scope':'all'},
  {'position_id':pid(5),'application_key':'cms','status':'active','permission_codes':['role:hr','hr','payroll','time','schedule_view'],'branch_scope':'all'},
  {'position_id':pid(6),'application_key':'cms','status':'active','permission_codes':['role:verifier','approve_time'],'branch_scope':'all'}]}
PERMLIST=[["dash","Dashboard — ภาพรวม",True],["pnl","P&L — กำไรขาดทุน",True],["settings","Settings — ตั้งค่า",True],["users","User Management — บัญชี",False],["admin","System Admin — ระบบ",False],
 ["hr","HR — พนักงาน",False],["payroll","Payroll — เงินเดือน",False],["approve_time","Approve Time — ลา OT",False],["approve_stock","Approve Stock — ปรับยอด",False],["time","Time Attendance — เวลา",False],
 ["schedule_edit","Schedule (Edit) — จัดตาราง",False],["schedule_view","Schedule (View) — ดูตาราง",False],["stock","Inventory — สต็อก",False],["sales","Sales & Expenses — ยอด",False],
 ["orders","Orders — ออเดอร์",False],["catalog","Catalog — สินค้า",False]]
def hrapi(route):
    rq=route.request
    if rq.method=='POST':
        try: POSTS.append(json.loads(rq.post_data or '{}'))
        except Exception: pass
        return route.fulfill(status=200,body='{"ok":true}',headers={'access-control-allow-origin':'*','content-type':'application/json'})
    route.fulfill(status=200,body=json.dumps(POS),headers={'access-control-allow-origin':'*','content-type':'application/json'})
def bo(route):
    r=route.fetch(url=route.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))
    body=r.text()
    if '"permList"' in body:   # ให้รายชื่อสิทธิ์ตรงของจริง (16 รายการ)
        try:
            i=body.index('('); j=body.rindex(')'); d=json.loads(body[i+1:j]); d['data']['permList']=PERMLIST; body=body[:i]+'('+json.dumps(d)+body[j:]
        except Exception as x: ERR.append('mock '+str(x))
    route.fulfill(response=r,body=body)
txt=lambda pg,s: pg.locator(s).first.inner_text() if pg.locator(s).count() else ''
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', bo)
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'hr-position-api**',hrapi)
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#set/perms'); pg.wait_for_timeout(4500)
    ok('มีแท็บ Role / ตรวจสิทธิ์รายคน / ตั้งค่าขั้นสูง', pg.locator('[data-a^="prTab:"]').count()==3)
    ok('ไม่มีตารางเดิม "Owner only" ในหน้าแรก', pg.locator('#view .lock').count()==0)
    chk=txt(pg,'.pr-check')
    ok('ตรวจโครงสร้าง: Finance ขาด Manager + Staff', 'Finance' in chk and 'Manager และ Staff' in chk, chk)
    ok('ตรวจโครงสร้าง: IT Advance ขาด', 'IT Advance' in chk, chk)
    ok('ตรวจโครงสร้าง: HR / MGR Shop ครบ ไม่ขึ้นเตือน', 'HR —' not in chk and 'MGR Shop' not in chk, chk)
    ok('ทุกแผนกมี 3 แถว Manager / Assistant Manager / Staff', pg.locator('.pr-dept').count()==4 and pg.locator('.pr-lv').count()==12)
    ops=txt(pg,'.pr-dept[aria-label="MGR Shop"]')
    ok('Supervisory = Assistant Manager แยกแถว', 'ผู้ช่วยผู้จัดการ' in txt(pg,'.pr-dept[aria-label="MGR Shop"] .pr-lv:nth-of-type(3)') or 'ผู้ช่วยผู้จัดการ' in ops.split('Assistant Manager')[1].split('Staff')[0], ops)
    ok('Assistant Manager ไม่บังคับ: แผนกที่ไม่มี ไม่ขึ้นเตือนแดง', 'ไม่บังคับ' in txt(pg,'.pr-dept[aria-label="HR"]'))
    ok('Final Verifier = ตำแหน่งพิเศษ', 'Final Verifier' in txt(pg,'.pr-dept[aria-label="Finance"] .pr-other'))
    hr=txt(pg,'.pr-dept[aria-label="HR"]')
    ok('HR Staff: ค่าที่ใช้อยู่จริงของตำแหน่ง (มีเงินเดือน) ไม่ใช่ค่าเริ่มต้นเก่า', 'ไม่ตรง Role' not in hr, hr)
    ok('HR Manager: แสดงหมวดเป็นภาษาคน (เงินเดือน · ดูแล, เวลา · อนุมัติ)', 'เงินเดือน & OT · ดูแล' in hr and 'เวลา & การลา · อนุมัติ' in hr, hr)
    # แก้ Role HR · Staff: เอาเงินเดือนออก
    pg.click('[data-a="prEdit:HR:staff"]'); pg.wait_for_timeout(400)
    ok('เปิดฟอร์มแก้ Role', pg.locator('.sheet .pr-area').count()==8)
    ok('ค่าเดิมถูกถอด: เงินเดือน = ดูแล', pg.locator('.sheet input[name="pr-pay"][value="1"]').is_checked())
    pg.click('.sheet input[name="pr-pay"][value="0"]', force=True); pg.wait_for_timeout(200)
    ok('ตัวอย่างเมนูอัปเดตทันที (ไม่มี Payroll)', 'Payroll' not in txt(pg,'.sheet .pr-prev'), txt(pg,'.sheet .pr-prev'))
    POSTS.clear(); pg.click('.sheet [data-x="save"]'); pg.wait_for_timeout(1500)
    st=[x for x in POSTS if x.get('action')=='save-template']
    ok('บันทึก → ปรับเฉพาะตำแหน่ง HR (Staff) 1 ตำแหน่ง', len(st)==1 and st[0]['position_id']==pid(5), st)
    ok('สิทธิ์ใหม่ไม่มี payroll และคง Role hr', st and 'payroll' not in st[0]['cms_perms'] and st[0]['cms_role']=='hr' and set(st[0]['cms_perms'])=={'hr','time','schedule_view'}, st)
    # Manager ของ MGR Shop: ปรับทั้ง Management + Supervisory · เพิ่มสิทธิ์อ่อนไหวต้องแตะ 2 ครั้ง
    pg.click('[data-a="prEdit:OPERATIONS:mgr"]'); pg.wait_for_timeout(400)
    pg.click('.sheet input[name="pr-sys"][value="1"]', force=True); pg.wait_for_timeout(150)
    POSTS.clear(); pg.click('.sheet [data-x="save"]'); pg.wait_for_timeout(600)
    ok('เพิ่มสิทธิ์อ่อนไหว: แตะครั้งแรกยังไม่บันทึก', not [x for x in POSTS if x.get('action')=='save-template'] and pg.locator('.sheet').count()==1)
    pg.click('.sheet [data-x="save"]'); pg.wait_for_timeout(1500)
    ids=sorted(x['position_id'] for x in POSTS if x.get('action')=='save-template')
    ok('แตะยืนยัน → ปรับเฉพาะผู้จัดการร้าน (ไม่แตะผู้ช่วยผู้จัดการ / บาริสต้า)', ids==[pid(1)], ids)
    ok('ไม่แตะ Final Verifier ตลอด', pid(6) not in [x.get('position_id') for x in POSTS])
    # ตรวจสิทธิ์รายคน
    pg.click('[data-a="prTab:check"]'); pg.wait_for_timeout(600)
    ok('ตรวจสิทธิ์รายคน: มีตัวเลือกคน + ตารางที่มา', pg.locator('#pr-who').count()==1 and pg.locator('.pr-eff table').count()==1)
    pg.select_option('#pr-who','U11'); pg.wait_for_timeout(500)
    e0=txt(pg,'.pr-eff')
    ok('สิทธิ์ที่มาจากตำแหน่ง → บอกว่ามาจาก Role ของแผนก + ระดับ', 'Role MGR Shop · Staff' in e0, e0)
    pg.evaluate("S.t.users.find(u=>u.id==='U11').perms='schedule_view,orders,stock';App.render()"); pg.wait_for_timeout(400)
    e=txt(pg,'.pr-eff')
    ok('สิทธิ์เฉพาะคนที่ไม่ได้มาจาก Role → บอกว่าเป็นสิทธิ์เพิ่ม', 'Inventory' in e and 'สิทธิ์เพิ่มเฉพาะคน' in e, e)
    pg.click('[data-a="prTab:adv"]'); pg.wait_for_timeout(600)
    ok('ตั้งค่าขั้นสูง: หน้าเดิมยังอยู่ (ตาราง Role + ปุ่มบันทึกเดิม)', pg.locator('[data-a="savePerms"]').count()==1)
    pg.set_viewport_size({'width':390,'height':844}); pg.click('[data-a="prTab:roles"]'); pg.wait_for_timeout(500)
    ov=pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+2")
    ok('มือถือ: ไม่ล้นจอแนวนอน', not ov)
    # บั๊ก 9 ธ.ค.: แม่แบบสิทธิ์ยังไม่ถูกโหลด / ยังไม่มีเลย → หน้าวาดซ้ำไม่หยุด (posEnsure → render → ยังไม่พร้อม → …) หน้าค้าง
    POS0=dict(POS); POS0['permissions']=[]
    c2=b.new_context(viewport={'width':1366,'height':900}, service_workers='block')
    c2.route(SUPA+'backoffice**', bo)
    c2.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c2.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body=json.dumps(POS0),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c2.route('**/fonts.g*/**',lambda r:r.abort())
    p2=c2.new_page(); p2.set_default_navigation_timeout(20000)
    p2.goto('http://localhost:8767/css/app.css'); p2.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    p2.goto('http://localhost:8767/index.html#set/perms'); p2.wait_for_timeout(4000)
    n=p2.evaluate("(()=>{let n=0;const r0=App.render;App.render=function(){n++;return r0.apply(this,arguments)};return new Promise(res=>setTimeout(()=>{App.render=r0;res(n)},2000))})()")
    ok('ยังไม่มีแม่แบบสิทธิ์เลย: หน้าไม่วาดวนไม่หยุด + แสดงแผนกได้', n<20 and p2.locator('.pr-dept').count()==4, (n, p2.locator('.pr-dept').count()))
    c2.close()
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
