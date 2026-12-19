# AGENTS.md — CMS (หลังร้าน Café Amazon: Owner & IT · เว็บหลังร้าน · แอปพนักงาน · LINE)

อ่านไฟล์นี้ก่อนแก้ — ใช้ร่วมกันระหว่าง AI ทุกตัว (ChatGPT/Codex, Claude) และคน
ระบบนี้เป็น **เจ้าของข้อมูลหลัก** (สาขา ผู้ใช้ สิทธิ์ พนักงาน) และซิงก์ไประบบออเดอร์ **Line-Order**
(repo `cafe-order-web-admin-portal/Line-Order`) บน Supabase project เดียวกัน `ytxbnqosenolojifeikf`

## โครงสร้าง
| ส่วน | ไฟล์ | หมายเหตุ |
|---|---|---|
| เว็บหลังร้าน (PC/มือถือ) | `index.html`, `js/app.js`, `js/mod-*.js` | เมนูตามสิทธิ์ (`GROUPS`, `defMod`) |
| แอป Owner & IT | `owner.html`, `js/owner*.js` | ระบบ IT, สาขา (`js/owner-branches.js`), อุปกรณ์, ลบบัญชี |
| แอปพนักงาน / LIFF | `clock.html`, `js/clock*.js`, `js/liff-view.js` | ใน LINE ต้องเบา ไม่โหลดของหนัก |
| หน้าจากการ์ด LINE | `line.html` | Supabase ส่ง HTML ตรงไม่ได้ → หน้านี้ดึง `?__fmt=page` |
| ที่อยู่ API | `js/config.js` → `AMZ_API` = `https://ytxbnqosenolojifeikf.supabase.co/functions/v1/backoffice` | JSONP `?action=…` |
| เซิร์ฟเวอร์ | Edge Function `backoffice` + `server/*.js` | ดูด้านล่าง |

## เซิร์ฟเวอร์ (Supabase)
- โค้ดธุรกิจทั้งหมด (.gs เดิมจาก Apps Script) อยู่ใน `server/gas.enc` (**เข้ารหัส AES-GCM — ห้ามแก้/ลบ/สร้างใหม่ด้วยมือ**)
  ฟังก์ชันโหลดจาก GitHub ทุก 60 วิ (ETag). ต้นฉบับ .gs อยู่นอก repo — ขอไฟล์ล่าสุดจากเจ้าของก่อนแก้ logic ฝั่งเซิร์ฟเวอร์
- `server/runtime.js` (ตัวรันโค้ด GAS), `server/store-pg.js` (ชีต→Postgres schema `backoffice`), `server/order-link.js` (เชื่อม Line-Order)
  ฟังก์ชัน `backoffice` import ไฟล์เหล่านี้ผ่าน jsDelivr **ปักที่ commit SHA** → แก้ไฟล์ใน `server/` แล้วต้อง deploy ฟังก์ชันใหม่ให้ชี้ SHA ใหม่ ไม่งั้นไม่มีผล
- ข้อมูล: schema `backoffice` (books / sheets / rows / kv / files / triggers) — ห้ามแก้แถวตรงๆ ยกเว้นจำเป็น (ต้อง bump `sheets.ver`)
- งานตั้งเวลา: pg_cron `backoffice-tick` ทุกนาที → `?__cron=1`
- คีย์ลับใน `backoffice.kv` (ns `props`): `CODE_KEY`, `CRON_KEY`, `IMPORT_KEY` — ห้ามแสดง/คัดลอกออก

## การเชื่อมกับ Line-Order (ทำงานทุกนาที — ใน `server/order-link.js`)
1. **สาขา** (`สาขา` → `public.branches`): รหัส ชื่อ เปิด/ปิด ที่อยู่ โทร พิกัด · จับคู่ด้วย `branches.cms_code` · สาขาใหม่ = สร้างให้ · ลบใน CMS = ปิด
2. **ผู้ใช้** (`ผู้ใช้ระบบ (Users)` → `public.staff` + Supabase Auth): ใช้ได้เมื่อ active + ตั้ง PIN แล้ว + มีสิทธิ์ `orders`/`catalog`
   Owner/Admin → `super_admin`, Manager/HR → `manager`, Staff → `staff`. `staff.cms_ref` = `owner` | `u:<user id>`
3. **SSO**: เมนู Order System → `orderTicket` (ตั๋ว 90 วิ) → `?__order=` → magic link → Line-Order `assets/sso.js`
4. **ระบบ IT** (แอป Owner): ผลตรวจระบบออเดอร์ใน props `ORDER_IT`, `ORDER_SYNC_LAST`, `ORDER_SSO_LOG`; ปุ่ม "ซิงก์ใหม่" = props `ORDER_SYNC_FORCE`
- สิทธิ์ใหม่ใน CMS: `orders` (Live Orders), `catalog` (Web Admin Portal)
- **ห้ามแก้สาขา/พนักงานในฝั่ง Line-Order โดยตรง** — จะถูกเขียนทับ ให้แก้ใน CMS

## กติกาธุรกิจที่ตั้งไว้ (อย่าเปลี่ยนโดยไม่ถามเจ้าของ)
- **ไม่ขอ OT อัตโนมัติ** จากเวลาลงงาน (ทุกช่องทาง): ออกงานเกินกะ → `otMin=0`, ไม่มี "OT รออนุมัติ" — พนักงานคีย์ "ขอ OT" เอง (ตาราง `otreq`)
  ฝั่งเซิร์ฟเวอร์ `57_NoAutoOT.gs` (ใน gas.enc) + หน้าเว็บ `js/no-auto-ot.js` · เปิดกลับ: ตั้งค่า `autoOT=true`
- หน้า Approvals มีประวัติการอนุมัติรายวัน (`js/approve-history.js`) — ต่อท้าย view ของ `mod-approve.js` อย่าแก้ไฟล์เดิมทับ
- **เมนูในแอป Owner/IT เป็นภาษาอังกฤษ** (เจ้าของร้านกำหนด 8 ธ.ค. 2569) — ห้ามแปลกลับเป็นไทย และ**ห้ามใช้คำเปรียบเปรย** (เลิกใช้ "ใยแมงมุม" แล้ว)
  จัดเป็น 4 กลุ่มใน `js/owner.js` (`nav`, รายการที่ key เป็น `null` = หัวข้อกลุ่ม): Home · System Health · Connections · Setup
  หน้าที่ยุบเป็นแท็บยังเป็น view ของตัวเอง ไม่ได้รวมโค้ด — ดู `js/owner-tabs.js` (`OC_TABS_BAR`, `OC_TABS_PARENT`)
  **ส่วนอื่นของระบบยังเป็นภาษาไทยตามเดิม** กติกานี้ใช้เฉพาะชื่อเมนูในแอป Owner/IT
- **สาขาอยู่ที่ Settings › Branches ที่เดียว** — เอาออกจากแอป Owner แล้ว (`owner-branches.js` ไม่ได้โหลดใน `owner.html`)
  ปุ่ม "เพิ่มสาขา" มีที่เดียวใน `js/mod-settings.js` · อย่าเพิ่มเมนูสาขาในแอป Owner อีกถ้ายังสร้างสาขาที่นั่นไม่ได้
- **ระบบ IT เปิดให้ IT Manager** (Role Manager แผนก IT · `private.it_access`) ตรวจ/ซ่อมได้ · IT Control Center / Sign-in Methods / Devices / ลบบัญชี / อนุมัติที่ต้องให้ Owner = Owner เท่านั้น (เช็กฝั่งเซิร์ฟเวอร์เสมอ ไม่ใช่แค่ซ่อนเมนู)
- **แอป Owner หน้าแรกมีแค่ 2 ปุ่ม: "จัดการร้าน" และ "ระบบ IT"** (`js/owner-landing.js` ตัดปุ่มอื่นทิ้ง) — อย่าเพิ่มปุ่มหน้าแรก
  ระบบออเดอร์เข้าทางเมนู Order System ในจัดการร้าน · สาขาอยู่ที่ Settings › Branches (ไม่ใช่ระบบ IT แล้ว ดูข้อด้านบน)
- **ทางเข้า–ออกของ Owner อยู่ที่ `js/owner-session.js` จุดเดียว** (18 ธ.ค. 2569 · เจ้าของร้าน · แทน owner-home.js / owner-moved.js ที่ลบแล้ว — ห้ามสร้างกลับ · ชุดทดสอบ `tests/web/owner_session_test.py`)
  Owner เข้าที่ลิงก์หลัก → `owner.html#menu` (หน้าแรก 2 ปุ่มของแอป Owner · ใช้ session เดิม) **ทันทีที่เซิร์ฟเวอร์ตอบ login/auth2 ว่าเป็น Owner** (ห่อ `API.call` ชั้นนอกสุด · ปิดจอ `#os-go` · ไม่แสดงหลังร้านก่อน) · ปุ่ม "↔ เมนูหลัก" ในเมนูซ้ายทั้ง 2 ระบบ (สลับโดยไม่ออก) · **Owner ออกจากระบบทางไหน = กลับหน้าเมนู 2 ปุ่ม** + ล้าง `amz.boot` / `amz.fin.access` / ธงทางเข้า / `?from=owner` · Owner ไม่ได้ใช้งาน 30 นาที (เบราว์เซอร์ ไม่ใช่แอปที่ติดตั้ง) เตือน 60 วิ แล้วออกให้ · พนักงาน/Controller ออก = หน้า Sign in เดิม
  **PC: ล็อกด้วยรหัส 6 หลัก** (18 ธ.ค. 2569 · เจ้าของร้าน · ไฟล์เดียวกัน · กุญแจ `amz.owner.pc.v1` แยกจากแอปมือถือ `amz.owner.pwa.v2`): เข้าเต็มขั้นครั้งแรกชวนตั้งรหัส (devReg app=owner · "ไว้ทีหลัง" = เครื่องใช้ร่วม) · ออกจากระบบ (ยังไม่หมดเวลา) → หน้าใส่รหัส → devUnlock → เมนู 2 ปุ่ม · **ไม่ได้ใช้งาน 30 นาที (นับต่อแม้ปิดเบราว์เซอร์ · `amz.owner.pc.last`) หรือออกอัตโนมัติ = `amz.owner.pc.strict` ต้องเข้าเต็มขั้น** · ลืมรหัส/ผิด 10 ครั้ง ลบกุญแจ · มือถือยังใช้ `owner-pwa-lock.js` เดิม (ไฟล์นั้นแค่ส่งออก `pad`/`closePad` ให้ใช้ร่วม)
  ทางเข้า/ออกใหม่ของ Owner เพิ่มที่ไฟล์นี้ + เพิ่มแถวในตารางหัวไฟล์ + ชุดทดสอบ — ห้ามทำในไฟล์อื่น
  **หน้า Sign in ลิงก์หลัก (index.html) ไม่มีปุ่มเฉพาะ Owner** (18 ธ.ค. 2569 · เจ้าของร้าน): ไม่ใส่ปุ่ม "เข้าสู่ระบบ IT" (owner-back.js) และ "ปลดล็อกด้วยรหัส 6 หลัก" (owner-session.js) บนหน้า Sign in · ส่วนอื่นทำงานเหมือนเดิม (ปุ่มเข้าสู่ระบบ IT ในเมนูซ้ายหลังเข้าระบบ · owner.html · หน้าใส่รหัสหลัง Sign out)
