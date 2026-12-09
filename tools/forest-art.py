#!/usr/bin/env python3
"""สร้างภาพประกอบของ Theme "Forest & Roast" (assets/forest/*.svg) — รันซ้ำได้: python3 tools/forest-art.py
ภาพหัวโมดูล 1 ภาพต่อโมดูล (สีประจำโมดูลเดียวกับ css/theme-forest.css) + ภาพหน้าร้าน / ในร้าน / หน้าล็อก"""
import os
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'forest')
ICON = {
 'home':'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 'chart':'<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
 'check':'<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="m8 12.5 2.8 2.8L16.5 9.5"/>',
 'users':'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
 'cal':'<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>',
 'clock':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 'wallet':'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16.5 14.5h1.5"/>',
 'box':'<path d="M12 3 20.5 7.5v9L12 21l-8.5-4.5v-9z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
 'key':'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
 'shield':'<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.1 7.5 9.5 4.4-1.4 7.5-4.9 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
 'bell':'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
 'brush':'<path d="M14 4l6 6-8.5 8.5a3 3 0 0 1-4.2 0l-1.8-1.8a3 3 0 0 1 0-4.2z"/><path d="M4 20c1.5 0 3-.5 3-2"/>',
 'gear':'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M21.5 12h-3M5.5 12h-3M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1M18.7 18.7l-2.1-2.1M7.4 7.4 5.3 5.3"/>',
}
# โมดูล: (ไอคอน, สีเข้ม, สีอ่อน)
MOD = {
 'today':('home','#1F6B4A','#E2EFE7'), 'dash':('chart','#1F6B4A','#E2EFE7'), 'approve':('check','#A8344A','#F8E4E7'),
 'hr':('users','#1D6F72','#DFF0F0'), 'sched':('cal','#4E7A2C','#E9F1DF'), 'time':('clock','#9A5E12','#F7EBD8'),
 'pay':('wallet','#5A4A8C','#ECE8F6'), 'stock':('box','#7A4A2A','#F3E7DD'), 'acct':('chart','#2F5D8F','#E3ECF6'),
 'users':('key','#1D6F72','#DFF0F0'), 'admin':('shield','#55615A','#E9EDEA'), 'system':('gear','#55615A','#E9EDEA'),
 'notify':('bell','#1F6B4A','#E2EFE7'), 'design':('brush','#B8742A','#F7EBD8'),
}
LEAF = '<path d="M0 0c-18-9-21-30-6-45 18 6 24 27 6 45z"/>'
def header(key, ic, dark, light):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 240" preserveAspectRatio="xMaxYMid slice">
<rect width="640" height="240" fill="{light}"/>
<circle cx="560" cy="40" r="150" fill="{dark}" fill-opacity=".10"/>
<circle cx="380" cy="230" r="90" fill="{dark}" fill-opacity=".07"/>
<g transform="translate(300 196) rotate(-28)" fill="#D49A4E" fill-opacity=".55">{LEAF}</g>
<g transform="translate(610 210) rotate(24)" fill="{dark}" fill-opacity=".22">{LEAF}</g>
<ellipse cx="350" cy="70" rx="9" ry="6" fill="#7A4A2A" fill-opacity=".35" transform="rotate(30 350 70)"/>
<ellipse cx="372" cy="88" rx="7" ry="5" fill="#7A4A2A" fill-opacity=".28" transform="rotate(-20 372 88)"/>
<rect x="420" y="50" width="140" height="140" rx="36" fill="{dark}"/>
<rect x="436" y="66" width="140" height="140" rx="36" fill="none" stroke="{dark}" stroke-opacity=".25" stroke-width="2"/>
<g transform="translate(446 76) scale(3.67)" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">{ICON[ic]}</g>
<circle cx="404" cy="44" r="5" fill="#D49A4E"/><circle cx="590" cy="196" r="4" fill="{dark}" fill-opacity=".4"/>
</svg>
'''
STORE = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 260" preserveAspectRatio="xMaxYMid slice">
<rect width="900" height="260" fill="#2C5A47"/><circle cx="820" cy="40" r="70" fill="#3C6E58"/><path d="M0 230h900v30H0z" fill="#21483A"/>
<rect x="430" y="60" width="440" height="172" fill="#F1EADF"/><rect x="420" y="46" width="460" height="18" rx="4" fill="#0E3B2C"/>
<path d="M420 64h460l-12 34H432z" fill="#1F6B4A"/>
<path d="M432 98q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0q19 14 38 0" fill="#D49A4E"/>
<rect x="460" y="122" width="210" height="110" rx="6" fill="#203E33"/><rect x="470" y="132" width="190" height="62" rx="4" fill="#FCE9C8" fill-opacity=".85"/><path d="M470 180h190v14H470z" fill="#7A4A2A"/>
<rect x="492" y="150" width="22" height="30" rx="3" fill="#0E3B2C"/><rect x="525" y="158" width="18" height="22" rx="3" fill="#B8742A"/><rect x="600" y="146" width="40" height="34" rx="4" fill="#55615A"/>
<rect x="700" y="122" width="72" height="110" rx="6" fill="#0E3B2C"/><circle cx="760" cy="180" r="3.5" fill="#D49A4E"/>
<rect x="790" y="132" width="60" height="70" rx="6" fill="#203E33"/><rect x="798" y="140" width="44" height="54" rx="4" fill="#FCE9C8" fill-opacity=".7"/>
<path d="M884 230c-4-30 6-52 20-60-2 26-8 44-20 60z" fill="#4E7A2C"/><rect x="866" y="206" width="26" height="26" rx="4" fill="#7A4A2A"/>
<path d="M416 232c-6-34 6-58 22-66-2 30-10 48-22 66z" fill="#4E7A2C"/><path d="M420 232c10-26 28-34 40-34-10 20-22 30-40 34z" fill="#6E9A47"/><rect x="398" y="206" width="30" height="26" rx="4" fill="#7A4A2A"/>
<rect x="610" y="24" width="120" height="16" rx="3" fill="#0E3B2C"/>
</svg>
'''
CAFE = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 330" preserveAspectRatio="xMidYMid slice">
<rect width="390" height="330" fill="#2C5A47"/><rect width="390" height="190" fill="#355F4D"/>
<path d="M60 0v52M195 0v40M330 0v52" stroke="#1B3A2F" stroke-width="2"/>
<path d="M44 52h32l-6 16H50z" fill="#D49A4E"/><path d="M180 40h30l-5 15h-20z" fill="#D49A4E"/><path d="M314 52h32l-6 16h-20z" fill="#D49A4E"/>
<rect x="236" y="92" width="130" height="8" rx="2" fill="#7A4A2A"/><rect x="236" y="132" width="130" height="8" rx="2" fill="#7A4A2A"/>
<rect x="246" y="70" width="16" height="22" rx="3" fill="#F1EADF"/><rect x="268" y="76" width="14" height="16" rx="3" fill="#B8742A"/><rect x="290" y="66" width="18" height="26" rx="3" fill="#0E3B2C"/><path d="M330 92c-2-14 4-22 12-26 0 12-4 20-12 26z" fill="#6E9A47"/>
<rect x="250" y="112" width="20" height="20" rx="3" fill="#D49A4E"/><rect x="276" y="116" width="16" height="16" rx="3" fill="#F1EADF"/><rect x="300" y="110" width="24" height="22" rx="3" fill="#4E7A2C"/>
<rect x="24" y="96" width="150" height="70" rx="8" fill="#203E33"/><rect x="34" y="106" width="130" height="40" rx="4" fill="#FCE9C8" fill-opacity=".8"/>
<rect x="44" y="116" width="44" height="6" rx="3" fill="#7A4A2A"/><rect x="44" y="128" width="70" height="6" rx="3" fill="#7A4A2A" fill-opacity=".6"/>
<rect y="190" width="390" height="140" fill="#21483A"/><rect y="186" width="390" height="14" fill="#7A4A2A"/>
<rect x="70" y="140" width="76" height="50" rx="6" fill="#55615A"/><rect x="78" y="148" width="60" height="14" rx="3" fill="#2B2F2D"/><circle cx="90" cy="176" r="5" fill="#D49A4E"/><circle cx="126" cy="176" r="5" fill="#D49A4E"/>
<path d="M196 170h22v12a11 11 0 0 1-22 0z" fill="#F1EADF"/><path d="M218 174h4a4 4 0 0 1 0 8h-4" fill="none" stroke="#F1EADF" stroke-width="2.5"/>
<path d="M330 186c-6-30 6-48 20-54-2 24-8 40-20 54z" fill="#4E7A2C"/><path d="M336 186c10-22 26-28 36-28-8 16-20 26-36 28z" fill="#6E9A47"/>
</svg>
'''
LOCK = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 260" preserveAspectRatio="xMidYMax slice">
<circle cx="330" cy="40" r="90" fill="#1F6B4A" fill-opacity=".55"/><circle cx="30" cy="170" r="60" fill="#1F6B4A" fill-opacity=".45"/>
<g transform="translate(300 150) rotate(-10)" fill="#D49A4E" fill-opacity=".7"><path d="M0 0c-30-15-35-55-5-85 30 20 35 60 5 85z"/></g>
<g transform="translate(64 200) rotate(30)" fill="#D49A4E" fill-opacity=".35"><path d="M0 0c-20-10-24-36-4-56 20 13 24 40 4 56z"/></g>
</svg>
'''
LOGO = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M14 26h30v12a13 13 0 0 1-13 13h-4a13 13 0 0 1-13-13z" fill="#F3F5F1"/><path d="M44 29h4a6 6 0 0 1 0 12h-4" fill="none" stroke="#F3F5F1" stroke-width="4"/><path d="M29 22c-6-3-7-10-2-15 6 2 8 9 2 15z" fill="#D49A4E"/></svg>
'''
EMPTY = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><ellipse cx="80" cy="104" rx="56" ry="8" fill="#DCE3DD"/>
<path d="M44 52h58v24a26 26 0 0 1-26 26h-6a26 26 0 0 1-26-26z" fill="#FFFFFF" stroke="#1F6B4A" stroke-width="3"/>
<path d="M102 58h8a11 11 0 0 1 0 22h-8" fill="none" stroke="#1F6B4A" stroke-width="3"/>
<path d="M62 40c0-8 6-8 6-16M76 40c0-8 6-8 6-16" fill="none" stroke="#B8742A" stroke-width="3" stroke-linecap="round"/>
<g transform="translate(120 44) rotate(20)" fill="#D49A4E"><path d="M0 0c-9-5-11-16-3-24 9 3 12 14 3 24z"/></g></svg>
'''

