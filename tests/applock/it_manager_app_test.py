# แอป Owner › ระบบ IT สำหรับ IT Manager (Role Manager ของแผนก IT · 10 ธ.ค. 2569)
# · เซิร์ฟเวอร์ตอบ access=it → เข้าได้ · เมนูของ Owner (IT Control Center / Sign-in Methods / Devices) ไม่โผล่ เปิดผ่านลิงก์ก็ไม่ได้
# · เซิร์ฟเวอร์ตอบไม่ใช่ IT → เข้าไม่ได้ (บัญชี admin อื่น) · Owner ยังเห็นครบ
import json, urllib.parse
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def bo_factory(me):
    def bo(route):
        u=urllib.parse.urlparse(route.request.url); q=dict(urllib.parse.parse_qsl(u.query)); a=q.get('action'); cb=q.get('callback','cb')
        if a in ('login','me','auth2'): d={**me,'token':me['token']}
        elif a=='it': d={'checks':[],'summary':{}} if q.get('op')=='status' else {}
        else: return route.fulfill(response=route.fetch(url=route.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8797/x')))
        route.fulfill(status=200, headers={'content-type':'application/javascript'}, body=cb+'('+json.dumps({'ok':True,'data':d})+')')
    return bo
def run(p, b, me, access):
    c=b.new_context(viewport={'width':1280,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', bo_factory(me))
    seen={'h':''}
    def mon(route):
        if 'access=1' in route.request.url:
            seen['h']=route.request.headers.get('x-cms-session','')
            return route.fulfill(status=200 if access else 403, headers={'content-type':'application/json','access-control-allow-origin':'*'}, body=json.dumps({'ok':bool(access),'access':access} if access else {'ok':False,'error':'เฉพาะ Owner หรือ IT Manager'}))
        route.fulfill(status=200, headers={'content-type':'application/json','access-control-allow-origin':'*'}, body='{"ok":true,"latest":null}')
    c.route(SUPA+'it-monitor**', mon)
    c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body='{"ok":true,"positions":[]}'))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/owner.html#control'); pg.wait_for_timeout(1500)
    pg.fill('#oc-code', me['code']); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(2500)
    return c, pg, seen
with sync_playwright() as p:
    b=p.chromium.launch()
    it={'role':'admin','uid':'u_it','code':'admin_amma','name':'Amma','roleName':'Admin','perms':['users','admin'],'token':'tok_it'}
    c,pg,seen=run(p,b,it,'it')
    nav=pg.locator('.oc-side a[data-oc], aside a[data-oc]').evaluate_all("els=>els.map(e=>e.dataset.oc)")
    ok('IT Manager: เข้าแอป Owner ได้ (เซิร์ฟเวอร์ตอบ access=it)', pg.locator('#oc-code').count()==0 and len(nav)>0, pg.inner_text('body')[:200])
    ok('ถามสิทธิ์ด้วย session ของตัวเอง', seen['h']=='tok_it', seen)
    ok('ไม่เห็นเมนูของ Owner (IT Control Center · Sign-in Methods · Devices)', not any(k in nav for k in ['control','auth','devices']), nav)
    ok('เห็นเมนูตรวจ/ซ่อม (System Health · Daily History · Performance · Permissions & Links)', all(k in nav for k in ['it','dash','perf','people']), nav)
    ok('เปิดผ่านลิงก์ #control → ไปหน้า AI Analysis แทน', pg.evaluate("location.hash")=='#ai', pg.evaluate("location.hash"))
    ok('หัวแอปเป็น IT Console', 'IT Console' in pg.inner_text('.oc-top'))
    pg.evaluate("location.hash='#auth'"); pg.wait_for_timeout(800)
    ok('เปลี่ยน hash เป็น #auth ก็เข้าไม่ได้', pg.evaluate("location.hash")!='#auth', pg.evaluate("location.hash"))
    c.close()
    other={'role':'admin','uid':'u_x','code':'admin_x','name':'X','perms':['users','admin'],'token':'tok_x'}
    c,pg,seen=run(p,b,other,'')
    ok('บัญชี admin ที่ไม่ใช่ IT Manager: เข้าไม่ได้', pg.locator('#oc-code').count()==1 and 'IT Manager' in pg.inner_text('#oc-err'), pg.inner_text('body')[:300])
    c.close()
    staff={'role':'staff','uid':'u_s','code':'staff_s','name':'S','perms':[],'token':'tok_s'}
    c,pg,seen=run(p,b,staff,'')
    ok('พนักงานทั่วไป: เข้าไม่ได้ และไม่ถามเซิร์ฟเวอร์ด้วยซ้ำ', pg.locator('#oc-code').count()==1 and seen['h']=='', seen)
    c.close()
    own={'role':'owner','uid':'owner','code':'owner','name':'Owner','perms':['admin'],'scope':'*','token':'tok_owner'}
    c,pg,seen=run(p,b,own,'')
    nav=pg.locator('aside a[data-oc]').evaluate_all("els=>els.map(e=>e.dataset.oc)")
    ok('Owner: เห็นเมนูครบเหมือนเดิม (รวม IT Control Center · Sign-in · Devices)', all(k in nav for k in ['control','auth','devices','it','people']) and pg.evaluate("location.hash")=='#control', (nav, pg.evaluate("location.hash")))
    c.close()
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
