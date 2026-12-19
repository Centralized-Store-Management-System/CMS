# INSIGHT-360 หน้าเว็บ (19 ธ.ค. 2569): Owner เห็นเมนู + การ์ดรายวัน (รูปปก · หมวดตามลำดับ · โปร 2 คอลัมน์) · ข้อความจากเว็บข่าวไม่รันเป็นโค้ด
#   ปุ่ม "ไม่เกี่ยว" ส่งซ่อน · คนอื่น (HR) ไม่เห็นเมนู · ส่ง session ทุกคำขอ
# รัน: python3 tests/hr/mock.py (8798) + python3 -m http.server 8767 ที่ root repo
import json, re
from playwright.sync_api import sync_playwright
R = []; ERR = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
SUPA = 'https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
BASE = 'http://localhost:8767/'
ST = {'hdr': [], 'posts': []}
EVIL = '<img src=x onerror="window.__pwn=1">ข่าวทดสอบ'
DATA = {'official': {'news': [{'ext': 'news:m', 'kind': 'promo', 'title': 'ใหม่! พรีเมียมมัทฉะ', 'url': 'https://www.cafe-amazon.com/news-update/m', 'image_url': None, 'published_at': '2025-11-09T17:00:00Z'}],
    'newProducts': [{'ext': 'product:9', 'title': 'โมจิเผือก', 'url': 'https://www.cafe-amazon.com/products', 'image_url': None, 'first_seen': '2026-12-19T09:00:00Z'}],
    'counts': [{'kind': 'product', 'n': 120}, {'kind': 'news', 'n': 5}, {'kind': 'promo', 'n': 4}, {'kind': 'home', 'n': 4}]},
  'weekly': {'week_start': '2026-12-14', 'items': 30, 'data': {'headline': 'ราคาเมล็ดกาแฟขึ้นต่อเนื่อง', 'trends': ['ต้นทุนสูงขึ้น'], 'competitors': ['คู่แข่งเปิดสาขา'], 'promos': [], 'todo': ['ทบทวนราคาเมนู']}},
  'promos': [{'id': 81, 'title': 'โปรซื้อ 1 แถม 1 ปีใหม่', 'url': 'https://example.com/pr', 'source': 'P', 'promo_period': '25 ธ.ค. – 5 ม.ค.', 'day': '2026-12-18'}],
  'recent': [{'id': 91, 'day': '2026-12-17', 'url': 'https://example.com/old', 'title': 'ข่าวเก่าคาเฟ่ อเมซอน', 'source': 'Old', 'sources': ['Old'], 'summary': 'เก่า', 'image_url': None, 'published_at': None, 'category': 'amazon', 'impact': 'low'}],
  'day': '2026-12-19', 'days': [{'day': '2026-12-19', 'n': 4}],
  'runs': [{'id': 1, 'slot': 'am', 'started_at': '2026-12-18T23:03:00Z', 'finished_at': '2026-12-18T23:04:00Z', 'fetched': 90, 'new_count': 4, 'skipped': 14,
            'digest': {'summary': ['เมนูหน้าหนาว 2 เมนู (high impact)', 'คู่แข่งจัดโปรปีใหม่'], 'todo': ['เตรียมวัตถุดิบ']}, 'hero': {'item_id': None, 'image': '', 'art': 'beans'}, 'error': None}],
  'items': [
    {'id': 11, 'url': 'https://example.com/a', 'title': 'เปิดตัวเมนูหน้าหนาว', 'source': 'ข่าวไทย', 'sources': ['ข่าวไทย', 'B', 'C'], 'summary': 'เริ่มขายสัปดาห์หน้า', 'image_url': 'https://img.example.com/a.jpg', 'published_at': '2026-12-18T22:40:00Z', 'category': 'amazon', 'impact': 'high'},
    {'id': 12, 'url': 'https://example.com/p', 'title': 'ซื้อ 1 แถม 1', 'source': 'X', 'sources': ['X'], 'summary': '', 'image_url': None, 'published_at': None, 'category': 'promo', 'impact': 'mid', 'promo_period': '25 ธ.ค. – 5 ม.ค.'},
    {'id': 13, 'url': 'javascript:alert(1)', 'title': EVIL, 'source': 'Y', 'sources': [], 'summary': EVIL, 'image_url': 'http://insecure/x.jpg', 'published_at': None, 'category': 'competitor', 'impact': 'low'},
    {'id': 14, 'url': 'https://example.com/o', 'title': 'ราคาเมล็ดกาแฟ', 'source': 'Z', 'sources': ['Z'], 'summary': 'สูงขึ้น', 'image_url': None, 'published_at': None, 'category': 'other', 'impact': None}]}
