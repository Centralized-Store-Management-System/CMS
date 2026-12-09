# Staff Request หน้าเว็บ: เมนูกดขยาย + เมนูย่อยภาษาอังกฤษ · ใครเห็น Settings · ยื่นคำขอ (แนบเอกสารบังคับ) · อนุมัติ · ปุ่มในแอปพนักงาน · ตัวหนังสืออ่านออกใน Theme forest
# ใช้ backoffice จำลอง tests/hr/mock.py (:8798) + staff-request-api จำลองในไฟล์นี้
import json, os, sys
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
FLOWS=[
 {'type':'access','label_en':'Access Request','label_th':'ขอสิทธิ์หน้าจอ','grp':'access','steps':[{'role':'manager','scope':'branch'},{'role':'owner','scope':'all'}],'attach':'none','attach_hint':'','enabled':True,'allow':None},
 {'type':'cert','label_en':'Employment Certificate','label_th':'หนังสือรับรองการทำงาน','grp':'docs','steps':[{'role':'hr','scope':'all'}],'attach':'none','attach_hint':'','enabled':True},
 {'type':'resign','label_en':'Resignation','label_th':'แจ้งลาออก','grp':'access','steps':[{'role':'manager','scope':'branch'},{'role':'hr','scope':'all'},{'role':'owner','scope':'all'}],'attach':'required','attach_hint':'แนบใบลาออก','enabled':True},
]
CALLS=[]
ROW={'id':'11111111-1111-1111-1111-111111111111','no':'SR261209-AB12','type':'resign','emp_name':'Somchai','branch':'B0001','payload':{'lastDay':'2026-12-31','reason':'ย้ายบ้าน'},'attachments':[{'path':'req/x.pdf','name':'ใบลาออก.pdf'}],
     'chain':[{'role':'manager','scope':'branch'},{'role':'hr','scope':'all'}],'chainLabels':['Manager (สาขาผู้ขอ)','HR'],'step':1,'status':'pending','history':[{'act':'submitted','by':'Somchai','at':'2026-12-09T03:00:00Z'}],
     'created_at':'2026-12-09T03:00:00Z','canAct':True,'canCancel':False,'mine':False}
def fake(route):
    req=route.request; tok=req.headers.get('x-cms-session',''); kind=req.headers.get('x-cms-kind','')
    act=req.url.split('action=')[1].split('&')[0]; body=json.loads(req.post_data or '{}'); CALLS.append((act,body,kind))
    admin = tok=='tok_owner'; appr = ['access','cert','resign'] if tok in ('tok_owner','tok_hr') else []
    if act=='meta': res={'me':{'name':'x','role':'owner','admin':admin,'empId':'E1' if tok!='tok_owner' else '','branch':'B0001'},'flows':FLOWS,'approverOf':appr,'inbox':1 if appr else 0,'byType':{'resign':1 if appr else 0},'perms':[['hr','HR บุคคล'],['stock','Inventory']],'allPerms':[['hr','HR บุคคล'],['stock','Inventory'],['users','User Management'],['admin','System Admin']] if admin else [],'branches':[{'code':'B0001','name':'ตลาด'},{'code':'B0002','name':'เมือง'}],'today':'2026-12-09','team':[{'id':'E9','name':'Chacha','code':'H009','branch':'B0001'}] if tok in ('tok_owner','tok_hr','tok_mgrhr') else [],'onBehalfTypes':['resign','transfer','profile'],'obReasons':{'verbal':'พนักงานแจ้งด้วยวาจา','letter':'พนักงานส่งเอกสารมา','absent':'ขาดงานติดต่อกัน / ติดต่อไม่ได้'}}
    elif act=='list': res={'rows':[ROW] if body.get('scope') in ('inbox','all','type') and appr else []}
    elif act=='upload': res={'file':{'path':'tmp/x/1.pdf','name':body['name'],'mime':body['mime'],'size':10}}
    elif act=='submit':
        if not body.get('attachments') and body.get('type')=='resign' and body.get('onBehalfReason')!='absent': return route.fulfill(status=400,body=json.dumps({'ok':False,'error':'ต้องแนบเอกสาร'}),headers={'access-control-allow-origin':'*','content-type':'application/json'})
        res={'row':{**ROW,'id':'2','mine':True,'canAct':False}}
    elif act=='decide': res={'row':{**ROW,'step':2}}
    elif act=='flows-save': res={'flows':FLOWS}
    else: res={}
    route.fulfill(status=200,body=json.dumps({'ok':True,**res}),headers={'access-control-allow-origin':'*','content-type':'application/json'})
