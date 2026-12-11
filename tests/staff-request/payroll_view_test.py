# Payroll ดูอย่างเดียว (11 ธ.ค. 2569): สิทธิ์ payroll_view จากคำขอที่ Owner อนุมัติ → เห็นเงินเดือนพนักงานสาขาที่ดูแล แบบดูอย่างเดียว
# · ไม่มีปิดงวด / ไฟล์โอนเงิน / สลิป / แก้ไข · ตัวเลขไม่ลงเครื่อง · สิทธิ์หาย (หมดอายุ/ยกเลิก) → ตัวเลขหาย · HR / Owner หน้าเดิม
import json
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]; CALLS=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
STATE={'grant':True}
def J(route,res,st=200): route.fulfill(status=st,body=json.dumps({'ok':st==200,**res}),headers={'access-control-allow-origin':'*','content-type':'application/json'})
def fake(route):
    req=route.request; tok=req.headers.get('x-cms-session',''); act=req.url.split('action=')[1].split('&')[0]; CALLS.append((act,tok))
    if act=='my-grants': return J(route,{'grants':[{'perm':'payroll_view','expires_at':'2026-12-17','applied':True,'no':'SR261211-PV01'}] if STATE['grant'] and tok=='tok_staff' else []})
    if act=='payroll-view':
        if not STATE['grant'] or tok!='tok_staff': return J(route,{'error':'ไม่มีสิทธิ์ดูเงินเดือน (ต้องเป็นสิทธิ์ที่ Owner อนุมัติ และยังไม่หมดอายุ)'},403)
        return J(route,{'until':'2026-12-17','no':'SR261211-PV01','emps':[{'id':'E1','payType':'monthly','rate':12345,'ssoEnrolled':''},{'id':'E2','payType':'daily','rate':401,'ssoEnrolled':''}]})
    if act=='meta': return J(route,{'me':{'name':'x','role':'staff','admin':False},'flows':[],'approverOf':[],'inbox':0,'byType':{},'perms':[],'allPerms':[],'branches':[],'today':'2026-12-11','team':[],'onBehalfTypes':[],'obReasons':{}})
    J(route,{'rows':[]})
def ctx(p, dev='pc'):
    b=p.chromium.launch(); kw=dict(**p.devices['iPhone 13']) if dev=='mobile' else dict(viewport={'width':1366,'height':900})
    c=b.new_context(**kw, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'it-control-center**',lambda r:J(r,{'rows':[]}))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'staff-request-api**', fake)
    c.route('**/fonts.g*/**',lambda r:r.abort())
    return b,c
def login(c, tok, hash):
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"localStorage.clear();sessionStorage.setItem('amz.tok','{tok}')")
    pg.goto('http://localhost:8767/index.html'+hash); pg.wait_for_timeout(5500); return pg
with sync_playwright() as p:
    b,c=ctx(p); pg=login(c,'tok_staff','#today')
    ok('ได้สิทธิ์ดู → เมนู Payroll อยู่ใน Special Access', pg.locator('#nav [data-special-access] a[href="#pay"]').count()==1, pg.evaluate("document.querySelector('#nav').innerText.slice(0,300)"))
    pg.click('#nav [data-special-access] a[href="#pay"]'); pg.wait_for_timeout(2500)
    v=pg.inner_text('#view')
    ok('แถบบอก "ดูอย่างเดียว" + เลขคำขอ + วันหมดอายุ', 'ดูอย่างเดียว' in v and 'SR261211-PV01' in v and 'ใช้ได้ถึง' in v, v[:300])
    rows=pg.evaluate("[...document.querySelectorAll('#view .row[data-a^=\"pay:\"]')].map(x=>x.dataset.a)")
    ok('เห็นเฉพาะพนักงานสาขาที่ได้รับอนุญาต (E1, E2) ไม่มี HR / ผู้บริหาร', sorted(rows)==['pay:E1','pay:E2'], rows)
    ok('ตัวเลขจริง ไม่ใช่ XXXX', 'XXXX' not in v and '12,345' in v, v[:600])
    ok('ไม่มีปุ่มปิดงวด / เปิดงวด / ไฟล์โอนเงิน', pg.locator('[data-a="closePay"],[data-a="reopenPay"],[data-a="payCsv"]').count()==0)
    ok('ไม่มีปุ่มสลิปทุกคน', not pg.locator('#ps-bar').is_visible() if pg.locator('#ps-bar').count() else True)
    pg.click('#view .row[data-a="pay:E1"]'); pg.wait_for_timeout(700)
    ok('แผ่นรายละเอียด: ไม่มีช่องแก้ ปุ่มบันทึก หรือสลิป', pg.locator('.sheet .form, .sheet [data-act="save"], .sheet [data-act="slip"]').count()==0 and 'ดูอย่างเดียว' in pg.inner_text('.sheet'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
    store=pg.evaluate("JSON.stringify(Object.assign({},sessionStorage))+JSON.stringify(Object.assign({},localStorage))")
    ok('ตัวเลขจากสิทธิ์นี้ไม่ถูกเก็บลงเครื่อง', '12345' not in store)
    ok('เรียก payroll-view (ตรวจสิทธิ์ที่เซิร์ฟเวอร์)', any(a=='payroll-view' for a,_ in CALLS))
    pg.evaluate("ACT.closePay && ACT.closePay('', document.createElement('button'))"); pg.wait_for_timeout(300)
    ok('กดปิดงวดผ่านทางอื่น → แจ้งว่าดูได้อย่างเดียว', 'ดูได้อย่างเดียว' in pg.inner_text('#toast'))
    # Owner ยกเลิกสิทธิ์ / หมดอายุ
    STATE['grant']=False
    pg.evaluate("PAYROLL_VIEW.at=0; SPECIAL_ACCESS.at=0; document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(3500)
    v2=pg.inner_text('#view') if pg.locator('#view').count() else ''
    ok('สิทธิ์หาย → ตัวเลขหาย', '12,345' not in v2, v2[:300])
    ok('สิทธิ์หาย → เมนู Special Access หาย', pg.locator('#nav [data-special-access]').count()==0)
    b.close()
    STATE['grant']=True
    b,c=ctx(p); pg=login(c,'tok_hr','#pay')
    ok('HR: หน้า Payroll เดิม มีปุ่มปิดงวด ไม่มีแถบดูอย่างเดียว', pg.locator('[data-a="closePay"]').count()==1 and 'ดูอย่างเดียว' not in pg.inner_text('#view'))
    b.close()
    b,c=ctx(p); pg=login(c,'tok_owner','#pay')
    ok('Owner: หน้า Payroll เดิม', pg.locator('[data-a="closePay"]').count()==1 and not any(t=='tok_owner' and a=='payroll-view' for a,t in CALLS))
    b.close()
    b,c=ctx(p,'mobile'); pg=login(c,'tok_staff','#today'); pg.evaluate("location.hash='#pay'"); pg.wait_for_timeout(3000)
    ok('มือถือ: เห็นรายการ + ไม่ล้นจอ', pg.locator('#view .row[data-a^="pay:"]').count()==2 and pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
    b.close()
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
