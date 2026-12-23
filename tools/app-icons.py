#!/usr/bin/env python3
"""สร้างไอคอนแอปทุกแบบ (Owner App › Theme › App Icon · 23 ธ.ค. 2569 · เจ้าของร้าน)

  python3 tools/app-icons.py            → icons/set/<แบบ>/<แอป>-{apple,192,512}.png + manifest ของแต่ละแบบ
  python3 tools/app-icons.py --sheet F  → ภาพรวมทุกแบบ (ตรวจด้วยตา)

แอป (ชื่อไฟล์ = ชื่อไอคอนเดิมใน icons/): owner · app (Staff Portal / หลังร้าน) · clock (ลงเวลา) · ctrl-fin · ctrl-hr
แบบ (STYLES) ต้องตรงกับ STYLES ใน js/app-icon.js และ supabase/functions/theme-api/app-icons.js (ชุดทดสอบตรวจ)
ไอคอนเต็มกรอบสี่เหลี่ยม สัญลักษณ์อยู่ในวงกลางไม่เกิน 62% → ใช้เป็น maskable ได้ (Android ตัดเป็นวงกลม/มน · iPhone มนมุมเอง)
ต้องมี rsvg-convert (librsvg)
"""
import json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'icons', 'set')

# id, ชื่อไทย, พื้น (gradient จากบนซ้าย→ล่างขวา), สีสัญลักษณ์ (สี หรือ 'gold'), สีรอง, สีเจาะ (ตัดบนสัญลักษณ์), ลาย
STYLES = [
    ('royal',    'เขียวทอง',      ('#1d5a43', '#0b2e22'), 'gold',    '#F4D08A', '#0f3a2b', 'shine'),
    ('cream',    'ครีมเขียว',      ('#fbf6ea', '#efe4cc'), '#17694A', '#C9973F', '#fbf6ea', 'none'),
    ('midnight', 'กลางคืน',       ('#1c2a4a', '#070c1a'), 'gold',    '#F4D08A', '#121c33', 'stars'),
    ('latte',    'ลาเต้',         ('#c08a55', '#6b4423'), '#FFF6E8', '#F3D9B0', '#8d5d33', 'shine'),
    ('matcha',   'มัทฉะ',         ('#e3f2dc', '#b9dcb0'), '#1f5d3f', '#5f9c4c', '#d4ead0', 'none'),
    ('sunrise',  'อาทิตย์ขึ้น',     ('#ffb36b', '#ee5a7b'), '#ffffff', '#FFE7B8', '#f5806f', 'shine'),
    ('ocean',    'ทะเล',          ('#38c3c9', '#1d5fa8'), '#ffffff', '#BFF3F0', '#2a8db7', 'shine'),
    ('mono',     'ขาวเรียบ',       ('#ffffff', '#eef1f0'), '#1d2b25', '#17694A', '#ffffff', 'none'),
    ('noir',     'ดำทอง',         ('#2b2b2b', '#0b0b0b'), '#ffffff', '#E2B45E', '#1a1a1a', 'none'),
    ('glass',    'กระจก',         ('#2f8f69', '#145a40'), '#ffffff', '#CFF1E2', '#21765a', 'glass'),
    ('berry',    'เบอร์รี่',         ('#b2457f', '#4f1d5e'), '#ffffff', '#FFC7E3', '#7d2f6e', 'shine'),
    ('line',     'เส้นทอง',        ('#163f31', '#0b241c'), 'line',    '#E7B873', '#11342a', 'none'),
]
APPS = ['owner', 'app', 'clock', 'ctrl-fin', 'ctrl-hr']
LABEL = {'owner': 'Owner', 'app': 'Staff Portal', 'clock': 'ลงเวลา', 'ctrl-fin': 'Finance Controller', 'ctrl-hr': 'HR Controller'}


