// backoffice-cron — โค้ดเดียวกับ backoffice (ปัก SHA เดียวกัน) แต่รันแยกเครื่อง: pg_cron backoffice-tick เรียกที่นี่ ไม่แย่งเครื่องกับพนักงาน (11 ธ.ค. 2569)
// deploy คู่กับ backoffice ทุกครั้ง (ดู data/deploy-state.json)
import "https://cdn.jsdelivr.net/gh/Centralized-Store-Management-System/CMS@5384228b358bcd04133704c00a16bf139ad49aef/supabase/functions/backoffice/index.ts";
