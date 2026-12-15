-- บัญชีผู้ใช้ถูกลบ (ลบออกจากระบบทั้งหมด) แล้วบทบาท Finance ยังเปิดค้าง (15 ธ.ค. 2569: พบ 1 บัญชี)
-- iam_propagate เดิมวนเฉพาะบัญชีที่ยังมีอยู่ จึงไม่เคยเห็นบทบาทของบัญชีที่หายไป → เพิ่มรอบปิดบทบาทที่ไม่มีบัญชีแล้ว (ทุกที่มา รวมที่ Owner ให้เอง)
do $$
declare d text; m text := '  if p_apply and array_length(books_touched, 1) > 0 then';
begin
  d := pg_get_functiondef('private.iam_propagate'::regproc);
  if position('user_deleted' in d) > 0 then return; end if;   -- รันซ้ำ: แก้ไปแล้ว
  if (length(d) - length(replace(d, m, ''))) / length(m) <> 1 then raise exception 'iam_propagate: จุดแก้ไม่ตรง'; end if;
  d := replace(d, m, $add$  -- บทบาท Finance ของบัญชีที่ถูกลบไปแล้ว → ปิด (ทุกที่มา)
  for c in select r.id, r.display_name, r.role_code from finance.user_roles r
    where r.is_active and r.cms_actor_ref like 'u:%'
      and not exists (select 1 from backoffice.rows ur where ur.sheet = 'ผู้ใช้ระบบ (Users)' and ur.r > 2 and 'u:' || (ur.vals->>0) = r.cms_actor_ref)
  loop
    nrv := nrv + 1; changes := changes || jsonb_build_object('what', 'fin_revoke', 'who', c.display_name, 'from', c.role_code, 'why', 'user_deleted');
    if p_apply then update finance.user_roles set is_active = false, updated_at = now() where id = c.id; end if;
  end loop;

$add$ || m);
  execute d;
end $$;
