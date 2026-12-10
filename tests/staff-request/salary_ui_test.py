# Staff Request › Salary (HR) — คำขอปรับ / ดู / export เงินเดือน (10 ธ.ค. 2569)
# HR เห็นหมวด Salary · คนอื่นไม่เห็น · ฟอร์มส่งข้อมูลถูก · อนุมัติครบแล้ว: ดูเงินเดือน (แผ่นข้อมูล) / ดาวน์โหลด CSV ครั้งเดียว
import json
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]; CALLS=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
ST=[{'role':'hr_mgr','scope':'all'},{'role':'owner','scope':'all'}]
FLOWS=[{'type':'cert','label_en':'Employment Certificate','label_th':'หนังสือรับรองการทำงาน','grp':'docs','steps':[{'role':'hr','scope':'all'}],'attach':'none','attach_hint':'','enabled':True},
 {'type':'salary_adjust','label_en':'Salary Adjustment','label_th':'ขอปรับเงินเดือน','grp':'salary','steps':ST,'attach':'optional','attach_hint':'','enabled':True},
 {'type':'salary_view','label_en':'View Salary','label_th':'ขอดูเงินเดือน','grp':'salary','steps':ST,'attach':'none','attach_hint':'','enabled':True},
 {'type':'salary_export','label_en':'Export Salary','label_th':'ขอ export เงินเดือน','grp':'salary','steps':ST,'attach':'none','attach_hint':'','enabled':True}]
LATER='2099-01-01T00:00:00+07:00'
def row(t, i): return {'id':i,'no':'SR-'+t,'type':t,'emp_name':'Chacha','branch':'','payload':{'targets':'all','targetNames':'ทุกคน','reason':'ตรวจสอบ'},'attachments':[],'chain':ST,'chainLabels':['HR Manager','Owner'],'step':2,'status':'done',
  'history':[],'created_at':'2026-12-10T03:00:00Z','apply_result':{'until':LATER,'used':False},'mine':True,'canAct':False,'canCancel':False,'salaryReady':True}
MINE=[row('salary_view','11111111-1111-1111-1111-111111111111'), row('salary_export','22222222-2222-2222-2222-222222222222')]
def fake_for(hr):
    def fake(route):
        req=route.request; act=req.url.split('action=')[1].split('&')[0]; body=json.loads(req.post_data or '{}'); CALLS.append((act,body))
        if act=='meta': res={'me':{'name':'x','role':'hr' if hr else 'manager','admin':False,'empId':'E9','branch':'','salaryOK':hr,'hrMgr':False},'flows':FLOWS,'approverOf':[],'inbox':0,'byType':{},
            'salaryTargets':[{'id':'E1','name':'ชาย','code':'E001','branch':'B0001'},{'id':'E2','name':'หญิง','code':'E002','branch':'B0001'}] if hr else [],'perms':[],'branches':[{'code':'B0001','name':'สาขา 1'}],'today':'2026-12-10','team':[],'onBehalfTypes':[],'obReasons':{}}
        elif act=='list': res={'rows':MINE if body.get('scope')=='mine' and hr else []}
        elif act=='submit': res={'row':{**MINE[0],'type':body['type'],'status':'pending','salaryReady':False}}
        elif act=='salary-data': res={'rows':[{'code':'E001','name':'สมชาย ใจดี','nickname':'ชาย','branch':'B0001','position':'ผู้จัดการร้าน','payType':'monthly','rate':'20000'}],'until':LATER,'export':body['id'].startswith('2')}
        else: res={}
        route.fulfill(status=200,body=json.dumps({'ok':True,**res}),headers={'access-control-allow-origin':'*','content-type':'application/json'})
    return fake
def ctx(p,b,tok,hr):
    c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block', accept_downloads=True)
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'staff-request-api**', fake_for(hr))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')"); pg.goto('http://localhost:8767/index.html#req/new'); pg.wait_for_timeout(3500)
    return c,pg
with sync_playwright() as p:
    b=p.chromium.launch()
    c,pg=ctx(p,b,'tok_hr',True)
    t=pg.inner_text('#view')
    ok('HR เห็นหมวด Salary (HR) 3 เรื่อง', 'Salary (HR)' in t and 'Salary Adjustment' in t and 'View Salary' in t and 'Export Salary' in t, t[:400])
    pg.click('[data-a="srNew:salary_adjust"]'); pg.wait_for_timeout(600)
    sh=pg.inner_text('.sheet')
    ok('ฟอร์มปรับเงินเดือนบอกสายอนุมัติ HR Manager → Owner', 'HR Manager → Owner' in sh, sh[:300])
    pg.select_option('.sheet [data-k="targetEmp"]','E2'); pg.fill('.sheet [data-k="newRate"]','450'); pg.fill('.sheet [data-k="effectiveDate"]','2026-12-16'); pg.fill('.sheet [data-k="reason"]','ผ่านทดลองงาน')
    pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(1200)
    sub=[x[1] for x in CALLS if x[0]=='submit']
    ok('ส่งคำขอปรับเงินเดือน: พนักงาน / อัตราใหม่ / วันที่มีผล', sub and sub[-1]['type']=='salary_adjust' and sub[-1]['payload'].get('targetEmp')=='E2' and str(sub[-1]['payload'].get('newRate'))=='450' and sub[-1]['payload'].get('effectiveDate')=='2026-12-16', sub[-1:])
    pg.evaluate("location.hash='#req/new'"); pg.wait_for_timeout(800)
    pg.click('[data-a="srNew:salary_view"]'); pg.wait_for_timeout(600)
    pg.check('.sheet [data-k="all"]'); pg.fill('.sheet [data-k="reason"]','ตรวจโครงสร้างค่าจ้าง'); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(1200)
    sub=[x[1] for x in CALLS if x[0]=='submit']
    ok('ส่งคำขอดูเงินเดือน (ทุกคน)', sub[-1]['type']=='salary_view' and sub[-1]['payload'].get('targets')=='all', sub[-1:])
    pg.evaluate("location.hash='#req/mine'"); pg.wait_for_timeout(1500)
    pg.click('[data-a="srSalary:11111111-1111-1111-1111-111111111111"]'); pg.wait_for_timeout(1000)
    ok('อนุมัติครบ → ดูเงินเดือนได้ (แผ่นข้อมูล)', '20,000 บาท' in pg.inner_text('.sheet') and 'ดูได้ถึง' in pg.inner_text('.sheet'))
    pg.click('.sheet [data-act="cancel"]'); pg.wait_for_timeout(300)
    ok('ปิดแผ่นข้อมูลได้', pg.locator('.sheet').count()==0)
    with pg.expect_download() as d: pg.click('[data-a="srSalary:22222222-2222-2222-2222-222222222222"]')
    dl=d.value; data=open(dl.path(),encoding='utf-8-sig').read()
    ok('export: ดาวน์โหลด CSV มีอัตราค่าจ้าง', dl.suggested_filename.endswith('.csv') and '20000' in data and 'อัตรา' in data, data[:200])
    c.close()
    c,pg=ctx(p,b,'tok_mgrhr',False)
    t=pg.inner_text('#view')
    ok('ไม่ใช่ HR: ไม่เห็นหมวด Salary', 'Salary' not in t and 'Employment Certificate' in t, t[:300])
    c.close()
    ok('ไม่มี error ในหน้าเว็บ', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
