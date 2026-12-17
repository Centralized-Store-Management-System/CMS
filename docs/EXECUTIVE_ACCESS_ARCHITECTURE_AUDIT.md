# CMS Executive Access Management — Architecture Audit

**วันที่ตรวจ:** 17 ธันวาคม 2026  
**ขอบเขต:** ตรวจโครงสร้าง CMS, สิทธิ์, routes, backend APIs, database/RLS, approval workflow และจุดเชื่อมต่อที่เกี่ยวข้อง เพื่อส่งมอบก่อนเริ่มพัฒนา  
**สถานะการเปลี่ยนแปลง:** ตรวจแบบอ่านอย่างเดียว ไม่มีการแก้ source code, migration, database หรือ Production; สร้าง feature branch `feature/executive-access-management` จาก GitHub main ล่าสุดเพื่อเตรียมทำงาน

## สรุปสถานะ

| สถานะ | ผลตรวจ |
|---|---|
| **PASS** | ระบบเดิมมี role/permission และ server-side workflow checks ที่ต้องเก็บไว้เป็นชั้น action authorization; Finance API และ Staff Request API มีการตรวจสิทธิ์ฝั่ง server; Production RLS/privilege ที่ตรวจใน `public` และ `finance` ไม่เปิด direct CRUD ให้ `anon`/`authenticated` |
| **FAIL** | ยังไม่พบ Executive Menu Access registry, storage, Owner UI หรือ backend route gate; เมนูซ้อนอยู่หลาย registry; manifest ที่มีอยู่ไม่ตรงกับ source ล่าสุด; direct route ของเว็บ fallback ไปหน้าอื่นแทนการตอบ 403 |
| **PENDING** | ยังไม่มี safeguard ป้องกันการปิดเมนูระหว่างมีงานอนุมัติ; private repo เข้าถึงได้แล้วแต่ PR ต้นฉบับ Controller #6 ยังเปิดและไม่มี Actions run ให้ยืนยัน; `server/gas.enc` บน CMS main ไม่มี commit หลัง 8 ธ.ค. 2569 จึงยังยืนยัน parity กับ source branch ไม่ได้; พบช่องโหว่ `payment-portal` ใน Production ซึ่งยังไม่ได้ deploy fix |

**ข้อสรุปสำหรับ Approval (ลำดับแรก):** ห้ามเปิด enforcement ของ Executive Menu Access จนกว่าจะมีการป้องกันไม่ให้ Owner ปิด route ที่ Controller ต้องใช้จัดการงานซึ่งมอบหมายค้างอยู่ ระบบเดิมกำหนดบางขั้นให้ Controller เป็นผู้ทำเมื่อมีผู้ถือตำแหน่ง และ Owner ใช้แทนไม่ได้ จึงเสี่ยงทำให้คำขอค้างถาวรหากปิดเมนูโดยไม่มีการตรวจรายการค้าง

## A. Current Architecture

### A1. ระบบ permission และเมนู

- เว็บหลังร้านประกอบเมนูจาก `GROUPS`, `NAV_ORDER` และ module registry ที่เพิ่มด้วย `defMod()` หลายไฟล์ ไม่ได้มีทะเบียนเมนูแบบลำดับชั้นจุดเดียว
- `js/core.js` ใช้ `can(...keys)` สำหรับการแสดงสิทธิ์ โดย Owner ผ่านทุก key และหลายเมนูใช้เงื่อนไขแบบ OR (`some`) ระหว่าง permission keys
- `js/app.js` สร้าง route จาก module registry หาก route หลักไม่อยู่ในรายการที่แสดง จะ fallback ไป module แรกที่อนุญาต; หาก submenu ไม่ผ่านก็ fallback ไป submenu แรก จึงไม่ได้ตอบสถานะ 403 อย่างชัดเจน และไม่ใช่ backend authorization
- ระบบพนักงานเดิมเชื่อมตำแหน่ง/Role/กลุ่มระบบ/สิทธิ์ ผ่าน IAM propagation (`private.iam_propagate`, `private.iam_auto_cycle`) และ grants ที่อนุมัติ ระบบใหม่นี้ควรเป็นชั้นจำกัดการเข้าถึงหน้าเท่านั้น ไม่เขียนทับหรือเพิ่ม action permissions
- Finance มีเมนู CMS shell ที่ `js/finance-embed.js` และ route/page registry ของ Finance module ใน `modules/finance/js/fin-core.js` รวมถึง Finance API แยกต่างหาก
- Staff Request มี route ย่อยภายใน module และ approval flows เก็บในฐานข้อมูล; แต่ละคำขอเก็บสายอนุมัติ ณ เวลายื่น
- แอป Owner/IT เป็นอีก shell หนึ่งใน `owner.html` โดยมี route guards ที่หน้าเว็บและ authorization ของ Edge Functions บางส่วน

### A1.1 Backoffice API ที่ตรวจจาก private source