def glyph(app, G, A, B, line):
    """สัญลักษณ์ในกรอบ 100×100 (ใช้พื้นที่ประมาณ 24–76) · G สีหลัก · A สีรอง · B สีเจาะ · line = แบบเส้น"""
    f = (lambda: f'fill="none" stroke="{G}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"') if line else (lambda: f'fill="{G}"')
    if app == 'owner':   # โล่ + เครื่องหมายถูก
        chk = A if line else B
        return (f'<path d="M50 21 L75 30 V48 C75 64 64 75 50 81 C36 75 25 64 25 48 V30 Z" {f()}/>'
                f'<path d="M38 50 L47 59 L63 41" fill="none" stroke="{chk}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>')
    if app == 'app':     # แก้วกาแฟ + ไอ
        steam = ''.join(f'<path d="M{x} 35 c-3 -3.5 3 -6 0 -9.5 c-3 -3.5 3 -6 0 -9" fill="none" stroke="{A}" stroke-width="3.4" stroke-linecap="round"/>' for x in (39, 47, 55))
        return (steam + f'<path d="M28 41 H64 V57 C64 66.5 57 73 47.5 73 H44.5 C35 73 28 66.5 28 57 Z" {f()}/>'
                f'<path d="M64 46 h3.5 a7.5 7.5 0 0 1 0 15 H63" fill="none" stroke="{G}" stroke-width="5"/>'
                f'<rect x="23" y="77" width="50" height="4.6" rx="2.3" fill="{A}"/>')
    if app == 'clock':   # นาฬิกา
        return (f'<circle cx="50" cy="51" r="27" fill="none" stroke="{G}" stroke-width="7"/>'
                + ''.join(f'<circle cx="{50 + 19 * dx}" cy="{51 + 19 * dy}" r="2" fill="{G}"/>' for dx, dy in ((0, -1), (1, 0), (0, 1), (-1, 0)))
                + f'<path d="M50 51 V35" stroke="{G}" stroke-width="6" stroke-linecap="round"/>'
                f'<path d="M50 51 L61 58" stroke="{A}" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="51" r="4" fill="{A}"/>')
    if app == 'ctrl-fin':   # กราฟแท่ง + ลูกศรขึ้น
        bars = ''.join(f'<rect x="{x}" y="{y}" width="11" height="{78 - y}" rx="2.5" {f()}/>' for x, y in ((27, 60), (44.5, 50), (62, 40)))
        return (bars + f'<path d="M26 47 L41 35 L51 41 L71 24" fill="none" stroke="{A}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
                f'<path d="M61 23.5 H72 V34.5" fill="none" stroke="{A}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    if app == 'ctrl-hr':    # คน 2 คน
        back = (f'<circle cx="63" cy="37" r="7.5" fill="{A}"/>'
                f'<path d="M57 51.5 C59 50 61 49.5 63 49.5 C70.5 49.5 76 55.5 76 64.5 H65.5 C65 58.5 62 54 57 51.5 Z" fill="{A}"/>')
        return (back + f'<circle cx="44" cy="40" r="10" {f()}/>'
                f'<path d="M25 76 C25 63 33.5 55.5 44 55.5 C54.5 55.5 63 63 63 76 Z" {f()}/>')
    raise ValueError(app)


def svg(style, app):
    sid, _, (c1, c2), G, A, B, deco = style
    defs = f'<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>'
    line = G == 'line'
    if G == 'gold':
        defs += '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7DA98"/><stop offset=".55" stop-color="#D9A54E"/><stop offset="1" stop-color="#B07C2E"/></linearGradient>'
        G = 'url(#gd)'
    elif line:
        G = A
    d = ''
    if deco == 'shine':
        defs += '<radialGradient id="sh" cx=".25" cy=".15" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>'
        d = '<rect width="100" height="100" fill="url(#sh)"/>'
    elif deco == 'glass':
        d = '<circle cx="50" cy="50" r="35" fill="#fff" fill-opacity=".14"/><circle cx="50" cy="50" r="35" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>'
    elif deco == 'stars':
        d = ''.join(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" fill-opacity="{o}"/>' for x, y, r, o in ((16, 18, .9, .7), (82, 14, .7, .5), (88, 40, .6, .4), (12, 66, .6, .35), (86, 84, .8, .45), (30, 9, .5, .5)))
    shadow = '' if line or deco in ('none',) and sid in ('cream', 'matcha', 'mono') else \
        '<filter id="ds" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1.6" stdDeviation="1.6" flood-color="#000" flood-opacity=".28"/></filter>'
    defs += shadow
    g = glyph(app, G, A, B, line)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>{defs}</defs>'
            f'<rect width="100" height="100" fill="url(#bg)"/>{d}<g{" filter=\"url(#ds)\"" if shadow else ""}>{g}</g></svg>')


def render(s, path, px):
    with tempfile.NamedTemporaryFile('w', suffix='.svg', delete=False) as t:
        t.write(s); name = t.name
    subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px), '-o', path, name], check=True)
    os.unlink(name)
    if path.startswith(OUT):   # ย่อขนาดไฟล์ (256 สี + กระจายจุด · ตาเปล่าไม่ต่าง · ไฟล์เล็กลงราวครึ่ง)
        from PIL import Image
        Image.open(path).convert('RGB').quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)