def api(route):
    rq = route.request; ST['hdr'].append(rq.headers.get('x-cms-session'))
    H = {'access-control-allow-origin': '*'}
    if rq.method == 'OPTIONS': return route.fulfill(status=204, headers={**H, 'access-control-allow-headers': '*'})
    if rq.method == 'POST':
        b = json.loads(rq.post_data or '{}'); ST['posts'].append(b)
        return route.fulfill(status=200, headers=H, content_type='application/json', body='{"ok":true,"data":{}}')
    route.fulfill(status=200, headers=H, content_type='application/json', body=json.dumps({'ok': True, 'data': DATA}))
def ctx(b, tok, W=390):
    c = b.new_context(viewport={'width': W, 'height': 900}, service_workers='block')
    for u in ('**/fonts.g*/**', '**/cdnjs.cloudflare.com/**', '**/cdn.jsdelivr.net/**', 'http://insecure/**'): c.route(u, lambda r: r.abort())
    c.route(SUPA + '**', lambda r: api(r) if 'insight-api' in r.request.url else (r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA + 'backoffice', 'http://127.0.0.1:8798/functions/v1/backoffice'))) if 'backoffice' in r.request.url else r.fulfill(status=200, headers={'access-control-allow-origin': '*'}, content_type='application/json', body='{"ok":true,"data":{}}')))
    PNG = bytes.fromhex('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000002000154a24f5d0000000049454e44ae426082')
    c.route('**/img.example.com/**', lambda r: r.fulfill(status=200, content_type='image/png', body=PNG))
    pg = c.new_page(); pg.on('pageerror', lambda e: ERR.append(str(e)[:200]))
    pg.goto(BASE + 'css/app.css'); pg.evaluate(f"sessionStorage.setItem('amz.tok','{tok}')")
    return c, pg