- ตรวจ `CMS-server-src/gas/02_Api.gs` ที่ `main` commit `a660314dd29e3338682b1e33ea3ca10395a7dc2b`; `route_()` เปิด API actions หลายกลุ่ม ได้แก่ auth/setup (`login`, `setupPin`, `logout`, `me`, `bootstrap`), workforce (`clock`, `my`, `myRequest`, `history`, `photo`, `payrollPreview`), sync (`sync`, `delta`, `resume`, `nonce`), IT (`it`, `adminHealth`, `lineStatus`, `lineLinkCode`, `myLine`) และ public/LINE actions (`staff`, `clockWho`, `otp*`, `lineReset*`, `lineLogin`, `liff*`, `ping`, `tick`, `freezeStatus`, `write`)
- `write` เป็น dispatcher กลางที่แยกการทำงานด้วย `op` และ `table`; `bootstrap` รวมข้อมูลจากหลาย module ตาม permission; `delta` ส่งข้อมูลเปลี่ยนแปลงเป็นชุด จึงยังไม่มี route key เฉพาะใน protocol ที่บังคับ nested menu access ได้ตรง ๆ
- `supabase/functions/backoffice/director-guard.ts` ปัจจุบันสกัดกั้นเฉพาะ `action=it`, `op=adminFix` และการลบบางตารางสำหรับ `verifier`; ยังไม่มี executive route authorization สำหรับ read/write หรือการกรองผล `bootstrap`/`delta`
- source repo อ่านได้แล้ว แต่ Production มี `BO_CODE_URL` override ได้; ค่า URL จริงเป็น configuration ฝั่ง server และยังไม่ได้ยืนยัน จึงยังยืนยันไม่ได้ว่า source commit ข้างต้นตรงกับ runtime ที่กำลังให้บริการ

### A2. Controller ที่มีอยู่

- กลุ่มบริหารระบุจากตำแหน่ง `verifier` และ `private.director_of(emp)` แยก `fin` / `hr`; ชื่อบัญชีไม่ใช่ตัวระบุตัวตนถาวร และเชื่อมข้อมูลด้วย `u:<id>`
- Finance API แยกบทบาท Finance: Finance Controller ใช้ `verifier`; HR Controller ใช้ `viewer` ใน Finance
- Finance API มี action permissions แยก `read`, `write`, `approve`, `verify`, `admin`; ตัวอย่างเช่น `approve` และ `admin` ไม่ได้เกิดจากการเปิดเมนู และมี handler ตรวจ scope/บทบาทเพิ่มเติม
- ค่าเริ่มต้น legacy ใน `js/role-verifier.js` ประกอบด้วย `approve_time`, `approve_stock`, `schedule_view`; ค่านี้เป็น source default เท่านั้น ไม่ใช่หลักฐานว่า permission ที่บันทึกจริงใน Production ของทุกบัญชีเป็นเช่นนั้น

### A3. Approval และข้อกำหนดที่ต้องรักษา

- Staff Request ตรวจ actor/step ฝั่ง `staff-request-api`; ขั้น `dir_hr` / `dir_fin` เป็นของ Controller เมื่อมีผู้ถือตำแหน่งที่ใช้งานอยู่ และ Owner ใช้แทนไม่ได้ตามกติกาปัจจุบัน; ถ้าไม่มี holder จึงใช้ Owner fallback ได้
- Flow ถูกคัดลอกไปยังคำขอเมื่อยื่น การเปลี่ยน flow สำหรับคำขอใหม่จึงไม่ควรถูกนำไปตีความว่าเปลี่ยนงานที่ค้างอยู่แล้ว
- Finance clearance: เมื่อมี Finance Controller ผู้ถือบทบาท Owner ใช้แทนขั้นตรวจเคลียร์ไม่ได้ เว้นเงื่อนไข maker/fallback ที่มีอยู่ในโค้ด
- Finance final approval และการปิดงานยังเป็น Owner ตาม flow ที่กำหนด; `document.endorse` ถูกยกเลิกและ API ตอบ 409
- HR flow: HR Controller ตรวจ/ดำเนินการตามขั้น ส่วน Owner อนุมัติตามลำดับเดิม
- การสร้าง Executive Menu Access ต้องไม่เปลี่ยน chain, ผู้มีสิทธิ์ตัดสินใจ, การ fallback, หรือ action permissions เหล่านี้

## B. Complete Menu / Route Inventory

รายการต่อไปนี้รวบรวมจาก source ที่ตรวจ (`js/app.js`, `js/mod-*.js`, runtime injectors, `js/finance-embed.js`, Finance `F.page` registry และ `owner*.js`) ไม่ได้อาศัยชื่อที่เห็นบน Sidebar อย่างเดียว ค่า Permission Key เป็น key ที่พบใน source; `*` คือ UI permission แบบ wildcard/Owner bypass ไม่ใช่ backend grant

### B1. เว็บหลังร้าน