# การ์ดหน้าแรกแอป Owner (พื้นโปร่ง วางมุมขวาล่างของการ์ด)
STORECARD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300">
<ellipse cx="270" cy="292" rx="230" ry="10" fill="#000" fill-opacity=".18"/>
<rect x="80" y="110" width="360" height="180" fill="#F1EADF"/>
<rect x="68" y="92" width="384" height="20" rx="5" fill="#0A2E22"/>
<path d="M68 112h384l-12 36H80z" fill="#1F6B4A"/>
<path d="M80 148q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0q18 14 36 0" fill="#D49A4E"/>
<rect x="104" y="176" width="180" height="114" rx="6" fill="#203E33"/><rect x="113" y="185" width="162" height="62" rx="4" fill="#FCE9C8" fill-opacity=".9"/><path d="M113 233h162v14H113z" fill="#7A4A2A"/>
<rect x="130" y="203" width="20" height="30" rx="3" fill="#0E3B2C"/><rect x="160" y="211" width="16" height="22" rx="3" fill="#B8742A"/><rect x="226" y="199" width="36" height="34" rx="4" fill="#55615A"/>
<rect x="306" y="176" width="74" height="114" rx="6" fill="#0E3B2C"/><circle cx="366" cy="236" r="4" fill="#D49A4E"/>
<rect x="392" y="184" width="40" height="56" rx="5" fill="#203E33"/><rect x="398" y="190" width="28" height="44" rx="3" fill="#FCE9C8" fill-opacity=".75"/>
<rect x="190" y="64" width="140" height="22" rx="5" fill="#0A2E22"/><path d="M252 70h14v6a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z" fill="#F1EADF"/>
<path d="M50 290c-6-40 8-66 26-74-2 34-10 56-26 74z" fill="#4E7A2C"/><path d="M56 290c12-30 32-38 46-38-10 22-26 34-46 38z" fill="#6E9A47"/><rect x="34" y="262" width="34" height="28" rx="4" fill="#7A4A2A"/>
<path d="M458 290c-6-36 6-60 22-68-2 30-10 50-22 68z" fill="#4E7A2C"/><rect x="442" y="264" width="30" height="26" rx="4" fill="#7A4A2A"/>
</svg>
'''
ITCARD = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300">
<ellipse cx="250" cy="290" rx="210" ry="10" fill="#0E3B2C" fill-opacity=".08"/>
<rect x="70" y="60" width="250" height="62" rx="12" fill="#E3ECF6"/><rect x="70" y="136" width="250" height="62" rx="12" fill="#E3ECF6"/><rect x="70" y="212" width="250" height="62" rx="12" fill="#E3ECF6"/>
<circle cx="102" cy="91" r="8" fill="#25744A"/><circle cx="102" cy="167" r="8" fill="#25744A"/><circle cx="102" cy="243" r="8" fill="#B8742A"/>
<rect x="128" y="85" width="130" height="12" rx="6" fill="#2F5D8F" fill-opacity=".35"/><rect x="128" y="161" width="100" height="12" rx="6" fill="#2F5D8F" fill-opacity=".35"/><rect x="128" y="237" width="150" height="12" rx="6" fill="#2F5D8F" fill-opacity=".35"/>
<path d="M370 96 312 120v44c0 37 25 63 58 75 33-12 58-38 58-75v-44z" fill="#0E3B2C"/>
<path d="m344 166 18 18 36-36" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="430" cy="80" r="7" fill="#D49A4E"/><circle cx="300" cy="40" r="5" fill="#2F5D8F" fill-opacity=".4"/>
</svg>
'''

os.makedirs(os.path.join(OUT, 'headers'), exist_ok=True)
for k, (ic, d, l) in MOD.items():
    open(os.path.join(OUT, 'headers', k + '.svg'), 'w').write(header(k, ic, d, l))
for name, svg in [('storefront', STORE), ('cafe', CAFE), ('lock', LOCK), ('logo', LOGO), ('empty', EMPTY), ('storecard', STORECARD), ('itcard', ITCARD)]:
    open(os.path.join(OUT, name + '.svg'), 'w').write(svg)
print('เขียน', len(MOD) + 7, 'ไฟล์ใน assets/forest/')