- **หน้าเข้าสู่ระบบหลัก + Owner App › Theme › Log in Screen** (18 ธ.ค. 2569 · เจ้าของร้าน): `js/login-hero.js` + `css/login-hero.css` แต่งรอบ `.login-card` เดิม (ห้ามแตะ id / การเข้าระบบ) · 12 แบบ `cup` `forest` `latte` `cart` `pastel` + (19 ธ.ค. 2569) `beans` `matcha` `night` `sunrise` `bakery` `drip` `frappe` (data-lh 31–37 · สีพื้นท้าย login-hero.css) · โหมด แบบเดียว / สุ่ม / วันละแบบ / ตามช่วงเวลา
  ค่าเก็บ **`public.theme_settings` (ตารางกลางของทุก Theme · 1 key = 1 แถว · key `login_screen`)** ผ่าน Edge Function **`theme-api`** เท่านั้น (GET `?key=` สาธารณะเฉพาะ key ที่ public · POST Owner · ตรวจค่าตาม `theme-api/registry.js`) · **เพิ่มแบบใหม่ = แก้ 3 ที่ให้ตรงกัน** (`DESIGNS` ใน login-hero.js · `OLS.designs` ใน owner-login-screen.js · `KEYS` ใน theme-api/login-screen.js) + ภาพ `assets/login/<key>.jpg` · ชุดทดสอบตรวจ
  **Theme ของระบบอื่นภายหลัง** = เพิ่ม key ใน `theme-api/registry.js` + ไฟล์ตรวจค่าของตัวเอง + หน้าในกลุ่ม Theme (ไม่ต้องสร้างตาราง/ฟังก์ชันใหม่) · key ที่มีนโยบายความปลอดภัยห้ามตั้ง public
  กลุ่มเมนู **Theme** ในแอป Owner: หน้าเกี่ยวกับหน้าตาระบบจะย้าย/เพิ่มมาที่กลุ่มนี้ (ยังไม่ย้าย IT Control Center)
- **หน้าตั้ง PIN ครั้งแรก + Owner App › Theme › Set PIN Screen** (19 ธ.ค. 2569 · เจ้าของร้าน · รุ่น 3 "เต็มจอเหมือนหน้า log in"): `js/setup-hero.js` + `css/setup-hero.css` ห่อ `renderSetup`/`doSetup` เดิม (ห้ามแตะ id ช่อง / การตั้ง PIN) · กรอบเต็มจอ + ภาพ 12 แบบ = ของหน้าเข้าสู่ระบบ (`LOGIN_HERO.frame` ใน login-hero.js · หน้าเข้าสู่ระบบไม่แต่งซ้ำเมื่อ `section[data-shr]`) · ขั้นตอน ยืนยันตัวตน → PIN กล่อง 6 ช่อง ×2 + ติ๊กกติกา → พร้อมใช้ · ป้าย "Log in & Password Management" · คำต้อนรับสุ่ม
  ภาพตั้งแยกจากหน้าเข้าสู่ระบบ: theme-api key `setup_screen` (ตรวจค่าด้วย `login-screen.js` ชุดเดียวกัน · 4 โหมด) · หน้าตั้งค่า `js/owner-setup-screen.js` (ใช้ `OLS.designs` · โหลดหลัง owner-login-screen.js) · ดูตัวอย่าง `index.html?shr=<แบบ>` · ชุดทดสอบ `setup_hero_test.py` `owner_setup_screen_test.py` `setup_screen_config_test.mjs`
- **HR ออกรหัสเปิดใช้งานใหม่ เลือกพนักงาน** (19 ธ.ค. 2569 · เจ้าของร้าน): HR › Employees ปุ่ม "ออกรหัสเปิดใช้งาน" (`js/hr-issue-code.js`) → op `hrEmpAccess` + `reissue` · คนตั้ง PIN แล้ว = PIN เดิมใช้ไม่ได้ทันที · เซิร์ฟเวอร์ `GAS_OVERLAY_HR_CODE` ใน `backoffice/gas-overlay.ts`: HR = Staff/Manager ในสาขาที่ดูแล · HR Controller = Staff/Manager/HR ทุกสาขา · ห้าม Owner/Controller/IT/ตัวเอง · ชุดทดสอบ `hr_issue_code_test.py` + `gas_overlay_test.mjs`
- **HR Controller ดูกำไรขาดทุนได้ทุกหน้า** (19 ธ.ค. 2569 · เจ้าของร้าน · อ่านอย่างเดียว): finance-api บทบาท viewer + กลุ่มระบบ verifier อ่าน action ใน `finance-api/pnl-view.ts` เพิ่ม (Monthly/YTD P&L · Cost Insights · ภาพรวม · งบกำไรขาดทุน) · Executive Access ยังปิดได้ · ชุดทดสอบ `tests/finance/hr_ctrl_pnl_test.mjs`
- **เมนูซ้ายแอป Owner ย่อ/ขยายเป็นกลุ่ม** (`js/owner-nav-fold.js` · 18 ธ.ค. 2569): ค่าเริ่มขยายเฉพาะกลุ่มของหน้าที่เปิด · จำในเครื่อง `amz.oc.navfold.v1` · เฉพาะจอกว้าง (มือถือเป็นแถบล่าง) · กลุ่มใหม่ = เพิ่มหัวกลุ่ม (`[null, 'ชื่อ']`) ใน `nav` ของ owner.js ได้เลย
- ระบบ IT ส่วนเติม `58_ITPlus.gs`: อนุมัติค้าง (ซ่อม `apRemind`), ตารางงาน, HR, Supabase (props `SUPA_IT`), อีเมล, Google เดิม (props `LEGACY_LOG`, คำขอที่มี `__via=google`), LINE OA ต่อสาขา
- **เงินเดือนเห็นตามกลุ่มพนักงาน** (เจ้าของกำหนด 10 ธ.ค. 2569) — ตัดสินที่เซิร์ฟเวอร์ `73_SalaryPrivacy.gs` คู่กับ `js/salary-privacy.js` (ห้ามแสดงเงินเดือนในหน้าใหม่โดยไม่ผ่านกติกานี้ · `fmt('XXXX')` แสดง XXXX เอง)
  สาขา (Manager · Staff) = HR ทุกคน + Owner + เจ้าตัว (Manager สาขาไม่เห็นของลูกน้อง) · Back Office (HR · IT · Finance) = **HR Manager + Owner** + เจ้าตัว · คนอื่นเห็น `XXXX`
  HR Manager = Role Manager แผนก HR (`private.hr_mgr`) → `private.salary_viewers_sync()` (pg_cron `salary-bo-viewers` ทุกนาที) เขียน props `SALARY_BO_VIEWERS` ให้เซิร์ฟเวอร์ + ธง `S.me.salaryBO` ให้หน้าเว็บ
  **HR Controller เห็นเงินเดือนทุกคน** (19 ธ.ค. 2569 · เจ้าของร้าน · อ่านอย่างเดียว): props `SALARY_ALL_VIEWERS` (`salary_viewers_sync` · ตำแหน่ง DIR_HR) → โค้ดเสริม `supabase/functions/backoffice/gas-overlay.ts` (ต่อท้ายโค้ดหลักก่อนรัน · ไม่แก้ gas.enc) + ธง `S.me.salaryAll` ให้หน้าเว็บ · ชุดทดสอบ `tests/server/gas_overlay_test.mjs` · Finance Controller ยังตามกติกาเดิม
  **Back Office เงินเดือนตายตัว**: ไม่คิด OT / ทำงานวันหยุด / เบี้ยขยัน / เงินได้อื่น (บังคับ 0) · ยังหักขาดงาน ลาไม่รับค่าจ้าง สาย ประกันสังคม ภาษี (wrap `Calc.payroll` ทั้งสองฝั่ง — ห้ามแก้ `calc.js`)
  ใส่เงินเดือนได้ตอนเพิ่มพนักงานใหม่ · ปรับพนักงานเดิม = Owner หรือ Staff Request › Salary (HR)
  **Payroll ดูอย่างเดียว** (`payroll_view` · 11 ธ.ค. 2569): ได้จาก Access Request ที่ Owner อนุมัติ ไม่เกิน 7 วัน Owner ยกเลิกได้ · อัตราค่าจ้างมาทาง `staff-request-api?action=payroll-view` เท่านั้น (ตรวจทุกครั้ง + บันทึก `salary_grant_views`) · `js/payroll-view.js` · **ห้ามใส่ `payroll_view` ในค่าเริ่มต้นสิทธิ์ของ Role / ตำแหน่ง**
- สิทธิ์เห็นยอดลาคงเหลือ: เฉพาะผู้อนุมัติในเว็บ/แอป ไม่แสดงใน LINE/LIFF
- **กลุ่มพนักงาน (ใครเห็นใคร) ตัดสินที่ `js/role-groups.js` จุดเดียว** (เซิร์ฟเวอร์คู่กัน `70_RoleGroups.gs`) — ห้ามเขียนเงื่อนไข Role/สาขาเองในหน้าใหม่ ใช้ `empGroup(e)` · `empInScope(e)` · `canSeeBO()` · `isExecEmp(e)`
  ผู้บริหารสูงสุด (Owner · Final Verifier) ไม่อยู่ในลงเวลา/ตาราง/เงินเดือน/วันลา · Back Office (HR · Admin) เห็นเฉพาะคนดูกลุ่มผู้บริหาร/Back Office · สาขา (Manager · Staff) เห็นเฉพาะพนักงานสาขาตัวเอง แม้บัญชีเห็นทุกสาขา · Role ใหม่ เพิ่มที่ `ROLE_GROUP`

