# กวาดหน้าตาทุกหน้า (เว็บหลังร้าน 18 หน้า + ฟอร์ม, แอป Owner ทุกเมนู, หน้าลงเวลา) ใต้ Theme ที่เปิดใช้จริง
# จับ: ตัวหนังสือสีกลืนกับพื้น (contrast < 3) · ตัวหนังสือล้น/ชิดขอบกล่อง — ตัวตรวจอยู่ที่ tests/hr/contrast_probe.js
# ต้นเหตุเดิม: ตัวเลือกหลายข้อ (แจ้งเตือน LINE/สิทธิ์เมนู) ขาวบนเขียวอ่อน + ชื่อผู้ใช้มุมเมนูซ้ายสีเข้มบนพื้นเข้ม
import sys, os, time
sys.path.insert(0, os.path.dirname(__file__))
from sweep_run import run
t0=time.time(); R=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
for pkg in ['forest','prototype']:
    found=run([pkg], devs=('mobile',))
    ok(f'Theme {pkg} (มือถือ): ไม่มีจุดที่ตัวหนังสืออ่านไม่ออก/ล้นกรอบ', not found, list(found)[:8])
found=run(['forest'], devs=('pc',))
ok('Theme forest (PC): ไม่มีจุดที่ตัวหนังสืออ่านไม่ออก/ล้นกรอบ', not found, list(found)[:8])
print(f'ใช้เวลา {time.time()-t0:.0f} วินาที')
print(f'ผ่าน {sum(R)} / {len(R)}')