with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(b, 'tok_owner')
    pg.goto(BASE + 'index.html#insight'); pg.wait_for_timeout(4500)
    if not pg.locator('#ins-root').count(): pg.evaluate("location.hash='insight'"); pg.wait_for_timeout(2500)
    ok('Owner: เมนู INSIGHT-360 อยู่ในเมนู', pg.locator('a[href="#insight"]').count() >= 1)
    t = pg.inner_text('#ins-root') if pg.locator('#ins-root').count() else ''
    ok('การ์ดสรุปวันนี้ + ควรทำ (ตัดคำอังกฤษ)', 'สรุปวันนี้' in t and 'เมนูหน้าหนาว 2 เมนู' in t and 'impact' not in t and 'เตรียมวัตถุดิบ' in t, t[:300])
    hs = [x.split()[0] if not x.startswith('คาเฟ่') else 'คาเฟ่' for x in pg.locator('.ins-h').all_inner_texts() if 'ปฏิทินโปร' not in x and 'เว็บไซต์ทางการ' not in x]
    ok('หมวดเรียง (แบบ 1): คาเฟ่ อเมซอน → สินค้า/เมนูใหม่ | โปรโมชั่น → คู่แข่ง → อื่นๆ', hs == ['คาเฟ่', 'สินค้า/เมนูใหม่', 'โปรโมชั่น', 'คู่แข่ง', 'อื่นๆ'], hs)
    ok('รูปปกเป็นภาพประจำหมวด (ไม่มีรูปข่าว) สูง 96px บนมือถือ', pg.locator('.ins-himg svg').count() == 1 and round(pg.locator('.ins-himg').bounding_box()['height']) == 96)
    ok('ข่าวมีรูป: ใส่ <img> + ภาพสำรองด้านหลัง', pg.locator('.ins-bc img[src="https://img.example.com/a.jpg"]').count() == 1)
    ok('ป้าย ใหม่ / กระทบร้านเรา: สูง / 3 แหล่งข่าว', 'กระทบร้านเรา: สูง' in t and '3 แหล่งข่าว' in t and 'ใหม่' in t)
    ok('โปรโมชั่นอยู่คอลัมน์ขวา + ช่วงโปร', pg.locator('.ins-side .ins-mini').count() >= 1 and '25 ธ.ค. – 5 ม.ค.' in t)
    ok('ข้อความจากเว็บข่าวไม่รันเป็นโค้ด', not pg.evaluate('window.__pwn') and EVIL in t)
    ok('ลิงก์ javascript: / รูป http ไม่ถูกใช้', pg.locator('a[href^="javascript"]').count() == 0 and pg.locator('img[src^="http://"]').count() == 0)
    ok('บรรทัดล่าง: ข้ามข่าวซ้ำ 14 ข่าว', 'ข้ามไป ไม่แสดงซ้ำ' in t and '14' in t)
    ok('ส่ง session ทุกคำขอ', ST['hdr'] and all(h == 'tok_owner' for h in ST['hdr']), ST['hdr'][:3])
    pg.locator('[data-a="insHide:14"]').click(); pg.wait_for_timeout(800)
    ok('ปุ่ม "ไม่เกี่ยว" → ส่งซ่อน + การ์ดหาย', ST['posts'] and ST['posts'][-1] == {'action': 'hide', 'id': 14} and pg.locator('[data-a="insHide:14"]').count() == 0, ST['posts'][-1:])
    ok('แบบ 1: คาเฟ่ อเมซอน/สินค้าใหม่ซ้าย (การ์ดใหญ่) · โปร/คู่แข่ง/อื่นๆ ขวา', pg.locator('.ins-main .ins-bc').count() >= 1 and pg.locator('.ins-side .ins-box').count() == 5)
    ok('ไม่มีเมนูตั้งค่ากุญแจ Google แล้ว', 'Google API Key' not in pg.inner_text('body') and pg.locator('a[href="#insight/settings"]').count() == 0)
    ok('กล่องเว็บไซต์ทางการ: ข่าว/โปร + เมนูใหม่ + จำนวนต่อแท็บ', 'เว็บไซต์ทางการ' in pg.inner_text('.ins-side') and 'พรีเมียมมัทฉะ' in pg.inner_text('.ins-off') and 'เมนู/สินค้าใหม่บนเว็บ' in pg.inner_text('.ins-off') and 'ผลิตภัณฑ์ 120 รายการ' in pg.inner_text('.ins-off'), pg.inner_text('.ins-side')[:300])
    pg.screenshot(path='/tmp/insight360.png', full_page=True)
    c.close()
    c, pg = ctx(b, 'tok_owner', 1440)
    pg.goto(BASE + 'index.html#insight/news'); pg.wait_for_timeout(4500)
    try: pg.wait_for_selector('.ins-main .ins-old', timeout=8000)
    except Exception: pass
    bm, bs = pg.locator('.ins-main').bounding_box(), pg.locator('.ins-side').bounding_box()
    ok('จอคอม: 2 คอลัมน์ ซ้ายกว้างกว่าขวา (ไม่โล่ง)', bm and bs and bs['x'] > bm['x'] + bm['width'] - 5 and bm['width'] > bs['width'] and bm['width'] + bs['width'] > 900, (bm, bs))
    ok('สรุปประจำสัปดาห์: หัวข้อ + แนวโน้ม + ควรทำ', 'สรุปประจำสัปดาห์' in pg.inner_text('.ins-main') and 'ราคาเมล็ดกาแฟขึ้นต่อเนื่อง' in pg.inner_text('.ins-wk') and 'ทบทวนราคาเมนู' in pg.inner_text('.ins-wk'))
    ok('ปฏิทินโปร 30 วันอยู่คอลัมน์ขวา', 'ปฏิทินโปร 30 วัน' in pg.inner_text('.ins-side') and 'โปรซื้อ 1 แถม 1 ปีใหม่' in pg.inner_text('.ins-side'))
    ok('จอคอม: ช่องว่างข้างข่าวเติมด้วยข่าวก่อนหน้า (มีป้าย + วันที่)', pg.locator('.ins-main .ins-old').count() == 1 and re.search(r'ข่าวก่อนหน้า · \d+ \S+', pg.inner_text('.ins-main')) is not None, [t for t in pg.inner_text('.ins-main').split('\n') if 'ก่อนหน้า' in t or 'ยังไม่มี' in t][:5])
    ok('ไม่มีข่าวเหลือแล้ว = การ์ดภาพ (ไม่ปล่อยว่าง)', pg.locator('.ins-main .ins-fill').count() >= 1)
    ok('ข่าวก่อนหน้าไม่ขึ้นซ้ำในหน้าเดียว', pg.locator('text=ข่าวเก่าคาเฟ่ อเมซอน').count() == 1)
    hb, ib = pg.locator('#view > .mhead').bounding_box(), pg.locator('#ins-root').bounding_box()
    ok('ขอบเนื้อหาตรงกับการ์ดหัวเมนู (เหมือนเมนูอื่น)', hb and ib and abs(hb['x'] - ib['x']) <= 2 and abs(hb['width'] - ib['width']) <= 4, (hb, ib))
    pg.screenshot(path='/tmp/insight360_pc.png', full_page=True)
    c.close()
    c, pg = ctx(b, 'tok_hr')
    pg.goto(BASE + 'index.html#today'); pg.wait_for_timeout(4000)
    ok('HR: ไม่เห็นเมนู INSIGHT-360', pg.locator('a[href="#insight"]').count() == 0)
    c.close(); b.close()
ok('ไม่มี error ในหน้า', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
