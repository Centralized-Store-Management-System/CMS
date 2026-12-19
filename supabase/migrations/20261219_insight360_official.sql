-- INSIGHT-360 + เว็บไซต์ทางการ (19 ธ.ค. 2569 · เจ้าของร้าน): อ่านทุกแท็บของเว็บ (ข่าวสาร/โปรโมชัน · ผลิตภัณฑ์ · Café at Home)
-- 1 แถว = 1 ข่าว/โปร/สินค้า (ext = ชนิด:รหัส) · first_seen = เจอครั้งแรก (ใช้บอก "ใหม่บนเว็บ")
create table if not exists insight.official (
  ext text primary key,
  kind text not null check (kind in ('news', 'promo', 'product', 'home')),
  title text not null,
  url text not null,
  image_url text,
  snippet text,
  published_at timestamptz,
  category text,
  label text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists official_kind on insight.official (kind, published_at desc);
-- เลิกใช้ Gemini (แผนฟรีของ Google ไม่ให้ค้น Google · เจ้าของร้านสั่งเอาออก) — ตารางกุญแจไม่มีข้อมูล
drop table if exists private.insight_settings;
