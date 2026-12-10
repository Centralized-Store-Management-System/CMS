# ระบบ IT › ใยแมงมุมคน: กลุ่มพนักงาน — Back Office/ผู้บริหารไม่สังกัดสาขา = ถูกต้อง (ไม่ขึ้นว่า "ยังไม่ได้ระบุสาขา")
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1280,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
    pg.add_script_tag(url='http://localhost:8767/js/link-web.js?t=1'); pg.wait_for_timeout(300)
    V=lambda id: pg.evaluate(f"(()=>{{ACT.wbKind('emp'); ACT.wbPick('{id}'); const d=document.createElement('div'); d.innerHTML=modBy('web').view(); return d.innerText}})()")
    t=V('E9'); ok('Chacha (HR): สาขา = Back Office ไม่ใช่ข้อมูลขาด', 'Back Office — ไม่สังกัดสาขา' in t and 'ส่วนกลาง' not in t and 'ยังไม่ได้ระบุสาขา' not in t, t[:400])
    ok('Chacha: แสดงกลุ่ม Back Office', 'Back Office · ลงเวลา' in t, t[:400])
    t=V('E8'); ok('Final: ไม่สังกัดสาขา (ผู้บริหารสูงสุด)', 'ไม่สังกัดสาขา (ผู้บริหารสูงสุด)' in t and 'ยังไม่ได้ระบุสาขา' not in t, t[:400])
    pg.evaluate("S.t.schedule=[{date:S.month+'-05',empId:'E8',branch:'',shift:'BO'}]")
    t=V('E8'); ok('Final มีตารางงาน → เตือนข้อมูลขัดกับกลุ่ม', 'ผู้บริหารสูงสุด แต่ยังมีข้อมูล' in t, t[:400])
    t=V('E1'); ok('Manager สาขา: กลุ่มสาขา', 'สาขา · Roster สาขา' in t, t[:400])
    pg.evaluate("S.t.employees.push({id:'EX',code:'X1',firstName:'ทดลอง',nickname:'NewR',role:'auditor',branch:'',status:'ประจำ'})")
    t=V('EX'); ok('Role ใหม่ที่ยังไม่กำหนดกลุ่ม → เตือน', 'ยังไม่ได้กำหนดกลุ่ม' in t, t[:400])
    ok('ไม่มี error', not errs, errs[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