## Director 2 ฝ่าย (ผู้บริหารสูงสุด · 15 ธ.ค. 2569 · เจ้าของร้านกำหนด)
- ตำแหน่ง **Finance & Accounting Director** (`DIR_FIN` แผนก Finance · แทน Final Verifier เดิม) · **Human Resources Director** (`DIR_HR` แผนก HR) · ระดับ `Executive`
- กลุ่มระบบ = `verifier` (ผู้บริหาร: **ไม่มีกะ ไม่อยู่ในตาราง/ลงเวลา/เงินเดือน** · เห็นทุกสาขา) · ฝ่าย = `private.director_of(emp)` → `fin` | `hr` (ตำแหน่ง verifier + รหัสแผนก FIN% / HR%)
- **ขอบเขต Controller แยกตามฝ่าย** (เจ้าของร้านยืนยัน 16 ธ.ค. 2569): Finance Controller ทำงาน Finance ภายในฝ่ายตนเองตาม `CAN.write/request` ของ `verifier`; HR Controller ทำงาน HR ภายในฝ่ายตนเองตามตำแหน่ง `DIR_HR`. CMS permissions: `DIR_FIN` = `role:verifier`, `payroll`, `orders`, `catalog`; `DIR_HR` = `role:verifier`, `hr`, `payroll`, `approve_time`, `time`, `schedule_view`, `schedule_edit`, `orders`, `catalog` (ระบบออเดอร์ทั้ง 2 เมนู · ระดับ Line-Order = manager `76_ControllerOrders.gs` · เจ้าของร้าน 17 ธ.ค. 2569 · เปิด/ปิดที่ Executive Access) (Payroll เป็น workflow ร่วม HR/Finance ตามรายการด้านล่าง). ทั้งคู่ไม่มีสิทธิ์บัญชี/ระบบ (`users`, `admin`, `settings`), Approval Flow (`reqadmin`), IT หรือการลบ; permissions ของแอป Finance แยกจาก CMS และ migration นี้ไม่แก้แถวนั้น (`20261217015718_controller_department_cms_permissions.sql`).
- Dashboard + P&L ใน Finance ให้ Controller ดูอย่างเดียวตาม `74_ControllerAccess.gs` / `finance-api ownerOrCtrl`; การทำรายการ Finance และ Payroll ให้เป็นไปตาม workflow ของฝ่ายด้านล่าง. การตั้งค่าระบบและ Approval Flow, IT และการลบเป็น Owner เท่านั้น.
- **ชื่อผู้ใช้ Controller: f_ (Finance) · h_ (HR) · fv_ เดิมยังใช้ได้** (`74_ControllerAccess.gs` · หน้าเว็บอ่าน `settings.ctrlPrefix` — เซิร์ฟเวอร์รุ่นเก่า = fv_) · ระบบเชื่อมกันด้วย `u:<id>` ไม่ใช่ชื่อผู้ใช้
  Finance: Finance Director = `verifier` (ตรวจขั้นสุดท้าย/ตรวจเงินเดือน) · HR Director = `viewer` · เงินเดือน Back Office เห็นได้ทั้ง 2 คน (`salary_viewers_sync`) · Staff Request เห็นทุกเรื่อง
- **Executive Access Management** (17 ธ.ค. 2569 · เจ้าของร้าน · ต่อจาก `docs/EXECUTIVE_ACCESS_ARCHITECTURE_AUDIT.md`): สิทธิ์เข้าเมนูของ Finance / HR Controller แยกจากสิทธิ์พนักงาน · **ชั้นที่ 2 แบบตัดออกอย่างเดียว** (ต้องผ่านสิทธิ์เดิม AND เมนูเปิด · ห้ามใช้เพิ่มสิทธิ์)
  ทะเบียนเมนู `tools/exec-menu-registry.mjs` → `data/executive-menu-registry.json` + `exec-access-api/registry.ts` (**เพิ่ม/เปลี่ยนเมนูต้องรันใหม่แล้ว commit** · CI ตรวจ) · เมนูใหม่ = ไม่มีแถว grant = ปิด + NEW · พื้นที่ระบบ (`PROTECTED`) เปิดไม่ได้ · เมนูที่ Controller ใช้ทำขั้นอนุมัติ (`CRITICAL`) ปิดไม่ได้
  ฐานข้อมูล `private.exec_menu_*` + `exec_allowed` (แม่ปิด = ลูกปิด) · Owner UI = Owner App › Setup › Executive Access (`js/owner-exec-access.js` · API `exec-access-api`) · หน้าเว็บ `js/exec-access.js` (ซ่อนเมนู + เปิดตรงด้วย URL ขึ้น "ยังไม่เปิด")
  บังคับฝั่งเซิร์ฟเวอร์: `_shared/exec-gate.ts` ใน finance-api (**action ใหม่ต้องใส่ `finance-api/exec-map.ts`**) · staff-request-api (`execKeys`) · hr-position-api · hr-documents · hr-forms · หลังร้าน `75_ExecAccess.gs` (props `EXEC_ACCESS` จาก `private.exec_access_props_sync` ทุกนาที) · action ที่ไม่ผูกเมนู = Controller ถูกปฏิเสธ (fail-closed)
- **อนุมัติแยกฝ่าย จบที่ Owner**: ขั้น `dir_hr` / `dir_fin` ใน `staff_request_flows` (ลาออก · ย้ายสาขา · Access · เงินเดือน · หนังสือรับรองเงินเดือน = HR Director) · ยังไม่มีคนถือตำแหน่ง = Owner อนุมัติแทน
- **ห้ามลบพนักงาน / สาขา / บัญชีผู้ใช้ และห้ามระบบ IT** — ตรวจที่ Edge Function `backoffice` (`director-guard.ts`) ก่อนเข้าโค้ดหลัก ด้วย Role จาก session จริง (ห้ามเอาออก)
- บทบาท Finance `verifier` อัตโนมัติจาก Role ให้เฉพาะคนที่ไม่มีตำแหน่ง (`iam_propagate`) — ตำแหน่งกำหนดบทบาท Finance เอง
- **ลำดับอนุมัติตามโครงสร้างจริง** (15 ธ.ค. 2569 ค่ำ · ยังไม่มีพนักงาน HR/บัญชี — Director ทำงานเองและอนุมัติ):
  HR (Staff Request ทุกเรื่อง) = ยื่น → **HR Director → Owner** · Finance เบิก–เคลียร์ = ขอเบิก → **Finance Director เห็นชอบ** (`document.endorse`) → **Owner อนุมัติ** → จ่าย+เคลียร์ → **Finance Director ตรวจเคลียร์** → **Owner ปิดงาน** (ลงบัญชี)
  กติกาอยู่ที่ `finance-api/director-flow.ts` จุดเดียว · ไม่มี Finance Director ในระบบ = Owner ทุกขั้น · Owner อนุมัติแทนได้ทุกขั้น · เงินเดือน = HR Director ส่ง → Finance Director ตรวจ → Owner อนุมัติ
  HR Director = งานของ HR (`hrDoer` ใน staff-request-api: ยื่นแทน · คำขอเงินเดือน · หนังสือรับรอง) + นับเป็น `private.hr_mgr` · Finance Director (verifier) อ่าน Finance ได้ทุกหน้า
- **ขั้นของ Controller ที่มีคนถือตำแหน่ง = Controller เท่านั้น** (16 ธ.ค. 2569): Staff Request ขั้น `dir_hr` / `dir_fin` (ตรวจ + ดำเนินการ) Owner กดแทนไม่ได้เมื่อมี Controller ฝ่ายนั้นใช้งานอยู่ (`dirHolders` → `Actor.dirHeld` ใน `canAct`) · ยังว่าง = Owner แทนได้
- **Finance Controller App / HR Controller App** (16 ธ.ค. 2569 · เจ้าของร้าน): `finance-controller.html` / `hr-controller.html` + manifest + ไอคอน `icons/ctrl-*` ของตัวเอง (ติดตั้งแยกได้) → `js/controller-app.js` ส่งไป `index.html?app=fin|hr` = หน้าจอชุดเดียวกับ Owner ใน "จัดการร้าน" (แก้ที่เดียวไปทุกแอป · ไม่มีระบบ IT) · `js/controller-portal.js` เปลี่ยนชื่อบนหน้า Sign in/แท็บ + เข้าได้เฉพาะ verifier / Owner · **ห้ามทำหน้าจอแยกของ Controller** · สิทธิ์จริงตัดสินที่เซิร์ฟเวอร์
  17 ธ.ค. 2569: เปิดจากลิงก์/QR ในเบราว์เซอร์ = หน้าติดตั้ง (ปุ่มติดตั้ง · วิธี iPhone/Android · QR · เปิดบนเว็บ) · เปิดจากไอคอน (standalone / `?src=app`) = เข้าหลังร้านทันที · **ลิงก์ + QR ทุกแอป = `apps.html`** (`js/apps-hub.js` · ลิงก์จาก Owner App › Executive Access) · Controller เข้าทางไหนก็ได้ป้าย **Finance / HR Controller Portal** (ไม่ใช่ Staff Portal) ไม่มีปุ่มระบบ IT · ปุ่มติดตั้งในหลังร้าน = manifest ของ Controller
- **Director ใช้แอปเดียวกับ Owner** (`owner.html`): เข้าระบบแล้วไป "จัดการร้าน" · ระบบ IT ไม่ได้ (`owner-back.js` · `owner.js`)
- **ชื่อตำแหน่ง = Finance Controller · HR Controller** (เจ้าของร้าน 15 ธ.ค. 2569 22:14 · รหัส DIR_FIN / DIR_HR · ในโค้ดยังใช้คำว่า director / `dir_*` / `verifier`) — หน้าจอใช้คำ Controller ทั้งหมด
- **Workflow ที่เจ้าของร้านยืนยัน** (15 ธ.ค. 2569):
  Finance (แก้ 16 ธ.ค. 2569 · ขอเบิกทั่วไป + เดินทาง) = Staff/Store Manager ขอเบิก+เอกสาร → **Owner อนุมัติ** (ไม่ผ่าน Finance Controller · `document.endorse` เลิกใช้ ตอบ 409) → ผู้เบิกจ่าย+หลักฐาน → Finance Controller ตรวจหลักฐาน → Owner ปิดรายการ (ลงบัญชี → P&L)
  **ขั้นตรวจเคลียร์เป็นของ Finance Controller** (16 ธ.ค. 2569): มี Controller ใช้งานอยู่ = Owner กดตรวจ/ส่งกลับ/ไม่อนุมัติแทนไม่ได้ (`needClearanceChecker` · ไม่มี Controller = Owner แทนได้) · Controller เห็นเอกสารทุกสาขา (`scope.ts` verifier = all)
  **เรียกคืน** (16 ธ.ค. 2569): ผู้เบิก/ผู้ส่ง/Manager สาขาเดียวกัน ดึงคำขอ (รอ Owner) หรือเคลียร์ (รอ Finance Controller ตรวจ) กลับเป็นร่างเองได้ — `finance-api/recall.ts` (`document.recall` · `expense-clearance.recall`) · ตรวจผ่าน/อนุมัติแล้วเรียกคืนไม่ได้
  HR = ยื่นคำขอ → HR Controller ตรวจ → Owner อนุมัติ → **HR Controller ดำเนินการ + ตรวจเอกสาร** (ขั้น scope `done`) → เสร็จ
  Payroll = HR Controller จัดทำ+ตรวจ → ส่ง → Finance Controller ตรวจยอด/ภาษี → Owner อนุมัติ (เข้า P&L) → Finance Controller จ่าย + เลขอ้างอิง (`payroll.pay` · Dr 2201 / Cr เงินสด-ธนาคาร) → HR Controller ยืนยัน (`payroll.confirm`) → เสร็จ · `finance.payroll_payments` · `finance-api/payroll-pay.ts` · หน้าจอ `fin-payroll-pay.js` + `js/payroll-pay-hr.js`

