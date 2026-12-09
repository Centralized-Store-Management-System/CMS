# จัดกลุ่มตามแผนก (HR › Employees / System › Users) + สลับกลับเป็นสาขา/รายชื่อได้ · ตำแหน่งยังไม่โหลด = แบบเดิม
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
D1,D2='11111111-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000002'
POS={'ok':True,'departments':[{'id':D1,'name':'Store Operations'},{'id':D2,'name':'HR'}],'sync':[],'permissions':[],
     'positions':[{'id':'aaaaaaaa-0000-0000-0000-000000000001','position_code':'MANAGER','name_th':'ผู้จัดการร้าน','status':'active','department_id':D1},
                  {'id':'aaaaaaaa-0000-0000-0000-000000000002','position_code':'BARISTA','name_th':'บาริสต้า','status':'active','department_id':D1},
                  {'id':'aaaaaaaa-0000-0000-0000-000000000003','position_code':'HR','name_th':'Human Resources','status':'active','department_id':D2}]}
heads=lambda pg: pg.evaluate("[...document.querySelectorAll('#view h3.h3')].map(h=>h.childNodes[0].textContent.trim())")
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body=json.dumps(POS),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#hr/emp'); pg.wait_for_timeout(4000)
    h=heads(pg)
    ok('HR: จัดกลุ่มตามแผนกเป็นค่าเริ่มต้น', h[:2]==['Store Operations','HR'], h)
    ok('HR: คนที่ตำแหน่งไม่มีในรายการอยู่ "ไม่ระบุแผนก" ท้ายสุด', 'ไม่ระบุแผนก' in h and h.index('ไม่ระบุแผนก')>h.index('HR'), h)
    ok('HR: พนักงานครบทุกคน ไม่หาย', pg.locator('#view .row[data-a^="emp:"]').count()==5)
    ok('HR: มีปุ่มสลับ แผนก | สาขา', pg.locator('[data-a="gbd:emp:branch"]').count()==1 and pg.locator('[data-a="newEmp"]').count()==1)
    pg.click('[data-a="gbd:emp:branch"]'); pg.wait_for_timeout(600); h2=heads(pg)
    ok('HR: กดสาขา → กลับเป็นแบบเดิม', 'Store Operations' not in h2 and pg.locator('#view .row[data-a^="emp:"]').count()==5, h2)
    pg.reload(); pg.wait_for_timeout(4000)
    ok('HR: จำค่าที่เลือก', 'Store Operations' not in heads(pg))
    pg.goto('http://localhost:8767/index.html#users'); pg.wait_for_timeout(2500); hu=heads(pg)
    ok('Users: จัดกลุ่มตามแผนก + บัญชีระบบแยกกลุ่ม', 'บัญชีระบบ (ไม่ผูกพนักงาน)' in hu and 'Store Operations' in hu and hu.index('บัญชีระบบ (ไม่ผูกพนักงาน)')<hu.index('Store Operations'), hu)
    ok('Users: บัญชีครบ', pg.locator('#view .row[data-a^="user:"]').count()==3)
    pg.click('.row[data-a="user:U10"]'); pg.wait_for_timeout(500)
    ok('Users: กดแถวยังเปิดฟอร์มได้ (ปุ่มเดิมทำงาน)', pg.locator('.sheet').count()==1); pg.keyboard.press('Escape')
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