MANIFESTS = ['owner.webmanifest', 'manifest.webmanifest', 'staff-portal.webmanifest', 'clock.webmanifest', 'finance-controller.webmanifest', 'hr-controller.webmanifest']


def manifest_for(base, sid):
    """manifest ของแบบนั้น = manifest เดิม + ไอคอนของแบบ · ที่อยู่หน้าแอปชี้กลับไปที่เดิม (id เดิม = เครื่องถือเป็นแอปเดียวกัน)"""
    m = json.load(open(os.path.join(ROOT, base), encoding='utf-8'))
    key = {'owner.webmanifest': 'owner', 'clock.webmanifest': 'clock', 'finance-controller.webmanifest': 'ctrl-fin', 'hr-controller.webmanifest': 'ctrl-hr'}.get(base, 'app')
    up = lambda u: ('../../../' + u[2:]) if isinstance(u, str) and u.startswith('./') else (('../../../' + u) if isinstance(u, str) and not u.startswith(('http', '/', '../')) else u)
    for k in ('start_url', 'scope'):
        if k in m: m[k] = up(m[k])
    # id คงค่าเดิม: id อ่านเทียบกับ start_url (ไม่ใช่ที่อยู่ manifest) จึงยังได้ค่าเดียวกับแอปที่ติดตั้งไว้
    for sc in m.get('shortcuts', []) or []:
        if 'url' in sc: sc['url'] = up(sc['url'])
        for ic in sc.get('icons', []) or []: ic['src'] = up(ic['src'])
    m['icons'] = [
        {'src': f'./{key}-192.png', 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
        {'src': f'./{key}-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'},
        {'src': f'./{key}-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ]
    return m


def build():
    for st in STYLES:
        d = os.path.join(OUT, st[0]); os.makedirs(d, exist_ok=True)
        for app in APPS:
            s = svg(st, app)
            for name, px in (('apple', 180), ('192', 192), ('512', 512)):
                render(s, os.path.join(d, f'{app}-{name}.png'), px)
        for base in MANIFESTS:
            with open(os.path.join(d, base), 'w', encoding='utf-8') as fh:
                json.dump(manifest_for(base, st[0]), fh, ensure_ascii=False, indent=2); fh.write('\n')
    # ทะเบียนแบบ (ใช้ในชุดทดสอบ)
    with open(os.path.join(OUT, 'styles.json'), 'w', encoding='utf-8') as fh:
        json.dump([{'id': s[0], 'name': s[1]} for s in STYLES], fh, ensure_ascii=False, indent=1); fh.write('\n')
    print('สร้างแล้ว', len(STYLES), 'แบบ ×', len(APPS), 'แอป')


def sheet(path):
    from PIL import Image, ImageDraw
    cell, pad = 150, 18
    im = Image.new('RGB', (len(APPS) * (cell + pad) + pad, len(STYLES) * (cell + pad) + pad), '#3b4a44')
    mask = Image.new('L', (cell, cell), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, cell - 1, cell - 1), radius=34, fill=255)
    for j, st in enumerate(STYLES):
        for i, a in enumerate(APPS):
            f = tempfile.mktemp(suffix='.png'); render(svg(st, a), f, cell)
            im.paste(Image.open(f).convert('RGB'), (pad + i * (cell + pad), pad + j * (cell + pad)), mask); os.unlink(f)
    im.save(path)


if __name__ == '__main__':
    if '--sheet' in sys.argv: sheet(sys.argv[sys.argv.index('--sheet') + 1])
    else: build()
