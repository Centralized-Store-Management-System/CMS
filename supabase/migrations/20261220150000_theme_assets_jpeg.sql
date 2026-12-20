-- วอลเปเปอร์หน้าปลดล็อก (Owner App › Theme › Unlock Screen · 20 ธ.ค. 2569): bucket theme-assets รับ JPG เพิ่ม (ขนาดยังไม่เกิน 3 MB · เขียนผ่าน theme-api เท่านั้น)
update storage.buckets set allowed_mime_types = array['image/gif', 'image/webp', 'image/png', 'image/jpeg'] where id = 'theme-assets';