| Main menu / route | Submenu และ nested routes ที่พบ | Permission key ใน source | Backend authorization ที่ยืนยันได้ |
|---|---|---|---|
| Overview — `today` | หน้า Today | `*` | route นี้เป็น frontend registry; GAS source อ่านได้จาก private `CMS-server-src` แล้ว แต่ยังไม่ยืนยันว่า runtime Production ใช้ source revision ใด และยังไม่มี action→route enforcement |
| Overview — `dash` | Dashboard | `dash` | finance P&L endpoints มี `ownerOrCtrl`; legacy dashboard backend ครบถ้วน **PENDING** |
| Overview — `approve` | หน้ารวมอนุมัติ | `approve_time` หรือ `approve_stock` | แต่ละ API/workflow ตรวจ actor/action; ไม่ถือว่าเมนูให้สิทธิ์อนุมัติ |
| People — `hr` | `emp`, `positions`, `app`, `docs` | `hr` (สืบทอดจาก parent) | มี `hr-position-api`, HR forms/docs APIs; ไม่ได้ตรวจทุก handler/ทุก legacy GAS action |
| People — `sched` | `month`, `off`, `pattern`, `backoffice`, `need`, `shifts`, `import`; `off` และ `backoffice` ถูกเพิ่ม runtime | `schedule_view`, `schedule_edit`, `time`; `backoffice` ใช้ `__bosched` และ `canSeeBO()` | `backoffice` เป็น route dynamic; authorization ของ legacy actions ทั้งหมด **PENDING** source GAS |
| People — `time` | `att`, `leave` | `time` หรือ `approve_time` | workflow/action ต้องตรวจ server; legacy endpoint inventory ครบถ้วน **PENDING** |
| People — `req` | `inbox`, `type/<flow_type>`, `new`, `mine`, `flow`, `all` | module ใช้ `*`; หน้าภายในแยกตาม actor/สิทธิ์ โดย `flow`/`all` จำกัดผู้ดูแล | `staff-request-api` ตรวจ session, step, owner/admin และ `canAct()` ฝั่ง server |
| People — `pay` | `run`, `ot`, `otm` (บางส่วนเพิ่ม runtime) | `payroll` | `73_SalaryPrivacy.gs` และ payroll APIs เป็นส่วนสำคัญ; source อ่านได้จาก private repo แต่ต้องเทียบ runtime revision และ mapping ของทุก action ก่อนบังคับ route gate |
| Store — `stock` | `onhand`, `moves`, `count`, `items` | `stock` (สืบทอด) | legacy GAS; ตรวจครบถ้วน **PENDING** |
| Store — `orders` | Order System / ticket ไป Line-Order | `orders` | CMS ออก one-time SSO ticket; Line-Order `assets/sso.js` แลก magic-link token hash กับ Supabase Auth; ต้นฉบับ GAS อ่านได้จาก private repo แต่ `gas.enc` parity และ action→route mapping ของ CMS ยัง **PENDING** |
| Store — `catalog` | Web Admin Portal ผ่าน Line-Order | `catalog` | CMS ใช้ SSO ticket; ตรวจ Line-Order 7 Edge Functions แล้ว; CMS ticket issuer ใน GAS ต้องตรวจ source/runtime parity ก่อนผูก executive route gate |
| Finance — `fin` | `dashboard`, `expflow`, `approvals`; Payments: `payments`, `statement`, `partners`, `vendor-dash`; Tax: `vat`, `wht`, `filings`; Accounting: `journals`, `paydocs`, `assets`, `accounts`, `periods`; Reports: `expcat`, `profit-loss`, `balance-sheet`, `trial-balance`, `ledger`, `aging`, `export`; Settings: `company`, `users`, `audit`, `settings` | shell `__fin`; Finance ภายในมี `read`, `write`, `approve`, `verify`, `admin` และ page/role allowlists | `finance-api` ตรวจ session, `CAN.*`, scope และ handler; `admin` จำกัด Owner; action endpoints ยังต้องใช้ checks เดิม |
| Finance — `fin` (deep routes) | `journal`, `income`, `expense`, `document`, `asset`, `wht50` และ detail routes ที่รับ id/argument | `F.page` registry + Finance API action/scope | ตรวจที่ Finance API ตาม handler; route allowlist ของ UI มีจุดไม่ตรงกันตามหัวข้อ B3 |
| Finance — `acct` | `sales`, `pnlm`, `pnlytd`, `insights` (P&L routes เพิ่ม runtime) | `sales` หรือ `pnl` | P&L อ่านได้โดย `ownerOrCtrl`; endpoint อื่นต้องตรวจตาม API ที่เรียก |
| Finance — `fz` | Data Lock / `freeze` | `pnl` | legacy backend source มีให้อ่านใน private repo; route/action mapping และ parity กับ runtime ยัง **PENDING** |
| System — `users` | บัญชีผู้ใช้ | `users` | `hr-position-api` จำกัดการเปลี่ยนสิทธิ์บางส่วน; legacy endpoints อื่น **PENDING** |
| System — `notify` | `setup`, `guide` | `settings` หรือ `admin` | configuration endpoints และสิทธิ์ทุก operation **PENDING** ตรวจครบ |
| System — `admin` | `tools`, `log`; `health/info` ถูกเอาออกจาก nav; `freeze` ย้ายไป `fz` | `admin` (ตาม module source) | `backoffice/director-guard.ts` กัน verifier จาก `action=it`, `op=adminFix` และ remove บางประเภท; ไม่ได้พิสูจน์ guard ของทุก legacy action |
| System — `set` | `shop`, `rules`, `holidays`, `franchise`, `perms`, `data` | `settings` (สืบทอด) | role/permission write ต้อง Owner ตามข้อกำหนด; endpoint coverage ฝั่ง GAS **PENDING** |
| ซ่อนจาก nav — `design` | Design routes | `*` ใน module definition; ไม่อยู่ final `NAV_ORDER` | การซ่อน nav ไม่ใช่ access control; backend guard **PENDING** |

### B2. แอป Owner / IT

| กลุ่ม / route | Submenu / tabs / direct route | ผู้เข้าถึงและ backend ที่ยืนยันได้ |
|---|---|---|
| Home | Landing มีปุ่ม `จัดการร้าน` และ `ระบบ IT` ตามข้อกำหนด | Owner app shell |
| System Health | `it`, `dash`, `perf`; `ai` ถูกเพิ่มสำหรับ IT Manager | `it-monitor`, AI/ops endpoints ตรวจ Owner หรือ IT ตาม endpoint; ไม่ใช่สิทธิ์ Controller |
| Connections | `people` และ tabs `links`, `network` | Controller ไม่ได้รับสิทธิ์ IT app; การตรวจ endpoint แตกต่างตาม service |
| Setup | `control`, `auth`, `devices` | `OC_OWNER_ONLY` กัน IT Manager ที่ frontend; `it-control-center` backend ตรวจ CMS Owner; source ของ policy ใน JS ระบุว่า draft/not enforced สำหรับ policy บางตัว จึงห้ามนับ UI config ว่าเป็น authorization |
| Hidden direct route | `events` | route ยังถูก handle แม้ไม่อยู่ nav; ต้องรวมในการทดสอบ direct URL/backend gate |

### B3. ความไม่ตรงกันและข้อจำกัดทะเบียน

