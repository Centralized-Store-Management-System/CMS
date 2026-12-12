# เมนู Finance จัดเป็นหมวด + ไอคอน + หน้าตา (fin-look.css) — ใช้หน้าจำลอง tests/finance/visual/look.html (ไม่ต่อ API)
# ต้องเปิด python3 -m http.server 8767 ที่โฟลเดอร์ repo
from playwright.sync_api import sync_playwright
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, kw in [('มือถือ', p.devices['iPhone 13']), ('PC', {'viewport': {'width': 1280, 'height': 900}})]:
        c = b.new_context(**kw); pg = c.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.route('**/fonts.g*/**', lambda r: r.abort())
        pg.goto('http://localhost:8767/tests/finance/visual/look.html'); pg.wait_for_timeout(600)
        if name == 'มือถือ':
            pg.add_style_tag(content='.side{display:none}')
            ok('มือถือ: ไม่มี error', not errs, errs)
            groups = pg.evaluate("[...document.querySelectorAll('.fin-mnav-group > summary')].map(s=>s.textContent.trim())")
            ok('มือถือ: หมวดเรียงตามงาน', groups[:4] == ['รายรับ–รายจ่าย', 'ภาษี', 'บัญชี', 'รายงาน'], groups)
            ok('มือถือ: ทุกหมวดกางไว้ (แผงไอคอน)', pg.evaluate("[...document.querySelectorAll('.fin-mnav-group')].every(d=>d.open)"))
            ok('มือถือ: ทุกเมนูมีไอคอน', pg.evaluate("[...document.querySelectorAll('.fin-mnav a[data-fin-page]')].every(a=>a.querySelector('svg.fin-ico'))"))
            cols = pg.evaluate("getComputedStyle(document.querySelector('.fin-mnav-items')).gridTemplateColumns.split(' ').length")
            h = pg.evaluate("document.querySelector('.fin-mnav-items a').getBoundingClientRect().height")
            ok('มือถือ: แผง 4 คอลัมน์ ปุ่มกะทัดรัด 44–80px (บั๊ก: ปุ่มเต็มแถว ไอคอนใหญ่)', cols == 4 and 44 <= h <= 80, (cols, h))
            ok('มือถือ: ไอคอนในปุ่ม 18px', pg.evaluate("Math.round(document.querySelector('.fin-mnav-items a .fin-ico').getBoundingClientRect().width)") == 18)
            css = open('modules/finance/css/fin-look.css', encoding='utf-8').read()
            ok('สีทั้งหมดมาจากธีมเดิม (ไม่มีสีเขียวตายตัว)', '#0b6b47' not in css and '0b6b47' not in css)
            for th, col in [('rgb(200, 0, 0)', 'rgb(200, 0, 0)')]:
                pg.evaluate("document.documentElement.style.setProperty('--m-acct','rgb(200, 0, 0)')"); pg.wait_for_timeout(100)
                ok('เปลี่ยนสีธีม → ไอคอนเมนูเปลี่ยนตาม', pg.evaluate("getComputedStyle(document.querySelector('.fin-mnav a .fin-ico')).color") == col and pg.evaluate("getComputedStyle(document.querySelector('.fin-mnav>summary'),'::before').backgroundColor") == col)
            ok('มือถือ: ไม่ล้นจอ', pg.evaluate("document.documentElement.scrollWidth-innerWidth") <= 1)
        else:
            ok('PC: แถบซ้ายมีไอคอน 16px', pg.evaluate("Math.round(document.querySelector('#finSubnav a .fin-ico').getBoundingClientRect().width)") == 16)
            ok('PC: หัวหมวดในแถบซ้ายมีไอคอน', pg.evaluate("[...document.querySelectorAll('#finSubnav .fin-subnav-group > summary')].every(s=>s.querySelector('svg'))"))
            ok('PC: หน้าตาใหม่ครอบเฉพาะ Finance (หัวหน้าเส้นคั่น · การ์ดมุมโค้ง 18)', pg.evaluate("getComputedStyle(document.querySelector('#fmContent .fm-panel')).borderTopLeftRadius") == '18px')
        c.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