## CMS Connect Claude (สวิตช์ + บันทึกงานของ AI · 18 ธ.ค. 2569 · เจ้าของร้าน)
- Owner App › Connections › **CMS Connect Claude** (`js/owner-claude.js` · Edge Function `ai-agent-api` · Owner เท่านั้น) · ตาราง `public.ai_agent_state` / `ai_agent_activity` (ผ่านฟังก์ชันเท่านั้น)
- **เปิด = Claude ทำงานเต็มรูปแบบ · ปิด = พักสิทธิ์ชั่วคราว** — **Claude ต้องรัน `select private.ai_agent_enabled()` ก่อนเริ่มงานและก่อนเขียน/แก้/deploy/merge ทุกครั้ง** · ได้ false = อ่านอย่างเดียว หยุดทุกการเปลี่ยนแปลง แจ้งเจ้าของ
  GitHub Actions `ai-switch` ล้ม PR ที่มีงานของ Claude ขณะปิด · ตัดสิทธิ์ถาวร = ถอดการเชื่อมต่อใน Claude (นอกระบบ)
- **Claude จดงานทุกชิ้นที่สำคัญ**: `select private.ai_log(kind, title, detail, ref, status)` — kind = analyze · fix · feature · test · deploy · migration · data · approval · note · status = done · in_progress · pending_approval · failed · blocked · ref = เลข PR / ชื่อฟังก์ชัน · ภาษาไทยที่เจ้าของอ่านเข้าใจ ไม่มีความลับ/ข้อมูลส่วนตัว
- **อนุมัติ / ไม่อนุมัติ งานของ Claude** (19 ธ.ค. 2569 · เจ้าของร้าน): รายการ `pending_approval` มีปุ่มในหน้า CMS Connect Claude → `ai-agent-api` action `decide` (Owner · ไม่อนุมัติต้องมีเหตุผล · หมายเหตุใช้สั่งรายละเอียด เช่น รหัสบัญชี) → status `approved` / `rejected` + `decision_note` · จดรายการ source `owner` · **Claude ทำเฉพาะงานที่ `approved` แล้ว (อ่าน `decision_note` ก่อน) จากนั้นจดผลเป็นรายการใหม่ · `rejected` = ห้ามทำ**
- **ตัวจดอัตโนมัติ** event trigger `ai_ddl_audit` จดทุกการเปลี่ยนโครงสร้างฐานข้อมูล (public · private · finance · backoffice) ไม่พึ่ง Claude · ขณะปิด = `while_off` + IT Monitor `AI_WHILE_OFF` · ห้ามถอดตัวจดนี้

## INSIGHT-360 (ข่าวประจำวัน · 19 ธ.ค. 2569 · เจ้าของร้าน)
- เมนูหลังร้าน **INSIGHT-360** (Owner เท่านั้น · สิทธิ์ `insight360` ที่ไม่มีใครมี) ต่อจาก Order System · `js/insight-360.js` + `css/insight-360.css` · Edge Function `insight-api` · schema `insight` (ผ่านฟังก์ชันเท่านั้น)
- ดึงข่าว Bing News + Google News (คำค้นใน `insight-api/logic.js` `QUERIES` + `must` กันข่าวไม่ตรงเรื่อง) วันละ 2 รอบ pg_cron `insight-am` / `insight-pm` (06:03 / 18:03) กุญแจ `private.insight_cron` (ห้ามแสดง)
- **ข่าวเดิมไม่ขึ้นซ้ำ**: `url_hash` unique + หัวข่าวคล้าย (`SIMILAR`) + AI `same_as` → ผูก `cluster_of` · ไม่เกิน `PER_SOURCE` ข่าว/สำนัก/รอบ · ส่ง AI (Cloudflare) เฉพาะหัวข่าวสาธารณะ ห้ามส่งข้อมูลร้าน
- **เว็บไซต์ทางการ** (19 ธ.ค. 2569 · เจ้าของร้าน): อ่านทุกแท็บจาก `__NEXT_DATA__` (`OFFICIAL_PAGES`: /news-update · /products · /cafe-at-home · `officialNews/Products/Home` ใน logic.js) → `insight.official` (ext = ชนิด:รหัส · first_seen) · ของที่เจอครั้งแรกหลังรอบแรก = การ์ดข่าวใหม่ · กล่อง "เว็บไซต์ทางการ" คอลัมน์ขวา · เว็บเปลี่ยนโครงสร้าง = จำนวนใน notes.official เป็น 0 (ตรวจที่นี่)
- **สรุปประจำสัปดาห์** (`insight.weekly` · pg_cron `insight-weekly` จันทร์ 06:33 · Owner กดสรุปใหม่ได้ชั่วโมงละครั้ง) · **แจ้งเตือน Owner** เมื่อมีข่าวคาเฟ่ อเมซอนกระทบสูง (`private.cms_notify` · ไม่มีหัวข่าวบนหน้าจอล็อก) · **ปฏิทินโปร 30 วัน** · **เรียนรู้จาก "ไม่เกี่ยว"** (`hidden_by='owner'` → หัวข่าวคล้าย `LEARN_SIMILAR` / สำนักถูกซ่อน ≥ `LEARN_SOURCE` ครั้ง = ซ่อนเอง `hidden_by='learn'`)
- ช่องว่างบนหน้า = ข่าว 7 วันก่อน (ป้าย "ข่าวก่อนหน้า") หรือการ์ดภาพ · **เลิกใช้ Gemini** (แผนฟรีไม่ให้ค้น Google · เอาออกทั้งเมนู/ตารางกุญแจ 19 ธ.ค. 2569)
- รูปปกสุ่มเปลี่ยนรายวัน (`pickHero` · รูปข่าว / ภาพประจำหมวด 8 แบบ — ชื่อต้องตรงกันใน logic.js `ART` กับ insight-360.js) · หมวดบนจอใช้คำ "คาเฟ่ อเมซอน" (กติกาไม่ใช้ชื่อ Café Amazon บนหน้าเว็บ)

## แจ้งเตือนบนหน้าจอล็อก (Web Push · 16 ธ.ค. 2569 · เจ้าของร้าน)
- **ไม่มีปุ่มกระดิ่งลอย** (บังเมนู) — หลังร้าน: My Account › "แจ้งเตือนบนอุปกรณ์นี้" + ตัวเลขที่ปุ่มบัญชี · แอปลงเวลา: ปุ่ม "การแจ้งเตือน" ใต้ Staff Request · แอป Owner (IT) ไม่โหลด (`js/notifications.js`)
- ใครได้อะไร: ผู้บริหาร = คำขอรออนุมัติ (Staff Request · ขอเบิก/เดินทาง → Owner · เคลียร์ → Finance Controller · ตรวจผ่าน → Owner ปิดงาน) · พนักงาน = อนุมัติ/ไม่อนุมัติ/ส่งกลับ/ปิดงาน + **ค่าใช้จ่ายเกินกำหนดเคลียร์** (อนุมัติแล้ว 7 วันยังไม่ส่งเคลียร์ · เตือนวันละครั้ง 09:07 · `cms_notify_settings.clear_overdue_days`)
- ทุกแหล่งเขียน `public.cms_notifications` ผ่าน `private.cms_notify()` (ส่งให้ทุกรหัสของคนเดียวกัน u: / e: / c:) · Finance = trigger `cms_notify_finance` บน `finance.approval_events` (พลาดต้องไม่ทำให้งานบัญชีล้ม) · Push ส่งโดย `staff-request-api?action=push-dispatch` (pg_cron `cms-push-dispatch` เรียกเฉพาะตอนมีของค้าง) · กุญแจ VAPID ระบบสร้างเองเก็บ `private.cms_push_vapid` (หรือ secret `CMS_PUSH_VAPID_*`)
- **ชื่อคนแทนคำว่า Owner** ในขั้นตอนอนุมัติ Finance + Staff Request (`js/owner-name-label.js` · ชื่อจาก "ชื่อที่แสดงใน log" ของบัญชีหลัก ผ่าน `staff-request-api?action=owner-name`) · เปลี่ยนเฉพาะตัวหนังสือบนจอ ไม่แตะเมนู/ชื่อแอป/หน้าตั้งค่าสิทธิ์/Approval Flow · **การ์ด LINE ด้วย** (19 ธ.ค. 2569 · `supabase/functions/backoffice/owner-name-line.ts` ห่อ fetch ของ store แก้ข้อความตอนส่งไป api.line.me · "รอพิจารณาโดย Owner" → ชื่อ · จำชื่อ 60 วิ · ชุดทดสอบ `tests/server/owner_name_line_test.mjs`)
- **หน้าจอล็อกแสดงแค่เลขที่เอกสาร** ห้ามชื่อพนักงาน ยอดเงิน เหตุผล · เหตุการณ์ใหม่ = เพิ่มที่ trigger/ฟังก์ชันฐานข้อมูล ไม่ใช่หน้าเว็บ · iPhone ต้องเพิ่มแอปลงหน้าจอโฮมก่อน

## ซิงก์อัตโนมัติ + ตัวกวาด + ชุดทดสอบ (เจ้าของร้านกำหนด 9 ธ.ค. 2569: แก้ที่เดียวต้องไปถึงทุกที่ ไม่ต้องให้คนไล่ตรวจ)
- **ซิงก์สิทธิ์ทำที่เซิร์ฟเวอร์ทุกนาที** — pg_cron `iam-auto-sync` → `private.iam_auto_cycle()` (migration `supabase/migrations/20261209_iam_auto_propagate.sql`)
  ตำแหน่ง → Role พนักงาน / Role + สิทธิ์เมนู + ขอบเขตทุกสาขาของบัญชี · พนักงาน → บัญชี (Role ถ้าตำแหน่งไม่ตั้ง, สาขาหลัก, ลาออก = ปิดบัญชี) · ตำแหน่ง/Role → สิทธิ์ Finance
  **ความเชื่อมโยงใหม่ต้องเพิ่มที่ `private.iam_propagate` ด้วย** — ห้ามทำเฉพาะในหน้าเว็บ (หน้าเว็บทำงานเฉพาะตอนมีคนเปิด = ต้นเหตุ "แก้แล้วไม่ไปทุกที่")
- **ตัวกวาด** `private.iam_sweep()` เก็บผลใน `public.iam_sync_state.findings` → แสดงใน Owner › IT Monitor (`it-monitor`) · สิ่งที่แก้อัตโนมัติไม่ได้ให้เพิ่มเป็นข้อตรวจที่นี่
- **แก้บั๊กทุกครั้งต้องเพิ่มชุดทดสอบ** แล้วใส่ชื่อใน `tools/run-tests.sh` — GitHub Actions `regression` รันทุก PR ต้องผ่านก่อน merge (คู่กับ `link-check`)