- `data/mod-manifest.json` เก่ากว่า source: ระบุ `acct` มี `exp`/`pnl` แบบเดิม ขณะที่ source ล่าสุดมี `sales` และเพิ่ม `pnlm`/`pnlytd`/`insights` แบบ dynamic
- `tools/link-check.mjs` ตรวจความต่างระดับ module keys เป็นหลัก ไม่ตรวจ nested route, label, permission key หรือการผูก route กับ API จึงไม่ตรวจพบ drift ข้างต้น
- Finance มี `rolePages` ใน `fin-core.js` และ `canSeePage` ใน `finance-embed.js`; `wht50` ปรากฏใน role allowlist บางกลุ่มของ core แต่ไม่อยู่ใน embed allowlist สำหรับกลุ่มเดียวกัน ยืนยันได้ว่า UI allowlists ไม่สอดคล้องกัน แต่ยังไม่ใช่หลักฐานว่าเกิด data exposure
- เมนู Finance, Staff Request, Owner/IT และ routes ที่เพิ่ม runtime ไม่สามารถสร้าง inventory ครบจาก `GROUPS` หรือ manifest ไฟล์เดียวได้

### B4. External module: Line-Order / Web Admin Portal

| Backend route | หน้าที่ / identity check ที่ตรวจจาก Production และ source | CMS relation / finding |
|---|---|---|
| `create-order` | LIFF origin allowlist + ตรวจ LINE ID token กับ LINE; ใช้ service role ทำงานแทนผู้ซื้อ | รับ `line_liff_apps` → channel/branch ที่ active แล้วเรียก `create_liff_order` |
| `line-login` | LIFF origin allowlist + ตรวจ LINE ID token/audience ก่อนสร้างหรือปรับ customer | ไม่ใช่ CMS session |
| `my-orders` | ตรวจ LINE ID token/channel แล้วเรียก `get_liff_orders` | จำกัดตาม LINE user id ใน RPC |
| `share-customer-location` | ตรวจ origin + LINE ID token/channel แล้วเรียก RPC | บันทึกตำแหน่งของ customer/order ที่ตรวจแล้ว |
| `payment-portal` | `verify_jwt=false` แต่ handler ตรวจ Bearer ผ่าน `auth.getUser()`, staff active, role และสาขา; customer actions ตรวจ LINE ID token | **Production version 24 ไม่ตรงกับ `Line-Order/main`: deployed source ขาด `OWNER_ONLY` guard ที่ repo main เพิ่มสำหรับ `admin-save-settings`, `admin-save-slip-verifier`, `admin-upload-qr`. Deployed `requireAdmin` ยอมรับ role `manager` และไม่ได้ตรวจ Owner ซ้ำในสาม action นี้; จึงมีช่องให้ Manager หรือ CMS role ที่ sync เป็น `manager` (หาก Controller อยู่ใน mapping นั้น) แก้ payment settings/credentials/QR ได้โดยตรง. เป็นช่องโหว่ใน Production ที่ยืนยันจาก deployed source** |
| `line-webhook` | `verify_jwt=false`; ตรวจ LINE signature เมื่อมี secret ตั้งไว้; งานตรวจสลิป/แจ้งเตือนใช้ service role | Production source ต่างจาก repo main บางส่วน; ความต่างที่ตรวจเห็นเป็นข้อความแจ้งเตือน |
| `update-order-status` | `verify_jwt=true`, ตรวจ Bearer ด้วย `auth.getUser()` แล้วเรียก RPC | Production source ตรงกับ `Line-Order/main`; RPC ตรวจ active staff, branch, transition และ history |

Production เปิด Edge Functions 24 รายการรวม CMS และ Line-Order; รายการ Line-Order ด้านบนมี 7 ฟังก์ชัน. มีเพียง `update-order-status` ตั้ง `verify_jwt=true`; ฟังก์ชันที่เหลือปิด gateway JWT แต่มีการตรวจ LINE token, LINE signature หรือ Supabase Bearer ภายใน handler ตามหน้าที่

## C. Permission Impact Analysis

| ส่วน | แนวทาง |
|---|---|
| ระบบพนักงานเดิม, Role, grants, IAM sync | **ใช้ของเดิม**; ไม่เปลี่ยน role policy, กลุ่ม, default permissions, scope หรือ workflow |
| Existing action authorization | **ใช้ของเดิม** เช่น `CAN.write`, `CAN.approve`, `CAN.verify`, `CAN.admin`, `canAct()` และ checks ในแต่ละ API; ต้องผ่านควบคู่กับ executive route access |
| Executive menu registry และ Owner UI | **ต้องพัฒนาใหม่** รองรับ hierarchy จริง, Owner-only editing, NEW/OFF และ audit trail |
| Runtime menu discovery / manifest | **ต้องปรับปรุง** ให้สร้างทะเบียน route/parent/API mapping ที่ตรวจ diff ได้ และตั้งรายการใหม่ OFF โดยอัตโนมัติ |
| Frontend direct routes | **ต้องปรับปรุง** ให้แสดง access denied ชัดเจน; ห้าม fallback ไปหน้าอื่นเป็นการแทนการอนุญาต |
| Backend API routes | **ต้องพัฒนา/ปรับปรุง** เพิ่ม route-access check สำหรับทุก read/action ที่อยู่ใต้หน้าควบคุม โดยยังใช้ action guard เดิมต่อ |
| Protected areas | **ต้องบังคับทาง server**: IT Management, system config, users, role/permission admin, security settings, delete และ Approval Flow เป็น Owner-only ตามกติกา |
| Approval queue safety | **ต้องพัฒนาใหม่ก่อน enforcement**: ปฏิเสธการปิด route ที่มี pending assignment ของ Controller หรือแสดงจำนวนงานค้างและรอให้เสร็จก่อน |
| Backoffice GAS | source `.gs` อ่านได้จาก private `CMS-server-src`; ยังต้องยืนยัน runtime parity และทำ mapping ระหว่าง `action`/`write op + table` กับ nested route ก่อนเพิ่ม backend gate; ห้ามแก้ `server/gas.enc` ด้วยมือ |
| Line-Order | **ตรวจ source และ Production ของ 7 Edge Functions และ RLS/policies แล้ว**; `payment-portal` Production version 24 ขาด Owner-only guard ที่ repo main มี; fix source อยู่ใน `Line-Order/main` แต่ยังไม่ได้ deploy. Effective Controller→Line-Order role pairing ยังไม่ตรวจจาก Production users |

