# Special Access (11 ธ.ค. 2569): สิทธิ์ที่ได้จาก Access Request โผล่เป็นกลุ่มเมนู "Special Access" พร้อมวันหมดอายุ
# · บัญชีในหน้าเว็บยังไม่มีสิทธิ์ที่เพิ่งอนุมัติ → โหลดข้อมูลบัญชีใหม่เอง · Owner กด "ยกเลิกสิทธิ์" ได้จาก All Requests
# ใช้ backoffice จำลอง tests/hr/mock.py (:8798) + staff-request-api จำลองในไฟล์นี้
import json
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]; CALLS=[]; BOOT=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
FLOWS=[{'type':'access','label_en':'Access Request','label_th':'ขอสิทธิ์หน้าจอ','grp':'access','steps':[{'role':'manager','scope':'branch'},{'role':'owner','scope':'all'}],'attach':'none','attach_hint':'','enabled':True,'allow':None}]
GRANTS={'tok_mgrhr':[{'perm':'stock','expires_at':'2026-12-12','applied':True,'no':'SR261211-440F'}]}
ROW={'id':'11111111-1111-1111-1111-111111111111','no':'SR261211-440F','type':'access','emp_name':'Pae','branch':'B0001','payload':{'perms':['stock'],'until':'2026-12-12','reason':'ทดสอบ'},'attachments':[],
     'chain':[{'role':'manager','scope':'branch'},{'role':'owner','scope':'all'}],'chainLabels':['Manager (สาขาผู้ขอ)','Owner'],'step':2,'status':'done','history':[{'act':'submitted','by':'Pae','at':'2026-12-11T06:07:00Z'}],
     'created_at':'2026-12-11T06:07:00Z','canAct':False,'canCancel':False,'mine':False,'grants':[{'perm':'stock','status':'active','expires_at':'2026-12-12','applied':True}],'canRevoke':True}
def J(route,res,st=200): route.fulfill(status=st,body=json.dumps({'ok':st==200,**res}),headers={'access-control-allow-origin':'*','content-type':'application/json'})
def fake(route):
    req=route.request; tok=req.headers.get('x-cms-session',''); act=req.url.split('action=')[1].split('&')[0]; body=json.loads(req.post_data or '{}'); CALLS.append((act,body,tok))
    if act=='meta': return J(route,{'me':{'name':'x','role':'owner' if tok=='tok_owner' else 'manager','admin':tok=='tok_owner','empId':'','branch':'B0001'},'flows':FLOWS,'approverOf':['access'] if tok=='tok_owner' else [],'inbox':0,'byType':{},'perms':[['stock','Inventory'],['payroll','Payroll']],'allPerms':[],'branches':[{'code':'B0001','name':'ตลาด'}],'today':'2026-12-11','team':[],'onBehalfTypes':[],'obReasons':{}})
    if act=='my-grants': return J(route,{'grants':GRANTS.get(tok,[])})
    if act=='list': return J(route,{'rows':[ROW] if body.get('scope')=='all' and tok=='tok_owner' else []})
    if act=='revoke-grant': return J(route,{'row':{**ROW,'canRevoke':False,'grants':[{**ROW['grants'][0],'status':'revoked'}]}})
    J(route,{})
def ctx(p, dev='pc'):
    b=p.chromium.launch(); kw=dict(**p.devices['iPhone 13']) if dev=='mobile' else dict(viewport={'width':1366,'height':900})
    c=b.new_context(**kw, service_workers='block')
    def bo(r):
        if 'bootstrap' in (r.request.post_data or '') + r.request.url: BOOT.append(1)
        r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice')))
    c.route(SUPA+'backoffice**', bo)
    c.route(SUPA+'it-control-center**',lambda r:J(r,{'rows':[]}))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'staff-request-api**', fake)
    c.route('**/fonts.g*/**',lambda r:r.abort())
    return b,c
