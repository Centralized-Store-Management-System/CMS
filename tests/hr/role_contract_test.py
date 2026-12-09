# ทุก Role ในสัญญา (data/role-contract.json = Role ที่เซิร์ฟเวอร์รู้จัก) ต้องมีครบทุกรายการ Role ฝั่งหน้าเว็บ
# บั๊กที่เคยเกิด: เพิ่ม Final Verifier แล้วหลงบางรายการ → ROLES is not defined (#105), บันทึกตำแหน่ง "Role ไม่ถูกต้อง" (#138)
from playwright.sync_api import sync_playwright
import json, os
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
ROOT=os.path.join(os.path.dirname(__file__),'..','..')
C=json.load(open(os.path.join(ROOT,'data/role-contract.json')))
ROLES=list(C['roles'].keys()); ASSIGN=[r for r in ROLES if r!='owner']
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(service_workers='block')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    pg=c.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_owner')"); pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
    L=pg.evaluate("""({ROLE_NAME:Object.keys(ROLE_NAME), PERM_ROLES:PERM_ROLES.slice(), DEFAULT_PERMS:Object.keys(DEFAULT_PERMS), ROLE_GROUP:Object.keys(ROLE_GROUP), UPREFIX:Object.keys(UPREFIX),
      USER_FORM:(()=>{ try { const m=modBy('users'); const f=(m.fields||m.form||[]).find(x=>x.k==='role'); return f?f.options.map(o=>Array.isArray(o)?o[0]:o):null } catch(e){ return null } })()})""")
    for name, need in [('ROLE_NAME',ROLES),('ROLE_GROUP',ROLES),('UPREFIX',ROLES),('PERM_ROLES',ASSIGN),('DEFAULT_PERMS',ASSIGN)]:
        miss=[r for r in need if r not in L[name]]; ok(f'{name} มีครบ', not miss, 'ขาด '+','.join(miss))
    ok('ไม่มี error ตอนโหลดหน้า', not errs, errs[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
