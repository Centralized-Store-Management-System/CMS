#!/usr/bin/env bash
# ชุดทดสอบถดถอย (regression) — รันก่อน merge ทุกครั้งผ่าน GitHub Actions (.github/workflows/regression.yml)
# ทุกบั๊กที่แก้ต้องมีชุดทดสอบ แล้วเพิ่มชื่อไว้ในรายการด้านล่าง → แก้เมนูหนึ่งแล้วไปทำอีกเมนูพัง จะถูกจับก่อน merge
# รันในเครื่อง: bash tools/run-tests.sh   (ต้องมี python3 + playwright chromium + node)
set -u
cd "$(dirname "$0")/.."
# กันชุดทดสอบยิงเข้า Supabase จริง: คำขอที่ไม่ได้จำลองถูกตอบ 403 ในเครื่อง (tests/_guard/sitecustomize.py · 18 ธ.ค. 2569)
export PYTHONPATH="$PWD/tests/_guard${PYTHONPATH:+:$PYTHONPATH}"
PIDS=()
start() { "$@" >/dev/null 2>&1 & PIDS+=($!); }
cleanup() { for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null; done; }
trap cleanup EXIT
start python3 tests/hr/mock.py                 # backoffice จำลอง :8798
start python3 tests/applock/mock_auth.py       # auth จำลอง :8797
start python3 -m http.server 8767              # หน้าเว็บ :8767
sleep 2

