-- Finance Controller + HR Controller ได้สิทธิ์ระบบออเดอร์ (Line-Order) ทั้ง 2 เมนู (เจ้าของร้าน 17 ธ.ค. 2569 17:38)
-- orders = Live Orders · catalog = Web Admin Portal · Owner เปิด/ปิดต่อได้ที่ Owner App › Executive Access (cms.orders / cms.catalog)
-- ระดับในระบบออเดอร์ = manager (76_ControllerOrders.gs: ORDER_ROLE.verifier) · แทนข้อความ "order/catalog Owner-only" ใน 20261217015718
update public.it_position_permissions c
   set permission_codes = c.permission_codes || array(select x from unnest(array['orders', 'catalog']) x where not x = any(c.permission_codes)),
       version = coalesce(c.version, 0) + 1,
       updated_at = now()
  from public.hr_positions p
 where p.id = c.position_id
   and p.position_code in ('DIR_FIN', 'DIR_HR')
   and c.application_key = 'cms'
   and c.status = 'active'
   and not (c.permission_codes @> array['orders', 'catalog']);

-- Executive Access: เปิดเมนูให้ทั้ง 2 ฝ่ายเป็นค่าเริ่ม (Owner ปิดได้) · บันทึกประวัติ
insert into private.exec_menu_audit (actor, grp, key, old_enabled, new_enabled, registry_version, note)
select 'owner', g.grp, g.key, g.enabled, true, (select v from private.exec_menu_meta where k = 'registry_version'), 'เจ้าของร้านให้สิทธิ์ระบบออเดอร์ 17 ธ.ค. 2569'
  from private.exec_menu_grants g where g.key in ('cms.orders', 'cms.catalog') and g.enabled = false;
insert into private.exec_menu_grants (grp, key, enabled, reviewed_by, reviewed_at)
select grp, key, true, 'owner', now() from (values ('fin'), ('hr')) a(grp), (values ('cms.orders'), ('cms.catalog')) b(key)
on conflict (grp, key) do update set enabled = true, reviewed_by = 'owner', reviewed_at = now(), updated_at = now();
select private.exec_access_props_sync();
