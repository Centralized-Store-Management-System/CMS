# ข้อตรวจ Finance ไม่เตือน 50 ทวิ ของเอกสารที่กลับรายการแล้ว (19 ธ.ค. 2569)
R = []
def ok(n, c): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n)
m = open('supabase/migrations/20261219_findings_reversed_docs.sql', encoding='utf-8').read()
ok('FIN_WHT_NO_CERT ข้ามเอกสาร voided + reversed', "d.status not in ('voided', 'reversed') and d.wht_total > 0" in m)
ok('เอกสารยกเลิก/กลับรายการ ที่สมุดรายวันยังลงบัญชีอยู่ = เตือน', "d.status in ('voided', 'reversed') and exists" in m)
ok('ฟังก์ชันอ่านอย่างเดียว (STABLE · ไม่มี insert/update/delete)', 'STABLE' in m and not any(w in m.lower() for w in ('insert into', 'update finance', 'delete from')))
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
