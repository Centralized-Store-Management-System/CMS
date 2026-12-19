-- INSIGHT-360 + Gemini (19 ธ.ค. 2569 · เจ้าของร้าน): ให้ Gemini (ค้น Google) ช่วยหาข่าวอีกแหล่ง
-- กุญแจ Gemini ของเจ้าของร้าน เก็บที่นี่ที่เดียว · ใช้ผ่าน insight-api เท่านั้น · ไม่ส่งกลับไปหน้าเว็บเด็ดขาด
create table if not exists private.insight_settings (
  id int primary key default 1 check (id = 1),
  gemini_key text,
  gemini_model text not null default 'gemini-2.5-flash',
  updated_at timestamptz not null default now(),
  updated_by text
);
insert into private.insight_settings (id) values (1) on conflict do nothing;
revoke all on private.insight_settings from public, anon, authenticated;

-- ผลทดสอบกุญแจล่าสุด (ข้อความผิดพลาดของ Google · ไม่มีกุญแจ) ให้หน้า Settings แสดง
alter table private.insight_settings add column if not exists last_error text, add column if not exists last_ok_at timestamptz;
