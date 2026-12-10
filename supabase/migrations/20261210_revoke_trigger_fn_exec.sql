-- ปิดช่องเรียกฟังก์ชัน trigger จากภายนอก (Supabase advisor · เจ้าของอนุมัติ 10 ธ.ค. 2569)
-- 2 ฟังก์ชันนี้เป็น trigger ของ public.staff (ประวัติตำแหน่ง + คิวซิงก์ระบบสิทธิ์รุ่นเก่า) — ไม่มีใครควรเรียกผ่าน /rest/v1/rpc
-- trigger ยังทำงานตามเดิม (สิทธิ์ EXECUTE ไม่ถูกตรวจตอน trigger ทำงาน)
-- ไม่แตะ public.update_order_status: Line-Order ตั้งใจเปิดให้ authenticated (Edge Function update-order-status เรียกด้วยสิทธิ์พนักงาน และฟังก์ชันตรวจสิทธิ์เอง)
revoke execute on function public.audit_staff_position_change() from public, anon, authenticated;
revoke execute on function public.enqueue_staff_position_sync() from public, anon, authenticated;