## D. Proposed Architecture

### D1. แยกสองระบบโดยรักษา action policy เดิม

```text
Employee Access Management (เดิม)
ตำแหน่ง → Role/กลุ่ม → permission / scope / grants → IAM propagation

Executive Access Management (ใหม่, เฉพาะ Finance Controller / HR Controller)
CMS session + ตำแหน่ง/ฝ่ายจริง → menu route grant (read/access only)

การเปิดหน้า/API ต้องผ่าน:
  Executive route access (เมื่อเป็น Controller)
  AND existing role/action/scope authorization
```

Menu Access เป็น **deny-only access gate**: ON หมายถึงอนุญาตให้เข้าถึง route ได้เมื่อผ่านสิทธิ์เดิมด้วย; ไม่เพิ่ม create/edit/approve/verify/pay/admin permissions และไม่เปลี่ยนข้อมูลใน Role settings

### D2. Registry แบบลำดับชั้น

ทะเบียนกลางควรมีอย่างน้อย `route_key`, `parent_key`, `level`, `label`, `frontend_route`, `api/action mapping`, `existing_permission_key`, `protected`, `source/module`, `registry_version` สร้าง/ตรวจจาก route declarations รวมถึง Finance, Staff Request, Owner/IT และ routes ที่เพิ่ม runtime

- Controller group คำนวณจาก session และข้อมูลตำแหน่ง/แผนกจริงฝั่ง server (`private.director_of`); ห้ามเชื่อ group ที่ส่งจาก browser
- ทุก route ใหม่ที่ยังไม่อยู่ใน access records = **OFF + NEW** สำหรับทั้ง Finance และ HR Controller จน Owner ตรวจและเปิด
- Parent OFF ทำให้ทุก descendant ถูก deny แม้ child มีค่า ON; เปิด parent ไม่เปิด child ให้อัตโนมัติ
- Protected routes ไม่สามารถเปิดให้ Controller ผ่านหน้าตั้งค่าปกติ และ policy ต้องบังคับฝั่ง server
- Owner เป็นผู้กำหนดและแก้ grants; ทุกการเปลี่ยนบันทึก actor, เวลา, ค่าเดิม/ใหม่ และ registry version
- เสนอวาง UI เป็น section/tab ภายใน Owner-only IT Control Center หรือ Setup เพื่อคงโครงเมนู Owner เดิม แต่ต้องแยก permission data และ endpoint ใหม่จาก Employee Permissions

## E. Database & Security Impact

### E1. สิ่งที่ตรวจใน Production

- Supabase project ที่ตรวจคือ `ytxbnqosenolojifeikf`
- Snapshot ปัจจุบันมี `public` 75 ตาราง (เปิด RLS ทั้ง 75), `finance` 39 ตาราง (เปิด RLS ทั้ง 39), และ `private` 4 ตาราง (ไม่มี RLS แต่ไม่พบ direct table grants ให้ `anon`/`authenticated`). ใน `public` มี 38 policies; `anon` ได้ `SELECT` เฉพาะ 8 ตาราง catalog/branch ที่มีเงื่อนไข active, ส่วน `authenticated` มี direct grants บางตารางแต่ RLS จำกัดตาม role/branch/self. `finance` ไม่มี direct grants ให้ `anon`/`authenticated`; service-role Edge Functions ยังคงเป็น trust boundary สำคัญ
- ไม่พบตารางหรือ route ที่สื่อถึง Executive Menu Access ใน Production และไม่พบ feature ดังกล่าวใน source ที่ตรวจ
- บริการ API หลายตัวใช้ privileged database access; RLS/direct grants จึงไม่ทดแทนการตรวจ session และ authorization ใน API
- Supabase Security Advisor มี warning ที่ `public.update_order_status`; function definition จาก Production กำหนด `SECURITY DEFINER`, `search_path=''`, ตรวจ `auth.uid()` และ `private.is_active_staff()`, จำกัด branch/status transition, บันทึก history และหยุดแชร์ตำแหน่งเมื่อเสร็จ/ยกเลิก; Edge Function `update-order-status` ตรวจ Bearer ด้วย `auth.getUser()` ก่อนเรียก RPC. Warning ยังคงต้องให้ผู้ดูแลประเมิน เพราะ authenticated เรียก SECURITY DEFINER ได้ แม้ guard ที่อ่านพบจำกัดพนักงาน/สาขา
- พบช่องโหว่ Production ใน `payment-portal` version 24: `requireAdmin` อนุญาต `super_admin` และ `manager`; deployed handler ไม่มี `OWNER_ONLY` guard สำหรับ `admin-save-settings`, `admin-save-slip-verifier`, `admin-upload-qr`. `Line-Order/main` มี guard นี้แล้ว แต่ Production source ยังไม่มี จึงเสี่ยงให้ Manager หรือ CMS role ที่ sync เป็น `manager` แก้ payment configuration/credential/QR ได้; mapping จริงของ Controller ไม่ได้ query. ยังไม่ได้ deploy เพราะเป็นการเปลี่ยน external Production
- Production `create-order` version 29 ต่างจาก repo main โดยงดส่งข้อความแจ้งลูกค้าทันทีหลังสั่งซื้อ; ต้องยืนยัน behavior นี้กับเจ้าของ Line-Order ก่อน deploy source ทับ