## โครงสร้างองค์กร + สิทธิ์ = Role ของแผนก (เจ้าของร้านกำหนด 9 ธ.ค. 2569)
- **คำจำกัดความ (ห้ามปนกัน):** Role = ระดับในแผนก **Manager · Assistant Manager · Staff** (`hr_positions.level` = Management / Supervisory / Staff) · ชื่อตำแหน่ง = งานที่ทำ (บาริสต้า, Accounting, Programmer …) · กลุ่มระบบ = รหัส staff/manager/hr/admin/verifier เดิม (ใครเห็นใคร) ตั้งตาม Role ของแผนก
- **ทุกแผนกต้องมี Manager และ Staff** (Assistant Manager ไม่บังคับ) · ทุกตำแหน่งต้องมีแผนก + Role (บังคับตอนบันทึก) · ตำแหน่งพิเศษ = กลุ่มระบบ verifier (Final Verifier) ไม่ต้องมี Role
- **ฟอร์มพนักงานเลือกเป็นขั้น: 1 สังกัด (แผนก) → 2 Role → 3 ชื่อตำแหน่ง → 4 สาขา (เฉพาะตำแหน่งประจำสาขา)** · ผู้บริหาร = สังกัด "ผู้บริหาร" ไม่มีตำแหน่ง · พนักงานใหม่เริ่มว่าง
- สายข้อมูลเดียว: แผนก → Role → ตำแหน่ง → พนักงาน (เลือกตำแหน่ง กลุ่มระบบล็อกตาม) → บัญชีผู้ใช้ (ผูกพนักงาน กลุ่มระบบ + สิทธิ์ล็อกตาม) · พนักงานไม่มีคอลัมน์แผนก — แผนกมาจากตำแหน่งเสมอ
- ไฟล์: `js/org-structure.js` (ฟอร์มตำแหน่ง/พนักงาน/ผู้ใช้ + ผังองค์กรใน HR › Positions) · `js/perm-roles.js` (Settings › Permissions แท็บ Role ที่เดียว → ทุกตำแหน่งใน Role นั้นใช้ตาม)
- ฐานข้อมูล: `private.org_findings()` (แผนกขาด Manager/Staff · ตำแหน่งไม่ระบุแผนก/Role) ใน `iam_auto_cycle` → IT Monitor
- เปลี่ยนสิทธิ์คนเดียว = ย้ายตำแหน่ง หรือ Staff Request (สิทธิ์เพิ่มรายคน) — ไม่ตั้งสิทธิ์รายคนถาวร · ระดับไม่ผูกระบบออเดอร์ (เปิดหมวดออเดอร์เมื่อจำเป็น) · หน้าเดิมอยู่ในแท็บ "ตั้งค่าขั้นสูง"

## Staff Request (คำขอของพนักงาน · เจ้าของร้านกำหนด 9 ธ.ค. 2569)
- เมนู **Staff Request** (ชื่อเมนูภาษาอังกฤษ) กลุ่ม People ต่อจาก Time Attendance กดขยายมีเมนูย่อย: Pending My Approval · By Type · New Request · My Requests · Settings (Approval Flow, All Requests)
  ไฟล์ `js/staff-request.js` + `css/staff-request.css` ใช้ทั้งหลังร้าน (index.html) และแอปพนักงาน (clock.html: ปุ่มแยกจากแท็บที่ใช้ทุกวัน)
- **Settings เห็นเฉพาะ Owner · Admin (IT) · ผู้มีสิทธิ์ `reqadmin`** (Staff Request Settings) · ผู้อนุมัติเห็น By Type เฉพาะเรื่องที่ตัวเองอยู่ในลำดับ
- ข้อมูล: `public.staff_requests` / `staff_request_flows` / `iam_user_grants` ผ่าน Edge Function `staff-request-api` เท่านั้น (RLS ไม่มี policy) · ไฟล์แนบ bucket `staff-requests` (private)
- **ลำดับอนุมัติอยู่ในตาราง ห้ามเขียนตายตัว** (แก้ที่ Approval Flow) · Owner อนุมัติแทนได้ทุกขั้น · ขั้นที่ผู้ขอเป็นผู้อนุมัติเองข้ามอัตโนมัติ · เจ้าของเรื่องอนุมัติเรื่องตัวเองไม่ได้
- **ยื่นแทน** (`ON_BEHALF`): Resignation · Branch Transfer · Personal Info Update · Manager = เฉพาะ Staff ในสาขาที่ดูแล · HR/Admin/Owner = ทุกคน · ต้องมีเหตุผล + หมายเหตุ · `requester_ref` = ผู้ยื่นจริง, `emp_id` = เจ้าของเรื่อง
- อนุมัติครบ → `private.sr_apply_due()` ในรอบ `iam-auto-sync` · ย้ายสาขาในวันที่มีผล · **ลาออก = วันถัดจากวันทำงานวันสุดท้าย** → บัญชีปิด + ถอนบทบาท Finance + ถอนสิทธิ์เพิ่มรายคน
- **สิทธิ์เพิ่มรายคน** `iam_user_grants` ถูกรวมใน `iam_propagate` ผ่าน `sr_with_grants` (ห้ามเอาออก ไม่งั้นสิทธิ์ที่อนุมัติหายใน 1 นาที) · หมดอายุ = ถอนเอง
- **Access Request ขอได้เฉพาะหน้าจอที่ Owner/IT เปิดให้** (`staff_request_flows.allow`) · หน้าจอ "เฉพาะ Owner" (permList ช่องที่ 3 = true: Dashboard / P&L / Settings) ขอไม่ได้เลย — เซิร์ฟเวอร์ไม่ให้สิทธิ์นี้กับบัญชีอื่น
- `reqadmin` เซิร์ฟเวอร์ backoffice ยังไม่รู้จัก (บันทึกผ่านหน้าเว็บแล้วถูกตัด) → อยู่ใน `window.LOCAL_PERMS` ให้ `hr-position-perms.js` ไม่เอามาเทียบ · ฐานข้อมูลใส่ให้เอง
- **Salary (HR)** `salary_adjust` / `salary_view` / `salary_export` (10 ธ.ค. 2569): **ยื่นได้เฉพาะ HR** · อนุมัติ `hr_mgr` (Role Manager แผนก HR · `private.hr_mgr`) → Owner · คำขอเห็นเฉพาะผู้ขอ/ผู้อนุมัติ/Owner (IT/reqadmin ไม่เห็น)
  ปรับเงินเดือนมีผลในวันที่กำหนด (`sr_apply_due` + audit `salary.adjust`) · ดู 24 ชม. / export ครั้งเดียว ผ่าน `staff-request-api?action=salary-data` เท่านั้น (audit `salary.view` / `salary.export`)
- ประเภทใหม่: แถวใน `staff_request_flows` + validate ใน `staff-request-api` + ผลใน `sr_apply_due` + ฟอร์มใน `fieldsOf()` + ชุดทดสอบ

