# กวาดทุกหน้า × ทุก Theme package × มือถือ/PC แล้วรายงานจุดที่ตัวหนังสืออ่านไม่ออก/ล้นกรอบ (ใช้ตอนพัฒนา: python3 tests/hr/sweep_run.py [pkg...])
import json, os, sys
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
PROBE=open(os.path.join(os.path.dirname(__file__),'contrast_probe.js')).read()
def ctx(p, pkg, dev, app='backoffice'):
    b=p.chromium.launch()
    kw=dict(**p.devices['iPhone 13']) if dev=='mobile' else dict(viewport={'width':1366,'height':860})
    c=b.new_context(**kw, service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    rows=[{"scope_key":s,"app_key":a,"surface":"web","device_class":d,"theme_enabled":True,"theme_package":pkg,"theme_version":"1","version":1} for a in ('backoffice','owner','backoffice_owner','staff') for d in ('mobile','ipad','pc','mobile_ipad_pc') for s in [a+d]]
    c.route(SUPA+'it-control-center**',lambda r:r.fulfill(status=200,body=json.dumps({"ok":True,"rows":rows}),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    return b,c
def sweep(pg, label, found):
    for f in pg.evaluate(PROBE):
        k=(label.split('|')[0],f['kind'],f['sel'].split(' > ')[-1],f['text'])
        if k in found: continue
        found[k]=label; print(f"  {f['kind']:8} {label:34} {f.get('ratio',f.get('over'))!s:>5}  {f['text'][:28]:28} {f['sel'][-90:]}")
def run(pkgs, devs=('mobile','pc')):
    total={}
    with sync_playwright() as p:
        for pkg in pkgs:
            for dev in devs:
                b,c=ctx(p,pkg,dev); pg=c.new_page(); pg.on('dialog',lambda d:d.dismiss())
                pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("localStorage.clear();sessionStorage.setItem('amz.tok','tok_owner')")
                pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
                routes=pg.evaluate("[...new Set([...document.querySelectorAll('a[href^=\"#\"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!h.includes('/')))]")
                print(f'== {pkg} / {dev}: {len(routes)} หน้า')
                for h in routes:
                    try:
                        pg.goto('http://localhost:8767/index.html'+h); pg.wait_for_timeout(1200); sweep(pg,f'{pkg}|{dev}{h}',total)
                        # เปิดฟอร์ม/รายการของหน้า (ปุ่ม เพิ่ม/แก้ไข/แถวแรก) เพื่อตรวจช่องกรอก ตัวเลือก ชิป
                        acts=pg.evaluate("[...new Set([...document.querySelectorAll('#view [data-a]')].map(e=>e.dataset.a))].filter(a=>/^(new|add|edit|user:|emp:|pos:|br:|open|leave:|item:|prod:|role)/i.test(a)).slice(0,4)")
                        for a in acts:
                            try:
                                pg.locator(f'#view [data-a="{a}"]').first.click(timeout=1500); pg.wait_for_timeout(700); sweep(pg,f'{pkg}|{dev}{h}+{a.split(":")[0]}',total)
                                pg.keyboard.press('Escape'); pg.evaluate("document.querySelectorAll('.modal,.sheet,dialog[open]').forEach(m=>{m.querySelector('[data-close],.close,[data-a=close]')?.click()})"); pg.wait_for_timeout(300)
                                if not pg.url.endswith(h): pg.goto('http://localhost:8767/index.html'+h); pg.wait_for_timeout(900)
                            except Exception as e: pass
                    except Exception as e: print('  ! ',h,str(e)[:80])
                b.close()
            # แอป Owner (owner.html) — เข้าระบบด้วยบัญชีจำลอง แล้วกวาดทุกเมนู + แท็บย่อย
            if 'owner' in pkg or pkg=='forest':
                for dev in devs:
                    b,c=ctx(p,pkg,dev); c.unroute(SUPA+'backoffice**')
                    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8797/x'))))
                    pg=c.new_page(); pg.on('dialog',lambda d:d.dismiss())
                    pg.goto('http://localhost:8767/owner.html'); pg.wait_for_timeout(2000); sweep(pg,f'{pkg}|owner-{dev} landing',total)
                    pg.close(); pg=c.new_page(); pg.on('dialog',lambda d:d.dismiss()); pg.goto('http://localhost:8767/owner.html#auth'); pg.wait_for_timeout(2000)
                    try:
                        pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500); pg.fill('#au-otp','123456'); pg.wait_for_timeout(3000)
                    except Exception as e: print('  ! owner login',str(e)[:80])
                    views=pg.evaluate("[...new Set([...document.querySelectorAll('[data-oc]')].map(a=>a.dataset.oc))]")
                    print(f'== owner.html {pkg} / {dev}: {len(views)} หน้า')
                    for v in views:
                        try:
                            pg.evaluate(f"ocGo('{v}')"); pg.wait_for_timeout(1500); sweep(pg,f'{pkg}|owner-{dev}#{v}',total)
                            tabs=pg.evaluate("[...document.querySelectorAll('.oc-tabs a,.oc-tabs button,[data-octab]')].map(e=>e.getAttribute('href')||e.dataset.octab).filter(Boolean)")
                            for t in tabs:
                                tv=t.lstrip('#')
                                if tv and tv!=v: pg.evaluate(f"ocGo('{tv}')"); pg.wait_for_timeout(1200); sweep(pg,f'{pkg}|owner-{dev}#{tv}',total)
                        except Exception as e: print('  ! ',v,str(e)[:80])
                    b.close()
            # แอปพนักงาน / ลงเวลา (clock.html) หน้าแรก + หน้าใส่ PIN
            for dev in devs:
                b,c=ctx(p,pkg,dev); pg=c.new_page(); pg.goto('http://localhost:8767/clock.html'); pg.wait_for_timeout(2500); sweep(pg,f'{pkg}|clock-{dev}',total); b.close()
    return total
if __name__=='__main__':
    t=run(sys.argv[1:] or ['forest'])
    print('รวม', len(t), 'จุด')