### E1.1 ตรวจซ้ำแบบอ่านอย่างเดียว (17 ธ.ค. 2569 เวลา 11:39 น. ไทย)

- `public.staff_requests`: 8 รายการอยู่สถานะ `done`; ไม่พบรายการ `pending` และไม่พบขั้น `dir_hr` / `dir_fin` ที่รอ Controller ใน snapshot นี้
- `finance.expense_clearances`: 12 รายการ `verified`, 4 รายการ `rejected`; ไม่พบสถานะ `pending_owner_review` หรือ `owner_approved` ใน snapshot นี้
- `finance.user_roles`: มี role ที่ active เป็น `manager` 1, `owner` 1, `staff` 2 และ `verifier` 1; ไม่พบ `viewer` ที่ active
- Query คืนเฉพาะจำนวนรวม ไม่อ่านชื่อพนักงาน, actor reference, รายละเอียดคำขอ หรือข้อมูลลับ การตรวจนี้ยืนยันเพียงว่าไม่มีรายการค้างในเวลาที่อ่าน **ไม่ได้ทดแทน pending-approval guard** เพราะรายการใหม่อาจเข้าคิวหลังจากนั้น
- ผล role counts เวลา 11:39 น. เป็นข้อมูลเฉพาะ Finance และยังไม่ใช่การจับคู่บัญชีกับตำแหน่ง; ตรวจการจับคู่แบบ aggregate แยกต่างหากตามหัวข้อ E1.2 แล้ว
- Supabase Security Advisor ล่าสุดที่อ่าน: ไม่พบ critical; มี warning ได้แก่ Leaked Password Protection ปิดอยู่, `public.update_order_status` เป็น SECURITY DEFINER ที่ authenticated เรียกได้ และ extension `pg_net` อยู่ใน `public`. Production `payment-portal` guard gap เป็น finding จากการเทียบ deployed source กับ repo ไม่ใช่ Advisor finding

### E1.2 Controller mapping จากข้อมูล Production (17 ธ.ค. 2569 เวลา 12:30 น. ไทย)

- อ่านเฉพาะข้อมูล `backoffice.rows` ของ Users/Employees แล้ว join ด้วย employee reference; ผลลัพธ์แสดงเพียงจำนวนตาม Role/ฝ่าย/สถานะ ไม่อ่านชื่อหรือ username
- พบตำแหน่ง `DIR_FIN` ชื่อ Finance Controller สถานะ `ประจำ` 1 รายการ และบัญชี `verifier` สถานะ `active` ที่ผูกกับพนักงาน Finance Controller 1 บัญชี; ไม่พบตำแหน่ง `DIR_HR`/Controller/Director หรือบัญชี `verifier`/`viewer` ที่ผูกกับตำแหน่ง HR ใน snapshot นี้
- ข้อมูลนี้ยืนยัน mapping ที่เก็บใน Users/Employees ขณะ query เท่านั้น; ไม่ยืนยันว่า `BO_CODE_URL` ชี้ source revision ใด และไม่แทนการตรวจสิทธิ์ราย action

### E2. ข้อเสนอ schema และการบังคับสิทธิ์

- เพิ่มตาราง access grants แยกจาก employee role permissions เช่น `(controller_group, route_key, enabled, registry_version, reviewed_by, reviewed_at, updated_at)` พร้อม unique key และ audit history
- เปิด RLS และไม่ให้ `anon`/`authenticated` เขียนตารางโดยตรง; การแก้ไขผ่าน Owner-only API ที่ตรวจ CMS session, Owner identity และ protected route policy
- Backend ตรวจ route grant สำหรับทุก route ที่เกี่ยวข้อง และตรวจ existing action/scope rules ตามเดิมทุกครั้ง; ป้องกันกรณีเรียก API โดยไม่ผ่านหน้าเว็บ
- ป้องกัน parent/child inconsistency ด้วย server-side recursive resolution ไม่เชื่อค่าคำนวณจาก UI
- ตรวจสถานะ approval ที่ค้างก่อนยอมรับการปิด route; ทำ transaction/locking หรือ guard ที่ป้องกัน race ระหว่างการปิดสิทธิ์กับการมอบหมายงาน
- เพิ่ม reconciliation finding ให้ IT Monitor/Owner เห็น route ใหม่ที่ยัง NEW และ access rows ที่อ้างถึง route ที่ถูกลบ/เปลี่ยน

## F. Risk Assessment — Approval First

