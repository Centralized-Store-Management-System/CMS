# หน้า Finance ที่ fin-core.js โหลดเอง (MODULES) — แก้ไฟล์แล้วต้องเพิ่มเลข ?v= (เจ้าของร้านเจอ 12 ธ.ค. 2569:
#   แก้หน้าเบิก–เคลียร์ให้โชว์สาขาแล้ว แต่ไม่เพิ่มเลข → เบราว์เซอร์ใช้ไฟล์เก่า หน้าจอไม่มีสาขา)
# เทียบลายนิ้วมือไฟล์กับ data/fin-module-versions.json · ไฟล์เปลี่ยนแต่เลขเดิม = ตก
# อัปเดตบันทึกหลังเพิ่มเลขแล้ว: python3 tests/finance/module_version_test.py --update
import hashlib, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
P = lambda *a: os.path.join(ROOT, *a)
src = open(P('modules/finance/js/fin-core.js'), encoding='utf-8').read()
cur = {m.group(1): {'v': m.group(2), 'sha256': hashlib.sha256(open(P('modules/finance', m.group(1)), 'rb').read()).hexdigest()}
       for m in re.finditer(r"'(js/[\w.-]+\.js)\?v=([\d.]+)'", src)}
MAN = P('data/fin-module-versions.json')
if '--update' in sys.argv:
    json.dump({'note': json.load(open(MAN, encoding='utf-8'))['note'], 'files': cur}, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    open(MAN, 'a').write('\n'); print('อัปเดตแล้ว', len(cur), 'ไฟล์'); sys.exit(0)
old = json.load(open(MAN, encoding='utf-8'))['files']
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
ok('อ่านรายการหน้า Finance ใน fin-core.js ได้', len(cur) >= 10, len(cur))
stale = [f for f, d in cur.items() if f in old and d['sha256'] != old[f]['sha256'] and d['v'] == old[f]['v']]
ok('ไฟล์หน้า Finance ที่แก้แล้ว เพิ่มเลข ?v= ใน fin-core.js ครบ', not stale, ['แก้ไฟล์แต่ไม่เพิ่มเลข: ' + ', '.join(stale)])
unrec = [f for f, d in cur.items() if f not in old or d != old[f]]
ok('บันทึกลายนิ้วมือเป็นปัจจุบัน (ถ้าตก: เพิ่มเลขแล้วรัน --update)', not unrec, unrec)
ok('ไฟล์หน้า Finance ใหม่ ต้องอยู่ใน MODULES', all(('js/' + f) in cur for f in os.listdir(P('modules/finance/js')) if f.startswith('fin-pages-')), sorted(set('js/' + f for f in os.listdir(P('modules/finance/js')) if f.startswith('fin-pages-')) - set(cur)))
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): sys.exit(1)
