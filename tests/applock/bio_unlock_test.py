# ปลดล็อกแอปด้วยใบหน้า / ลายนิ้วมือ (js/bio-unlock.js · 11 ธ.ค. 2569) — ใช้ตัวสแกนจำลองของ Chromium (WebAuthn virtual authenticator + PRF)
# ต้องรัน tests/applock/mock_auth.py (:8797) + tests/hr/mock.py (:8798) + เว็บ :8767
import json, urllib.request
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
def log(): return json.loads(urllib.request.urlopen('http://127.0.0.1:8797/log').read())
def ctx(p,b,prf=True,uv=True):
    c=b.new_context(**p.devices['iPhone 13'], service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8797/x'))))
    c.route('**/fonts.g*/**',lambda r:r.abort()); c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body='{"ok":true,"positions":[]}'))
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    cdp=c.new_cdp_session(pg); cdp.send('WebAuthn.enable')
    a=cdp.send('WebAuthn.addVirtualAuthenticator',{'options':{'protocol':'ctap2','transport':'internal','hasResidentKey':True,'hasUserVerification':True,'isUserVerified':uv,'automaticPresenceSimulation':True,'hasPrf':prf}})
    return c,pg,cdp,a['authenticatorId']
def typecode(pg,code):
    for d in code: pg.click(f'#owner-lock [data-ol="{d}"]'); pg.wait_for_timeout(60)