| ระดับ | ความเสี่ยง | วิธีป้องกันก่อนเปิดใช้ |
|---|---|---|
| **Critical** | ปิด `req/inbox` หรือ request type ขณะที่มีงาน `dir_hr`/`dir_fin` ค้าง ซึ่ง Owner ใช้แทนไม่ได้เมื่อมี Controller | ก่อนบันทึก OFF ให้ API ตรวจ pending tasks ของ Controller นั้น; ปฏิเสธการปิดพร้อมจำนวนงานค้าง (ไม่เปิดเผยข้อมูลเกินจำเป็น); ทดสอบ owner fallback เมื่อไม่มี holder |
| **Critical** | ปิด Finance `expflow`/clearance route ขณะมีเอกสารรอ Finance Controller ตรวจ | ตรวจ clearance ที่ pending และล็อกการปิดจน Controller ตรวจเสร็จ; ห้ามเปลี่ยน `needClearanceChecker` semantics |
| **High** | UI ซ่อนเมนูแต่ API/direct URL ยังเข้าถึงได้ | ใส่ route gate ใน server endpoints และ direct route resolver; ทดสอบเรียก API โดยตรงด้วย role/session จริง |
| **High** | เปิดเมนูแล้วผู้ใช้ได้ action เกินสิทธิ์เดิม | แยก route access ออกจาก `CAN.*`; ทุก handler ยังคง action/scope guard และ regression tests ต้องยืนยัน ON ไม่ทำให้ approve/write เพิ่ม |
| **High** | route ใหม่หรือ nested route ไม่เข้า registry | build-time reconciliation เทียบ module declarations, Finance pages, request flows และ API routes; ค่าเริ่มต้น OFF/NEW และ CI fail เมื่อ route ไม่มี mapping |
| **High** | สิทธิ์ Owner-only ถูก override ผ่าน setting/API | protected deny list ใน backend และ Owner-only mutation endpoint; ไม่พึ่งการซ่อนปุ่ม |
| **Medium** | manifest/allowlists เก่าหรือไม่ตรงกัน | สร้าง manifest อัตโนมัติจาก source และตรวจ nested route/permission/API mapping; แก้ allowlist drift พร้อม regression test |
| **Medium** | privileged API เข้าถึง DB แม้ RLS ไม่มี policy/grant | API session/action authorization เป็น mandatory boundary; ตรวจทุก edge function ที่ใช้ service role |
| **Pending evidence** | GAS source/runtime parity และ CMS `orderTicket` action→route mapping ยังไม่ยืนยัน; Line-Order Production `payment-portal` ยังขาด guard ที่มีใน repo main | ตรวจ `BO_CODE_URL`, source branch/PR #6, ticket issuer และ deploy `payment-portal` Owner-only fix หลังยืนยัน behavior |

## G. Implementation Plan (Executive Access ยังไม่เริ่มดำเนินการ)

### Phase 0 — ปิดช่องข้อมูลก่อนพัฒนา (Approval first)

1. เทียบ source `.gs` กับ runtime ที่ Production โหลดจริง; private source เข้าถึงได้แล้วแต่ยังไม่ยืนยันว่า `BO_CODE_URL` ใช้ CMS main หรือ override และห้ามแก้ ciphertext โดยไม่มี source parity + key-handling ที่ตรวจสอบได้
2. Line-Order 7 Edge Functions และ live RLS/policies ตรวจแล้ว; แยก deploy Production `payment-portal` guard fix และยืนยัน behavior drift ของ `create-order` ก่อน deploy external module
3. สร้างรายการ approval ที่ค้างและ matrix ของผู้ทำแต่ละขั้น; ยืนยันกรณี Owner fallback และ Controller holder จาก Production โดยอ่านอย่างเดียว
4. บันทึก effective permission settings จริงของ Finance Controller / HR Controller แยกจาก role defaults โดยไม่ดึงข้อมูลลับออกจากระบบ

**ความคืบหน้าล่าสุด:** Line-Order inventory ปิดแล้วจาก source และ Production; payment-portal fix ยังไม่ได้ deploy. ข้อ 3 ตรวจจำนวนคิวจาก Production แบบอ่านอย่างเดียวแล้ว ณ 17 ธ.ค. 2569 เวลา 11:39 น. ไทย (ไม่มีรายการค้างใน snapshot); ข้อ 4 ตรวจได้เฉพาะจำนวน Finance roles แต่ยังจับคู่กับตำแหน่ง CMS ไม่ได้ ข้อ 1 ยังเปิดอยู่: private repo `CMS-server-src` มี PR #6 เพิ่ม `74_ControllerAccess.gs` (branch `feat/controller-prefix-view`, commit `6331942a06c874ededad0a524610d2c95bb5dd34`) แต่ PR ยัง `open`, ไม่มี Actions run ที่ผูกกับ commit และ body ระบุว่าต้อง build/encrypt `gas.enc` โดยเจ้าของ; ประวัติ `server/gas.enc` บน CMS main ล่าสุดคือ commit `8efbb97` วันที่ 8 ธ.ค. 2569. ยังไม่มี storage, Owner UI หรือ enforcement ของ Executive Menu Access ใน source tree ที่ตรวจ

**เครื่องมือใน checkout นี้:** สถานะ runtime toolchain ต้องตรวจซ้ำก่อนรัน regression; ไม่ได้รัน test suite ใน audit นี้

### Phase 1 — Canonical route inventory

1. รวม menu, nested routes, direct URL handlers, Finance `F.page`, Staff Request subroutes, Owner/IT routes และ API actions เป็น registry ที่ตรวจ diff ได้
2. แก้ stale manifest และเพิ่ม CI check ให้ตรวจ route, parent, permission key, API mapping และ protected status
3. ทดสอบกรณี route ใหม่ถูกพบเป็น NEW/OFF ทั้งสองกลุ่ม และ parent OFF ปิด descendants

### Phase 2 — Storage และ Owner administration

1. เพิ่ม migration สำหรับ grants/audit โดยไม่แตะ employee permissions หรือ workflow tables
2. สร้าง Owner-only API และ UI สำหรับ Finance/HR Controller แยกกัน; derive ฝ่ายจาก server data
3. ปฏิเสธ protected routes ใน API เสมอ และเพิ่ม pending-approval guard ก่อนยอมรับการปิดเมนู

### Phase 3 — Frontend + backend enforcement

1. เพิ่ม explicit access-denied handling สำหรับ hash/direct routes
2. ใส่ menu route checks ใน Finance, Staff Request, HR และ endpoints ที่เกี่ยวข้อง; คง action/scope checks เดิมเป็นชั้นที่สอง
3. ตรวจ shared legacy backoffice ตาม source จริงก่อนเพิ่ม guard; ห้ามแก้ unrelated functions/modules
4. เพิ่ม CMS `orders`/`catalog` gate เฉพาะหลังยืนยัน source/runtime parity และตรวจ `orderTicket` action mapping

### Phase 4 — Regression และ rollout