PY_TESTS=(
  tests/web/it_fix_links_test.py  # ระบบ IT › Background IT Monitor: ปุ่ม "ไปหน้าที่ต้องแก้ ›" ต่อท้ายข้อค้นพบ · ปลายทางมีจริง · ไม่มีรหัสที่รู้จัก = หน้าเดิม (2 ม.ค. 2570)
  tests/web/app_icon_test.py  # ไอคอนแอป 12 แบบ แยก 5 แอป รวม Controller: manifest / iPhone / favicon / รูปบนหน้า · Owner App › Theme › App Icon (23 ธ.ค. 2569)
  tests/web/unlock_theme_test.py  # Theme หน้าปลดล็อกแอปบนมือถือ/iPad: วอลเปเปอร์+ปุ่มรหัสตามแอป · รูปของร้านตามอุปกรณ์ · Owner App › Theme › Unlock Screen (20 ธ.ค. 2569)
  tests/web/app_lock_early_test.py  # แอปพนักงานที่ติดตั้ง: ไม่เห็นหน้าเข้าสู่ระบบแวบก่อนหน้าใส่รหัส 6 หลัก (clock + index · 20 ธ.ค. 2569)
  tests/web/fin_boot_hold_test.py  # รีเฟรช (F5) ที่ #fin ไม่เห็นหน้า Today แวบก่อนหน้า Finance · ไม่มีสิทธิ์ = ไม่ค้าง (20 ธ.ค. 2569)
  tests/web/login_weather_test.py  # ลูกเล่นสภาพอากาศ/เทศกาลบนฝั่งภาพหน้าเข้าสู่ระบบ: อยู่ในภาพเท่านั้นทุกจอ · ปุ่มหมุดเล็กจาง · คำทักทายวันละแบบ/AI · Theme › Weather Effects (20 ธ.ค. 2569)
  tests/finance/pnl_no_retry_loop_test.py  # Monthly P&L / Cost Insights ได้ 403/500 ไม่ยิง finance-api วนทุกครั้งที่วาดหน้า · ปุ่มลองใหม่ยังทำงาน (20 ธ.ค. 2569)
  tests/web/username_prefix_test.py  # คำนำหน้าชื่อผู้ใช้ครั้งเดียว: Create/Edit/Duplicate · Controller f_/h_ ตามแผนก · ชื่อเดิม (fv_) ไม่ถูกเปลี่ยน (19 ธ.ค. 2569)
  tests/web/owner_nav_keep_test.py  # แอป Owner: กดเมนูท้ายแถบ (Mascot ฯลฯ) แถบเมนูไม่ดีดกลับต้นแถบ (20 ธ.ค. 2569)
  tests/web/login_mascot_test.py  # ตัวการ์ตูนบนช่อง Username มุมขวา: ไม่ทับข้อความ/ช่องกรอกทุกจอ · ดีใจ/ส่ายตัว · ภาพนิ่งเมื่อลดการเคลื่อนไหว · Theme › Mascot (19 ธ.ค. 2569)
  tests/web/font_standard_test.py  # ตัวหนังสือชุดเดียว Anuphan/Prompt ทุกหน้าจอ + ปุ่มติดตั้งแอปเป็นไอคอน ไม่มีตัวหนังสือ (19 ธ.ค. 2569)
  tests/web/setup_hero_test.py  # หน้าตั้ง PIN ครั้งแรก: เต็มจอแบบหน้าเข้าสู่ระบบ · กล่องตัวเลข 6 ช่อง → setupPin เดิม · Theme Set PIN Screen · ?shr= ดูตัวอย่าง (19 ธ.ค. 2569)
  tests/web/insight360_ui_test.py  # INSIGHT-360: การ์ดรายวัน · หมวดตามลำดับ · ข่าวภายนอกไม่รันเป็นโค้ด · ไม่เกี่ยว = ซ่อน · Owner เท่านั้น (19 ธ.ค. 2569)
  tests/_guard/guard_test.py  # ชุดทดสอบต้องไม่ยิงเข้า Supabase จริง (ตัวกันทำงาน · ของจำลองของชุดทดสอบยังมาก่อน)
  tests/web/claude_connect_test.py  # CMS Connect Claude: สวิตช์ + บันทึกรายวัน + ตัวจดฐานข้อมูล · Owner เท่านั้น (18 ธ.ค. 2569)
  tests/web/claude_group_test.py  # CMS Connect Claude: รวมรายการฐานข้อมูลที่เกิดพร้อมกันเป็นบรรทัดเดียว (23 ธ.ค. 2569)
  tests/web/claude_blocked_test.py  # CMS Connect Claude: กล่อง "รอคุณอยู่หน้าจอ" งานติดขัดที่ต้องให้คนกดยืนยัน (30 ธ.ค. 2569)
  tests/server/cron_prune_test.py  # ประวัติงานตั้งเวลาถูกลบเป็นรอบ ไม่โตไม่หยุด (18 ธ.ค. 2569)
  tests/staff-request/notifications_test.py  # Notification Center · recipient scope · Web Push · sensitive data guard
  tests/staff-request/push_dispatch_test.py  # แจ้งเตือนหน้าจอล็อก: ไม่มีกระดิ่งลอย · Finance · เกินกำหนด 7 วัน · ส่ง Push ทุกนาที (16 ธ.ค. 2569)
  tests/web/owner_name_label_test.py  # ชื่อคนแทนคำว่า Owner ในขั้นตอนอนุมัติ Finance + Staff Request (16 ธ.ค. 2569)
  tests/hr/salary_privacy_test.py   # เงินเดือนเห็นเฉพาะของตัวเอง + Owner: XXXX ทุกหน้า · ฟอร์มแก้ไม่ได้ · ไม่ส่ง XXXX ทับของจริง · พนักงานใหม่ใส่ได้
  tests/hr/role_groups_test.py      # กลุ่มพนักงาน ทุก Role × ทุกหน้า (ใครเห็นใคร)
  tests/hr/role_contract_test.py    # ทุก Role ที่เซิร์ฟเวอร์รู้จัก มีครบทุกรายการฝั่งหน้าเว็บ
  tests/hr/backoffice_label_test.py # คนไม่สังกัดสาขา = "Back Office" (บัญชียังใช้ "ส่วนกลาง")
  tests/hr/userbox_line_test.py  # ใต้ชื่อผู้ใช้: Back Office แสดงตำแหน่ง (เดิม HR ไม่มีอะไรห้อยท้าย · 14 ธ.ค. 2569)
  tests/hr/schedule_away_test.py    # ไปช่วยสาขาอื่น: Roster ต้นทาง →สาขา · ปลายทาง "จากสาขา" · พิมพ์/PDF/Excel
  tests/hr/order_embed_keep_test.py # Live Orders: หน้าจอวาดใหม่ไม่ขอตั๋ว SSO / ไม่สร้างกรอบใหม่ (บั๊ก 12 ธ.ค. 2569)
  tests/hr/doc_close_test.py        # หน้าเอกสารที่เปิดหน้าต่างใหม่มีปุ่ม "ปิด ✕" (แอปมือถือไม่มีแถบเบราว์เซอร์)
  tests/hr/today_status_test.py     # วันนี้ของสาขา: เลิกกะไม่ลงเวลา = ทั้งกะ · ลงเข้าหลังเลิกกะ = ผิดปกติ · ลืมลงออก
  tests/hr/today_exec_test.py       # Today: Manager ไม่เห็น Final / Back Office
  tests/hr/it_groups_test.py        # ระบบ IT: กลุ่มพนักงาน
  tests/hr/flicker_test.py          # หน้าจอ/รูปไม่กระพริบเมื่อไม่มีสิทธิ์ HR
  tests/hr/positions_forbidden_test.py  # ไม่มีสิทธิ์ HR (403): ไม่ยิงทะเบียนตำแหน่งซ้ำทุก 5 นาที · เซิร์ฟเวอร์ขัดข้องยังลองใหม่ (19 ธ.ค. 2569)
  tests/hr/theme_forest_test.py     # Theme Forest & Roast โหลดเฉพาะ Scope ที่เลือก + ภาพครบ
  tests/staff-request/ui_test.py    # Staff Request: เมนูกดขยาย ใครเห็น Settings ยื่น/อนุมัติ แอปพนักงาน
  tests/security/csp_test.py        # CSP ทุกหน้า: หน้าจอหลักไม่ถูกบล็อก · สคริปต์โดเมนแปลก/object ถูกบล็อก
  tests/onboard/ui_test.py          # เอกสารรับเข้าทำงาน: พิมพ์ใบสมัคร/สัญญา/ข้อบังคับ · แนบฉบับเซ็น · ฉบับข้อบังคับ · สิทธิ์
  tests/recruit/ui_test.py   # ใบสมัครงานออนไลน์: apply.html ส่งข้อมูลครบ (ไม่มีเลขบัตร/บัญชี) · HR ลิงก์+QR · ใบสมัครเต็ม · รับเข้าทำงานเติมข้อมูล
  tests/staff-request/salary_ui_test.py  # Salary (HR): เฉพาะ HR เห็น · ฟอร์มปรับ/ดู/export · ดูได้/CSV ครั้งเดียวหลังอนุมัติ
  tests/staff-request/perm_loop_test.py  # ตำแหน่งที่มีสิทธิ์ reqadmin: หน้าเว็บต้องไม่บันทึกวนไม่หยุด
  tests/staff-request/nav_guard_test.py  # เมนูซ้ายไม่พังเมื่อส่วนเสริมเมนู error
  tests/staff-request/special_access_test.py  # Special Access: เมนูจากสิทธิ์ที่ขอ + Owner ยกเลิกสิทธิ์
  tests/staff-request/payroll_view_test.py  # Payroll ดูอย่างเดียว: Owner อนุมัติ ไม่เกิน 7 วัน ไม่มีปิดงวด/CSV/สลิป ตัวเลขไม่ลงเครื่อง
  tests/hr/group_dept_test.py       # HR / Users จัดกลุ่มตามแผนก + สลับกลับได้ + พนักงานไม่หาย
  tests/hr/ot_report_test.py        # Payroll › OT Report: ตัวเลขตรงหน้าเงินเดือน ข้อเตือนกฎหมาย Excel/PDF สิทธิ์
  tests/hr/ot_manage_test.py        # Manage OT: แก้/ลบ/เพิ่ม อ้างอิงเวลางานจริง ปิดงวดแล้วแก้ไม่ได้ เงินเดือนใช้ค่าใหม่
  tests/hr/link_perms_test.py       # Permissions & Links อ่านสิทธิ์เฉพาะคน (ตำแหน่ง / Staff Request) ถูกต้อง
  tests/hr/perm_roles_test.py       # Settings › Permissions แบบ Role: ทุกแผนก Manager + Staff · ตรวจโครงสร้าง · แก้แล้วตำแหน่งตาม
  tests/hr/org_structure_test.py    # แผนก → Role → ตำแหน่ง → พนักงาน → บัญชีผู้ใช้ ชุดเดียวกัน · บังคับแผนก + Role · กลุ่มระบบล็อกตามตำแหน่ง
  tests/hr/it_org_test.py           # ระบบ IT › Permissions & Links: Role ในแผนก แยกจากกลุ่มระบบ · ไม่เดาจากรหัสตำแหน่ง · แอป Owner อ่านแม่แบบได้
  tests/applock/lock_overlay_test.py # หน้ารหัสปลดล็อก: ปิดดรอปลิสต์ที่เปิดค้าง + หน้าข้างหลังกดไม่ได้ (บั๊กรายการลอยทะลุ)
  tests/applock/bio_unlock_test.py   # ปลดล็อกแอปด้วยใบหน้า / ลายนิ้วมือ (Passkey + PRF) · ไม่รองรับ = รหัส 6 หลักตามเดิม
  tests/applock/it_manager_app_test.py # ระบบ IT สำหรับ IT Manager: เข้าได้ตามเซิร์ฟเวอร์ · เมนูของ Owner ไม่โผล่ · admin อื่น/พนักงานเข้าไม่ได้
  tests/applock/it_entry_session_test.py # ทางเข้าระบบ IT: ยังอยู่ใน session หลังร้าน → เข้าเลย (Owner → System Health · IT → AI Analysis) · session ใช้ร่วมกับหลังร้าน · admin อื่นขั้นตอนเดิม
  tests/hr/theme_contrast_test.py   # กวาดทุกหน้า: ตัวหนังสือสีกลืนพื้น / ล้นกรอบ (Theme forest + prototype)
  tests/applock/owner_font_test.py  # แอป Owner / ระบบ IT ใช้ฟอนต์เดียวกับหลังร้าน (ตาม System › Design)
  tests/applock/clock_embed_lock_test.py  # หน้าต่างลงเวลาในหลังร้าน ไม่ถามรหัส 6 หลักซ้ำ · เปิดตรงยังล็อก
  tests/applock/owner_menu_test.py  # แอป Owner: เมนูตั้งรหัส 6 หลัก
  tests/applock/owner_lock_test.py  # แอป Owner: ล็อกแอป
  tests/applock/owner_lock_login_test.py  # หน้าปลดล็อก → "เข้าด้วยชื่อผู้ใช้ + PIN" ต้องไปหน้าเข้าสู่ระบบจริง ทิ้ง session (บั๊ก 11 ธ.ค. 2569)
  tests/applock/menu_backoffice_test.py
  tests/finance/menu_look_test.py  # เมนู Finance จัดหมวด + ไอคอน + หน้าตา fin-look.css (ครอบเฉพาะ Finance · 12 ธ.ค. 2569)
  tests/finance/pnl_page_test.py  # Accounting › Monthly P&L ในหลังร้านจริง: Owner เห็น · กรอก/บันทึก · ปิดเดือนต้องปิดงวดเงินเดือนก่อน (12 ธ.ค. 2569)
  tests/finance/acct_tabs_test.py  # ถอดแท็บ Expenses + P&L เดิมใน Accounting หลังร้าน (รายจ่ายผ่าน Finance แล้ว) · ลิงก์ไป Monthly P&L (12 ธ.ค. 2569)
  tests/finance/dept_code_test.py  # รหัสแผนก D01… · Finance ตรวจเงินเดือนก่อน Owner · Owner สร้างรหัสค่าใช้จ่ายรันเลขเอง (14 ธ.ค. 2569)
  tests/finance/expense_menu_insights_test.py  # เมนูค่าใช้จ่ายเมนูเดียว (บิลผู้ขาย · ค้างจ่าย) + Accounting › Cost Insights วิเคราะห์จริง + AI · Cloudflare + วิเคราะห์อัตโนมัติ (14 ธ.ค. 2569)
  tests/finance/wht_types_test.py  # ใบ 50 ทวิ ตามหัวข้อ: ประเภท → ข้อ/อัตรา · ผูกรหัสค่าใช้จ่าย (รวมรหัสใหม่) · ใบเบิกเติมอัตรา · แก้ใบเดิม + ประวัติ (14 ธ.ค. 2569)
  tests/finance/accounting_validation_test.py  # ตรวจบัญชี: Dashboard สาขาใช้สมุดรายวัน · Cost Insights ก่อน VAT/กติกาเดือนก่อน = P&L · ห้ามเดบิตหัวหมวด · ข้อตรวจอัตโนมัติ IT Monitor (14 ธ.ค. 2569)
  tests/finance/pnl_ytd_test.py  # Accounting › YTD P&L: สะสมทั้งปีด้วยสูตร Monthly P&L (PNLM) · ปิดแล้วใช้ snapshot · สาขา/Back Office (14 ธ.ค. 2569)
  tests/finance/fixed_assets_test.py  # Finance › สินทรัพย์ถาวร: ทะเบียน · ค่าเสื่อม · แจ้งชำรุด → Finance ตรวจ → Owner อนุมัติ · สายของทดแทน · เกณฑ์ 3,000 (14 ธ.ค. 2569)
  tests/finance/tax_invoice_test.py  # ใบกำกับภาษีตอนเคลียร์ (เต็มรูป/อย่างย่อ/ไม่มี + เลขที่ วันที่) · Owner/บัญชีแก้ก่อนปิดงาน · เต็มรูปเท่านั้นขอคืนภาษีซื้อ · PDF/Excel รายงานภาษี (14 ธ.ค. 2569)
  tests/finance/finance_reject_test.py  # ไม่อนุมัติ (Reject) ทุกลำดับอนุมัติ Finance: คำขอเบิก · เคลียร์ · เอกสาร · รับจ่าย · สมุดรายวัน · เงินเดือน · แบบภาษี · ตัดจำหน่าย (14 ธ.ค. 2569)
  tests/finance/receipts_travel_test.py  # ใบเสร็จหลายใบตอนเคลียร์ (ลง P&L ตามหมวด · ภาษีซื้อรายใบ · กันซ้ำ · ร้านเดิม · เกิน 6 เดือน) + คำขอเดินทาง + ค่าใช้จ่ายตามหมวด (15 ธ.ค. 2569)
  tests/finance/travel_form_test.py  # คำขอเดินทางแบบใหม่: ค้นหาอำเภอ/จังหวัด · เดินทางโดย · ผู้เดินทาง (Owner/Controller เลือกพนักงาน) · ประมาณการ · เอกสารประกอบประชุม (17 ธ.ค. 2569)
  tests/finance/je_amount_test.py  # ภาพรวม/สมุดรายวัน: ยอด = ผลต่อกำไรขาดทุน + จ่ายจริง/เงินคืน · ชื่อที่มาไทยครบทุกชนิด · เดือนที่ยังไม่ปิด · การ์ดบนมือถือ (18 ธ.ค. 2569)
  tests/web/controller_app_test.py  # Finance Controller App / HR Controller App: ติดตั้งแยก · ไปหลังร้าน · เฉพาะ Controller (16 ธ.ค. 2569)
  tests/web/portal_title_test.py  # ชื่อแท็บ Owner Portal / Staff Portal + ไม่มีคำว่า Café Amazon บนหน้าเว็บ (15 ธ.ค. 2569)
  tests/web/portal_route_test.py  # ลิงก์เดียว: เข้าระบบแล้วพาไป Portal ของตำแหน่ง (Controller ?app=fin|hr · Staff Portal · Owner) ไม่มีปุ่มระบบ IT · Owner หน้าเลือก จัดการร้าน/ระบบ IT (17 ธ.ค. 2569)
  tests/server/findings_reversed_test.py  # ข้อตรวจ Finance ไม่เตือน 50 ทวิ ของเอกสารที่กลับรายการแล้ว (19 ธ.ค. 2569)
  tests/finance/adjust_ui_test.py  # หน้าจอขอลบ/แก้ไขค่าใช้จ่าย: Controller ขอ · Owner อนุมัติ/ไม่อนุมัติ · Staff ไม่เห็น (19 ธ.ค. 2569)
  tests/web/owner_session_test.py  # ทางเข้า–ออก Owner จุดเดียว: เมนู 2 ปุ่มหลังเข้า/ออก · ปุ่มเมนูหลัก · ล้างข้อมูลหลังออก · ไม่ใช้งาน 30 นาทีออกเอง · ไฟล์เก่าไม่กลับมา (18 ธ.ค. 2569)
  tests/web/owner_nav_fold_test.py  # เมนูซ้ายแอป Owner ย่อ/ขยายเป็นกลุ่ม · จำในเครื่อง · กลุ่มของหน้าปัจจุบันไม่ถูกซ่อน · มือถือไม่ยุ่ง (18 ธ.ค. 2569)
  tests/web/hr_issue_code_test.py  # HR ออกรหัสเปิดใช้งานใหม่ เลือกพนักงาน (HR › Employees · 19 ธ.ค. 2569)
  tests/web/owner_setup_screen_test.py  # Owner App › Theme › Set PIN Screen: 5 ภาพ · 4 โหมด · บันทึก theme-api setup_screen · เฉพาะ Owner (19 ธ.ค. 2569)
  tests/web/owner_login_screen_test.py  # Owner App › Theme › Log in Screen: 5 แบบ · 4 โหมด · บันทึก · หน้าเข้าสู่ระบบเปลี่ยนตาม · รายชื่อแบบตรง 3 ที่ (18 ธ.ค. 2569)
  tests/web/login_hero_test.py  # หน้าเข้าสู่ระบบหลักแบบใหม่: แต่งอย่างเดียว id/ปุ่มเดิมครบ · ทุกขนาดจอ · ปุ่ม Owner ปลดล็อกยังอยู่ (18 ธ.ค. 2569)
  tests/web/owner_pc_lock_test.py  # Owner บน PC: ออกจากระบบ → รหัส 6 หลัก → เมนู · หมดเวลา 30 นาที/ออกอัตโนมัติ → แบบเดิม · ลืมรหัส · มือถือไม่เกี่ยว (18 ธ.ค. 2569 · ต้องมี mock_auth :8797)
  tests/finance/sales_vat_test.py  # ภาษีขายจากยอดขายหน้าร้านเข้ารายงาน + ภ.พ.30 · ยกเลิกการอนุมัติแบบที่ยังไม่ยื่น (15 ธ.ค. 2569)
  tests/finance/module_version_test.py  # หน้า Finance (MODULES ใน fin-core.js): แก้ไฟล์แล้วต้องเพิ่ม ?v= (บั๊ก 12 ธ.ค. 2569 หน้าเบิกไม่โชว์สาขา)
)
NODE_TESTS=(
  tests/web/preload_sync_test.mjs  # โหลดสคริปต์พร้อมกัน: รายการ preload ก่อนแท็ก CSP ตรงกับสคริปต์ทุกหน้า (23 ธ.ค. 2569 · Load ช้า)
  tests/web/app_icons_config_test.mjs  # App Icon: ตรวจค่า key app_icons · รหัสแบบตรง 3 ที่ · ไฟล์ไอคอน/manifest ทุกแบบครบ ชี้หน้าแอปเดิม (23 ธ.ค. 2569)
  tests/server/it_monitor_order_pay_test.mjs  # ระบบ IT: เตือนออเดอร์เสร็จแต่ยังไม่ได้รับเงิน / ยกเลิกแต่จ่ายแล้ว (21 ธ.ค. 2569)
  tests/web/unlock_screen_config_test.mjs  # Unlock Screen: ตรวจค่า key unlock_screen · รหัสวอลเปเปอร์ตรงหน้าเว็บ · อัปโหลดเฉพาะ theme-assets/unlock/ (20 ธ.ค. 2569)
  tests/web/login_weather_config_test.mjs  # Weather Effects: ตรวจค่า key login_weather + เทศกาล/ช่วงเวลา/อากาศกรมอุตุฯ/คำ AI ของ wx-api (20 ธ.ค. 2569)
  tests/web/insight360_test.mjs  # INSIGHT-360: RSS · กันซ้ำลิงก์/หัวข่าว · หมวดสำรอง · รูปปกสุ่มรายวัน · Owner เท่านั้น (19 ธ.ค. 2569)
  tests/web/login_mascot_config_test.mjs  # Theme › Mascot: ตรวจค่า key login_mascot ที่เซิร์ฟเวอร์ (19 ธ.ค. 2569)
  tests/web/setup_screen_config_test.mjs  # Set PIN Screen: กติกาเดียวกับ Log in Screen แต่เก็บแยก key · หน้าเข้าสู่ระบบไม่แต่งซ้ำ (19 ธ.ค. 2569)
  tests/web/login_screen_config_test.mjs  # Log in Screen: ตรวจค่าที่บันทึก (แบบ/โหมด/สุ่ม ≥ 2/ช่วงเวลา) · ค่าผิดตอนอ่านใช้ค่าเริ่ม (18 ธ.ค. 2569)
  tests/finance/refund_report_test.mjs  # เคลียร์ที่มีเงินคืน: Statement / Export แสดง จ่ายจริง · เงินคืน · ค่าใช้จ่ายจริง (= P&L) · ยกเลิกไม่รวมยอด (17 ธ.ค. 2569)
  tests/finance/fin_ts_test.mjs  # finance-api ทุกไฟล์โหลดได้ + เงินเดือนเข้า Finance แยกสาขา เดบิต=เครดิต (12 ธ.ค. 2569)
  tests/net/db_busy_retry_test.mjs # ฐานข้อมูลเต็มชั่วคราว → ลองใหม่อัตโนมัติ (บั๊ก 12 ธ.ค. 2569)
  tests/finance/pnl_month_test.mjs  # กำไรขาดทุนรายเดือน + รหัสรายจ่ายกลาง: กติกาหัก/ไม่หัก · ปัน Back Office · ปิดเดือน (12 ธ.ค. 2569)
  tests/finance/paydoc_test.mjs  # เอกสารประกอบเงินเดือน (ลงเวลา · OT · ลา + ผู้อนุมัติ) ให้ Finance ตรวจ · ไม่มีเงินรายคน (12 ธ.ค. 2569)
  tests/iam/cycle_timing_test.mjs  # รอบซิงก์สิทธิ์: lock_timeout + เวลาทีละขั้น + เตือนรอบช้า (12 ธ.ค. 2569)
  tests/iam/findings_cadence_test.mjs  # ข้อตรวจทุก ~5 นาที · ซิงก์สิทธิ์ยังทุกนาที · ข้อตรวจครบทุกตัว (19 ธ.ค. 2569)
  tests/iam/findings_parts_test.mjs  # รอบซิงก์สิทธิ์: จับเวลาข้อตรวจทีละตัว (parts) · ทำงานเหมือนเดิมทุกข้อ (25 ธ.ค. 2569)
  tests/iam/findings_offset_test.mjs  # ข้อตรวจไปนาทีที่ 2, 7, 12 … ไม่ชนงาน 5 นาที (it-monitor) · ทำงานเหมือนเดิมทุกข้อ (27 ธ.ค. 2569)
  tests/finance/statement_test.mjs
  tests/finance/branch_helper_test.mjs  # fin-branch อ่าน `const S` ของหลังร้าน (ไม่ใช่ window.S) · ค่าเริ่มต้นสาขา + ชื่อสาขา (บั๊ก 12 ธ.ค. 2569)
  tests/directors/director_app_test.mjs  # Director ใช้แอป Owner (จัดการร้าน · ไม่มี IT) + Finance เห็นทุกหน้า (15 ธ.ค. 2569)
  tests/directors/director_labels_test.mjs  # ไม่เหลือคำ Final Verifier บนหน้าจอ + บทบาท Finance ของบัญชีที่ถูกลบปิดเอง (15 ธ.ค. 2569)
  tests/directors/controller_username_test.mjs  # Controller ตั้งชื่อผู้ใช้เองทั้งชื่อ ไม่เติม/ตัดคำนำหน้า (16 ธ.ค. 2569)
  tests/directors/exec_access_test.mjs  # Executive Access: ทะเบียนเมนูตรงซอร์ส · ทุก action ผูกเมนู · protected/critical · หน้าเว็บ + Owner UI (17 ธ.ค. 2569)
  tests/directors/exec_view_grant_test.mjs  # Executive Access: เมนูดูอย่างเดียว (Accounting › P&L) ขึ้นตามที่ Owner เปิด (17 ธ.ค. 2569)
  tests/directors/position_label_test.mjs  # ป้าย ตำแหน่ง_ชื่อ ในขั้นตอนอนุมัติ Finance + Staff Request · ป้ายผู้ตรวจเคลียร์/ผู้ปิดงาน (17 ธ.ค. 2569)
  tests/directors/controller_expense_flow_test.mjs  # เบิกของ Controller: Back Office ไม่ประทับสาขา · ผู้เบิกเป็น Controller → Owner ตรวจเคลียร์ (17 ธ.ค. 2569)
  tests/directors/controller_view_test.mjs  # Controller ดู Dashboard / P&L / Cost Insights อย่างเดียว (16 ธ.ค. 2569)
  tests/finance/recall_test.mjs  # ผู้เบิกเรียกคืนคำขอ/เคลียร์มาแก้เอง (16 ธ.ค. 2569)
  tests/directors/director_migration_test.mjs  # Director 2 ฝ่าย: ตำแหน่ง · สิทธิ์ไม่มี IT · ลำดับอนุมัติจบที่ Owner (15 ธ.ค. 2569)
  tests/directors/controller_department_cms_permissions_migration_test.mjs  # Controller CMS allowlists by department (16 ธ.ค. 2569)
  tests/directors/controller_cms_permissions_migration_test.mjs  # DIR_FIN ถอน admin / reqadmin / HR approval จาก CMS permissions (16 ธ.ค. 2569)
  tests/hr/transfer_schedule_test.mjs  # ย้ายสาขา (Staff Request) แล้วตารางงานย้ายตาม (บั๊ก 12 ธ.ค. 2569)
  tests/finance/doc_branch_test.mjs  # เอกสารการเงิน: สาขาประทับตอนสร้าง ไม่ย้ายตามคน · ภาพรวมสาขานับเฉพาะ posted (บั๊ก 11 ธ.ค. 2569)
  tests/finance/expflow_scope_test.mjs  # เบิก–เคลียร์: ใครเห็นอะไร = docScope · Manager สาขาไม่เห็นใบ Back Office ของ Owner (บั๊ก 12 ธ.ค. 2569)
  tests/server/store_lock_test.mjs
  tests/server/session_refresh_test.mjs
  tests/server/owner_name_line_test.mjs  # การ์ด LINE แสดงชื่อเจ้าของร้านแทนคำว่า Owner (19 ธ.ค. 2569)
  tests/finance/hr_ctrl_pnl_test.mjs  # HR Controller ดูกำไรขาดทุนได้ทุกหน้า (finance-api pnl-view.ts · 19 ธ.ค. 2569)
  tests/server/gas_overlay_test.mjs  # HR Controller เห็นเงินเดือนทุกคน: โค้ดเสริมเซิร์ฟเวอร์ backoffice gas-overlay.ts + ธง salaryAll (19 ธ.ค. 2569)
  tests/finance/adjust_test.mjs  # ขอลบ/แก้ไขค่าใช้จ่ายที่ลงบัญชีแล้ว: Finance Controller ขอ → Owner อนุมัติ · ลงเดือนเดิม · งบที่ปิดแล้วอัปเดต + แถวปรับปรุงพร้อมเหตุผล (19 ธ.ค. 2569)
  tests/finance/finance-calculations.test.cjs
  tests/repo/no_pyc_test.mjs  # ไฟล์แคช Python ไม่อยู่ใน git (26 ธ.ค. 2569)
)
fail=0; summary=()
for t in "${PY_TESTS[@]}"; do
  out=$(timeout 300 python3 -u "$t" 2>&1); code=$?
  bad=$(printf '%s\n' "$out" | grep -c '^✗')
  last=$(printf '%s\n' "$out" | grep -E 'ผ่าน [0-9]+ / [0-9]+' | tail -1)
  if [ $code -ne 0 ] || [ "$bad" -gt 0 ] || [ -z "$last" ]; then fail=1; summary+=("✗ $t  ($last)"); printf '%s\n' "$out" | tail -30
  else summary+=("✓ $t  ($last)"); fi