## กำไรขาดทุนรายเดือน + รหัสรายจ่ายกลาง (12 ธ.ค. 2569 · เจ้าของร้านกำหนด)
- **รหัสรายจ่าย = บัญชีย่อยในผังบัญชี Finance ชุดเดียวทุกระบบ** · หมวดในงบ = `finance.chart_of_accounts.pnl_group` · เอกสารรายจ่ายต้องมีรหัสทุกบรรทัด (ห้ามเอาการบังคับออก) · **หลังร้านไม่มีหน้าบันทึกรายจ่ายแล้ว** (ถอดแท็บ Accounting › Expenses + P&L เดิม 12 ธ.ค. 2569 — ห้ามเพิ่มกลับ) · บันทึกรายจ่ายที่ Finance (เบิก–เคลียร์ / บิล) เท่านั้น
- หน้า Accounting › Monthly P&L (`js/pnl-month.js`) Owner เท่านั้น (เซิร์ฟเวอร์เช็ก `u.role === "owner"`) · กติกาหัก: **เฉพาะปิดงาน ลงบัญชีแล้ว ทุกเดือน** (เจ้าของร้าน 17 ธ.ค. 2569 · เดิมเดือนนี้นับอนุมัติแล้ว) · อนุมัติแล้วยังไม่ปิดงาน / รออนุมัติ = แสดงแยก ไม่หัก · แก้ย้อนหลัง = กลับรายการ (ยอดออกในสาขา/แผนกเดิม)
- **รายจ่ายทุกบาทมาจาก Finance หลัง Owner อนุมัติ** (12 ธ.ค. 2569 ค่ำ) — ห้ามเพิ่มช่องกรอกตัวเลขเองในหน้ากำไรขาดทุน · เงินเดือน = HR กดส่ง (`payroll.send`) · วัตถุดิบ/ตัดจำหน่าย/ยอดขาย = `month-end.create` · ค่าเช่า = บิลประจำเดือน · ทั้งหมดเป็น "รออนุมัติ" ก่อน
- **เอกสารประกอบเงินเดือน** (12 ธ.ค. 2569): ตอน HR กด `payroll.send` เซิร์ฟเวอร์เก็บสำเนา ลงเวลา · OT · ลา · แก้เวลา + ผู้อนุมัติ ลง `finance.payroll_evidence` (ห้ามมีเงินรายคน / เลขบัตร / บัญชี / รูป / พิกัด) · อ่านผ่าน `finance-api?action=payroll-evidence` (HR · Owner · ฝ่ายบัญชี) · PDF/Excel `js/payroll-evidence.js` (Payroll + Finance › บัญชี › เอกสารประกอบเงินเดือน `fin-pages-paydocs.js`)
- **Back Office = ต้นทุนบริษัท แยกการ์ด แยกแผนก ไม่ปันเข้าสาขา** (14 ธ.ค. 2569) · กำไรบริษัท = กำไรสาขารวม − Back Office · เงินเดือน Back Office ส่ง Finance แยกแผนก (`payroll:<เดือน>:@<แผนก>` · แผนกจากตำแหน่ง `hr_positions.department`) · ค่าใช้จ่าย Back Office ต้องระบุแผนก · ปิดเดือน Back Office = `pnl.close` + `back_office: true` (เก็บ branch_code '')
- **รหัสแผนก** (14 ธ.ค. 2569): `org_departments.dept_no` D01, D02 … ฐานข้อมูลรันให้ ห้ามเปลี่ยน · D00 = ผู้บริหาร · เอกสาร/สมุดรายวัน Finance เก็บ `department_no` (ประทับตอนสร้าง) · งบ/ขอบเขต Back Office อ้างรหัส ไม่ใช่ชื่อ · เปลี่ยนชื่อแผนก = HR › Positions › เปลี่ยนชื่อ (ตำแหน่งเปลี่ยนชื่อตาม) · รายการที่ลงบัญชีแล้ว (ล็อก) ไม่เติมรหัส — `finance-api/dept.ts` เทียบชื่อตอนอ่าน
- **เงินเดือน: HR ส่ง → Finance ตรวจ → Owner อนุมัติ → P&L** (14 ธ.ค. 2569): `payroll.check` (Finance Manager · บัญชี · ผู้ตรวจสุดท้าย — Owner ตรวจแทนไม่ได้ · คนส่งตรวจของตัวเองไม่ได้) ที่ Finance › เอกสารประกอบเงินเดือน · ตีกลับ = สมุดรายวันกลับเป็นร่าง + เหตุผล ให้ HR ส่งใหม่ · `journal.post` เงินเดือนที่ยังไม่ตรวจ = 409
- **รหัสค่าใช้จ่ายใหม่ = Owner กด "＋ รหัสค่าใช้จ่าย" ใน Finance › ผังบัญชี** ระบบรันต่อจากรหัสล่าสุดในหมวด (5605 → 5606) · หมวดใหม่ต่อจากหมวดล่าสุด (5900 → 6000) · ห้ามให้กรอกรหัสเองในทางปกติ
- **ค่าใช้จ่ายมีเมนูเดียว** (14 ธ.ค. 2569): Finance › "ค่าใช้จ่าย (เบิก–เคลียร์ · บิล)" — ปุ่ม "＋ บิลผู้ขาย" + แท็บ "ค้างจ่าย" เฉพาะ Owner/ฝ่ายบัญชี (`F.can('write')`) · ถอดเมนู รายรับ/ลูกหนี้ + รายจ่าย/เจ้าหนี้ แล้ว (หน้า `#income` `#expense` ยังเปิดได้จากปุ่ม/ลิงก์ · Manager/Staff เข้าไม่ได้) — ห้ามเพิ่มเมนูซ้ำกลับ · รายได้อื่น = ปุ่ม "＋ รายได้อื่น" ใน Monthly P&L
- **Accounting › Cost Insights** (`js/cost-insights.js` · Owner): ค่าใช้จ่ายจริง (อนุมัติ/ลงบัญชีแล้ว) เทียบประวัติของบริษัทเอง (ค่ากลาง 6 เดือน · ความแกว่ง MAD · แนวโน้มเส้นตรง) ไม่ใช้เกณฑ์ตายตัว · ผล AI = การ์ด 3 ใบ (ภาพรวม · ค่าใช้จ่าย · รายสาขา) จาก JSON (`parseInsight` · แปลงไม่ได้แสดงข้อความ) · AI = **Cloudflare Workers AI** (เจ้าของเลือก 14 ธ.ค. 2569: ฟรี · ไม่เทรน · ไม่เก็บ) secrets `CF_ACCOUNT_ID` + `CF_AI_TOKEN` (model `CF_AI_MODEL` ค่าเริ่ม `@cf/openai/gpt-oss-120b`) · ไม่ตั้ง = ใช้ OpenAI `OPENAI_API_KEY` · **วิเคราะห์อัตโนมัติ ไม่ต้องกด**: pg_cron `finance-ai-insights` 05:13 ทุกวัน (`private.fin_cron` กุญแจลับ · ห้ามแสดง) + เปิดหน้าแล้วผลเก่ากว่า 1 วันวิเคราะห์ให้เอง · **ส่ง AI เฉพาะยอดรวมตามรหัส/สาขา/แผนก ห้ามส่งชื่อพนักงาน คู่ค้า หรือเงินรายคน** · ผลเก็บ `finance.ai_insights`
- **Cost Insights ส่วนเติม** (`insights-plus.ts` + `js/cost-insights-plus.js` · 14 ธ.ค. 2569): เดือนนี้จะจบที่เท่าไร (ยืนยันแล้ว/รออนุมัติ/บิลประจำ/ประมาณ + ค้างจ่าย) · ต้นทุนต่อแก้ว + จุดคุ้มทุนรายสาขา (ผันแปร = cogs, cogs_extra, franchise, selling · ที่เหลือคงที่ · Back Office ไม่ปันเข้าสาขา แสดงจุดคุ้มทุนทั้งบริษัทแยก) · การ์ด AI ใบที่ 4 ติดตามผลคำแนะนำ (savings ผูก `code` + ยอดฐานตอนบันทึก `stampSavings`) · ความครบของข้อมูล + ลิงก์ไปแก้
- **หัก ณ ที่จ่าย 50 ทวิ ตามหัวข้อ** (14 ธ.ค. 2569 · เจ้าของร้าน): ประเภท → ข้อในแบบ + อัตรา + คำที่ระบุ อยู่ที่ `finance-api/wht-types.ts` จุดเดียว (ขนส่ง/ประกันวินาศภัย/ดอกเบี้ย 1% · โฆษณา 2% · บริการ/จ้างทำของ/วิชาชีพ/นายหน้า/ลิขสิทธิ์/ส่งเสริมการขาย 3% · ค่าเช่า/รางวัล 5% · ปันผล 10%) · นิติบุคคล (เลข 0 นำหน้า) = ภ.ง.ด.53 เสมอ
  ทุกรหัสค่าใช้จ่ายผูกประเภท `chart_of_accounts.wht_type` (ตั้งที่ Finance › ผังบัญชี · รหัสใหม่ตั้งตอนสร้าง · null = ยังไม่ระบุ · none = ไม่หัก) → ใบเบิกเติมอัตรา + ร่าง 50 ทวิ รวมบรรทัดตามประเภท
  **แก้ใบเดิม (เลขที่เดิม)** ต้องมีเหตุผล · เก็บฉบับก่อนหน้าใน `wht_certificates.revisions` · ผู้เบิกแก้ได้ก่อนปิดงาน · Owner/ผู้อนุมัติ/ฝ่ายบัญชีแก้ได้ทุกขั้น · **ยื่น ภ.ง.ด. แล้ว (tax_transactions filed) ห้ามเปลี่ยนยอด/อัตรา/ข้อ/แบบ** → ยกเลิก + ออกใหม่ + ยื่นเพิ่มเติม · แก้ชื่อ/เลขผู้เสียภาษีได้แต่เตือน ป.ป.01
- **ใบกำกับภาษีตอนเคลียร์** (14 ธ.ค. 2569 · เจ้าของร้าน): เอกสารรายจ่ายที่มี VAT ต้องเลือกชนิดใบกำกับตอนส่งเคลียร์ — `finance.documents.tax_invoice_type` full (เต็มรูป + เลขที่ + วันที่) / abbreviated (อย่างย่อ) / none (ไม่มี) · กติกาที่ `finance-api/tax-invoice.ts` จุดเดียว (`parseTaxInvoice` · `claimsInputVat`)
  **ใบกำกับเต็มรูปเท่านั้นที่ขอคืนภาษีซื้อ (1150 + รายงานภาษีซื้อ)** · อย่างย่อ / ไม่มี = VAT รวมเป็นค่าใช้จ่ายเต็มจำนวน · ปิดงานเคลียร์ที่มี VAT แต่ยังไม่ระบุชนิด = 409 · บิลผู้ขายที่ลงบัญชีตรง ยังไม่ระบุ = แบบเดิม (ขอคืน)
  ผู้เบิกกรอกในฟอร์มเคลียร์ · Owner / ผู้อนุมัติ / ฝ่ายบัญชี แก้ได้ระหว่างตรวจ (`expense-clearance.tax-invoice` · audit `set_tax_invoice`) · ปิดงานแล้วล็อก
  **บริษัทจด VAT = ส่วนใบกำกับแสดงทุกคำขอ** (คำขอไม่มี VAT ค่าเริ่ม "ไม่มี") · เต็มรูปต้องกรอก **ผู้ขาย** ชื่อ · เลขผู้เสียภาษี 13 หลัก · สำนักงานใหญ่ 00000 / สาขา 5 หลัก (`parseVendor` → หา/สร้าง `finance.partners` แล้วผูก `documents.partner_id`) · ปิดงานเต็มรูปที่ไม่มีเลขผู้ขาย = 409
  ขอเบิกไม่ได้ติ๊ก VAT แต่ได้ใบเต็มรูป → `ensureVatSplit` แยก VAT ออกจากยอดเดิม (ยอดจ่ายเท่าเดิม · อัตราจาก `company_tax_profiles` ไม่ตั้ง = 7) · มี 50 ทวิ ใช้งานอยู่ต้องยกเลิกก่อน
- **ใบเสร็จหลายใบตอนเคลียร์** (15 ธ.ค. 2569 · เจ้าของร้าน): เอกสารที่**ไม่มีหัก ณ ที่จ่าย** เคลียร์ด้วยตารางใบเสร็จ (`finance.expense_receipts` · `finance-api/receipts.ts` · หน้าจอ `modules/finance/js/fin-receipts.js`) — 1 ใบ = 1 แถว: ชนิด (เต็มรูป/อย่างย่อ/ไม่มี) · ร้าน · ยอดรวมตามใบ · รหัสค่าใช้จ่าย · วันที่ · รูป · เต็มรูป + เลขภาษี 13 หลัก · สาขา · เลขที่
  **ค่าใช้จ่ายจริง = ผลรวมใบเสร็จ** (เซิร์ฟเวอร์ตรวจ) · ปิดงาน `postReceipts` ลงบัญชีตามรหัสของแต่ละใบ (เข้า P&L ตามหมวด) + ภาษีซื้อเฉพาะใบเต็มรูปที่ขอคืนได้ · tax_transactions 1 แถว/เอกสาร · รายงานภาษีซื้อแตกรายใบ (`expandReceipts` ใน tax.ts)
  กันซ้ำ: เลขภาษีผู้ขาย + เลขที่ใบกำกับ ซ้ำกับเอกสารอื่นที่ไม่ยกเลิก = 409 (เตือนตั้งแต่กรอก) · ร้านเดิม `expense-receipt.vendors` · ใบกำกับเกินกำหนดขอคืน (`company_tax_profiles.input_vat_claim_months` ค่าเริ่ม 6 · ให้นักบัญชียืนยัน) = ทั้งใบเป็นค่าใช้จ่าย · Owner/บัญชีแก้ได้ระหว่างตรวจ `expense-clearance.receipts` (ยอดรวมต้องเท่าเดิม) · **ไม่มีเตือนสินทรัพย์** (เจ้าของกรอกเอง)
  **ใบเสร็จอายุเกิน 30 วัน = เตือน ไม่บล็อก** (15 ธ.ค. 2569 · `company_tax_profiles.receipt_max_age_days` ค่าเริ่ม 30 · แยกจากกำหนดขอคืนภาษีซื้อ) — ผู้เคลียร์นับถึงวันนี้ · ผู้ตรวจนับถึงวันส่งเคลียร์ · ทั้งตารางใบเสร็จและใบกำกับใบเดียว (`tiAge`) + ข้อความในฟอร์มขอเบิก
  รหัสค่าใช้จ่ายการเดินทาง: 5901 ค่าขนส่ง/เดินทาง · 5906 ค่าที่พัก · 5907 เบี้ยเลี้ยง (หมวด 5900 · ไม่หัก ณ ที่จ่าย)
  เอกสารที่มีหัก ณ ที่จ่าย = ใบกำกับใบเดียวแบบเดิม (ส่วน "ใบกำกับภาษี")
