# กันชุดทดสอบยิงเข้า Supabase จริง (18 ธ.ค. 2569)
# พบใน log 24 ชม.: ~19,000 คำขอ (≈80% ของทั้งหมด) มาจากเครื่อง GitHub Actions / เครื่องทดสอบ ไม่ใช่ผู้ใช้จริง
#   เช่น it-control-center?public=1 · staff-request-api?action=notifications-list/owner-name/meta · hr-documents · theme-api
#   → เปลือง Edge Function · log เต็มไปด้วย 403 · เสี่ยงถ้าวันหนึ่งชุดทดสอบส่งคำขอเขียนพร้อมโทเค็นจริง
# ไฟล์นี้ถูกโหลดอัตโนมัติทุกครั้งที่ python เริ่ม (tools/run-tests.sh ตั้ง PYTHONPATH=tests/_guard)
#   ทุก context / page ของ Playwright ได้ route ดักชั้นล่างสุด: คำขอไป *.supabase.co ที่ชุดทดสอบไม่ได้จำลองเอง → ตอบ 403 แทน
#   (route ที่ชุดทดสอบลงทะเบียนทีหลังมีลำดับก่อนเสมอ จึงไม่กระทบของจำลองเดิม · ตอบ 403 เหมือนที่ได้จากเซิร์ฟเวอร์จริงเดิม)
#   PROD_GUARD=off ปิดได้ · PROD_GUARD=strict ให้ชุดทดสอบล้มเมื่อมีคำขอหลุด
import atexit, collections, os, re, sys

MODE = os.environ.get('PROD_GUARD', 'on').lower()
PROD = re.compile(r'^https://[a-z0-9]+\.supabase\.co/')
BLOCKED = collections.Counter()
CORS = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*'}


def _handler(route):
    req = route.request
    key = req.method + ' ' + re.sub(r'^https://[^/]+', '', req.url).split('&')[0][:90]
    BLOCKED[key] += 1
    if req.method == 'OPTIONS':
        return route.fulfill(status=204, headers=CORS)
    return route.fulfill(status=403, headers={**CORS, 'content-type': 'application/json'},
                         body='{"ok":false,"error":"blocked by test guard: request to production Supabase was not mocked"}')


def _guard(ctx):
    try:
        ctx.route(PROD, _handler)
    except Exception:
        pass
    return ctx


def _install():
    try:
        from playwright.sync_api._generated import Browser, BrowserType
    except Exception:
        return
    if getattr(Browser, '_prod_guard', False):
        return
    nc, np, lp = Browser.new_context, Browser.new_page, BrowserType.launch_persistent_context

    def new_context(self, *a, **k):
        return _guard(nc(self, *a, **k))

    def new_page(self, *a, **k):
        pg = np(self, *a, **k)
        _guard(pg.context)
        return pg

    def launch_persistent_context(self, *a, **k):
        return _guard(lp(self, *a, **k))

    Browser.new_context, Browser.new_page, BrowserType.launch_persistent_context = new_context, new_page, launch_persistent_context
    Browser._prod_guard = True


def _report():
    if not BLOCKED:
        return
    n = sum(BLOCKED.values())
    top = ', '.join(f'{k} ×{v}' for k, v in BLOCKED.most_common(5))
    print(f'[prod-guard] กันคำขอที่หลุดไป Supabase จริง {n} ครั้ง: {top}', file=sys.stderr)
    if MODE == 'strict':
        os._exit(3)


if MODE != 'off':
    _install()
    atexit.register(_report)
