# บรรทัดใต้ชื่อผู้ใช้ (มุมซ้ายล่าง): ประจำสาขา = Role · สาขา · Back Office = Role · ตำแหน่ง (14 ธ.ค. 2569 · บั๊ก: HR ไม่มีอะไรห้อยท้าย)
from playwright.sync_api import sync_playwright
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
with sync_playwright() as p:
    b = p.chromium.launch()
    def line(tok, setup=''):
        c = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block')
        c.route(SUPA + 'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))))
        c.route('**/fonts.g*/**', lambda r: r.abort()); c.route('**/cdnjs.cloudflare.com/**', lambda r: r.abort())
        c.route(SUPA + '**', lambda r: r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body='{"ok":true,"positions":[],"data":{}}') if 'backoffice' not in r.request.url else r.fallback())
        pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
        pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
        pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3000)
        if setup: pg.evaluate(setup); pg.wait_for_timeout(500)
        t = pg.inner_text('#userbox .userbtn .s'); c.close(); return t
    t = line('tok_owner'); ok('Owner: แสดง Owner', t.strip() == 'Owner', t)
    # HR (ไม่สังกัดสาขา) มีตำแหน่ง → Role · ตำแหน่ง
    setp = "(()=>{const e=S.t.employees.find(x=>x.id===S.me.empId)||(S.t.employees.push({id:S.me.empId||'hrx'}),S.t.employees[S.t.employees.length-1]);S.me.empId=e.id;e.position='Human Resources Manager';S.me.branch='';App.render()})()"
    t = line('tok_hr', setp); ok('HR Back Office: มีตำแหน่งห้อยท้าย', 'Human Resources Manager' in t and t.startswith('HR'), t)
    t = line('tok_hr', "(()=>{S.me.branch='';S.me.empId='none';App.render()})()"); ok('HR ไม่มีตำแหน่ง: ห้อยท้าย Back Office', t.strip() == 'HR · Back Office', t)
    t = line('tok_mgrhr', "(()=>{S.me.branch='B0001';App.render()})()"); ok('ประจำสาขา: Role · สาขา เหมือนเดิม', ' · ' in t and 'Back Office' not in t, t)
    b.close()
ok('ไม่มี error', not ERR, ERR)
print(f'ผ่าน {sum(R)} / {len(R)}')