def login(c, tok, hash='#today'):
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"localStorage.clear();sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html'+hash); pg.wait_for_timeout(5000); return pg
SA="(()=>{const b=document.querySelector('#nav [data-special-access]');return b?[...b.querySelectorAll('a')].map(a=>a.getAttribute('href')+' '+a.textContent.trim()):null})()"
with sync_playwright() as p:
    b,c=ctx(p); pg=login(c,'tok_mgrhr')
    sa=pg.evaluate(SA)
    ok('Manager ได้สิทธิ์ Inventory จากคำขอ → กลุ่ม Special Access มีเมนู Inventory', bool(sa) and sa[0].startswith('#stock') and 'Inventory' in sa[0], sa)
    ok('แสดงวันหมดอายุ', bool(sa) and 'ใช้ได้ถึง' in sa[0], sa)
    order=pg.evaluate("[...document.querySelectorAll('#nav > *')].map(x=>x.dataset.specialAccess?'SA':x.tagName)")
    ok('กลุ่ม Special Access อยู่ก่อนกลุ่ม People (หัวข้อแรก)', 'SA' in order and order.index('SA') < order.index('H4'), order)
    pg.click('#nav [data-special-access] a'); pg.wait_for_timeout(1200)
    ok('กดแล้วเปิดหน้า Inventory', pg.evaluate("S.route.mod")=='stock', pg.evaluate("S.route"))
    # สิทธิ์ที่อนุมัติแล้วแต่บัญชีในหน้าเว็บยังไม่มี → โหลดข้อมูลบัญชีใหม่ (ครั้งเดียว ไม่วน)
    GRANTS['tok_mgrhr']=[{'perm':'payroll','expires_at':'2026-12-12','applied':True,'no':'SR2'}]; n0=len(BOOT)
    pg.evaluate("SPECIAL_ACCESS.at=0; document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(2500)
    pg.evaluate("SPECIAL_ACCESS.at=0; document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(2500)
    ok('สิทธิ์ใหม่ยังไม่อยู่ในบัญชีหน้าเว็บ → โหลดข้อมูลบัญชีใหม่ 1 ครั้ง (ไม่วน)', len(BOOT)-n0==1, len(BOOT)-n0)
    # ถูกถอน → กลุ่มหายเมื่อไม่มีสิทธิ์
    GRANTS['tok_mgrhr']=[]
    pg.evaluate("SPECIAL_ACCESS.at=0; document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(2500)
    ok('ถอนสิทธิ์แล้ว → กลุ่ม Special Access หาย', pg.evaluate(SA) is None, pg.evaluate(SA))
    b.close()
    b,c=ctx(p); pg=login(c,'tok_owner','#req/all')
    ok('Owner ไม่มีกลุ่ม Special Access (เห็นทุกเมนูอยู่แล้ว)', pg.evaluate(SA) is None and not any(a=='my-grants' and t=='tok_owner' for a,_,t in CALLS))
    ok('All Requests: แสดงสิทธิ์ที่ใช้งานอยู่ + ปุ่มยกเลิกสิทธิ์', pg.locator('.sr-grants').count()==1 and 'ใช้ได้ถึง' in pg.inner_text('.sr-grants') and pg.locator('[data-a^="srRevoke:"]').count()==1, pg.inner_text('#view')[:400])
    pg.click('[data-a^="srRevoke:"]'); pg.wait_for_timeout(500); pg.fill('.sheet textarea','ช่วยงานเสร็จแล้ว'); pg.click('.sheet [data-act="save"]'); pg.wait_for_timeout(1000)
    ok('ยกเลิกสิทธิ์ → เรียก revoke-grant พร้อมเหตุผล', any(a=='revoke-grant' and bd.get('id')==ROW['id'] and bd.get('note')=='ช่วยงานเสร็จแล้ว' for a,bd,_ in CALLS))
    b.close()
    b,c=ctx(p,'mobile'); GRANTS['tok_mgrhr']=[{'perm':'stock','expires_at':'2026-12-12','applied':True,'no':'SR3'}]; pg=login(c,'tok_mgrhr')
    ok('มือถือ: ไม่ล้นจอ', pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    b.close()
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
