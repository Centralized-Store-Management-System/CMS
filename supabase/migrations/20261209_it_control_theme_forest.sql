-- Theme Forest & Roast: ให้ IT Control Center บันทึก package ใหม่ได้ (เดิม check constraint รับแค่ classic/prototype/owner → บันทึกแล้ว error 500)
alter table public.it_control_settings drop constraint it_control_settings_theme_package_chk;
alter table public.it_control_settings add constraint it_control_settings_theme_package_chk check (theme_package = any (array['classic','prototype','owner','forest','forest_owner']));
