# ผู้บริหารสูงสุด (Owner · Final Verifier) ไม่อยู่ในเงินเดือน / ตารางงาน / สิทธิ์ลา (js/exec-exclude.js) + พักร้อนเกิดเมื่อครบ 1 ปี
exec(open(__file__.replace('exec_exclude_test.py', 'ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b, 'tok_owner', path='index.html#pay'); pg.wait_for_timeout(5000)
    txt = pg.inner_text('#view')
    ok('Payroll: ไม่มี Final Verifier', 'FVX' not in txt, txt[:300])
    ok('Payroll: ยังมีพนักงานอื่น (Chacha · ชาย)', 'Chacha' in txt or 'ชาชา' in txt, txt[:300])
    pg.evaluate("location.hash='#time/leave'"); pg.wait_for_timeout(1500)
    txt = pg.evaluate("document.querySelector('#view').textContent"); i = txt.find('สิทธิ์ลาที่ใช้ไป'); part = txt[i:i + 800]
    ok('สิทธิ์ลา: ไม่มี Final Verifier', i >= 0 and 'FVX' not in part, part)
    ok('สิทธิ์ลา: พนักงานที่ยังไม่ครบ 1 ปี แสดง "ยังไม่ครบ 1 ปี"', 'ยังไม่ครบ 1 ปี' in part, part)
    pg.evaluate("location.hash='#sched/backoffice'"); pg.wait_for_timeout(3000)
    txt = pg.evaluate("document.querySelector('#view').textContent")
    ok('ตารางงาน Back Office: ไม่มี Final Verifier แต่มี Chacha', 'FVX' not in txt and 'Chacha' in txt, txt[:300])
    r = pg.evaluate("""() => { const y = new Date().getFullYear(), m = y + '-03';
      const emp = { id: 'X', payType: 'monthly', rate: 30000, startDate: y + '-01-10', status: 'ประจำ' };
      const lv = [{ empId: 'X', type: 'ลาพักร้อน', status: 'อนุมัติ', dateFrom: m + '-05', dateTo: m + '-05', days: 1 }];
      const a = Calc.payroll({ emp, month: m, st: { ...S.settings, annualDays: 6 }, leaves: lv, att: [] });
      const old = { ...emp, startDate: (y - 2) + '-01-10' };
      const b2 = Calc.payroll({ emp: old, month: m, st: { ...S.settings, annualDays: 6 }, leaves: lv.map(l => ({ ...l })), att: [] });
      return [a.net ?? a.total ?? JSON.stringify(a).length, b2.net ?? b2.total ?? JSON.stringify(b2).length, JSON.stringify(a).slice(0,300)]; }""")
    ok('เงินเดือน: ยังไม่ครบ 1 ปี ลาพักร้อน = ไม่ได้ค่าจ้าง (ได้น้อยกว่าคนที่ครบปี)', r[0] < r[1], r)
    ok('ไม่มี error ในหน้าเว็บ', not ERR, ERR)
    c.close()
print(f'ผ่าน {sum(R)} / {len(R)}')
