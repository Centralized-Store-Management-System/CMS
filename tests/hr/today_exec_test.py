# หน้า Today › วันนี้ของสาขา: Manager สาขาไม่เห็น Final Verifier / Back Office · Owner เห็น Back Office แต่ไม่เห็นผู้บริหาร
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
SEED="""(()=>{const T=today();S.t.schedule=[{date:T,empId:'E1',branch:'B0001',shift:'M',start:'',end:''},{date:T,empId:'E8',branch:'',shift:'BO',start:'',end:''},{date:T,empId:'E9',branch:'',shift:'BO',start:'',end:''}];S.rev++;})()"""
IDS="todayRoster().map(r=>r.e.id).sort().join(',')"
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
    pg.evaluate(SEED)
    o=pg.evaluate(IDS); ok('Owner: เห็น Back Office (E9) ไม่เห็น Final (E8)', 'E9' in o and 'E8' not in o and 'E1' in o, o)
    pg.evaluate("S.__me=S.me; S.me={...S.me, role:'manager', empId:'E1'}; S.branch='B0001'")
    m=pg.evaluate(IDS); ok('Manager สาขา (เลือกสาขา): ไม่เห็น Final / Back Office', m=='E1', m)
    pg.evaluate("S.branch=''"); m=pg.evaluate(IDS); ok('Manager สาขา (ทุกสาขา): ไม่เห็น Final / Back Office', m=='E1', m)
    pg.evaluate("S.me={...S.me, role:'hr', empId:'E9'}"); h=pg.evaluate(IDS); ok('HR Back Office: เห็นทีมส่วนกลาง ไม่เห็น Final', 'E9' in h and 'E8' not in h, h)
print(f'ผ่าน {sum(R)} / {len(R)}')
