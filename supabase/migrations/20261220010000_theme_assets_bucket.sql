-- ภาพของ Theme ที่ Owner อัปโหลดเอง (20 ธ.ค. 2569 · เจ้าของร้าน: Mascot ได้ 20 แบบ สุ่มได้เหมือน Theme)
-- อ่านได้ทุกคนตามลิงก์ (หน้าเข้าสู่ระบบยังไม่เข้าระบบ) · เขียน/ลบผ่าน Edge Function theme-api (Owner) เท่านั้น — ไม่มี policy ให้ anon/authenticated
-- ไม่มีข้อมูลส่วนตัว: เก็บเฉพาะภาพตัวการ์ตูน (mascot/…)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('theme-assets', 'theme-assets', true, 3145728, array['image/gif','image/webp','image/png'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