- **คำขออนุมัติการเดินทาง** (15 ธ.ค. 2569): ปุ่ม "✈ ขออนุมัติเดินทาง" (`#expflow/travel`) ใช้ flow เดียวกับขอเบิก · `documents.expense_kind` = travel + `documents.travel` {destination, start_date, end_date, purpose, travelers} (`finance-api/travel.ts` · `fin-travel.js`) · ไม่สร้างรหัสค่าใช้จ่ายใหม่เอง (Owner เพิ่มรหัส ที่พัก/เบี้ยเลี้ยง ได้ที่ผังบัญชี)
  17 ธ.ค. 2569 (เจ้าของร้าน): **ต้นทาง → ปลายทาง** (`travel.origin` + `origin_province/district` · ฟอร์มใหม่บังคับต้นทาง · ค่าเริ่ม = ต้นทางครั้งก่อนของเครื่อง) ค้นหาอำเภอ/จังหวัด (`modules/finance/data/th-districts.json` · @geothai/core MIT+CC-BY-4.0) + สถานที่ (ไม่บังคับ) · **"เดินทางโดย" (`travel.mode`: plane · car_fuel · car_ev · car_gas · bus · boat) แทนหัวข้อ** — รายการในเอกสารตั้งชื่อให้เอง · ซ่อน จ่ายให้ / ใบกำกับ / หัก ณ ที่จ่าย (ใส่ตอนเคลียร์) · ค่าเริ่มหมวด 5901
  **ผู้เดินทาง** (`travel.traveler_ids` + `travelers`): ค่าเริ่ม = ผู้เบิก · เลือกพนักงานคนอื่นได้เฉพาะ Owner / Finance-HR Controller (`canPickTravelers` · เซิร์ฟเวอร์ตรวจใน `applyTravel` — คนอื่นใส่ได้แค่ตัวเองหรือรายชื่อเดิม) · รายชื่อจาก `finance-api?action=travel.people` (ส่งแค่ ชื่อ ชื่อเล่น ตำแหน่ง สาขา) · ประมาณการ **แยกตามหมวด** `travel.estimate_items` [{code, name, amount, note}] (แถว + ＋ เพิ่มรายการ · 18 ธ.ค. 2569 · เอกสารเดิม `travel.estimate` 3 ช่องยังอ่านได้) รวมเป็นยอดขอเบิก · เป็นข้อมูลประกอบอนุมัติ — ลงบัญชีตามใบเสร็จตอนเคลียร์ · แนบไฟล์ชนิดใหม่ `meeting` (เอกสารประกอบประชุม)
- **Finance › รายงาน › ค่าใช้จ่ายตามหมวด** (`fin-pages-expcat.js` · `finance-api/expense-categories.ts` · Owner/ผู้อนุมัติ/บัญชี): การ์ดสรุปตามหมวด (pnl_group) → รหัส + ยอด · กดรหัส = หน้าต่างรายการ · ตัวกรอง เดือน / สาขา / Back Office / ทั้งหมด-ทั่วไป-เดินทาง + ตารางทริป · **ฐานเดียวกับ P&L** (ปิดงาน ลงบัญชีแล้วเท่านั้น)
- **ไม่อนุมัติ (Reject) ทุกลำดับอนุมัติของ Finance** (14 ธ.ค. 2569 · เจ้าของร้าน): ทุกขั้นมี 3 ทาง **อนุมัติ · ส่งกลับ (แก้แล้วส่งใหม่) · ไม่อนุมัติ (ปิดเรื่องถาวร ต้องมีเหตุผล)** — `finance-api/reject.ts` + `F.reject()` (fin-core) · ปุ่มสีแดง `.ff-rej`
  คำขอเบิก/บิล/เอกสาร `document.reject` → voided + `void_reason` "ไม่อนุมัติ: …" · เคลียร์ (ขั้น Owner / ผู้ตรวจสุดท้าย) `expense-clearance.reject` → เคลียร์ `rejected` + เอกสาร voided + ยกเลิก 50 ทวิ อัตโนมัติ · ไม่ลงบัญชี (ผู้เบิกคืนเงินที่จ่ายไป)
  สมุดรายวัน `journal.reject-final` (เดิม `journal.reject` = ส่งกลับเป็นร่าง) · เงินเดือน `payroll.check` decision `reject` (HR เห็นเหตุผล ส่งชุดใหม่) · แบบภาษี `tax.reject` (จัดทำใหม่งวดเดิมได้) · ตัดจำหน่าย `decision: reject` · รับ/จ่ายเงิน `payment.reject` เดิม (เปลี่ยนป้ายเป็น "ไม่อนุมัติ")
  สถานะ `rejected` ไม่ติดดัชนีกันซ้ำของสมุดรายวัน (`journal_entries_source_key_live`) · ทุกจุดบันทึก approval_events `rejected` + audit `reject` · ขั้นใหม่ที่มีอนุมัติต้องมีครบ 3 ทาง
- **ภาษีขายจากยอดขายหน้าร้าน** (15 ธ.ค. 2569): สมุดรายวันยอดขายสิ้นเดือน (`source_type = sales`) ลงบัญชีแล้ว → trigger `finance.sales_vat_sync` (ทำงานตอน commit) สร้าง `tax_transactions` ภาษีขาย 1 แถว/สมุดรายวัน (`journal_entry_id` · ไม่มีเอกสาร · `document_id` ว่างได้) → รายงานภาษีขาย + ภ.พ.30 · กลับรายการก่อนเข้าแบบ = ลบเอง · migration `20261215_sales_output_vat.sql`
  รายงานภาษีต้อง left join เอกสาร (แถวยอดขายไม่มีเอกสาร) · **Owner ยกเลิกการอนุมัติแบบภาษีที่ยังไม่ได้ยื่นได้** `tax.cancel-approved` (กลับรายการบัญชีปิดภาษี ไม่ลบ · รายการภาษีกลับเป็นรอยื่น · แบบเป็น rejected จัดทำใหม่ได้) · ยื่นแล้วห้าม · หน้าแบบภาษีเตือน `late_count` เมื่อมีรายการภาษีใหม่ที่ยังไม่อยู่ในแบบ
- **ส่งออกรายงานภาษี** (14 ธ.ค. 2569): Finance › ภาษีซื้อ–ภาษีขาย / ภาษีหัก ณ ที่จ่าย มีปุ่ม PDF + Excel (`modules/finance/js/fin-tax-export.js` → `window.ReportExport` · `rep.shop` = ชื่อบริษัท) · ภาษีซื้อเรียงคอลัมน์ตามแบบกรมสรรพากร (วันที่/เลขที่ใบกำกับ · ผู้ขาย · เลขภาษี · สาขา) · ใช้ข้อมูลชุดเดียวกับหน้าจอ
- **ตรวจความถูกต้องทางบัญชีอัตโนมัติ** (14 ธ.ค. 2569): `private.finance_findings()` ใน `iam_auto_cycle` → IT Monitor (คำนวณใหม่ชั่วโมงละครั้ง · อ่านอย่างเดียว) — สมดุล/งบทดลอง/ยอดเอกสาร/สมุดรายวันหาย-ซ้ำ/ยกเลิกแล้วยังลงบัญชี/จ่ายเกิน/ยอดค้างหัวหมวด/50 ทวิ/เงินเดือนไม่ผ่านตรวจ · ข้อตรวจใหม่เพิ่มที่นี่
  **ตัวเลขกำไรขาดทุนทุกหน้าต้องใช้ฐานเดียวกัน**: ค่าใช้จ่าย = สมุดรายวันที่ลงบัญชี (ตามวันที่ลงบัญชี) เท่านั้น (17 ธ.ค. 2569: เลิกนับเอกสารอนุมัติแล้วของเดือนนี้) · ยอดขาย = ก่อน VAT เมื่อจด VAT · ห้ามใช้ `grand_total` (ยอดจ่ายสุทธิ +VAT −หัก ณ ที่จ่าย) เป็นค่าใช้จ่าย · สมุดรายวันห้ามเดบิตหัวข้อหมวด (allow_post=false)
- **Accounting › YTD P&L** (`js/pnl-ytd.js` · Owner · 14 ธ.ค. 2569): สะสม ม.ค.–ปัจจุบัน ตามหมวด/เดือน/สาขา/Back Office · **ไม่มีสูตรของตัวเอง** — ดึง `pnl-month` ทีละเดือนแล้วคำนวณด้วย `window.PNLM` (build · shown) · แก้สูตรกำไรขาดทุนที่ `pnl-month.js` ที่เดียว
- **สินทรัพย์ถาวร (Fixed Asset)** (14 ธ.ค. 2569 · เจ้าของร้าน): Finance › บัญชี › สินทรัพย์ถาวร (`fin-pages-assets.js` · `finance-api/assets.ts` · ตาราง `finance.fixed_assets` / `asset_categories` / `asset_depreciation` / `asset_disposals` / `asset_settings`)
  **เกณฑ์ขึ้นทะเบียน ≥ 3,000 บาท/ชิ้น ก่อน VAT + ใช้งานเกิน 1 ปี** (Owner แก้ได้ที่ ตั้งค่า) · ต่ำกว่า = ค่าใช้จ่าย 5603 · รหัส FA-<หมวด>-0001 รันอัตโนมัติ · ค่าเสื่อมเส้นตรง (เดือนแรกตามวัน) สร้างพร้อม `month-end.create` Dr 5802 / Cr 1590 ต่อสาขา/แผนก · นับสะสมเมื่อลงบัญชีแล้ว
  **ตัดจำหน่าย: ผู้จัดการสาขาแจ้ง → Finance ตรวจ (ห้ามผู้แจ้ง · Owner ตรวจแทนไม่ได้) → Owner อนุมัติ → ลงบัญชีทันที** (Dr 1590 · เงินที่ได้ · ขาดทุน 5803 / กำไร 4101 · Cr 1500) · **ซื้อทดแทน = ขึ้นทะเบียนใบใหม่ผูกใบเดิมสองทาง** (เหตุ · วันที่ · ผู้อนุมัติ แสดงเสมอ)
  **ของเดิมในเงินลงทุนเปิดร้าน** (5801 ตัดจำหน่ายก้อนเดียวต่อสาขาเหมือนเดิม) ขึ้นทะเบียนเป็น `source = legacy` — ไม่คิดค่าเสื่อมซ้ำ ไม่ลงบัญชีตอนตัดจำหน่าย · ซื้อแล้วลงค่าใช้จ่ายไปแล้ว → ขึ้นทะเบียนพร้อมเลือกเอกสารซื้อ ระบบสร้างใบปรับปรุง `fa-cap:` (Dr 1500 / Cr รหัสเดิม) รอ Owner
  ข้อตรวจ `private.asset_findings()` (ต่อใน `finance_findings`): บัญชี 1500 ≠ ทะเบียน · ซื้อ ≥ เกณฑ์แต่ลง 5603 · ค้างตรวจ > 7 วัน · ค้างซื้อทดแทน > 30 วัน
