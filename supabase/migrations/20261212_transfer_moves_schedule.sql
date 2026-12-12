-- ย้ายสาขา (Staff Request › Branch Transfer) แล้วตารางงานต้องย้ายตาม (เจ้าของร้านเจอ 12 ธ.ค. 2569)
-- เดิม: อนุมัติย้าย Pae B0001 → B0002 (มีผล 11 ธ.ค.) แล้วย้ายกลับ (12 ธ.ค.) = ไปช่วยสาขา 1 วัน
--   แต่ตารางงานวันที่ 11 ยังเป็น B0001 → หน้า Schedule / พิมพ์ / Excel ไม่มีเครื่องหมาย "→B0002" และสาขา B0002 ไม่เห็นว่ามีคนมาช่วย
-- ใหม่: ตอนย้ายสาขามีผล → แถวตารางงานของคนนั้น ตั้งแต่วันที่มีผล ที่ยังอยู่สาขาเดิม → เปลี่ยนเป็นสาขาใหม่
--   ย้ายไปแล้วย้ายกลับ = เหลือเฉพาะวันที่อยู่สาขาใหม่ (หน้าจอ/พิมพ์/Excel ใช้ข้อมูลชุดนี้อยู่แล้ว: →สาขา · "มาช่วยจากสาขาอื่น")
--   ไม่ยุ่งแถวก่อนวันที่มีผล (ประวัติ) และแถวที่จัดไว้ที่สาขาอื่นอยู่แล้ว (ไปช่วยสาขาที่สาม)

create or replace function private.sr_transfer_schedule(p_emp text, p_from text, p_to text, p_eff text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c_date int := private.bo_col('ตารางงาน', 'date'); c_emp int := private.bo_col('ตารางงาน', 'empId');
        c_br int := private.bo_col('ตารางงาน', 'branch'); n int := 0; books text[];
begin
  if coalesce(p_emp, '') = '' or coalesce(p_to, '') = '' or coalesce(p_eff, '') !~ '^\d{4}-\d{2}-\d{2}$' or c_date is null or c_emp is null or c_br is null then
    return jsonb_build_object('rows', 0, 'books', '[]'::jsonb);
  end if;
  with u as (
    update backoffice.rows r set vals = private.bo_cell(r.vals, c_br, p_to)
    where r.sheet = 'ตารางงาน' and r.r > 2 and r.vals->>c_emp = p_emp
      and coalesce(r.vals->>c_date, '') >= p_eff
      and coalesce(r.vals->>c_br, '') = coalesce(p_from, '')
    returning r.book)
  select count(*), coalesce(array_agg(distinct book), '{}') into n, books from u;
  return jsonb_build_object('rows', n, 'books', to_jsonb(books));
end $$;
revoke all on function private.sr_transfer_schedule(text, text, text, text) from public, anon, authenticated;

-- ต่อในขั้นตอนย้ายสาขาของ sr_apply_due (แก้เฉพาะบล็อก transfer · ใช้ touched เดิมเพื่อเพิ่ม sheets.ver ให้หน้าเว็บโหลดใหม่)
do $mig$
declare def text; a text; b text;
begin
  def := pg_get_functiondef('private.sr_apply_due'::regproc);
  if strpos(def, 'sr_transfer_schedule') > 0 then return; end if;
  a := $a$      res := jsonb_build_object('ok', true, 'msg', 'ย้ายสาขาแล้ว', 'from', e.vals->>private.bo_col('พนักงาน', 'branch'), 'to', q.payload->>'toBranch');$a$;
  b := $b$      v := private.sr_transfer_schedule(q.emp_id, coalesce(nullif(q.payload->>'fromBranch', ''), e.vals->>private.bo_col('พนักงาน', 'branch')), q.payload->>'toBranch', coalesce(nullif(q.payload->>'effectiveDate', ''), q.apply_at::text, private.bkk_today()::text));
      select touched || coalesce(array_agg(x || '|ตารางงาน'), '{}') into touched from jsonb_array_elements_text(v->'books') x;
      res := jsonb_build_object('ok', true, 'msg', 'ย้ายสาขาแล้ว' || case when (v->>'rows')::int > 0 then ' · ตารางงาน ' || (v->>'rows') || ' วัน ย้ายตาม' else '' end, 'from', e.vals->>private.bo_col('พนักงาน', 'branch'), 'to', q.payload->>'toBranch', 'schedRows', (v->>'rows')::int);$b$;
  if strpos(def, a) = 0 then raise exception 'sr_apply_due: ไม่พบบล็อกย้ายสาขาที่จะต่อ'; end if;
  execute replace(def, a, b);
end $mig$;

-- ใบย้ายสาขาที่ทำไปแล้ว (ก่อนแก้): ย้ายตารางงานย้อนหลังตามลำดับที่มีผล
do $fix$
declare q record; v jsonb; books text[] := '{}';
begin
  for q in select * from public.staff_requests where type = 'transfer' and status = 'done' and applied_at is not null
           and coalesce(apply_result->>'schedRows', '') = '' order by applied_at loop
    v := private.sr_transfer_schedule(q.emp_id, q.payload->>'fromBranch', q.payload->>'toBranch', coalesce(nullif(q.payload->>'effectiveDate', ''), q.apply_at::text));
    books := books || array(select jsonb_array_elements_text(v->'books'));
    update public.staff_requests set apply_result = apply_result || jsonb_build_object('schedRows', (v->>'rows')::int, 'schedFixedAt', now()) where id = q.id;
  end loop;
  if array_length(books, 1) > 0 then
    update backoffice.sheets s set ver = ver + 1, updated_at = now() where s.name = 'ตารางงาน' and s.book = any(books);
  end if;
end $fix$;
