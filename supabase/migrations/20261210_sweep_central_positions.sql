-- ตัวกวาด IAM: ตำแหน่ง "ส่วนกลาง" (ขอบเขตทุกสาขา เช่น Finance › Staff › Accounting · Finance Manager) ใช้กลุ่มระบบ staff / manager ได้
-- แต่ไม่มีสาขาประจำโดยตั้งใจ — เดิมข้อ IAM_BRANCH_ROLE_NO_BRANCH ดูแค่ role แล้วเตือนผิด (หน้าเว็บ role-groups.js นับคนกลุ่มนี้เป็น Back Office อยู่แล้ว)
-- แก้ในที่เดิมด้วยการแทนข้อความในนิยามที่ใช้อยู่ (ไม่เขียนทั้งฟังก์ชันซ้ำ เพื่อไม่ทับข้อตรวจที่คนอื่นเพิ่ม) · รันซ้ำได้
do $mig$
declare d text := pg_get_functiondef('private.iam_sweep'::regproc);
begin
  if position('tscope' in d) = 0 then
    d := replace(d, 'limit 1) tpid',
      'limit 1) tpid,' || chr(10) ||
      '      (select x.scope from private.iam_templates x where x.status=''active'' and (x.pid = r.vals->>38 or (coalesce(r.vals->>38,'''')='''' and (x.position_code = r.vals->>39 or (coalesce(r.vals->>39,'''')='''' and x.name_th = r.vals->>12)))) limit 1) tscope');
    d := replace(d, $q$role in ('manager','staff') and branch = '' having$q$, $q$role in ('manager','staff') and branch = '' and coalesce(tscope,'') <> 'all' having$q$);
    if position('tscope' in d) = 0 or position($q$coalesce(tscope,'') <> 'all'$q$ in d) = 0 then raise exception 'iam_sweep เปลี่ยนรูปไปแล้ว — แก้ migration นี้ก่อน'; end if;
    execute d;
  end if;
end $mig$;