- ยอดขายเข้างบตอนปิดเดือนเท่านั้น (ปิดยอดรายวันสะสมก่อน) · ปิดเดือน = snapshot ล็อก · สมุดรายวันจากระบบใช้ `sys-journal.ts` (`source_key` กันซ้ำ)

## ใบสมัครงานออนไลน์ (10 ธ.ค. 2569)
- หน้าสาธารณะ `apply.html` + `js/apply.js` (เบา ไม่โหลดระบบหลังร้าน) → Edge Function `recruit-api` (`form` / `apply` / `detail`)
- ใบสมัครเต็ม `public.job_applications` (ผ่าน Edge Function เท่านั้น) + สรุป 1 แถวลงชีต "ผู้สมัคร" ด้วย `private.applicant_insert` (ช่องทาง "สมัครออนไลน์") · รูป/เรซูเม่ bucket `job-applications` (private)
- **ไม่ถามเลขบัตรประชาชน / บัญชีธนาคาร / ศาสนา / สุขภาพ ตอนสมัคร** (เก็บเท่าที่จำเป็นตาม PDPA · ถามตอนรับเข้าทำงาน) · อายุต่ำกว่า 15 ปีสมัครไม่ได้ · ต่ำกว่า 18 ปีติดธงให้ HR
- กันสแปม: ช่องดักบอต · เวลากรอก ≥ 8 วิ · 3 ครั้ง/ชม. 6 ครั้ง/วัน ต่อเครือข่าย (เก็บแค่ hash) · ข้อความยินยอม PDPA มีเวอร์ชัน (`CONSENT_VERSION`) — แก้ข้อความ = เปลี่ยนเวอร์ชัน
- ฝั่ง HR `js/recruit-online.js`: ปุ่ม "ลิงก์สมัครงาน" (QR) · "ดูใบสมัครเต็ม" + พิมพ์ · "รับเข้าทำงาน" เติมข้อมูลลงโปรไฟล์ · ตำแหน่งที่รับสมัคร = ตำแหน่งแผนกหน้าร้าน (OPER*) ระดับ Staff / Assistant

## ความปลอดภัย (รอบ 1 · 10 ธ.ค. 2569)
- **CSP ทุกหน้า html** (`<meta http-equiv="Content-Security-Policy">`): สคริปต์โหลดได้เฉพาะเว็บตัวเอง · *.supabase.co · cdnjs · cdn.jsdelivr.net · LINE (line-scdn, liff) · script.google(usercontent) · ห้าม object/embed · base-uri self
  **ใช้ไลบรารีจากโดเมนใหม่ = เพิ่มในทุกหน้า** แล้วรัน `tests/security/csp_test.py` · หน้า html ใหม่ต้องใส่ CSP เดียวกัน
- Edge Function **`backoffice` ซอร์สอยู่ใน repo แล้ว** (`supabase/functions/backoffice/index.ts` + `security.ts`) · deploy = import บรรทัดเดียวจาก jsDelivr ปัก SHA (ดู `data/deploy-state.json`) · `server/*.js` ยังปัก ac379f7
  - LINE webhook ตรวจลายเซ็น `x-line-signature` ด้วย secret `LINE_CHANNEL_SECRETS` (Edge Function secret · คั่น `,` ได้หลาย OA) · ยังไม่ตั้ง = ทำงานเหมือนเดิมแต่ IT Monitor เตือน `SEC_LINE_UNVERIFIED`
  - เข้าระบบผิด → `public.security_login_fails` (เก็บแค่ hash เครือข่าย) · ผิด ≥ 20 ครั้ง / 15 นาที จากเครือข่ายเดียว = บล็อกชั่วคราว (ไม่ผ่านตัวรัน)
- ข้อตรวจ `private.security_findings()` ใน `iam_auto_cycle` → IT Monitor: `SEC_LOGIN_BRUTE` · `SEC_LOGIN_TARGET` · `SEC_PRIV_CHANGE` (เพิ่ม/ลด Admin · Owner · สิทธิ์ users/settings) · `SEC_LINE_FORGED` · `SEC_LINE_UNVERIFIED` · `SEC_TABLE_GRANT` (anon เขียนตารางได้โดยไม่มี policy) · `SEC_APPLY_SPAM` · `SEC_CRON_FAIL` · เก็บ 90 วัน
- ตารางที่ใช้ผ่าน Edge Function เท่านั้น ปิดสิทธิ์ anon/authenticated แล้ว (`iam_*`, `staff_request*`, `staff_position_history`) — ตารางใหม่แบบนี้ให้ revoke ด้วย
- สำรองฐานข้อมูลรายวัน `.github/workflows/db-backup.yml` → เข้ารหัส → Release ใน repo ส่วนตัว (เก็บ 30 วัน) · secrets: `BACKUP_DB_URL` `BACKUP_PASSPHRASE` `BACKUP_REPO` `BACKUP_TOKEN`

## เอกสารรับเข้าทำงาน (10 ธ.ค. 2569 · พิมพ์ → เซ็นบนกระดาษ → สแกนแนบกลับ)
- `js/onboard-docs.js` (wrap `openEmp`) แผงในโปรไฟล์พนักงาน เฉพาะ Owner / สิทธิ์ HR: **ใบสมัครงานฉบับลงนาม · สัญญาจ้างงาน · ข้อบังคับเกี่ยวกับการทำงาน + ใบรับทราบ** — ปุ่มพิมพ์ (A4 หน้าต่างใหม่) + "แนบฉบับเซ็นแล้ว" (เก็บผ่าน `hr-documents` · ระบุชนิดจากชื่อเอกสาร `ใบสมัครงาน (ลงนาม)` / `สัญญาจ้าง (ลงนาม)` / `รับทราบข้อบังคับ (ลงนาม) ฉบับที่ N` — ห้ามเปลี่ยนคำขึ้นต้น)
- ข้อมูลนายจ้างบนเอกสาร + ข้อบังคับ = Edge Function `hr-forms` → `public.hr_form_settings` / `hr_form_history` (ผ่านฟังก์ชันเท่านั้น) · อ่าน Owner/HR · แก้ Owner / HR Manager (`private.hr_mgr`) · **บันทึกข้อบังคับ = ฉบับใหม่ พนักงานต้องเซ็นรับทราบใหม่** (แผงขึ้น "เซ็นฉบับเก่า")
- สัญญา: ค่าจ้างผ่านกติกาเงินเดือน — ผู้พิมพ์ที่เห็น `XXXX` ได้ช่องว่างให้เขียนมือ · ทดลองงานไม่เกิน 119 วัน · ไม่ใช้ชื่อ Café Amazon บนเอกสาร (ใช้ชื่อนายจ้างที่ตั้ง หรือเว้นว่าง)
- ข้อความร่างข้อบังคับ/สัญญาร่างโดย AI ตามมาตรา 108 — ควรให้ผู้รู้กฎหมายแรงงานตรวจก่อนใช้จริง

## กติกาการแก้
- **สถานะล่าสุด / งานค้าง: `HANDOFF.md`** — อ่านต่อจากไฟล์นี้ และอัปเดตเมื่อส่งงาน
- **ไม่ใช้ชื่อ Café Amazon บนหน้าเว็บ** (15 ธ.ค. 2569 · เจ้าของร้าน): ชื่อระบบ = **Store Operations & Workforce** (`core.js` shopName ค่าเริ่ม) · ชื่อแท็บ/ป้ายแยก **Owner Portal · Administrator for Owner** (Owner) กับ **Staff Portal** (คนอื่น · แอปลงเวลา) — `js/portal-title.js` (wrap `renderNav`) · ชุดทดสอบ `tests/web/portal_title_test.py` สแกนคำนี้ทุกไฟล์ (คอมเมนต์ไม่นับ)
- ข้อความ UI ใหม่ห้ามอ้าง Google Sheet / Apps Script (ระบบอยู่ Supabase แล้ว) · ค่าเริ่มต้นสิทธิ์ต้องตรงกันทั้ง `js/mod-settings.js` และเซิร์ฟเวอร์
- **ตัวหนังสือชุดเดียวทุกหน้าจอ** (19 ธ.ค. 2569 · เจ้าของร้าน): `js/font-standard.js` (โหลดท้าย `<head>` ทุกหน้า html) บังคับ Anuphan (เนื้อหา) / Prompt (หัวข้อ) · แปลงตัวหนังสือที่เขียนตายตัวใน CSS/inline เป็น `var(--font)` / `var(--display)` · ค่าตัวหนังสือใน Design/Theme ไม่เปลี่ยนตัวหนังสืออีก · เปลี่ยนชุดตัวหนังสือ = แก้ `S` ในไฟล์นี้ + `assets/cms-font.js` ของระบบออเดอร์ · หน้า html ใหม่ต้องโหลดไฟล์นี้ (ชุดทดสอบ `tests/web/font_standard_test.py`)
- **ปุ่มติดตั้งแอปเป็นไอคอน ไม่มีตัวหนังสือ** (19 ธ.ค. 2569): หน้าเข้าสู่ระบบ/ตั้ง PIN = ไอคอนมุมขวาบน (`login-hero.js` `installBtn`) · หน้าอื่น = แคปซูลไอคอนแอป `js/pwa-icon.js` (โหลดต่อจาก pwa.js) · ห้ามกลับไปเป็นปุ่ม "📲 ติดตั้ง…"
- **Theme / CSS หน้าตา แยกตาม Scope ผ่าน IT Control Center** (`js/app-scope.js` + ตาราง `it_control_settings`): ห้ามใส่ `<link>` Theme ตรงในหน้า html / ห้ามแก้ CSS ที่ใช้ร่วม (`app.css`, `theme-b.css`) เพื่อเปลี่ยนหน้าตาเฉพาะระบบเดียว — ทำ Theme ใหม่เป็นไฟล์ของตัวเอง แล้วเพิ่มใน `THEMES` และให้ Owner เปิดใช้เฉพาะ Scope ที่ต้องการ
- ดึงโค้ดล่าสุดก่อน (`git pull --rebase`) — มีหลาย AI ทำงานใน repo เดียวกัน
- **ฟีเจอร์ใหม่ = ไฟล์ใหม่** แก้ไฟล์เดิมให้น้อยที่สุด (ต่อยอดด้วยการ wrap ฟังก์ชันเดิม) · ส่งเฉพาะไฟล์ที่เปลี่ยนจริง
- แยก PC / มือถือ / เว็บ / แอป / LINE ไม่ให้กระทบกัน · ใน LINE/LIFF ห้ามโหลดรูปหรือของหนักโดยไม่จำเป็น
- เปลี่ยนไฟล์ js แล้วเพิ่มเลข `?v=` ในหน้า html ที่โหลดไฟล์นั้น
- ข้อความ UI / คอมเมนต์ ภาษาไทย · ไม่เปิดเผยอีเมล/ข้อมูลส่วนตัวผู้ใช้ในโค้ดหรือ log