1. เพิ่ม automated tests ใน `tools/run-tests.sh` ตาม `AGENTS.md`; ต้องครอบคลุม approvals pending/assigned, direct API, parent-child, NEW/OFF, Owner-only และ action permissions
2. ทดสอบ role เดิมทุกกลุ่มก่อน/หลัง พร้อมยืนยันไม่มีการเปลี่ยน workflow และไม่มีเมนู/action เพิ่มโดยอ้อม
3. เริ่ม shadow audit และให้ Owner ตรวจ NEW routes; เปิด enforcement หลังไม่มี approval ที่ถูกกักและ regression/link checks ผ่าน
4. deploy migration/API/frontend แบบ staged พร้อม rollback plan และเฝ้าดู error/approval queue

## ขอบเขตที่ยังยืนยันไม่ได้

- Local working tree อยู่บน `feature/executive-access-management`, base `b3ef75d6250cd6a9ce72de8fe23225a412c40c65` (CMS main ที่รวม PR #250); มี local edits ใน `js/owner.js`, `owner.html`, `js/owner-remote.js` ซึ่งเป็นงาน Remote Connection แยกจากงานนี้ จึงต้องไม่รวมเป็น commit ของ Executive Access
- `server/gas.enc` เป็น ciphertext. private repo `CMS-server-src` เข้าถึงได้หลัง reconnect; `main` อยู่ที่ `a660314dd29e3338682b1e33ea3ca10395a7dc2b` และ branch `feat/controller-prefix-view` เพิ่ม `74_ControllerAccess.gs` พร้อม tests ใน PR #6. PR #6 ยังเปิดและไม่มี workflow run; private repo ไม่มี `.github` workflow สำหรับ build. `tools/gas-crypt.mjs` ต้องใช้ `CODE_KEY` จาก secret environment เพื่อเข้ารหัส โดยห้ามพิมพ์หรือคัดลอก key ออก; PR body ระบุว่าผู้ดูแลต้อง build/encrypt `gas.enc`. CMS main ไม่มี commit `server/gas.enc` หลัง 8 ธ.ค. 2569 (`8efbb97`). ยังยืนยัน runtime URL ที่ Production ใช้จริงไม่ได้ จึงห้ามสรุปว่า Controller source ใน branch ตรงกับ runtime
- ตรวจ Line-Order `main` ที่ commit `5b263cbd599c3c7650d1140b03fc3cb749856b48` และ deployed source ของ Production ทั้ง 7 Edge Functions; `assets/sso.js` ใช้ one-time `token_hash`; RLS เปิดทุก `public`/`finance` table และ policy จำกัด catalog, branch, staff และ branch-scoped orders. พบ Production `payment-portal` source drift ที่ขาด Owner-only checks (รายละเอียดหัวข้อ B4/E1); `create-order` มี behavior แจ้งลูกค้าต่างจาก repo main
- GitHub connector ปัจจุบันอ่าน/เขียน private `Centralized-Store-Management-System/CMS-server-src` ได้แล้ว; ก่อน reconnect การเข้าถึงล้มเหลว แต่สถานะนั้นเป็นประวัติ ไม่ใช่สถานะปัจจุบัน. Git CLI ยังไม่มี credential สำหรับ private repo; source ตรวจผ่าน GitHub connector เท่านั้น
- PR #246 (`2bc3ed2a7a96827b346d07d1371dc162a62e414c`) และ PR #247 (`e92bc2ec90d6ed0fe39d06e3fce7a92b57f4a9f2`) มีสถานะ `closed/merged` ใน GitHub; ไม่ต้อง merge ซ้ำ
- GitHub `main` ที่ดึงล่าสุดอยู่ที่ `b3ef75d6250cd6a9ce72de8fe23225a412c40c65` (มี merge PR #250); branch ทำงานสร้างจาก commit นี้ ขณะที่ก่อน fetch `main` ในเครื่องยังอยู่ที่ `ebf071a1d6b24e045d8670b6475cd96a5465174b`
- PR #250 เปลี่ยน expense scope/label, tests และ version manifests; ไม่ได้เปลี่ยน `server/gas.enc`. PR #246, #247, #248, #249 รวมแล้ว; merge commits คือ #246 `2bc3ed2a7a96827b346d07d1371dc162a62e414c`, #247 `e92bc2ec90d6ed0fe39d06e3fce7a92b57f4a9f2`, #248 `773039600bac9ce124f506eaae76c50c2eb86cb7`, #249 `7004b230e11682400c0da99d980baedde911cc23`.
- ตรวจ source parity ของ Edge Functions สำคัญหลายรายการกับ GitHub main แล้ว แต่ไม่ใช่ทุก function ที่ deploy อยู่
- ไม่ได้รัน regression tests และไม่ได้เปลี่ยน Production ใน audit นี้

## Source / evidence map

- CMS shell/menu: `js/core.js`, `js/app.js`, `js/menu-arrange.js`, `js/mod-*.js`, `js/sched-sum.js`, `js/schedule-central.js`, `js/role-groups.js`
- Staff Request / role policy: `js/staff-request.js`, `js/role-verifier.js`, `js/exec-exclude.js`, `supabase/functions/staff-request-api/`
- Finance: `js/finance-embed.js`, `modules/finance/js/fin-core.js`, `supabase/functions/finance-api/`
- Owner/IT: `js/owner.js`, `js/owner-tabs.js`, `js/owner-landing.js`, `js/it-control-center.js`, `supabase/functions/it-*`, `supabase/functions/backoffice/director-guard.ts`
- Inventory/CI: `data/mod-manifest.json`, `tools/mod-manifest.mjs`, `tools/link-check.mjs`, `tools/run-tests.sh`
- Business constraints: repository `AGENTS.md` and owner-provided instructions in the audit request