with sync_playwright() as p:
    b=p.chromium.launch()
    c,pg,cdp,aid=ctx(p,b)
    pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2000)
    pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500); pg.fill('#au-otp','123456'); pg.wait_for_timeout(3500)
    typecode(pg,'135790'); pg.wait_for_timeout(500); typecode(pg,'135790'); pg.wait_for_timeout(4000)
    ok('ตั้งรหัสเสร็จ → ชวนเปิดใช้ใบหน้า / ลายนิ้วมือ', pg.locator('#bio-offer').count()==1, pg.inner_text('body')[:200])
    pg.click('#bio-offer [data-bio="yes"]'); pg.wait_for_timeout(2500)
    rec=pg.evaluate("localStorage.getItem('amz.bio.owner')")
    ok('เปิดใช้แล้ว: เก็บเฉพาะรหัสที่เข้ารหัส (ไม่มีรหัสตัวจริงในเครื่อง)', bool(rec) and '135790' not in rec and '135790' not in pg.evaluate("JSON.stringify(localStorage)"), rec)
    ok('สร้าง Passkey ในตัวสแกนของเครื่อง 1 รายการ', len(cdp.send('WebAuthn.getCredentials',{'authenticatorId':aid})['credentials'])==1)
    # เปิดแอปใหม่ → หน้าล็อก → ปุ่มสแกน → เข้าได้
    n0=sum(1 for x in log() if x.get('action')=='devUnlock')
    pg.evaluate('sessionStorage.clear()'); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2500)
    ok('หน้าล็อกมีปุ่มสแกน', pg.locator('#owner-lock .bio-go').count()==1, pg.inner_text('body')[:200])
    pg.click('#owner-lock .bio-go'); pg.wait_for_timeout(4000)
    ok('สแกนผ่าน → ปลดล็อก (หน้าล็อกหาย + เซิร์ฟเวอร์ตรวจกุญแจเครื่อง + รหัสตามเดิม)', pg.locator('#owner-lock').count()==0 and sum(1 for x in log() if x.get('action')=='devUnlock')>n0, pg.inner_text('body')[:200])
    ok('ปลดล็อกด้วยสแกน ไม่ชวนเปิดใช้ซ้ำ', pg.locator('#bio-offer').count()==0)
    # ตั้งค่า: ปิดใช้
    pg.evaluate("ocGo && ocGo('auth')"); pg.wait_for_timeout(2500)
    ok('ระบบ IT › วิธีเข้าระบบ: การ์ดบอกว่าเปิดใช้แล้ว', pg.locator('#bio-card').count()==1 and 'เปิดใช้แล้ว' in pg.inner_text('#bio-card'), pg.inner_text('#view')[:300] if pg.locator('#view').count() else '')
    if pg.locator('#bio-card [data-bio-set^="off"]').count(): pg.click('#bio-card [data-bio-set^="off"]'); pg.wait_for_timeout(800)
    ok('ปิดใช้ → ล้างค่าในเครื่อง', pg.evaluate("localStorage.getItem('amz.bio.owner')") is None)
    # เปิดใช้จากหน้าตั้งค่า: ต้องใส่รหัสถูกก่อน
    if pg.locator('#bio-code').count():
        pg.fill('#bio-code','000000'); pg.wait_for_timeout(2500)
        ok('รหัสผิด → ปุ่มเปิดใช้กดไม่ได้', pg.locator('#bio-card [data-bio-set^="on"]').is_disabled())
        pg.fill('#bio-code','135790'); pg.locator('#bio-card [data-bio-set^="on"]:not([disabled])').wait_for(timeout=15000)
        pg.click('#bio-card [data-bio-set^="on"]'); pg.wait_for_timeout(2500)
        ok('รหัสถูก → เปิดใช้จากหน้าตั้งค่าได้', pg.evaluate("!!localStorage.getItem('amz.bio.owner')"), pg.evaluate("(document.querySelector('#toast')||{}).textContent"))
    else: ok('มีช่องใส่รหัสในการ์ด', False, pg.inner_text('#bio-card'))
    # สแกนไม่ผ่าน → พิมพ์รหัสได้ตามเดิม
    cdp.send('WebAuthn.setUserVerified',{'authenticatorId':aid,'isUserVerified':False})
    pg.evaluate('sessionStorage.clear()'); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2500)
    pg.click('#owner-lock .bio-go'); pg.wait_for_timeout(2500)
    ok('สแกนไม่ผ่าน → ยังอยู่หน้าล็อก พร้อมข้อความให้พิมพ์รหัส', pg.locator('#owner-lock').count()==1 and 'พิมพ์รหัส' in pg.inner_text('#owner-lock'), pg.inner_text('#owner-lock')[:200])
    typecode(pg,'135790'); pg.wait_for_timeout(3500)
    ok('พิมพ์รหัสแทนได้ตามปกติ', pg.locator('#owner-lock').count()==0)
    # ลืมรหัส → ค่าสแกนใช้ไม่ได้อีก
    pg.evaluate('sessionStorage.clear()'); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2500)
    pg.click('#owner-lock [data-ol="L"]'); pg.wait_for_timeout(1500)
    pg.evaluate("1"); pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2000)
    ok('ลืมรหัส (ลบกุญแจเครื่อง) → ค่าสแกนถูกล้าง ไม่มีปุ่มสแกน', pg.evaluate("localStorage.getItem('amz.bio.owner')") is None or pg.locator('#owner-lock .bio-go').count()==0)
    c.close()
    # เครื่องที่ไม่รองรับ PRF → ไม่ชวน ใช้รหัสตามเดิม
    c,pg,cdp,aid=ctx(p,b,prf=False)
    pg.goto('http://localhost:8767/owner.html?src=app'); pg.wait_for_timeout(2000)
    pg.fill('#oc-code','owner'); pg.fill('#oc-pin','482915'); pg.click('#oc-go'); pg.wait_for_timeout(1500); pg.fill('#au-otp','123456'); pg.wait_for_timeout(3500)
    typecode(pg,'246802'); pg.wait_for_timeout(500); typecode(pg,'246802'); pg.wait_for_timeout(4000)
    if pg.locator('#bio-offer').count(): pg.click('#bio-offer [data-bio="yes"]'); pg.wait_for_timeout(2500)
    ok('ไม่รองรับ PRF → ไม่เก็บค่า (บอกว่ายังไม่รองรับ) ใช้รหัส 6 หลักตามเดิม', pg.evaluate("localStorage.getItem('amz.bio.owner')") is None)
    c.close()
    # แอปพนักงาน (หน้าล็อก #applock): ปุ่มสแกนใส่รหัสในหน้าล็อกเดิม → devUnlock
    c,pg,cdp,aid=ctx(p,b)
    pg.goto('http://localhost:8767/css/app.css')
    pg.evaluate("""async () => { localStorage.clear(); const salt='s1', code='112233';
      const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']);
      const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:120000},k,256);
      localStorage.setItem('amz.dev', JSON.stringify({id:'d_1',secret:'x'.repeat(32),salt,ph:btoa(String.fromCharCode(...new Uint8Array(bits))),name:'สมหญิง',username:'staff_somying'})); }""")
    pg.goto('http://localhost:8767/clock.html?app=1'); pg.wait_for_timeout(2500)
    ok('แอปพนักงาน: ยังไม่เปิดใช้ → หน้าล็อกไม่มีปุ่มสแกน', pg.locator('#applock').count()==1 and pg.locator('#applock .bio-go').count()==0, pg.inner_text('body')[:200])
    ok('แอปพนักงาน: ตรวจรหัสในเครื่องได้ (ถูก/ผิด)', pg.evaluate("async()=>[await BIO_UNLOCK.verifyCode('dev','112233'), await BIO_UNLOCK.verifyCode('dev','000000')]")==[True,False])
    pg.evaluate("async()=>BIO_UNLOCK.enroll('dev','112233')"); pg.evaluate("sessionStorage.clear()"); pg.goto('http://localhost:8767/clock.html?app=1'); pg.wait_for_timeout(2500)
    n0=sum(1 for x in log() if x.get('action')=='devUnlock')
    ok('แอปพนักงาน: เปิดใช้แล้ว → หน้าล็อกมีปุ่มสแกน', pg.locator('#applock .bio-go').count()==1)
    pg.click('#applock .bio-go'); pg.wait_for_timeout(3000)
    ok('แอปพนักงาน: สแกนผ่าน → ส่งรหัสเข้าขั้นตอนปลดล็อกเดิม (devUnlock)', sum(1 for x in log() if x.get('action')=='devUnlock')>n0)
    c.close()
    # PC (ไม่ใช่โหมดแอป) ไม่มีอะไรเปลี่ยน
    c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block'); pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/owner.html'); pg.wait_for_timeout(1500)
    ok('PC: ไม่มีหน้าล็อก / ไม่มีแถบชวน', pg.locator('#owner-lock,#bio-offer').count()==0)
    c.close()
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