def ctx(p, pkg='prototype', dev='pc'):
    b=p.chromium.launch(); kw=dict(**p.devices['iPhone 13']) if dev=='mobile' else dict(viewport={'width':1366,'height':900})
    c=b.new_context(**kw, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    rows=[{"scope_key":"x","app_key":a,"surface":"web","device_class":d,"theme_enabled":True,"theme_package":pkg,"theme_version":"1","version":1} for a in ('backoffice','staff') for d in ('mobile','pc')]
    c.route(SUPA+'it-control-center**',lambda r:r.fulfill(status=200,body=json.dumps({"ok":True,"rows":rows}),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'staff-request-api**', fake)   # ลงทะเบียนทีหลัง = มาก่อน
    c.route('**/fonts.g*/**',lambda r:r.abort())
    return b,c
def login(c, tok, hash='#today'):
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200])); pg.on('dialog',lambda d:d.dismiss())
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"localStorage.clear();sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html'+hash); pg.wait_for_timeout(3500); return pg
sub=lambda pg: pg.evaluate("[...document.querySelectorAll('#srSubnav a, #srSubnav span')].map(x=>x.textContent.replace(/\\d+$/,'').trim())")
with sync_playwright() as p:
    b,c=ctx(p); pg=login(c,'tok_owner')
    nav=pg.evaluate("[...document.querySelectorAll('#nav > *')].map(x=>x.textContent.trim())")
    i=next((k for k,t in enumerate(nav) if t.startswith('Staff Request')),-1)
    ok('Owner: เมนู Staff Request อยู่ในกลุ่ม People ต่อจาก Time Attendance', i>0 and nav[i-1].startswith('Time Attendance'), nav)
    ok('ตัวเลขรออนุมัติบนเมนู', pg.locator('#nav a[href="#req"] .dot').count()==1)
    pg.click('#nav a[href="#req"]'); pg.wait_for_timeout(1500)
    s=sub(pg)
    ok('กดแล้วมีเมนูย่อยภาษาอังกฤษ', all(x in s for x in ['Pending My Approval','By Type','Resignation','Settings','Approval Flow','All Requests']), s)
    ok('Owner (ไม่ผูกพนักงาน): ไม่มี My Requests / New Request มีแค่ Submit on Behalf', 'My Requests' not in s and 'New Request' not in s and 'Submit on Behalf' in s, s)
    ok('กดเมนูหลักอีกครั้ง = ย่อ', (pg.click('#nav a[href="#req"]') or pg.wait_for_timeout(400) or True) and pg.locator('#srSubnav').count()==0)
    ok('หน้า Pending My Approval แสดงคำขอ + ลำดับอนุมัติ', pg.locator('.sr-card').count()==1 and 'HR' in pg.inner_text('.sr-chain'), pg.inner_text('#view')[:300])
    pg.click('.sr-card [data-a$=":approve"]'); pg.wait_for_timeout(500); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(800)
    ok('อนุมัติ → เรียก decide', any(a=='decide' and bd.get('decision')=='approve' for a,bd,_ in CALLS))
    pg.goto('http://localhost:8767/index.html#req/new'); pg.wait_for_timeout(800)
    tiles=pg.evaluate("[...document.querySelectorAll('.sr-tile')].map(t=>t.dataset.a)")
    ok('Owner: หน้า Submit on Behalf มีเฉพาะเรื่องที่ยื่นแทนได้', tiles==['srNew:resign'], tiles)
    pg.click('[data-a="srNew:resign"]'); pg.wait_for_timeout(400)
    fe=pg.evaluate("[...document.querySelectorAll('.sheet [data-k=\"forEmp\"] option')].map(o=>o.textContent)")
    ok('Owner: ช่องยื่นในนามของ ไม่มี "ตัวฉันเอง" และตัวเลือกว่างไม่ซ้ำ', 'ตัวฉันเอง' not in fe and sum(1 for o in fe if o.startswith('เลือก'))==1, fe); pg.click('.sheet [data-act="cancel"]'); pg.wait_for_timeout(300)
    pg.goto('http://localhost:8767/index.html#req/flow'); pg.wait_for_timeout(1200)
    ok('Owner เห็น Approval Flow', pg.locator('[data-a="srFlow:resign"]').count()==1)
    pg.click('[data-a="srFlow:access"]'); pg.wait_for_timeout(500)
    ok('Access Request: Owner เลือกหน้าจอที่เปิดให้ขอได้', pg.locator('.sheet [data-k="allow"] input').count()==4)
    pg.locator('.sheet [data-k="allow"] input[value="admin"]').evaluate("e=>{e.checked=false}"); pg.locator('.sheet [data-k="allow"] input[value="users"]').evaluate("e=>{e.checked=false}")
    pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(800)
    fs=[bd for a,bd,_ in CALLS if a=='flows-save']
    ok('บันทึกแล้วส่งรายการที่เปิดให้ขอ (ไม่มี users/admin)', fs and sorted(fs[-1].get('allow',[]))==['hr','stock'], fs)
    b.close()
    for tok,role in (('tok_hr','HR'),('tok_staff','Staff')):
        b,c=ctx(p); pg=login(c,tok,'#req'); pg.wait_for_timeout(1000); s=sub(pg)
        ok(f'{role}: ไม่เห็น Settings (ไม่มีสิทธิ์ reqadmin)', 'Settings' not in s and 'Approval Flow' not in s, s)
        if role=='Staff':
            ok('Staff: ไม่เห็น Pending/By Type แต่ยื่นคำขอได้', 'Pending My Approval' not in s and 'New Request' in s, s)
            pg.goto('http://localhost:8767/index.html#req/new'); pg.wait_for_timeout(800); pg.click('[data-a="srNew:resign"]'); pg.wait_for_timeout(400)
            ok('Staff: ไม่มีช่องยื่นแทน', pg.locator('.sheet [data-k="forEmp"]').count()==0)
        if role=='HR':
            pg.goto('http://localhost:8767/index.html#req/flow'); pg.wait_for_timeout(800)
            ok('HR เปิดลิงก์ Approval Flow ตรงๆ ไม่ได้', pg.locator('[data-a^="srFlow"]').count()==0)
            pg.goto('http://localhost:8767/index.html#req/new'); pg.wait_for_timeout(800)
            pg.click('[data-a="srNew:resign"]'); pg.wait_for_timeout(500)
            ok('ฟอร์มลาออกมีช่องแนบเอกสาร (บังคับ)', pg.locator('#sr-files').count()==1)
            pg.fill('.sheet input[type=date]','2026-12-31'); pg.fill('.sheet [data-k="reason"]','ย้ายบ้าน'); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(800)
            ok('ไม่แนบเอกสาร → ส่งไม่ได้ ขึ้นข้อความ', 'แนบ' in pg.inner_text('.sheet'), pg.inner_text('.sheet')[:200])
            pg.set_input_files('#sr-files', files=[{'name':'resign.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 test'}]); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(1200)
            sub_calls=[bd for a,bd,_ in CALLS if a=='submit' and bd.get('attachments')]
            ok('แนบแล้ว → อัปโหลด + ส่งคำขอพร้อมไฟล์', len(sub_calls)==1 and sub_calls[0]['payload'].get('lastDay')=='2026-12-31', sub_calls)
            # ยื่นแทน: เลือกพนักงาน + ขาดงาน → ไม่ต้องแนบใบลาออก แต่ต้องมีหมายเหตุ
            pg.goto('http://localhost:8767/index.html#req/new'); pg.wait_for_timeout(800)
            ok('หน้า New Request บอกว่ายื่นแทนได้', 'ยื่นแทน' in pg.inner_text('.sr-hint'))
            pg.click('[data-a="srNew:resign"]'); pg.wait_for_timeout(500)
            ok('ช่องเหตุผลยื่นแทนซ่อนไว้จนกว่าจะเลือกพนักงาน', not pg.locator('.sheet [data-k="obReason"]').is_visible())
            pg.select_option('.sheet [data-k="forEmp"]','E9'); pg.select_option('.sheet [data-k="obReason"]','absent'); pg.wait_for_timeout(200)
            ok('เลือกพนักงาน + ขาดงาน → แนบเอกสารไม่บังคับ', pg.locator('.sheet [data-k="obReason"]').is_visible() and 'ไม่บังคับ' in pg.inner_text('#sr-att-req'))
            pg.fill('.sheet input[type=date]','2026-12-20'); pg.fill('.sheet [data-k="reason"]','ขาดงาน 3 วัน'); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(600)
            ok('ไม่เขียนหมายเหตุยื่นแทน → ส่งไม่ได้', 'หมายเหตุ' in pg.inner_text('.sheet'))
            pg.fill('.sheet [data-k="obNote"]','โทรไม่ติดตั้งแต่ 15 ธ.ค.'); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(1000)
            ob=[bd for a,bd,_ in CALLS if a=='submit' and bd.get('forEmp')=='E9']
            ok('ส่งคำขอแทน: forEmp + เหตุผล + หมายเหตุ ไม่มีไฟล์', len(ob)==1 and ob[0]['onBehalfReason']=='absent' and not ob[0]['attachments'] and 'forEmp' not in ob[0]['payload'], ob)
        b.close()
    # มือถือ: เมนูย่อยอยู่บนสุดของหน้า
    b,c=ctx(p,'prototype','mobile'); pg=login(c,'tok_owner','#req/inbox'); pg.wait_for_timeout(800)
    ok('มือถือ: มีเมนู Staff Request บนสุดของหน้า', pg.locator('.sr-mnav').is_visible()); b.close()
    # แอปพนักงาน: ปุ่มแยกใต้แถบแท็บ → หน้าต่างยื่นคำขอ (ส่ง x-cms-kind: staff)
    b,c=ctx(p,'prototype','mobile'); pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/clock.html'); pg.wait_for_timeout(2500)
    pg.evaluate("S.token='tok_staff';document.body.insertAdjacentHTML('beforeend','<nav class=\"tabs clock-tabs\"><a>ตารางของฉัน</a></nav>')"); pg.wait_for_timeout(400)
    ok('แอปพนักงาน: ปุ่ม Staff Request แยกจากแท็บ', pg.locator('#sr-open').count()==1)
    pg.click('#sr-open'); pg.wait_for_timeout(1200)
    ok('กดแล้วเปิดหน้ายื่นคำขอ + คำขอของฉัน', pg.locator('#sr-clock .sr-tile').count()==3 and 'My Requests' in pg.inner_text('#sr-clock'), pg.inner_text('body')[:200])
    ok('แอปพนักงานเรียก API แบบ staff', any(k=='staff' for _,_,k in CALLS)); b.close()
    # Theme forest: ตัวหนังสือในหน้า Staff Request อ่านออก
    PROBE=open(os.path.join(os.path.dirname(__file__),'..','hr','contrast_probe.js')).read()
    bad=[]
    for dev in ('pc','mobile'):
        b,c=ctx(p,'forest',dev); pg=login(c,'tok_owner','#req/inbox'); pg.wait_for_timeout(800)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        bad+= [f for f in pg.evaluate(PROBE) if f['kind']!='cramped' or 'sr-' in f['sel']]
        pg.goto('http://localhost:8767/index.html#req/new'); pg.wait_for_timeout(800); bad+=pg.evaluate(PROBE); b.close()
    ok('Theme forest: ตัวหนังสือใน Staff Request อ่านออกทุกจุด', not bad, bad[:5])
    ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
