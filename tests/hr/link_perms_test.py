# Owner › Permissions & Links: อ่านสิทธิ์เฉพาะคนแบบ "a,b,c" (เดิมอ่านแค่ JSON → แสดงตามค่าเริ่มต้นของระดับ ผิดจากที่ใช้ได้จริง)
# · สิทธิ์ที่ได้จากตำแหน่ง / Staff Request ต้องขึ้นว่าใช้ได้ · ที่ไม่มีในสิทธิ์เฉพาะคน ไม่เสนอปุ่ม "คืนสิทธิ์ให้ทั้งระดับ"
from playwright.sync_api import sync_playwright
import urllib.request
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1280,'height':900}, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
    pg.add_script_tag(url='http://localhost:8767/js/link-web.js?t=3'); pg.wait_for_timeout(300)
    V=lambda id: pg.evaluate(f"(()=>{{ACT.wbKind('emp'); ACT.wbPick('{id}'); const d=document.createElement('div'); d.innerHTML=modBy('web').view(); d.querySelectorAll('style').forEach(x=>x.remove()); return d.innerText}})()")
    pg.evaluate("S.t.users.find(u=>u.id==='U11').perms='stock,payroll'")
    t=V('E2'); can=t.split('ตอนนี้ใช้งานได้')[1].split('ยังใช้ไม่ได้')[0] if 'ตอนนี้ใช้งานได้' in t else ''
    ok('สิทธิ์เฉพาะคน "stock,payroll" → Payroll ขึ้นว่าใช้งานได้', 'Payroll' in can, can)
    ok('ไม่เสนอปุ่มคืนสิทธิ์ทั้งระดับ เพราะเป็นสิทธิ์เฉพาะคน', 'คืนสิทธิ์ schedule_view ให้ระดับ' not in t, t[t.find('ยังใช้ไม่ได้'):][:300])
    pg.evaluate("S.t.users.find(u=>u.id==='U11').perms=''")
    t=V('E2'); can=t.split('ตอนนี้ใช้งานได้')[1].split('ยังใช้ไม่ได้')[0] if 'ตอนนี้ใช้งานได้' in t else ''
    ok('ช่องสิทธิ์ว่าง → ใช้ค่าเริ่มต้นของระดับ (ไม่มี Payroll)', 'Payroll' not in can, can)
    ok('ไม่มี error', not ERR, ERR[:3]); b.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
