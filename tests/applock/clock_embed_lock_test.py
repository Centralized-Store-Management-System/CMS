# หน้าต่างลงเวลาที่ฝังในหลังร้าน (myclock.js → clock.html?embed=1) ไม่ถามรหัสปลดล็อก 6 หลักซ้ำ (เจ้าของร้านเจอ 10 ธ.ค. 2569)
# แต่เปิดตรง / เปิด embed=1 เดี่ยวๆ / เว็บอื่นเอาไปฝัง → ยังล็อกตามปกติ
# ข้อ 1 ยืนยันแล้วว่าโค้ดเดิม (ก่อนแก้) ขึ้นหน้า "ใส่รหัสปลดล็อกแอป 6 หลัก" ในหน้าต่างซ้อนจริง
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
DEV="localStorage.setItem('amz.applock.on','1');localStorage.setItem('amz.dev',JSON.stringify({name:'Pae',username:'mgr_pae',uid:'U1',salt:'s',v:'x'}))"
def ctx(p):
    b=p.chromium.launch(); c=b.new_context(**p.devices['iPad Pro 11'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'it-control-center**',lambda r:r.fulfill(status=200,body='{"ok":true,"rows":[]}',headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route('**/fonts.g*/**',lambda r:r.abort()); c.route('**/static.line-scdn.net/**',lambda r:r.abort())
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200])); return b,pg
def frame_has_lock(pg):
    fr=[f for f in pg.frames if 'clock.html' in f.url]
    if not fr: return None
    return fr[0].evaluate("!!document.getElementById('applock')")
with sync_playwright() as p:
    # 1) ฝังในหน้าเว็บเดียวกัน (เหมือนหลังร้าน) → ไม่มีหน้าล็อก และโหลดข้อมูลของพนักงานได้
    b,pg=ctx(p); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(DEV)
    pg.set_content('<html><body></body></html>'); pg.goto('http://localhost:8767/css/app.css')
    pg.evaluate("""()=>{document.body.innerHTML='';const f=document.createElement('iframe');f.style.cssText='width:900px;height:900px';f.src='/clock.html?app=1&embed=1&tab=today#t=tok_staff';document.body.appendChild(f)}""")
    pg.wait_for_timeout(4000)
    ok('ฝังในหลังร้าน (เว็บเดียวกัน): ไม่ถามรหัส 6 หลักซ้ำ', frame_has_lock(pg) is False, frame_has_lock(pg))
    fr=[f for f in pg.frames if 'clock.html' in f.url][0]
    ok('ฝังในหลังร้าน: เข้าโหมดหน้าต่างซ้อนของหลังร้าน (ใช้การเข้าระบบเดิม ไม่ถามชื่อผู้ใช้/PIN)', fr.evaluate("document.documentElement.classList.contains('embed') && !document.querySelector('#applock') && !document.querySelector('input[type=password]')"), fr.evaluate("document.body.innerText.slice(0,200)"))
    b.close()
    # 2) เปิดหน้าลงเวลาตรง (แอปที่ติดตั้ง) → ยังล็อกตามปกติ
    b,pg=ctx(p); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(DEV)
    pg.goto('http://localhost:8767/clock.html?app=1'); pg.wait_for_timeout(2500)
    ok('เปิดหน้าลงเวลาตรง: ยังถามรหัส 6 หลัก', pg.locator('#applock').count()==1)
    # 3) เปิด embed=1 เดี่ยวๆ (ไม่ได้อยู่ในหน้าต่างซ้อน) → ยังล็อก
    pg.goto('http://localhost:8767/clock.html?app=1&embed=1#t=tok_staff'); pg.wait_for_timeout(2500)
    ok('เปิด embed=1 เองโดยไม่มีหน้าแม่: ยังถามรหัส', pg.locator('#applock').count()==1)
    b.close()
# 4) เว็บอื่นเอาไปฝัง: ข้ามหน้าล็อกได้เฉพาะเมื่อหน้าแม่เป็นเว็บเดียวกัน (อ่าน origin ของหน้าแม่ได้และตรงกัน)
#    (ทดสอบแบบเปิดจริงข้ามเว็บไม่ได้ในเครื่องทดสอบ เพราะเบราว์เซอร์แยกที่เก็บข้อมูลของ iframe ข้ามเว็บ — ตรวจที่โค้ดแทน)
import os, re
src=open(os.path.join(os.path.dirname(__file__),'..','..','js/app-lock.js')).read()
ok('ข้ามหน้าล็อกเฉพาะเมื่อหน้าแม่เป็นเว็บเดียวกัน (window.parent.location.origin === location.origin ใน try)', re.search(r"try \{ return !!window\.AMZ_EMBED && window\.parent !== window && window\.parent\.location\.origin === location\.origin; \} catch \(e\) \{ return false; \}", src))
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