done
# ลำดับอนุมัติ Staff Request (ฟังก์ชันจริงของ Edge Function) — รันเมื่อมี deno
if command -v deno >/dev/null; then
  if out=$(SR_TEST=1 timeout 120 deno run --allow-env --quiet tests/staff-request/flow_test.ts 2>&1); then summary+=("✓ tests/staff-request/flow_test.ts"); else fail=1; summary+=("✗ tests/staff-request/flow_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(SR_TEST=1 timeout 120 deno run --allow-env --quiet tests/staff-request/salary_flow_test.ts 2>&1); then summary+=("✓ tests/staff-request/salary_flow_test.ts"); else fail=1; summary+=("✗ tests/staff-request/salary_flow_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(RA_TEST=1 timeout 120 deno run --allow-env --quiet tests/recruit/clean_test.ts 2>&1); then summary+=("✓ tests/recruit/clean_test.ts"); else fail=1; summary+=("✗ tests/recruit/clean_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(HF_TEST=1 timeout 120 deno run --allow-env --quiet tests/onboard/forms_test.ts 2>&1); then summary+=("✓ tests/onboard/forms_test.ts"); else fail=1; summary+=("✗ tests/onboard/forms_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(SR_TEST=1 timeout 120 deno run --allow-env --allow-read --quiet tests/directors/director_flow_test.ts 2>&1); then summary+=("✓ tests/directors/director_flow_test.ts"); else fail=1; summary+=("✗ tests/directors/director_flow_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(timeout 120 deno run --allow-env --allow-read --quiet tests/directors/fin_director_flow_test.ts 2>&1); then summary+=("✓ tests/directors/fin_director_flow_test.ts"); else fail=1; summary+=("✗ tests/directors/fin_director_flow_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(XA_TEST=1 SR_TEST=1 timeout 120 deno run --allow-env --allow-read --allow-net --quiet tests/directors/exec_access_unit_test.ts 2>&1); then summary+=("✓ tests/directors/exec_access_unit_test.ts"); else fail=1; summary+=("✗ tests/directors/exec_access_unit_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(timeout 120 deno run --allow-env --allow-read --quiet tests/directors/controller_manage_test.ts 2>&1); then summary+=("✓ tests/directors/controller_manage_test.ts"); else fail=1; summary+=("✗ tests/directors/controller_manage_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(timeout 120 deno run --allow-env --allow-read --quiet tests/directors/payroll_pay_test.ts 2>&1); then summary+=("✓ tests/directors/payroll_pay_test.ts"); else fail=1; summary+=("✗ tests/directors/payroll_pay_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(timeout 120 deno run --allow-env --allow-read --quiet tests/finance/name_sync_test.ts 2>&1); then summary+=("✓ tests/finance/name_sync_test.ts"); else fail=1; summary+=("✗ tests/finance/name_sync_test.ts"); printf '%s\n' "$out" | tail -10; fi   # ชื่อใน Finance ตามชื่อล่าสุดของ CMS (16 ธ.ค. 2569)
  if out=$(timeout 120 deno run --allow-env --allow-read --quiet tests/finance/vendor_test.ts 2>&1); then summary+=("✓ tests/finance/vendor_test.ts"); else fail=1; summary+=("✗ tests/finance/vendor_test.ts"); printf '%s\n' "$out" | tail -10; fi   # ฐานข้อมูล Vendor ตอนเคลียร์ + Dashboard Vendor (16 ธ.ค. 2569)
  if out=$(timeout 120 deno run --allow-env --quiet tests/directors/director_guard_test.ts 2>&1); then summary+=("✓ tests/directors/director_guard_test.ts"); else fail=1; summary+=("✗ tests/directors/director_guard_test.ts"); printf '%s\n' "$out" | tail -10; fi
  if out=$(timeout 120 deno run --allow-env --quiet tests/security/backoffice_test.ts 2>&1); then summary+=("✓ tests/security/backoffice_test.ts"); else fail=1; summary+=("✗ tests/security/backoffice_test.ts"); printf '%s\n' "$out" | tail -10; fi
fi
for t in "${NODE_TESTS[@]}"; do
  if out=$(timeout 120 node "$t" 2>&1); then summary+=("✓ $t"); else fail=1; summary+=("✗ $t"); printf '%s\n' "$out" | tail -10; fi
done
printf '\n%s\n' "${summary[@]}"
[ $fail -eq 0 ] && echo "ผ่านทุกชุด" || echo "มีชุดที่ไม่ผ่าน — ห้าม merge จนกว่าจะแก้"
exit $fail
