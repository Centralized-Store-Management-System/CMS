-- คำขอเรื่องเงินเดือน (เฉพาะ HR · 10 ธ.ค. 2569): ขอปรับเงินเดือน / ขอดูเงินเดือน / ขอ export
-- สายอนุมัติ: HR Manager (Role Manager ของแผนก HR) → Owner · HR Manager ยื่นเอง = ข้ามขั้นตัวเอง → Owner
-- เงินเดือนเห็นเฉพาะของตัวเอง + Owner (73_SalaryPrivacy.gs) → ดู/export ได้หลังอนุมัติ ผ่าน staff-request-api เท่านั้น (24 ชม. · export ครั้งเดียว)

-- HR Manager = พนักงานตำแหน่ง Role Manager (level Management) ของแผนก HR
create or replace function private.hr_mgr(p_emp text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from backoffice.rows er
    join lateral (select x.* from public.hr_positions x where x.status='active' and (x.id::text=er.vals->>38 or (coalesce(er.vals->>38,'')='' and (x.position_code=er.vals->>39 or (coalesce(er.vals->>39,'')='' and x.name_th=er.vals->>12)))) limit 1) p on true
    join public.org_departments d on d.id=p.department_id and d.status='active'
    where er.sheet='พนักงาน' and er.r>2 and coalesce(p_emp,'')<>'' and er.vals->>0=p_emp and coalesce(er.vals->>13,'')<>'ลาออก'
      and p.level='Management' and upper(d.department_code) like 'HR%') $$;
revoke all on function private.hr_mgr(text) from public, anon, authenticated;

insert into public.staff_request_flows (type, label_en, label_th, grp, enabled, steps, attach, attach_hint) values
  ('salary_adjust', 'Salary Adjustment', 'ขอปรับเงินเดือน', 'salary', true, '[{"role":"hr_mgr","scope":"all"},{"role":"owner","scope":"all"}]', 'optional', 'เอกสารประกอบ เช่น ผลประเมิน'),
  ('salary_view',   'View Salary',       'ขอดูเงินเดือน',   'salary', true, '[{"role":"hr_mgr","scope":"all"},{"role":"owner","scope":"all"}]', 'none', ''),
  ('salary_export', 'Export Salary',     'ขอ export เงินเดือน', 'salary', true, '[{"role":"hr_mgr","scope":"all"},{"role":"owner","scope":"all"}]', 'none', '')
on conflict (type) do nothing;

-- ทำผลหลังอนุมัติครบ: เพิ่ม 3 เรื่องใน sr_apply_due (แทรกก่อนกรณีหนังสือรับรอง ไม่แตะเรื่องเดิม)
do $mig$
declare d text;
begin
  d := pg_get_functiondef('private.sr_apply_due'::regproc);
  if position('salary_adjust' in d) > 0 then return; end if;
  d := replace(d, 'declare q record; e record;', 'declare q record; e record; t record;');
  d := replace(d, $x$    else
      res := jsonb_build_object('ok', true, 'msg', 'ออกหนังสือรับรองได้แล้ว');$x$, $x$    elsif q.type = 'salary_adjust' then
      -- ปรับเงินเดือนของพนักงานเป้าหมาย (payload.targetEmp) · ไม่ใส่ตัวเลขในผลลัพธ์ (ผู้ขอ/ผู้อนุมัติเห็นในคำขออยู่แล้ว) · เก่า/ใหม่เก็บใน audit log
      select r.book, r.r, r.vals into t from backoffice.rows r where r.sheet = 'พนักงาน' and r.r > 2 and r.vals->>0 = q.payload->>'targetEmp' limit 1;
      if t.r is null then res := jsonb_build_object('ok', false, 'msg', 'ไม่พบพนักงานที่จะปรับเงินเดือน');
      else
        v := private.bo_cell(t.vals, private.bo_col('พนักงาน', 'rate'), q.payload->>'newRate');
        if coalesce(q.payload->>'payType', '') <> '' then v := private.bo_cell(v, private.bo_col('พนักงาน', 'payType'), q.payload->>'payType'); end if;
        update backoffice.rows set vals = v where book = t.book and sheet = 'พนักงาน' and r = t.r;
        touched := array_append(touched, t.book || '|พนักงาน');
        insert into public.iam_audit_log(actor_ref, action_key, target_type, target_id, before_state, after_state)
          values ('request:' || q.no, 'salary.adjust', 'employee', q.payload->>'targetEmp',
            jsonb_build_object('rate', t.vals->>private.bo_col('พนักงาน', 'rate'), 'payType', t.vals->>private.bo_col('พนักงาน', 'payType')),
            jsonb_build_object('rate', q.payload->>'newRate', 'payType', coalesce(nullif(q.payload->>'payType', ''), t.vals->>private.bo_col('พนักงาน', 'payType'))));
        res := jsonb_build_object('ok', true, 'msg', 'ปรับเงินเดือนแล้ว (มีผลตั้งแต่ ' || coalesce(q.payload->>'effectiveDate', '') || ')');
      end if;
    elsif q.type in ('salary_view', 'salary_export') then
      res := jsonb_build_object('ok', true, 'msg', case when q.type = 'salary_view' then 'ดูเงินเดือนได้ 24 ชั่วโมง' else 'export ได้ 1 ครั้ง ภายใน 24 ชั่วโมง' end,
        'until', to_char((now() + interval '24 hours') at time zone 'Asia/Bangkok', 'YYYY-MM-DD"T"HH24:MI:SS"+07:00"'), 'used', false);
    else
      res := jsonb_build_object('ok', true, 'msg', 'ออกหนังสือรับรองได้แล้ว');$x$);
  if position('salary_adjust' in d) = 0 then raise exception 'sr_apply_due: แทรกไม่สำเร็จ (โครงสร้างฟังก์ชันเปลี่ยน)'; end if;
  execute d;
end $mig$;
