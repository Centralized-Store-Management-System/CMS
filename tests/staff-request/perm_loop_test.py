# บั๊ก 9 ธ.ค. 2569: สร้างตำแหน่งที่มีสิทธิ์ Staff Request Settings (reqadmin) แล้ว "กำลังบันทึก" ไม่หยุด
# ต้นเหตุ: เซิร์ฟเวอร์ backoffice ตัด reqadmin ทิ้งตอนบันทึก → หน้าเว็บ (hr-position-perms.js) เห็นว่ายังไม่ตรงตำแหน่ง → บันทึกซ้ำทุก 0.9 วิ
# ต้องเขียนบัญชีไม่เกิน 1 ครั้ง แล้วหยุด (reqadmin ให้ฐานข้อมูลใส่เอง: iam_propagate)
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
PID='3e7f1c5f-533a-4c91-bdae-3a27c744c747'
POS={'ok':True,'positions':[{'id':PID,'position_code':'MANAGER','name_th':'ผู้จัดการร้าน','status':'active','level':'Management'}],'departments':[],'sync':[],
     'permissions':[{'position_id':PID,'application_key':'cms','status':'active','permission_codes':['role:manager','time','stock','reqadmin'],'branch_scope':'assigned','version':1}]}
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body=json.dumps(POS),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
    pg.goto('http://localhost:8767/index.html#hr'); pg.wait_for_timeout(9000)
    st=json.loads(urllib.request.urlopen('http://127.0.0.1:8798/state').read())
    uw=[w for w in st['writes'] if w.get('table')=='users']
    u10=[u for u in st['db']['users'] if u['id']=='U10'][0]
    ok('ซิงก์ตามตำแหน่งเขียนบัญชีไม่เกิน 1 ครั้ง (ไม่วนบันทึก)', len(uw)<=1, f'{len(uw)} ครั้ง')
    ok('สิทธิ์ที่เซิร์ฟเวอร์รู้จักถูกตั้งตามตำแหน่ง', set(filter(None,u10.get('perms','').split(',')))>={'time','stock'}, u10.get('perms'))
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
