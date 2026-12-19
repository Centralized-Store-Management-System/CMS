# บัญชีที่ไม่มีสิทธิ์ HR: ได้ 403 จาก hr-position-api แล้วต้องไม่ยิงซ้ำทุก 5 นาที (19 ธ.ค. 2569)
# หลักฐานจริง: แท็บที่เปิดค้างยิง hr-position-api ได้ 403 ทุก 5–16 นาทีทั้งคืน + วาดหน้าใหม่ทุกครั้ง
# ส่วนเน็ตหลุด / เซิร์ฟเวอร์ล่ม (500) ยังลองใหม่ตามเดิม
from playwright.sync_api import sync_playwright
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)

def run(status):
    N={'pos':0}
    def pos(r):
        if r.request.method != 'OPTIONS': N['pos'] += 1
        r.fulfill(status=status, body='{"ok":false,"error":"x"}', headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'})
    with sync_playwright() as p:
        b=p.chromium.launch(); c=b.new_context(viewport={'width':1280,'height':800}, service_workers='block')
        c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
        c.route(SUPA+'hr-position-api**', pos)
        c.route(SUPA+'finance-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
        c.route('**/fonts.g*/**',lambda r:r.abort())
        # เลื่อนนาฬิกาได้: Date.now() + ค่าชดเชย
        c.add_init_script("(()=>{const n=Date.now.bind(Date);window.__skew=0;Date.now=()=>n()+window.__skew;})()")
        pg=c.new_page(); pg.goto('http://localhost:8767/css/app.css'); pg.evaluate("sessionStorage.setItem('amz.tok','tok_staff')")
        pg.goto('http://localhost:8767/index.html#today'); pg.wait_for_timeout(3500)
        first=N['pos']
        pg.evaluate('window.__skew = 6*60*1000'); pg.wait_for_timeout(2500)   # ผ่านไป 6 นาที
        after=N['pos']
        b.close()
    return first, after

f, a = run(403)
ok('403: โหลดครั้งแรกยิง 1 ครั้ง', f == 1, f)
ok('403: ผ่านไป 6 นาทีไม่ยิงซ้ำ', a == f, (f, a))
f, a = run(500)
ok('500 (เซิร์ฟเวอร์ขัดข้อง): ยังลองใหม่หลัง 5 นาทีเหมือนเดิม', f >= 1 and a > f, (f, a))
print(f'ผ่าน {sum(R)} / {len(R)}')
