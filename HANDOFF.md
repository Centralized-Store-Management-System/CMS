# HANDOFF — สถานะล่าสุด (สำหรับ AI ตัวถัดไป: ChatGPT/Codex, Claude)

## รอบประจำวัน 2 ม.ค. 2570 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · #336 ยังรออนุมัติ (ยังไม่ merge · ห้าม merge ก่อน deploy it-monitor)
- **migration #330 ยังไม่ได้ apply (วันที่ 9)** — ฟังก์ชันจริงยังมีเงื่อนไข 270 วิ · `iam_cycle_log` 24 ชม. = 293 รอบช้า (เฉลี่ย 2.4 วิ) · 288 รอบนาทีหาร 5 · จด blocked ref `330`
- **งานใหม่ `feat/it-fix-links`**: `js/it-fix-links.js` (โหลดต่อจาก it-ai.js ใน owner.html) ห่อ `ocAiBackgroundHtml` → ข้อค้นพบใน Background IT Monitor ที่รหัสอยู่ในตาราง `FIX` มีปุ่ม "ไปหน้าที่ต้องแก้ ›" (`index.html?from=owner#…`) · รหัสอื่น/ไม่มีรหัสที่รู้จัก = หน้าเดิมทุกตัวอักษร · ชุดทดสอบ `tests/web/it_fix_links_test.py` ตรวจว่าปลายทางมีจริง + รหัสมีในข้อตรวจฐานข้อมูล
  ข้อตรวจใหม่ที่มีหน้าแก้ชัดเจน → เพิ่มใน `FIX` · หน้า System Map (`it-network.js`) ยังไม่มีปุ่ม
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) เท่านั้น · advisors เหมือนเดิม · CI main ผ่าน · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): apply #330 · อนุมัติ/deploy #336 · secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 1 ม.ค. 2570 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง
- **migration #330 ยังไม่ได้ apply (วันที่ 8)** — ฟังก์ชันจริงยังมีเงื่อนไข 270 วิ · ไม่ได้ลองซ้ำ · จด blocked ref `330` แล้ว · `iam_cycle_log` 24 ชม. = 291 รอบช้า (เฉลี่ย 2.3 วิ) · 288 รอบนาทีหาร 5
- **PR #336 `feat/it-monitor-order-quiet` (ยังไม่ merge · pending_approval ref `336`)**: it-monitor ข้อตรวจ `ORDER_QUIET` (info · สาขา is_active ที่เคยมีออเดอร์แต่ไม่มี ≥ 3 วัน · `it-monitor/order-quiet.ts`) + metrics `quietBranches` / `daysSinceLastOrder` + คำค้นหลักอ่าน `cron.job_run_details` ครั้งเดียว (46 → 23 ms) · ชุดทดสอบ `tests/server/it_monitor_order_quiet_test.mjs`
  **ถ้าอนุมัติ: deploy `it-monitor` ปักที่ commit ล่าสุดของ PR → แก้ `data/deploy-state.json` มือ (sha256 ของ index.ts · version 13 · pinned_sha) → CI → merge** · ห้าม merge ก่อน deploy (fn-drift) · ORDER_QUIET จะเป็น incident ระดับ info ใน it-ops-orchestrator (ไม่มี SAFE_ACTIONS → ไม่เสนองาน)
- **ขึ้นปีใหม่ CI ล้ม 2 ชุด** (ข้อมูลตัวอย่างผูกกับเดือน ธ.ค. 2569 · อิงเดือนปัจจุบันของเบราว์เซอร์): `tests/hr/ot_report_test.py` (19/22 · วันที่ 3 ต้องเป็นพฤหัสบดี) · `tests/finance/pnl_ytd_test.py` (โหลดเดือน 2027-01 แทนทั้งปี 2569) → ตรึงนาฬิกาเบราว์เซอร์ `c.clock.set_fixed_time('2026-12-20T05:00:00Z')` · ในเครื่อง 22/22 + 16/16
  ชุดทดสอบใหม่ที่ข้อมูลตัวอย่างอิงเดือน/ปีปัจจุบัน ให้ตรึงนาฬิกาแบบนี้เสมอ · รัน ot_report ในเครื่องต้องตั้ง `EXCELJS_LOCAL` (cdnjs ถูกกัน)
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) เท่านั้น · CI main ผ่าน · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): apply #330 · deploy #336 · secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 31 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **migration #330 ยังไม่ได้ apply (วันที่ 7)** — ฟังก์ชันจริงยังมีเงื่อนไข 270 วิ · ไม่ได้ลองซ้ำ · จด blocked ref `330` แล้ว (กล่อง "รอคุณอยู่หน้าจอ")
  `iam_cycle_log` 24 ชม. = 289 รอบช้า (เฉลี่ย 2.5 วิ · ช้าสุด 15.4 วิ ครั้งเดียว) · 288 รอบอยู่นาทีหาร 5 ลงตัว = ต้นเหตุเดิม
- `cron.job_run_details` ~84,000 แถว (23 MB) เก็บย้อนหลังแค่ ~8 วันอยู่แล้ว (เก่าสุด 23 ธ.ค.) — ไม่ต้องตั้งงานลบเพิ่ม
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×46 (ping) เท่านั้น · CI main ผ่าน · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): apply #330 · secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 30 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **migration #330 ยังไม่ได้ apply (วันที่ 6)** — ฟังก์ชันจริงยังเป็นรุ่นเดิม · ไม่ได้ลองซ้ำ (ตามหมายเหตุ 29 ธ.ค.) · findings ยังมี `IAM_CYCLE_SLOW`
- **PR #334 `feat/claude-blocked-card`**: `js/owner-claude-blocked.js` ห่อ `claPage()` ชั้นนอกสุด (ต่อจาก owner-claude-group.js) → กล่อง "รอคุณอยู่หน้าจอ" = งานของ Claude สถานะ blocked ในวันที่เปิดดู ที่ยังไม่มีรายการ done ของ ref เดียวกันตามมา + ข้อความให้คัดลอก ("ขึ้นระบบงาน <ref> — …") · ชุดทดสอบ `tests/web/claude_blocked_test.py`
  **รอบถัดไปที่ยังติด #330 ให้จด blocked ref `330` ทุกวันต่อ** (กล่องอ่านเฉพาะรายการของวันที่เปิด · ไม่ได้แก้เซิร์ฟเวอร์ ai-agent-api)
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×48 (ping) เท่านั้น · CI main ผ่าน · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): apply #330 · secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 29 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **migration `20261227_iam_findings_offset.sql` (#330) ยังไม่ได้ apply (วันที่ 5)** — ตรวจแล้วฟังก์ชันจริงยังเป็นรุ่นเดิม (md5 `6408e18f…` · ข้อตรวจ 8 ตัวตรงกับไฟล์) · `apply_migration` ถามยืนยันแล้วหมดเวลาอีก · ห้ามเลี่ยงด้วย `execute_sql`
  `iam_cycle_log` 24 ชม. = 293 รอบช้า (เฉลี่ย 2.4 วิ) · 288 รอบอยู่นาทีหาร 5 ลงตัว · **รอบอัตโนมัติไม่ต้องลองซ้ำอีก** — ต้องให้เจ้าของอยู่หน้าจอ (สั่ง "ขึ้นระบบงาน 330" แล้วกดยืนยัน)
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) + staff-request-api 401 ×2 + backoffice `?__warm=1` 500 ×1 (15:31 UTC · ครั้งเดียว) · CI main ผ่าน · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): apply #330 · secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 28 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **migration `20261227_iam_findings_offset.sql` (#330) ยังไม่ได้ apply (วันที่ 4)** — ตรวจแล้วฟังก์ชันจริงยังเป็นรุ่นเดิม (เงื่อนไข 270 วิ · ข้อตรวจ 8 ตัว) · `apply_migration` ถามยืนยันแล้วหมดเวลาอีก · ห้ามเลี่ยงด้วย `execute_sql`
  `iam_cycle_log` 24 ชม. = 288 รอบช้า (เฉลี่ย 2.6 วิ) · 287 รอบอยู่นาทีหาร 5 ลงตัว — ยืนยันต้นเหตุเดิม · ต้องให้เจ้าของอยู่ตอนรันรอบ หรือ apply เองที่หน้า SQL ของ Supabase
- **PR `test/mascot-random-fixed`**: `tests/web/login_mascot_test.py` ข้อ "สุ่มทุกครั้ง" กำหนด `Math.random` เอง (0.01 / 0.99) แทนเปิด 8 ครั้งหวังได้ครบ (ล้มแบบสุ่ม ~1% · หมายเหตุ 26 ธ.ค.) · รันในเครื่อง 3 รอบ ผ่าน 33/33 ทุกรอบ
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×48 (ping) + 4xx อื่นอย่างละ 1 · advisors เหมือนเดิม · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 27 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **พบต้นเหตุ `IAM_CYCLE_SLOW`**: `iam_cycle_log` 24 ชม. = 288 รอบช้า (~3.2 วิ) **ทุกรอบอยู่นาทีหาร 5 ลงตัว** = ชนกับ pg_cron `it-monitor-every-5-minutes` + `it-ops-orchestrator-every-5-minutes` (`*/5`) · เงื่อนไขเดิม 270 วิ ทำให้ข้อตรวจไปตกนาทีหาร 5 ทุกครั้ง
- **PR #330 `perf/findings-offset-minute`**: migration `20261227_iam_findings_offset.sql` ข้อตรวจไปนาทีที่ 2, 7, 12 … (+ กันพลาด 9 นาที · ข้อมูลเปลี่ยน = ทันที) · **รวม `parts` ของ 20261225 ไว้แล้ว — apply ไฟล์นี้ไฟล์เดียวพอ** · ชุดทดสอบ `tests/iam/findings_offset_test.mjs`
  **ยังไม่ได้ apply (วันที่ 3)** — `apply_migration` ถามยืนยันผู้ใช้แล้วหมดเวลา · ต้องทำในรอบที่มีคนอยู่ · หลัง apply ดู `iam_cycle_log` ว่ารอบช้าหายไหม (ถ้ายังช้าที่นาที 2/7 = ต้นเหตุอื่น ดู `parts`)
- คำค้นของ it-monitor (`pg_database_size … outbox_errors`) เฉลี่ย 1.37 วิ: อ่าน `cron.job_run_details` (~84,000 แถว ไม่มีดัชนี jobid) ทั้งตาราง 3 ครั้ง → ควรรวมเป็นครั้งเดียว (ต้อง deploy it-monitor)
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) เท่านั้น · db-backup ยังล้ม (ไม่มี secrets) · advisors เหมือนเดิม
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 26 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **migration `20261225_iam_findings_parts.sql` (#326) ยังไม่ได้ apply (วันที่ 2)** — `apply_migration` ถามยืนยันผู้ใช้แล้วหมดเวลาอีก · ห้ามเลี่ยงด้วย `execute_sql` · ต้องทำในรอบที่มีคนอยู่ (แจ้งเจ้าของแล้ว) · ระบบจริงยังไม่มีคอลัมน์ `iam_cycle_log.parts`
  รอบซิงก์สิทธิ์ยังช้า ~3 วิ ทุก 5 นาที (12 ครั้ง/ชม.) · IT Monitor ขึ้น `IAM_CYCLE_SLOW`
- **PR #328 (merged `33d6807`)**: เอา `__pycache__/*.pyc` 2 ไฟล์ออกจาก git + `.gitignore` + ชุดทดสอบ `tests/repo/no_pyc_test.mjs`
- CI ล้มแบบสุ่ม: `tests/web/login_mascot_test.py` ข้อ "สุ่มทุกครั้ง" (เปิด 8 ครั้งได้แบบเดียว · โอกาส ~1%) → rerun แล้วผ่าน · ถ้าเจออีกให้เพิ่มจำนวนรอบหรือจำลอง `Math.random`
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) เท่านั้น · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 25 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **รอบซิงก์สิทธิ์ช้า (ต่อ)**: `iam_cycle_log` ช้ามาตั้งแต่ 18 ธ.ค. (ไม่ใช่เพิ่งเริ่ม 23 ธ.ค.) · ขั้น findings ~3 วิ เฉพาะในงานตั้งเวลา · รันเองบนการเชื่อมต่อใหม่ = 0.18 วิ · ตอนรันจริงไม่มี wait event (ใช้ CPU) และจบพร้อมคำค้น it-monitor (`pg_database_size … outbox_errors` ~2.5 วิ ช่วงนั้น · ปกติ 7 ms) · jit ปิดทั้งระบบ · ยังไม่ทราบต้นเหตุ
  ดู `pg_stat_activity` ใน DO ต้อง `pg_stat_clear_snapshot()` ทุกรอบ ไม่งั้นได้ภาพเดิม · `execute_sql` ตัดเวลา < 120 วิ (ให้ sleep ใน bash ก่อน)
- **PR #326 (merged `7ce8f2c`)**: `supabase/migrations/20261225_iam_findings_parts.sql` จับเวลาข้อตรวจทีละตัว → คอลัมน์ใหม่ `iam_cycle_log.parts` · ชุดทดสอบ `tests/iam/findings_parts_test.mjs`
  **ยังไม่ได้ apply** — `apply_migration` ถามยืนยันผู้ใช้แล้วหมดเวลา (รอบอัตโนมัติไม่มีคน) · ระบบจริงยังเป็นรุ่น 19 ธ.ค. · รอบถัดไป apply แล้วดู `parts` ของรอบที่ช้า
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×48 (ping) เท่านั้น · db-backup ยังล้ม (ไม่มี secrets)
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 24 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · ไม่มีรายการรออนุมัติ
- **PR `test/stable-flaky-waits`**: ชุดทดสอบ 2 ไฟล์ที่ล้มแบบสุ่มบน CI (หมายเหตุ 23 ธ.ค.) รอเงื่อนไขแทนรอเวลา
  `tests/web/owner_login_screen_test.py` ข้อ "กำลังพิมพ์อยู่": พักคำตอบ theme-api (`STATE['hold']`) จนพิมพ์เสร็จ แล้วค่อยปล่อย · `tests/recruit/ui_test.py`: `expect_event('close')` + `click(no_wait_after=True)`
  ห้ามใช้ `wait_for_function(<สตริง>)` ในหน้าที่มี CSP — ขึ้น pageerror unsafe-eval (ให้วนด้วย `evaluate` แทน)
- **รอบซิงก์สิทธิ์ช้า**: ตั้งแต่ ~12:30 UTC 23 ธ.ค. ขั้นข้อตรวจ (findings) ใช้ 1–3.5 วิ ทุกรอบ (12 ครั้ง/ชม. → IT Monitor ขึ้น `IAM_CYCLE_SLOW`) · รันเองในหน้าต่างคำสั่ง = ~0.1 วิ (ทุกฟังก์ชันย่อย < 110 ms) · งานตั้งเวลาอื่นไม่ช้า → ยังไม่พบต้นเหตุ (สงสัยต้นทุนเริ่มการเชื่อมต่อใหม่ของงานตั้งเวลา) · คำค้น `pg_database_size … outbox_errors` เฉลี่ย 1.3 วิ ×4,262 ครั้ง ควรดูต่อว่าใครเรียก
- `tests/_guard/__pycache__/*.pyc` ถูกเก็บใน git — รันชุดทดสอบแล้วไฟล์เปลี่ยน อย่า commit (ควรลบออกจาก repo + .gitignore)
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) · hr-position-api 403 ×11 (บัญชีไม่มีสิทธิ์ HR) · payment-portal retry 520 ×1
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 23 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · รายการ #122 (deploy #316) ปรับเป็น done
- **PR #320 `feat/claude-log-group` (merged `4d53ea2`)**: `js/owner-claude-group.js` ห่อ `claPage()` รวมรายการ ddl ที่ติดกัน + `at` ตรงกัน (ชุดคำสั่งเดียว) เป็น 1 บรรทัด · ชุดทดสอบ `tests/web/claude_group_test.py`
- CI regression ล้มแบบสุ่มคนละไฟล์ (ไม่เกี่ยวกับงาน · ผ่านในเครื่อง): `tests/recruit/ui_test.py` (กดปิดแท็บพิมพ์หมดเวลา) · `owner_login_screen_test.py` ข้อ "กำลังพิมพ์อยู่" (รอ 150 ms ก่อนพิมพ์ — แข่งเวลา) → ควรทำให้ 2 ข้อนี้รอเงื่อนไขแทนรอเวลา
- งาน `feat/app-icons` (Theme › App Icon · #319) ของอีกรอบ merged แล้วระหว่างรอบนี้ → #320 ต้อง rebase + สร้าง `data/link-graph.json` ใหม่ (ไฟล์นี้ชนกันบ่อย: เอาของ main แล้วรัน link-check ใหม่)
- ข้อมูล: ออเดอร์ล่าสุด 8 ธ.ค. · ไม่มี pending · 4xx/5xx 24 ชม. = line-webhook OPTIONS 405 ×47 (ping) + 503 ×2 ตอน 17:14 UTC (แพลตฟอร์ม)
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 22 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- **งานที่เจ้าของอนุมัติ (#316) เสร็จ**: deploy `it-monitor` v12 ปัก `8b89b24` (commit ใน PR · ห้ามลบ branch `feat/it-monitor-order-pay` ถ้ายังไม่ deploy ใหม่) → บันทึก `data/deploy-state.json` เอง (`--stamp` ยังไม่มีในโค้ด link-check — แก้ไฟล์มือ: sha256 ของ index.ts) → merged `61398ee`
  ตรวจจริง: รอบ 07:20 น. metrics `ordersDoneUnpaid` = 0 · `ordersCancelPaid` = 0 (ไม่มีออเดอร์ใหม่ตั้งแต่ 8 ธ.ค.)
- **link-check ในเครื่องขึ้น pin-stale เพราะ clone แบบตื้น** → `git fetch --unshallow` แล้วรันใหม่ = ตรงกับ CI (สาเหตุของหมายเหตุ 19 ธ.ค.)
- `it_monitor_runs.findings` / `metrics` เก็บเป็นสตริง JSON (jsonb ชนิด string) ไม่ใช่ object — คำค้นต้อง `(findings #>> '{}')::jsonb`
- ไอเดียใหม่ (จดใน CMS Connect Claude): line-webhook ตอบ OPTIONS 405 ทุกครั้งที่ ping (ทุก 30 นาที) · it-monitor เฉลี่ย ~4 วิ/รอบ · เตือนเมื่อสาขาเปิดแต่ไม่มีออเดอร์เกิน 3 วัน
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 21 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ไม่มีงานที่เจ้าของกดอนุมัติ/ไม่อนุมัติค้าง · log 24 ชม. ปกติ (503 ×5 ตอน deploy 20 ธ.ค. 05:54 UTC หายเอง) · `iam_cycle_log` 2–6 ครั้ง/ชม. คงที่
- **PR #316 `feat/it-monitor-order-pay` (ยังไม่ merge)**: it-monitor เตือน `ORDER_DONE_UNPAID` / `ORDER_CANCEL_PAID` (ออเดอร์ 7 วันล่าสุด · `it-monitor/order-pay.ts` · ชุดทดสอบ `tests/server/it_monitor_order_pay_test.mjs`)
  รอบอัตโนมัติ deploy Edge Function เองไม่ได้ (ถูกระงับ) → จด pending_approval ในหน้า CMS Connect Claude · **ถ้าอนุมัติ: deploy `it-monitor` ปักที่ commit ของ PR → `node tools/link-check.mjs --stamp it-monitor` (verified + pinned_sha) → commit → CI → merge** (merge ก่อน deploy = link-check fn-drift)
- คำเตือน advisor `update_order_status` SECURITY DEFINER: ตรวจแล้วมีกันสิทธิ์ (`is_active_staff` + สาขาของพนักงาน) — ตั้งใจ ไม่ต้องแก้
- ค่าเฉลี่ย 971 ms ของคำค้น it-monitor ใน pg_stat_statements เป็นตัวเลขสะสมก่อนลบประวัติงานตั้งเวลา — ตอนนี้วัดได้ ~50 ms
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว (`db-backup.yml` ล้มทุกวันตั้งแต่ 11 ธ.ค.) · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 20 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- งานที่เจ้าของอนุมัติ 3 รายการ (ลบประวัติงานตั้งเวลา · ย้ายยอดหัวหมวด 5300 · INSIGHT-360) ทำเสร็จตั้งแต่ 19 ธ.ค. แล้ว → ปรับสถานะในหน้า CMS Connect Claude เป็น done
- ผลงานเมื่อวาน (#282 ข้อตรวจทุก ~5 นาที) ได้ผล: `private.iam_cycle_log` ~2–6 ครั้ง/ชม. (เดิม ~17)
- **PR fix/pnl-no-retry-loop**: `js/pnl-month.js` 1.5.1 + `js/cost-insights.js` 1.4.4 — `load()` ได้ข้อผิดพลาดแล้วไม่ยิงซ้ำเองทุกครั้งที่วาดหน้า (กด "ลองใหม่" เท่านั้น)
  หลักฐาน: 19 ธ.ค. 09:29–11:35 UTC แท็บเดียว (HR Controller ก่อน finance-api v66) ยิง pnl-month ได้ 403 = 9,570 ครั้ง + cost-insights 840 ครั้ง · ชุดทดสอบ `tests/finance/pnl_no_retry_loop_test.py` (โค้ดเดิม 0/16 · ใหม่ 16/16)
- ยังค้าง (เจ้าของ): secrets สำรองฐานข้อมูล 4 ตัว (`db-backup.yml` ล้มทุกวัน) · `LINE_CHANNEL_SECRETS` · secrets Cloudflare AI

## รอบประจำวัน 19 ธ.ค. 2569 เช้า (Claude Opus · อัตโนมัติ)
- ผลงานเมื่อวาน (#278) ได้ผลจริง: คำขอจากชุดทดสอบที่หลุดเข้าเซิร์ฟเวอร์จริง ~1,500 ครั้ง/ชม. → ~0 ตั้งแต่ 17:00 UTC 18 ธ.ค.
- PR #283 `fix/positions-no-retry-403`: `js/positions-sync.js` 1.1.3 — บัญชีที่ได้ 403/401 จาก hr-position-api ไม่ลองใหม่ทุก 5 นาที (เดิมยิง + วาดหน้าใหม่ทั้งคืน) · ชุดทดสอบ `tests/hr/positions_forbidden_test.py`
- PR #282 `perf/findings-every-5min`: migration `20261219_iam_findings_cadence.sql` ข้อตรวจทุก ~5 นาที (ซิงก์สิทธิ์ยังทุกนาที) — รอบอัตโนมัติ apply เองไม่ได้ (เครื่องมือฐานข้อมูลถามยืนยัน ไม่มีคนกด) · **เจ้าของอนุมัติ → apply 01:05 UTC + merged 01:09 UTC** · รอบหน้าวัด `private.iam_cycle_log` ต่อชั่วโมง (เดิม ~17 ครั้ง/ชม.)
- **สำรองฐานข้อมูลรายวัน (`db-backup.yml`) ล้มทุกวันตั้งแต่ 11 ธ.ค.** — ยังไม่ได้ตั้ง secrets 4 ตัว (BACKUP_DB_URL · BACKUP_PASSPHRASE · BACKUP_REPO · BACKUP_TOKEN) · ต้องให้เจ้าของตั้งเอง
- link-check ในเครื่อง (clone นี้) ขึ้น pin-stale ของ backoffice ที่ CI ไม่ขึ้น — อย่า commit `data/link-graph.json` ที่มี pin-stale จากเครื่อง ให้แก้เฉพาะส่วนที่เปลี่ยน


## ลิงก์หลัก = ของทุกคน แม้แท็บที่ Owner เคยใช้ (18 ธ.ค. 2569 ค่ำ · Claude Opus · PR fix/main-login-any-role)
- อาการ: Safari บน Mac แท็บที่ Owner เคยเข้า "จัดการร้าน" → บัญชี Manager Sign in ที่ลิงก์หลักขึ้น "แอป Owner ใช้ได้เฉพาะบัญชี Owner · Controller และ IT Manager"
- สาเหตุ: `owner-back.js` กันบัญชีพนักงานด้วยธง `amz.fromOwner` ใน sessionStorage ซึ่งค้างในแท็บ (หมดเวลา/ออกแบบเก่าไม่ล้าง)
- แก้ `owner-back.js` 4.6.3: กันเฉพาะเมื่อ URL มี `?from=owner` (อยู่ในแอป Owner จริง) · อย่างอื่นไม่แตะ · ชุดทดสอบ `owner_session_test` +2 ข้อ

## Owner Sign in → เมนู 2 ปุ่มทันที (18 ธ.ค. 2569 ค่ำ · Claude Opus · PR fix/owner-login-direct)
- เดิม Owner กด Sign in ที่ลิงก์หลัก เห็นหลังร้าน ~3 วิ แล้วค่อยเด้งไปเมนู (check() ทำงานตอน renderNav หลังโหลดข้อมูลเสร็จ)
- `js/owner-session.js` 1.1.3: ห่อ `API.call` ชั้นนอกสุด — ผล `login` / `auth2` มี token + role owner → เก็บ session · ปิดจอ `#os-go` · `owner.html#menu` ทันที (กติกาเดียวกับ check() · คนอื่น/มาจากเมนู = เดิม · check() ยังเป็นทางสำรองตอนกลับมาจาก session ค้าง)
- ชุดทดสอบ `owner_session_test` +4 ข้อ (PIN อย่างเดียว · + Authenticator · Staff เหมือนเดิม) — โค้ดเดิมตกข้อ "ไม่แสดงหลังร้านก่อน"
- Safari บน Mac ของเจ้าของร้านแสดงพฤติกรรมก่อนมี owner-session.js (เข้าหลังร้านตรง · ไม่ชวนตั้งรหัส) = แคชหน้าเก่า → แนะนำ Cmd+Option+R / Develop › Empty Caches

## หน้าเข้าสู่ระบบหลักใหม่ + Owner App › Theme › Log in Screen (18 ธ.ค. 2569 · Claude Opus · PR #272)
- หน้า Sign in ลิงก์หลัก (index.html) แต่งใหม่: `js/login-hero.js` + `css/login-hero.css` · 5 แบบที่เจ้าของร้านเลือก cup · forest · latte · cart · pastel (ภาพวาดเอง) · ดูตัวอย่าง `?lh=<แบบ>`
- Owner App เมนูกลุ่มใหม่ **Theme › Log in Screen** (`js/owner-login-screen.js`): แบบเดียว / สุ่มทุกครั้งที่เปิด / วันละแบบ / ตามช่วงเวลา
- เซิร์ฟเวอร์: Edge Function **`theme-api`** (กลางของทุก Theme · key `login_screen`) + migration `20261218100000_theme_settings.sql` (ตาราง `theme_settings` / `theme_settings_audit`) — แทน `login-screen-api` เดิมที่ไม่เคย deploy (PR #273)
- Theme ระบบอื่นภายหลัง: เพิ่ม key ใน `supabase/functions/theme-api/registry.js` — ไม่ต้องสร้างตาราง/ฟังก์ชันใหม่
- ภายหลัง: ย้ายหน้าเกี่ยวกับหน้าตา (เช่น Theme ใน IT Control Center) มาไว้กลุ่ม Theme — เจ้าของร้านบอกว่ายังไม่ทำตอนนี้

## Executive Access Management (17 ธ.ค. 2569 · Claude Opus · ต่อจาก Codex PR #251 audit)
- Codex ใช้ token หมด ระหว่างเริ่มเขียนโค้ดบนเครื่อง Mac (ยังไม่ได้ push) — งานนี้เขียนใหม่ทั้งหมดจากเอกสาร audit · **อย่า push งานค้างของ Codex ทับ**
- CMS PR `feat/executive-access`: ทะเบียนเมนู + migration `20261217140000_executive_access.sql` + Edge Function ใหม่ `exec-access-api` + gate ใน finance-api / staff-request-api / hr-position-api / hr-documents / hr-forms + หน้าเว็บ `js/exec-access.js` + Owner App › Executive Access
- CMS-server-src PR `feat/exec-access` (ต่อจาก PR #6): `75_ExecAccess.gs` — ต้อง build + เข้ารหัสโดยเจ้าของร้าน
- ค่าเริ่มครั้งแรก = เมนูที่ Controller เห็นอยู่ตามสิทธิ์ตำแหน่ง (+ Dashboard/P&L ตาม 74) → ไม่มีใครเสียสิทธิ์ตอนเปิดใช้ · ทดสอบ migration กับฐานข้อมูลจริงแบบ rollback แล้ว
- **deploy แล้ว 17 ธ.ค. 2569 (PR #252 merged `a01997f`)**: migration `executive_access` · exec-access-api v1 · finance-api v56 · staff-request-api v21 · hr-position-api v12 · hr-forms v5 · hr-documents v13 (ปัก `5e42891`) · ซิงก์ทะเบียน + seed แล้ว (บังคับใช้แล้ว) · pg_cron `exec-access-props` ทำงาน
- **ค้าง (เจ้าของ):** build + เข้ารหัส gas จาก CMS-server-src PR #6 + #7 (74 + 75) → หลังร้านถึงตัดสิทธิ์ตามเมนูด้วย

## อัปเดตล่าสุด 17 ธ.ค. 2569 · Controller CMS permissions (Codex)

- **PR #246** merged เป็น `2bc3ed2a7a96827b346d07d1371dc162a62e414c`; **PR #247** merged เป็น `e92bc2ec90d6ed0fe39d06e3fce7a92b57f4a9f2`; **PR #248** merged เป็น `773039600bac9ce124f506eaae76c50c2eb86cb7`.
- Regression #289 และ Link Check #448 ผ่านบน head ของ PR #248 (`3e7471ba6a2e7e94f6ee74d8b048c6914402becf`). Test ใบเสร็จ 57/57; test migration ของ Controller ทั้งสองผ่าน.
- **Production migrations applied** ผ่าน Supabase: `20261217015709 controller_cms_permissions` และ `20261217015718 controller_department_cms_permissions`.
- **สิทธิ์ Production หลัง apply**: DIR_FIN CMS version 5 = `role:verifier, payroll`; DIR_HR CMS version 2 = `role:verifier, hr, payroll, approve_time, time, schedule_edit, schedule_view`. แถว Finance app ไม่เปลี่ยน (`verifier` / `viewer`). active account ที่ผูก DIR_FIN = 1; DIR_HR = 0.
- IAM Template แสดง permissions ตรงกับสอง CMS rows. `iam-auto-sync` ทำงานหลัง apply เวลา 01:58 UTC โดยไม่มี error.
- Source migration files ถูกเปลี่ยนชื่อให้ตรงกับ version ที่ Production บันทึกจริงใน PR #249; SQL ไม่เปลี่ยนและไม่ต้อง apply ซ้ำ. ไม่มีการ deploy Edge Function หรือแก้ข้อมูลระบบอื่นในงานนี้.

อัปเดต: 9 ธ.ค. 2569 (Claude) · อ่าน `AGENTS.md` ก่อนเสมอ แล้วอ่านไฟล์นี้เพื่อรู้ว่าทำอะไรไปแล้ว / ค้างอะไร

## Controller (เปลี่ยนชื่อจาก Director) + HR ขั้นดำเนินการ + เงินเดือนช่วงจ่ายเงิน (15 ธ.ค. 2569 22:14 · Claude Opus · PR #230 ต่อ)
- เจ้าของร้านส่ง workflow 3 ชุด (Finance · HR · Payroll) → ยืนยันว่าถูก → ทำตาม · ชื่อตำแหน่ง Finance Controller / HR Controller ทุกหน้าจอ
- HR: `staff_request_flows` = dir_hr → owner → dir_hr (scope `done` = ดำเนินการ + ตรวจเอกสาร) · migration `20261215_director_flows.sql`
- Payroll: `20261215_payroll_payments.sql` + `payroll-pay.ts` (payroll.pay / payroll.confirm / withPayment → `pay_status`) · Finance Controller เรียก `payroll.check` ได้แล้ว (เดิม limitedWrites บล็อก — บั๊ก)
- ข้อจำกัด: หลักฐานการจ่ายเงินเดือน = เลขอ้างอิงการโอน (ยังไม่มีแนบไฟล์) · ประกันสังคม/ภาษีที่หักไว้ (2202/2203) นำส่งแยก ยังไม่มีหน้าจอ

## ลำดับอนุมัติ Director → Owner + Director ใช้แอป Owner (15 ธ.ค. 2569 ค่ำ · Claude Opus · PR feat/director-flows)
- เจ้าของร้าน: ตอนนี้มีแค่พนักงานหน้าร้าน + Director 2 คน + Owner → Director ทำงานและอนุมัติเอง
- Finance (`finance-api` 1.12.0 · `director-flow.ts`): ขอเบิก → Finance Director เห็นชอบ (`document.endorse` · approval_events `director_endorsed`) → Owner อนุมัติ → เคลียร์ → Finance Director ตรวจเคลียร์ (`expense-clearance.approve`) → Owner ปิดงาน (`expense-clearance.verify` · Owner เท่านั้น) · Finance Director อ่านได้ทุกหน้า + แก้ใบกำกับ/ใบเสร็จระหว่างตรวจ
  สถานะในฐานข้อมูลไม่เปลี่ยนชื่อ (`pending_owner_review` = รอ Finance Director ตรวจเคลียร์ · `owner_approved` = รอ Owner ปิดงาน) · หน้าจอ `fin-pages-flow.js` เปลี่ยนป้าย/ปุ่ม
- HR (`20261215_director_flows.sql`): Staff Request ทุกเรื่อง = HR Director → Owner · `private.hr_mgr` รวม HR Director · `staff-request-api` `hrDoer`
- แอป Owner: Director เข้าได้ ไป "จัดการร้าน" (ระบบ IT ไม่ได้)
- ชุดทดสอบ: `tests/directors/fin_director_flow_test.ts` · `director_app_test.mjs` · เพิ่มใน `director_flow_test.ts` · ปรับ `paydoc_test` / `finance_reject_test` ตามกติกาใหม่
- e2e (`tests/finance/e2e/*` ไม่อยู่ใน CI) ยังเขียนตามลำดับเดิม (Owner ตรวจเคลียร์ → ผู้ตรวจสุดท้าย) — ต้องแก้ก่อนรันครั้งหน้า

## เคลียร์ข้อมูลทดสอบ + คำ Director (15 ธ.ค. 2569 ค่ำ · Claude Opus · PR fix/cleanup-orphans-director-labels)
- **กลับรายการ** ใบเบิกทดสอบสาขา B0002 (ลบไปแล้ว) 3 ใบ EXP-202612-0003 / 0005 / 0006 รวม 8,000 → สถานะ reversed + สมุดรายวันกลับรายการ JV-202612-00008..00010 (แบบเดียวกับปุ่มกลับรายการ · audit request_id `claude-cleanup-b0002`) · งบทดลองสมดุล
- ตารางงานวันที่ 11 ธ.ค. ของ Pae ที่ชี้ B0002 → B0001 (bump ver) · ไม่เหลือแถวที่อ้าง B0002
- migration `20261215_fin_role_orphans.sql` (apply แล้ว): `iam_propagate` ปิดบทบาท Finance ของบัญชีที่ถูกลบ (ทุกที่มา) — ปิดไป 3 บัญชี (ลบเมื่อบ่าย 15 ธ.ค.)
- หน้าจอ: "Final Verifier" → "Director" (หลังร้าน) / "Finance Director" (Finance) · ป้ายขั้น `staff-request-api`
- test: `tests/directors/director_labels_test.mjs`

## ใหม่: Director 2 ฝ่าย แทน Final Verifier (15 ธ.ค. 2569 · Claude Opus · PR feat/directors)
- **ขึ้นระบบแล้ว 15 ธ.ค. 2569 ~20:00**: migration `20261215_directors.sql` (apply แล้ว) · `staff-request-api` v12 + `backoffice` v22 ปัก b43cadd: `private.director_of` · ตำแหน่ง DIR_FIN / DIR_HR + สิทธิ์ · แก้ fallback Finance verifier ใน `iam_propagate` · `salary_viewers_sync` · ลำดับอนุมัติ
- `staff-request-api`: ขั้น `dir_hr` / `dir_fin` · Director เห็นทุกเรื่อง · `backoffice/director-guard.ts`: ห้ามลบ employees/branches/users + action it / adminFix
- หน้าเว็บ: `js/director-labels.js` (Role verifier แสดง "Director") · Approval Flow เลือกขั้น Director ได้
- ทดสอบ rollback กับฐานข้อมูลจริง (E004 ถือ DIR_HR / DIR_FIN) ผ่าน · ชุดทดสอบ `tests/directors/*` (12 + 10 + 16)
- ยังไม่ทำ: ป้าย "Final Verifier" ที่เขียนตายตัวในบางหน้า (org-structure ฯลฯ) · ปุ่มลบในหน้าจอยังแสดง (เซิร์ฟเวอร์ปฏิเสธพร้อมข้อความ) · ให้ Director ดู Dashboard / P&L ต้องแก้โค้ดหลัก/`finance-api` pnl (role owner)

## Cost Insights: Cloudflare Workers AI + วิเคราะห์อัตโนมัติ (14 ธ.ค. 2569 · PR feat/cost-insights-cloudflare-auto)
- finance-api 1.11.0: ผู้ให้บริการ AI = Cloudflare (CF_ACCOUNT_ID + CF_AI_TOKEN) ก่อน OpenAI · `cost-insights.cron` (header x-fin-cron)
- migration `20261214_fin_ai_insights_cron.sql` (ใช้แล้ว): `private.fin_cron` · `private.fin_ai_insights_tick()` · pg_cron `finance-ai-insights` 22:13 UTC
- **ยังต้องทำ (เจ้าของ/IT): ใส่ secrets CF_ACCOUNT_ID + CF_AI_TOKEN** — ยังไม่ใส่ หน้าแสดงตัวเลขได้ ส่วน AI ขึ้นให้ตั้งค่า

## เมนูค่าใช้จ่ายเมนูเดียว + Cost Insights (14 ธ.ค. 2569 · PR feat/expense-menu-ai-insights)
- Finance: ถอดเมนู รายรับ/ลูกหนี้ + รายจ่าย/เจ้าหนี้ · "ค่าใช้จ่าย" มีปุ่มบิลผู้ขาย + แท็บค้างจ่าย (Owner/บัญชี) · ภาพรวม Finance ปุ่ม รายได้อื่น / บิลผู้ขาย / ขอเบิก
- Accounting › Cost Insights + finance-api 1.10.0 (`insights.ts` · `cost-insights` · `cost-insights.item` · `cost-insights.ai`) · migration `20261214_ai_insights.sql` (ใช้แล้ว)
- AI ใช้ secret `OPENAI_API_KEY` ตัวเดียวกับ IT AI Advisor — ถ้ายังไม่ตั้ง หน้าแสดงตัวเลขได้ ปุ่ม AI ขึ้นให้ตั้งค่า

## รหัสแผนก · Finance ตรวจเงินเดือน · รหัสค่าใช้จ่ายรันเอง (14 ธ.ค. 2569 · PR feat/dept-code-payroll-check)
- migration `20261214_dept_no_payroll_check.sql` (ใช้แล้ว): D01 Finance · D02 Finance & Accounting (ปิด) · D03 MGR Shop · D04 HR · D05 IT Advance · D00 ผู้บริหาร
- finance-api 1.9.0: `dept.ts` · `payroll.check` · ขั้นเงินเดือน not_sent/returned/pending/checked/posted · account.save `auto: sub|group`
- hr-position-api: สร้างแผนกไม่ต้องกรอกรหัส · เปลี่ยนชื่อด้วย id · รายการแผนกมี dept_no
- ยังไม่มีผู้ใช้บทบาท Finance approver/accountant — ผู้ตรวจสุดท้าย (verifier) ตรวจเงินเดือนได้

## Back Office แยกจากสาขาใน Monthly P&L (14 ธ.ค. 2569 · PR feat/pnl-back-office)
- เลิกปัน Back Office เข้าสาขา · การ์ด Back Office แยก แยกแผนก (HR · IT Advance · Finance · ผู้บริหาร …) · หัวหน้าการ์ด = กำไรบริษัท (สาขารวม − Back Office)
- เงินเดือน Back Office ส่ง Finance แยกแผนก (finance-api 1.8.0) · เดือนที่ส่งไปแล้วเป็นก้อนเดียว (ถ้ายังไม่ลงบัญชี HR กดส่งใหม่ได้)
- งบเต็ม / Excel / PDF มีแผ่น "Back Office แยกแผนก" · ปิดเดือนรวม Back Office

## เอกสารประกอบเงินเดือน (12 ธ.ค. 2569 · PR feat/payroll-evidence)
- HR › Payroll: ปุ่ม PDF / Excel "เอกสารประกอบ" (ลงเวลารายวัน · สรุปรายคน · OT + ผู้อนุมัติ · การลา · แก้เวลา · ยอดส่ง Finance ต่อสาขา · ช่องเซ็น HR/Finance/Owner)
- Finance › บัญชี › เอกสารประกอบเงินเดือน: เลือกเดือนดูย้อนหลัง · ข้อมูล = สำเนา ณ ตอน HR ส่ง (`finance.payroll_evidence`) · เดือนที่ยังไม่ส่ง = ข้อมูลล่าสุด
- finance-api 1.7.0 route `payroll-evidence` · เดือนที่ส่งก่อนมีฟีเจอร์นี้ไม่มีสำเนา → ส่งใหม่ (ถ้ายังไม่ลงบัญชี) หรือดูแบบล่าสุด

## เปลี่ยน: กำไรขาดทุนอ่านจาก Finance ทั้งหมด (12 ธ.ค. 2569 ค่ำ · Claude Opus · เจ้าของร้าน: "รายจ่ายต้องมาจากขา Finance หลังอนุมัติ")
- **รายรับ** = ปิดยอดรายวัน (เลือกวัน/แก้/ย้อนหลังได้ · สะสมจนปิดเดือน) + รายได้อื่นที่ลงบัญชีใน Finance (4100) · **รายจ่าย** = Finance ทั้งหมด (ไม่มีช่องกรอกเองแล้ว)
- **เงินเดือน**: HR ปิดงวด → Payroll › "ส่งเงินเดือนให้ Finance" (`js/payroll-finance.js` → finance-api `payroll.send` / `payroll-status` · สิทธิ์ HR/Owner/payroll ไม่ต้องมีบทบาท Finance)
  เซิร์ฟเวอร์อ่านชีต "เงินเดือน" เอง → สมุดรายวันรออนุมัติต่อสาขา + Back Office: Dr 5101–5105 · Cr 2201 เงินเดือนค้างจ่าย 2202 ประกันสังคม 2203 ภาษี 2204 หักอื่น · Finance เห็นยอดรวมต่อสาขา
- **รายการสิ้นเดือน** (Owner · `month-end.create` · `monthend.ts`): วัตถุดิบใช้ไป (ชีต "รับเบิก") Dr 5001/5002/5006 Cr 1200 · ตัดจำหน่าย Dr 5801 Cr 1590 · ยอดขาย Dr 1000/1010/1100 Cr 4010/4020 (+2100)
  ทุกชุดเป็นสมุดรายวัน "รออนุมัติ" (`sys-journal.ts` · กุญแจ `journal_entries.source_key` กันซ้ำ · `branch_code`/`department` ในสมุดรายวัน) → Owner อนุมัติที่ Finance › รออนุมัติ
- **บิลประจำเดือน**: เอกสารรายจ่ายที่อนุมัติแล้ว → ปุ่ม "ทำซ้ำทุกเดือน" (`recurring.set`) → `private.fin_recurring_run()` (pg_cron `finance-recurring-bills` 00:07/06:07 ไทย) สร้างบิล "รออนุมัติ" ให้ทุกต้นเดือน (`finance.recurring_templates` / `recurring_runs`)
- รหัสเพิ่ม: 5004 บรรจุภัณฑ์ · 5005 น้ำแข็ง · 5006 ส่วนต่างตรวจนับ · 5107–5109 · 5203 · 5304 แก๊ส · 5603–5605 · 5802 · 5903–5905 · 2201–2204 (migration `20261212_pnl_finance_flow.sql`) · ซื้อวัตถุดิบเข้าสต็อก = 1200 (ไม่ใช่ค่าใช้จ่าย)
- หน้า Monthly P&L: ขั้นตอนปิดเดือน (เงินเดือน → รายการสิ้นเดือน → อนุมัติ) · ยังไม่เข้า Finance = "ประมาณการ" สีเทา ไม่หัก · ปิดเดือนต้องครบ (เซิร์ฟเวอร์เช็ก) · Export Excel/PDF ผ่าน `ReportExport.R['acct/pnlm']`
- ชุดทดสอบ: `tests/finance/pnl_month_test.mjs` · `tests/finance/pnl_page_test.py` · `tests/finance/fin_ts_test.mjs` (โหลด TS ทุกไฟล์ + เงินเดือนเดบิต=เครดิต)
- **ยังไม่ทำ:** จ่ายเงินเดือนจริง (ล้าง 2201) ใช้ "รับ–จ่ายเงิน" แบบบัญชีคู่ · VAT ขายจากรายการสิ้นเดือนยังไม่เข้ารายงาน ภ.พ.30 (ถ้าจด VAT) · เงินเดือน Back Office ที่มีคนน้อย Finance อาจคำนวณย้อนได้

## ใหม่: กำไรขาดทุนรายเดือน + รหัสรายจ่ายกลาง (12 ธ.ค. 2569 · Claude Opus · PR ต่อจาก #194)
- **รหัสรายจ่ายกลาง** = บัญชีย่อย 4 หลักในผังบัญชี Finance + `chart_of_accounts.pnl_group` (หมวดในหน้ากำไรขาดทุน) · หัวข้อหมวด `allow_post=false` (migration `20261212_pnl_expense_codes.sql`)
  - เอกสารรายจ่ายต้องเลือกรหัสทุกบรรทัด (`finance-api/expense-codes.ts` · ฟอร์มใช้ `F.codeOpts` จัดกลุ่ม) · รายจ่ายจากหน้าหลังร้านเติมรหัสจากหมวดเอง (`MANAGER_CATS`)
  - รหัสใหม่: Finance › ผังบัญชี เลือก "หมวดในหน้ากำไรขาดทุน" แล้วเข้าที่เอง ไม่ต้องแก้โค้ด
- **Accounting › Monthly P&L** (`js/pnl-month.js` · Owner/สิทธิ์ pnl) ← finance-api `pnl-month` / `pnl.save` / `pnl.close` / `pnl.reopen` (Owner เท่านั้น) · ตาราง `finance.pnl_months`
  - รายรับ = ชีต "ยอดขายรายวัน" (โอนเข้างบตอนปิดเดือน) + รายได้อื่นที่ Owner กรอก · เงินเดือน = HR (`payAll` แบ่งตามชั่วโมง) · วัตถุดิบ = สต็อก · แฟรนไชส์/POS/ตัดจำหน่าย = สัญญาสาขา
  - ค่าเช่า/CAM/ไฟ/น้ำ/เน็ต: ใช้ใบเบิก Finance ของรหัสนั้นก่อน ไม่มีจึงใช้ค่าที่ Owner กรอก (`MANUAL_CODES`)
  - Finance: เดือนนี้หัก approved+posted · เดือนก่อนหักเฉพาะ posted · pending ไม่หัก · หมวดระบบ (salary/cogs/franchise/amort) ไม่หักซ้ำ แสดงเทียบ
  - Back Office (เงินเดือน + ใบเบิกไม่สังกัดสาขา) ปันตามยอดขาย · ปิดเดือนต้องปิดงวดเงินเดือนก่อน · เซิร์ฟเวอร์ตรวจยอดขาย/Finance ซ้ำก่อนล็อก · เปลี่ยนหลังปิด = แจ้งส่วนต่าง (`drift`)
- **หน้าแรกเป็นการ์ด** (เจ้าของร้านเลือก 12 ธ.ค. 2569): แถบ 6 เดือน · กำไรรวม + กราฟ · การ์ดสาขา (วง 5 ขั้น · แถบสัดส่วนสี `--s-*` ของ Theme · ป้ายสิ่งที่ค้าง) · แตะกางรายการ · หน้ากรอก (sheet) ค่าเช่า/CAM/ไฟ/น้ำ/เน็ต/รายได้อื่น ทุกสาขาหรือสาขาเดียว ปุ่ม "เดือนก่อน · ใช้ค่านี้" · ปิดเดือนทุกสาขาปุ่มเดียว · งบเต็มเดิม = "ดูงบเต็ม" (`P.full`)
- แอปพนักงาน: ปุ่ม "ปิดยอดรายวัน" เฉพาะ Manager (`js/clock-daily-sales.js`) เปิดหน้า Daily Sales ของหลังร้าน
- finance-api v24 ปัก f3ff519 · ชุดทดสอบ `tests/finance/pnl_month_test.mjs` + `tests/finance/pnl_page_test.py`
- **ยังไม่ทำ:** ลงบัญชีเงินเดือน (JV) เข้า Finance จากงวดที่ปิด · ใบเบิก 7 รายการเก่าไม่มีรหัส (อยู่ "อื่น ๆ") ให้ Finance ทำใบปรับปรุง · `setupDefaults` บริษัทใหม่ยังไม่สร้างบัญชีย่อย

## แก้: "remaining connection slots are reserved for roles with the SUPERUSER attribute" (12 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: ฐานข้อมูลรับได้ 60 การเชื่อมต่อ (ขนาดเครื่องปัจจุบัน) · ปกติใช้อยู่ ~48 (Storage 15 · pooler 15 · PostgREST 11 · อื่นๆ) เหลือที่ว่าง ~9
  Edge Function แต่ละตัวเปิด pool ของตัวเอง (max 2–4 ต่อ instance) → คนใช้พร้อมกัน 12:26–12:27 เต็ม 31 ครั้ง แล้วหายเอง
- `js/db-busy-retry.js` (ห่อ fetch เฉพาะ /functions/v1/): เจอ error ฐานข้อมูลเต็ม → รอแล้วส่งซ้ำ 3 ครั้ง · ยังไม่ได้ → ข้อความไทย · โหลดใน index / clock / owner
- ยังไม่ได้แก้ต้นทาง (รอเจ้าของเลือก): เพิ่มขนาดเครื่อง Supabase (มีค่าใช้จ่าย) หรือลด pool ของ Edge Function / ใช้ pooler แบบ transaction (ต้อง deploy หลายฟังก์ชัน)
- test: `tests/net/db_busy_retry_test.mjs` (9)

## แก้: Live Orders ในหลังร้านขึ้น "เข้าสู่ระบบผ่าน Staff Portal" + หลังร้านซ้อนในกรอบ (12 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: `ownerPortalView()` (order-link.js) ขอตั๋ว SSO + สร้าง iframe ใหม่ทุกครั้งที่ `App.render` (ข้อมูลอัปเดต) → 2 กรอบแย่งกันเข้าระบบ · หลักฐาน SSO ใช้ครั้งเดียวของ Line-Order ถูกกรอบแรกใช้ไป
- `js/order-embed-keep.js` (wrap `App.render`): อยู่หน้าเดิม + กรอบยังเปิด → ไม่วาดเนื้อหาใหม่ (อัปเดตแค่แถบเมนู) · ปุ่มโหลดใหม่ยังขอตั๋วใหม่ได้
- ฝั่ง Line-Order (repo แยก): ปุ่ม "ไปที่ Staff Portal" เปิดเต็มหน้าต่าง (target=_top) ไม่ซ้อนในกรอบ · หลักฐาน SSO ผูกกับแท็บ (โหลดซ้ำในแท็บเดิมไม่หลุด)
- test: `tests/hr/order_embed_keep_test.py` (7 · โค้ดเดิมตก 3)

## แก้: ย้ายสาขา/ไปช่วยสาขาไม่ขึ้นในตาราง (12 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: Staff Request › Branch Transfer ย้ายแค่สาขาประจำ ไม่ย้ายแถวตารางงาน → Pae ไปช่วย B0002 วันที่ 11 (ย้ายไป 11 · ย้ายกลับ 12) แต่ตารางยังเป็น B0001
- migration `20261212_transfer_moves_schedule.sql` (apply แล้ว): `private.sr_transfer_schedule()` + ต่อใน `sr_apply_due` → แถวตารางงานตั้งแต่วันที่มีผลที่อยู่สาขาเดิม ย้ายไปสาขาใหม่ · แก้ใบเก่า 2 ใบแล้ว (Pae 11 ธ.ค. = B0002)
- หน้าจอ/พิมพ์/Excel รองรับอยู่แล้ว (ต้นทาง "→สาขา" · ปลายทาง "มาช่วยจากสาขาอื่น") — ใช้แถวตารางงานชุดเดียว
- ข้อจำกัด: วันที่ไม่มีแถวตารางงาน (ใช้รูปแบบกะอย่างเดียว) ย้ายไม่ได้ · **ไปช่วยวันเดียวแนะนำให้ใช้ช่องในตาราง (เลือก "ไปช่วย…")** แทนการย้ายสาขาไปกลับ
- test: `tests/hr/schedule_away_test.py` (6) · `tests/hr/transfer_schedule_test.mjs` (5)

## แก้: หน้าเบิก–เคลียร์ค่าใช้จ่ายไม่โชว์สาขา (12 ธ.ค. 2569 · Claude Opus)
- โค้ดโชว์สาขา (PR #190–192) merge แล้ว แต่ไม่ได้เพิ่ม `?v=` ของไฟล์หน้า Finance ใน `MODULES` (fin-core.js) → เบราว์เซอร์ใช้ไฟล์เก่า · ข้อมูลสาขาในเอกสารครบอยู่แล้ว
- เพิ่มเลข 7 ไฟล์: fin-pages-main / docs / verification / flow / wht / export / statement · fin-core 1.3.6 · finance-embed 1.8.0
- **กันซ้ำ:** `tests/finance/module_version_test.py` + `data/fin-module-versions.json` (ลายนิ้วมือไฟล์) — แก้ไฟล์หน้า Finance แล้วต้องเพิ่มเลขใน MODULES แล้วรัน `python3 tests/finance/module_version_test.py --update`

## ใหม่: Finance — เมนูจัดหมวด + หน้าตาใหม่ (12 ธ.ค. 2569 · Claude)
- `js/finance-embed.js` MENU: งานประจำวัน (ภาพรวม · เบิก–เคลียร์ · รออนุมัติ) อยู่บนสุด → รายรับ–รายจ่าย · ภาษี · บัญชี · รายงาน · ตั้งค่า · ทุกเมนู/หมวดมีไอคอน (`IP`, `GI`)
- มือถือ: "เมนู Finance" กางเป็นแผงไอคอน 3 คอลัมน์ แยกหมวด (หัวหมวดไม่หุบ) · PC: แถบซ้ายมีไอคอน
- หน้าตาอยู่ไฟล์เดียว `modules/finance/css/fin-look.css` ครอบเฉพาะ `.fin-subnav` / `.fin-mnav` / `.fin-embed` → ไม่แตะ UI หลัก · test `tests/finance/menu_look_test.py` (หน้าจำลอง `tests/finance/visual/look.html`)

## ใหม่: Finance — สาขาของเอกสาร + ขอบเขต Export (11 ธ.ค. 2569 · Claude Opus · PR #190)
- **สาขาของเอกสารประทับตอนสร้าง** (`finance.documents.branch_code`): ไม่ส่งมา = สาขาผู้สร้าง ณ ตอนนั้น (`scope.ts actorBranch`) · ห้ามเดาจากสาขาปัจจุบันของผู้สร้างอีก (เคยทำให้ย้ายคนแล้วเอกสารย้ายตาม)
  migration `20261211_finance_doc_branch_backfill.sql` (apply แล้ว) เติมใบเก่าตามประวัติย้ายสาขา + audit `backfill_branch`
- สิทธิ์ Manager ในขั้นตอนเบิก–เคลียร์ (`canManage/canSee/scopeSql`) ดูสาขาของเอกสาร · ภาพรวมสาขานับเฉพาะ `posted` และเฉพาะสาขา (`branchOnly`) · แยก "งานค้างของฉันจากสาขาเดิม" (`summary.carry`)
- **ขอบเขต (เจ้าของกำหนด):** Owner + **แผนก Finance ทั้งแผนก** เห็น/Export ทุกที่ (ยกเว้น Final Verifier = รายการรอตรวจ) · พนักงานสาขา = สาขาตัวเอง (Export `strict=1` ไม่รวมใบที่ทำไว้ตอนอยู่สาขาอื่น) · Back office = แผนกตัวเอง
- **ทุกหน้าจอเบิก/อนุมัติแสดงสาขา** ด้วย `F.branch(branch_code, department)` (fin-core.js) · ไม่สังกัดสาขา = **"Back Office · แผนก"** (เจ้าของเลิกใช้คำว่า "ส่วนกลาง") · แผนกประทับในเอกสาร `finance.documents.department` (migration `20261211_finance_doc_department.sql` apply แล้ว · Owner = ผู้บริหาร) · ขอบเขตแผนกใช้ `d.department`
- ค้างให้เจ้าของตัดสิน: ตำแหน่ง FINANCE_MANAGER มี `fin_role = manager` (ดูรายงานบริษัท/P&L ไม่ได้ ขณะที่ Accounting เป็น accountant) — ยังไม่แก้ค่าเริ่มต้นสิทธิ์
- test: `tests/finance/doc_branch_test.mjs` (14) · finance-api ปัก SHA ใน `data/deploy-state.json`

## ใหม่: Payroll ดูอย่างเดียว ผ่านคำขอที่ Owner อนุมัติ (11 ธ.ค. 2569 · Claude Opus)
- เจ้าของกำหนด: ไม่แก้ของเดิม (กติกาเงินเดือน / เซิร์ฟเวอร์หลัก / **ค่าเริ่มต้นสิทธิ์ตาม Role ห้ามแตะ**) · เพิ่มช่องทางใหม่ดึงข้อมูลเดิมตามเงื่อนไข · ดูอย่างเดียว · ไม่เกิน 7 วัน · Owner ยกเลิกได้
- สิทธิ์ใหม่ `payroll_view` (แยกจาก `payroll` เดิมที่ปิดงวด/แก้/export ได้) มีเฉพาะในรายการ Access Request (`catalogOf`) ไม่อยู่ใน permList ของเซิร์ฟเวอร์ → ตั้งให้ Role/ตำแหน่งไม่ได้
- `staff-request-api`: ยื่นขอ = ต้องมีวันหมดอายุ ≤ วันนี้ + 7 และลำดับ Access Request ต้องมีขั้น Owner · `payroll-view` ตรวจทุกครั้ง (grant active + ไม่หมดอายุ + history มี `approved_step` ของ owner) → ส่ง id/payType/rate/ssoEnrolled ของพนักงานกลุ่มสาขาในขอบเขต (ไม่รวม hr/admin/owner/verifier/ไม่มีสาขา) · บันทึก `public.salary_grant_views` (migration `20261211_salary_grant_views.sql` apply แล้ว · ปิดสิทธิ์ anon/authenticated)
- `js/payroll-view.js` (index.html หลัง salary-privacy): เปิดเมนู Payroll ให้ `payroll_view` · คิดเงินเดือนด้วยสำเนาชั่วคราว (ไม่ลงเครื่อง) · ซ่อนปิดงวด/เปิดงวด/CSV/สลิป/ช่องแก้ · สิทธิ์หาย → ล้างตัวเลข · `salary-privacy.js` 1.1.2 มี hook `SALARY_GRANT` · `special-access.js` 1.0.1 ไม่โหลดบัญชีซ้ำสำหรับสิทธิ์ใน `LOCAL_PERMS`
- ยังค้าง (ไม่ใช่งานนี้): สิทธิ์ `payroll` เดิมถ้าถูกขอ/ให้ เซิร์ฟเวอร์หลักส่งงวดที่ปิดแล้ว (มีตัวเลขจริง) — ปิดสนิทรอบเข้ารหัส 73_SalaryPrivacy · แนะนำ Owner เอา "Payroll — เงินเดือน" ออกจากรายการที่ขอได้ใน Approval Flow ให้เหลือแบบดูอย่างเดียว
- test: `tests/staff-request/payroll_view_test.py` (16) · flow_test เพิ่ม 1 ข้อ
## เร็วขึ้น ระยะ 1.5 (11 ธ.ค. 2569 · Claude Opus · หลัง merge #187 ดู log จริงแล้วเจอต้นเหตุเพิ่ม)
- **บันทึกช่วงเวลาคำขอช้า:** `backoffice` คำขอ > 1.5 วิ → `console.warn('slow {action, ms, cold, stats}')` (stats จาก `runtime.run`: runs / need / commitMs / metaMs) — ดูใน function_logs
- **ต้นเหตุที่เจอ:** `session_()` ใน gas ต่ออายุ session (`CacheService.put s_<token>`) ทุกคำขอ → ทุกคำขอของทุกคนเปิดธุรกรรม + **ล็อกรวม** (commit 1.5 วิ) = คอขวดเมื่อใช้พร้อมกัน
  → `runtime.js` ไม่เขียนค่า cache ที่ค่าเดิม + เหลืออายุ ≥ 75% (เฉพาะค่าอายุ ≥ 30 นาที) · session 6 ชม. = เขียนราว 1.5 ชม./ครั้ง แทนทุกคำขอ
- **อุ่นข้อมูล:** `__warm=1` โหลดทุกแผ่นเข้าหน่วยความจำด้วย (`runtime.preload()` ~50 ms) · pg_cron `backoffice-warm` ทุก **30 วินาที**
- **hr-forms:** ตรวจผู้ใช้ด้วย `action=me` แทน `bootstrap` (สร้างข้อมูลทั้งระบบ) · API อื่นที่ยังเรียก bootstrap เพื่อตรวจผู้ใช้: finance, hr-documents (ใช้ tables.employees), hr-position-api, recruit-api, staff-request-api (ใช้ permList), it-* — ทยอยเปลี่ยนได้ถ้าไม่ใช้ข้อมูลอื่น
- test: `tests/server/session_refresh_test.mjs` (6)

## เร็วขึ้นเมื่อใช้พร้อมกัน ระยะ 1 (11 ธ.ค. 2569 · Claude Opus · เจ้าของสั่งแก้หลังสำรวจ "ระบบหน่วง")
- **งานตั้งเวลาแยกเครื่อง:** ฟังก์ชันใหม่ `backoffice-cron` (import โค้ดเดียวกับ `backoffice` ปัก SHA เดียวกัน) · pg_cron `backoffice-tick` (jobid 1) ชี้ไปที่ `backoffice-cron?__cron=1` แล้ว → งานหนักทุกนาทีไม่แย่งเครื่องกับพนักงาน
  **deploy `backoffice` ต้อง deploy `backoffice-cron` ชี้ SHA เดียวกันทุกครั้ง**
- **อุ่นเครื่อง:** `backoffice?__warm=1` โหลดโค้ดระบบไว้ (ไม่อ่าน/เขียนข้อมูล) · pg_cron `backoffice-warm` ทุกนาที
- **ไม่รอเช็กโค้ดใหม่:** `runtime()` มีโค้ดแล้วตอบทันที เช็ก gas.enc (ETag) เบื้องหลัง (เดิมคำขอพนักงานรอ GitHub ทุก 1 นาที)
- **ล็อกทีละแผ่น:** `server/store-pg.js` commit ล็อก `pg_advisory_xact_lock(7310427, hashtext(book|sheet))` เรียงชื่อ · กุญแจรวมเดิมใช้เมื่อไม่มีแผ่น / แก้ triggers / books / folders · ตรวจ ver เหมือนเดิม
  `server/runtime.js` ชนกัน (conflict) ลองใหม่ 8 ครั้ง (เดิม 4) + หน่วงสุ่ม · `backoffice/index.ts` ปัก server/*.js ที่ 292736c (เดิม ac379f7)
- **เมนูไม่พัง:** `staff-request.js` 1.2.1 / `finance-embed.js` 1.7.3 ห่อเมนูย่อยด้วย try/catch (เดิมข้อมูล Staff Request ไม่ครบ → แถบเมนูหยุดวาด)
- test: `tests/server/store_lock_test.mjs` (7) · `tests/staff-request/nav_guard_test.py` (3)
- ยังไม่ทำ (ระยะถัดไป): ลงเวลา/OT/ลาเก็บเป็นแถว (ต้องแก้โค้ดใน gas.enc) · เช็กสิทธิ์ API อื่นจาก DB ตรง · ส่งเฉพาะแถวที่เปลี่ยน · ไม่โหลดไฟล์ที่ใช้น้อย

## ใหม่: ปลดล็อกแอปด้วยใบหน้า / ลายนิ้วมือ (11 ธ.ค. 2569 · Claude Opus)
- `js/bio-unlock.js` (index.html · owner.html · clock.html) ต่อจากหน้าล็อกเดิม `#applock` (app-lock.js) / `#owner-lock` (owner-pwa-lock.js) — **ไม่แก้ไฟล์เดิม ไม่แก้เซิร์ฟเวอร์**
- เปิดใช้: หลังปลดล็อก/ตั้งรหัสสำเร็จ แถบชวน "ปลดล็อกด้วยใบหน้า / ลายนิ้วมือ?" หรือการ์ดใน My Account / ระบบ IT › วิธีเข้าระบบ (ใส่รหัส 6 หลักให้ตรวจในเครื่องก่อน)
  → Passkey ของเครื่อง (platform, UV required) + ส่วนขยาย **PRF** → กุญแจ AES-256-GCM เข้ารหัส "รหัส 6 หลัก" เก็บ `amz.bio.dev` / `amz.bio.owner` (ผูกกับกุญแจเครื่อง: ตั้งใหม่/ลืมรหัส = ล้าง)
- ปลดล็อก: ปุ่ม "ใช้ Face ID / Touch ID" ที่หน้าล็อก → สแกน → ถอดรหัส → ส่ง keydown 6 หลักเข้าหน้าล็อกเดิม (เซิร์ฟเวอร์ตรวจกุญแจเครื่อง + รหัสเหมือนเดิม) · รหัสผิด (รหัสเปลี่ยน) → ล้างค่า
- ไม่รองรับ PRF (iOS < 18 / เบราว์เซอร์เก่า) → ไม่เก็บค่า ใช้รหัสตามเดิม · ไม่เก็บรหัสตัวจริงในเครื่อง · ข้อมูลใบหน้า/นิ้วอยู่ในเครื่อง
- test: `tests/applock/bio_unlock_test.py` (20 · ตัวสแกนจำลอง Chromium + PRF)

## ใหม่: Special Access + Owner ยกเลิกสิทธิ์ที่ขอ (11 ธ.ค. 2569 · Claude Opus)
- ปัญหา: Access Request อนุมัติแล้วสิทธิ์เข้าบัญชีที่เซิร์ฟเวอร์ (iam-auto-sync) แต่หน้าเว็บที่เปิดค้างยังใช้ข้อมูลบัญชีตอนเข้าระบบ → เมนูไม่ขึ้นจนออกแล้วเข้าใหม่ · และถอนสิทธิ์ก่อนหมดอายุไม่ได้
- `js/special-access.js` (index.html เท่านั้น · wrap `renderNav`): กลุ่มเมนู **Special Access** ต่อจากเมนูบนสุด = เมนูของสิทธิ์ที่ได้จากคำขอ + "ใช้ได้ถึง" · เช็กตอนเปิด / ทุก 2 นาที / กลับมาที่แท็บ · สิทธิ์ไม่ตรงกับบัญชีในหน้าเว็บ → `bootstrap()` ใหม่ครั้งเดียวต่อชุด · Owner ไม่มีกลุ่มนี้
- `staff-request-api`: `my-grants` (สิทธิ์ active ของผู้เรียก) · `revoke-grant` (Owner เท่านั้น → `iam_user_grants.status='revoked'` → รอบ iam-auto-sync เอาออกจากบัญชีใน 1 นาที + history `grant_revoked`) · `list`/`get` แนบ `grants` ของ Access Request + `canRevoke`
- `staff-request.js` 1.2.0: ชิปสถานะสิทธิ์ (ใช้ได้ถึง / ถอนแล้ว / หมดอายุ) + ปุ่ม "ยกเลิกสิทธิ์" (Owner · All Requests / ทุกที่ที่เห็นการ์ด)
- test: `tests/staff-request/special_access_test.py` (11)

## แก้: ตัวหนังสือเมนูซ้ายแอป Owner/IT ≠ หลังร้าน (11 ธ.ค. 2569 · Claude Opus)
- ฟอนต์ตรงแล้ว (owner-font-sync 1.0.0) แต่ owner-theme.css ตั้งเมนู 700 + `owner-tabs.js` ตั้งหัวกลุ่ม `.oc-navgroup` ตัวพิมพ์ใหญ่ห่างๆ (HOME · SYSTEM HEALTH)
- `js/owner-font-sync.js` 1.1.0: จอกว้าง (≥861px) เมนู/หัวกลุ่ม/ชื่อแบรนด์ = หลังร้าน (แบบ B: 400 / หน้าที่เปิด 600 / หัวกลุ่ม 500 11.5px ตัวปกติ · แบบเดิม: ตาม prototype 700 / 800 10px) · แถบล่างมือถือไม่แตะ
- test: `tests/applock/owner_font_test.py` (14 · เพิ่มเทียบเมนูซ้าย)

## แก้: หน้าเอกสาร (หนังสือรับรอง ฯลฯ) ในแอปมือถือปิดไม่ได้ (10 ธ.ค. 2569 ดึก · Claude Opus)
- `js/doc-close.js` (โหลดใน index / clock / owner ต่อจาก core.js): wrap `window.open` → หน้าต่างว่างที่ระบบเขียนเอกสารลงไป ได้ปุ่ม "ปิด ✕" มุมขวาบน (ซ่อนตอนพิมพ์ · เอกสารภาษาอังกฤษ = Close)
- ครอบทุกจุดที่เปิดเอกสาร: หนังสือรับรอง (Staff Request) · รายงาน PDF (report-export) · พิมพ์ตาราง (schedprint) · เอกสาร/WHT ของ Finance · ระบบออเดอร์ · หน้าที่มีปุ่มปิดเองอยู่แล้ว (onboard-docs, recruit-online: `closeDoc`) ไม่ใส่ซ้ำ
- **หน้าเอกสารใหม่: เปิดด้วย `window.open('', '_blank')` แล้วเขียนลงไป ปุ่มปิดมาเอง** · ถ้าทำปุ่มปิดเองให้ใส่ `data-doc-close`
- test: `tests/hr/doc_close_test.py` (13)

## เปลี่ยนคำ: "ส่วนกลาง" → "Back Office" เฉพาะเรื่องคน (10 ธ.ค. 2569 ค่ำ · Claude Opus)
- คนไม่สังกัดสาขา = **Back Office** ทุกจอเรื่องคน: `branchName('')` (core.js) · HR › พนักงาน · Payroll · สลิป · รายงาน OT · Today · Staff Request · ฟอร์มตำแหน่ง (ทำงานที่ไหน) · ระบบ IT (link-web)
- **บัญชี / Finance / สต็อก ยังใช้ "ส่วนกลาง"** (คำบัญชี: ค่าใช้จ่ายส่วนกลาง ปันส่วนตามยอดขาย) — เจ้าของร้านเลือกเอง อย่าเปลี่ยน
- ข้อความจากเซิร์ฟเวอร์ (gas) ยังมี "ส่วนกลาง" 1 จุด: ข้อความแจ้งเตือนสิทธิ์ "รายการนี้เป็นของส่วนกลาง…" (10_Branch.gs) — แก้รอบหน้าพร้อม cms-server-src
- test: `tests/hr/backoffice_label_test.py` (7)

## แก้: หน้าต่างลงเวลาในหลังร้านถามรหัส 6 หลักซ้ำ (10 ธ.ค. 2569 ค่ำ · Claude Opus)
- My Workspace › Time Clock (myclock.js) เปิด `clock.html?embed=1` ใน iframe → `app-lock.js` ในนั้นไม่รู้ว่าหน้าแม่ปลดล็อกแล้ว จึงขึ้นหน้าใส่รหัสซ้ำ (เครื่องที่ตั้งรหัส 6 หลักไว้ / แอปที่ติดตั้ง)
- `app-lock.js` 4.6.7: ข้ามหน้าล็อกเมื่อเป็นหน้าต่างซ้อนของหลังร้าน **และ** หน้าแม่เป็นเว็บเดียวกัน · เปิดหน้าลงเวลาตรง / เว็บอื่นฝัง ยังล็อกตามเดิม
- test: `tests/applock/clock_embed_lock_test.py` (6 · โค้ดเดิมตก 3)

## แก้: ฟอนต์หน้า IT (แอป Owner) = หลังร้าน (10 ธ.ค. 2569 ค่ำ · Claude Opus)
- เดิม `owner-theme.css` ตั้ง `--font` = IBM Plex Sans Thai ตายตัว → หลังร้านเลือกแบบ B (Anuphan + หัวข้อ Prompt) แต่หน้า IT ยังเป็น IBM Plex
- `js/owner-font-sync.js` (wrap `applyTheme` · โหลดเฉพาะ owner.html): ตั้ง `--font` / `--display` ตามที่ร้านเลือกใน System › Design (แบบ B = ค่าเดียวกับ theme-b.css · แบบเดิม = ฟอนต์ที่เลือก) — **อย่าเขียนชื่อฟอนต์ตายตัวในหน้า IT ใช้ `var(--font)` / `var(--display)`**
- เลิกเขียน Prompt / sans-serif / monospace ตายตัวใน `it-network.js` `it-linkmap.js` `link-web.js` `web-host-owner.js` `css/it-dialog.css`
- test: `tests/applock/owner_font_test.py` (12)

## แก้: สถานะ "วันนี้ของสาขา" (10 ธ.ค. 2569 ค่ำ · Claude Opus)
- `js/today-status.js` (wrap `todayRoster`) + `mod-today.js` นับหัวข้อใหม่: เลิกกะแล้วไม่ลงเวลา = "ไม่ลงเวลาทั้งกะ (ขาดงาน?)" · ลงเข้าหลังเลิกกะ = "เวลาผิดปกติ" (เดิมขึ้นสาย 596 นาที + นับว่ามาแล้ว) · เลิกกะ 30 นาทีแล้วไม่ลงออก = เตือน · ระหว่างกะบอกว่าเลยเวลาเข้ากี่นาที
- ยังไม่ทำ (ฝั่งเซิร์ฟเวอร์ gas): หน้าลงเวลายังรับ "ลงเวลาเข้า" หลังเลิกกะ และคิด lateMin ทั้งก้อน → ควรถามว่าจะลงเวลาออก/ขอแก้เวลา และไม่นับเป็นสาย
- test: `tests/hr/today_status_test.py` (17)

## ใหม่: ความปลอดภัยรอบ 1 (10 ธ.ค. 2569 เย็น · Claude Opus)
- ฐานข้อมูล (apply แล้ว): migration `20261210_security_r1.sql` (+ แก้ `security_r1_fix_ambiguous`) · ปิดสิทธิ์ 6 ตาราง · ตาราง `security_login_fails` / `security_events` / `security_state` · `private.security_findings()` ต่อท้าย `iam_auto_cycle`
- `backoffice` v16 (deploy แล้ว · ทดสอบสด: ping 200 · login ปกติ · ล็อกอินผิดถูกบันทึก · cron เดินปกติ) · ย้อนกลับ v15 เดิม = deploy import ปัก `a954f4f`
- CSP ทุกหน้า (6 หน้า) · สำรองรายวัน `db-backup.yml` (รอเจ้าของตั้ง secrets + สร้าง repo ส่วนตัว)
- **เจ้าของต้องทำ:** ตั้ง Edge Function secret `LINE_CHANNEL_SECRETS` (Channel secret จาก LINE Developers) · ตั้ง 4 secrets ของ backup · เปิด 2FA GitHub / Supabase / LINE / Google
- ยังไม่ทำ: แจ้ง Owner ทาง LINE เมื่อมีเหตุ (ยังไม่มี LINE id ของ Owner ใน props) · ล็อกบัญชีพนักงานรายคนฝั่ง gas (ตอนนี้บล็อกตามเครือข่าย)
- test: `tests/security/backoffice_test.ts` (10) · `tests/security/csp_test.py` (17)

## ใหม่: เอกสารรับเข้าทำงาน (10 ธ.ค. 2569 เย็น · Claude Opus)
- HR › พนักงาน › เปิดโปรไฟล์ → แผง "เอกสารรับเข้าทำงาน": ใบสมัครฉบับลงนาม · สัญญาจ้าง · ข้อบังคับ + ใบรับทราบ → พิมพ์ / แนบฉบับเซ็น / สถานะ
- ไฟล์: `js/onboard-docs.js` 1.0.0 · Edge Function `hr-forms` v1 (deploy แล้ว) · migration `20261210_hr_forms.sql` (apply แล้ว)
- เจ้าของต้องทำ: กด "ตั้งค่าแบบฟอร์ม" ใส่ชื่อนายจ้าง/ที่อยู่/ผู้ลงนาม/วันจ่ายค่าจ้าง → "ร่างจากค่าที่ตั้งในระบบ" → ตรวจ/แก้ → บันทึก (ฉบับที่ 1) → พิมพ์ปิดประกาศที่ร้าน
- ยังไม่ทำ: เซ็นบนจอ (เจ้าของเลือกกระดาษอย่างเดียว) · หนังสือยินยอม PDPA แยก (มีในใบสมัครแล้ว) · ทะเบียนลูกจ้างแบบพิมพ์ (มาตรา 112)
- test: `tests/onboard/forms_test.ts` (9) · `tests/onboard/ui_test.py` (21)

## ใหม่: ใบสมัครงานออนไลน์ (10 ธ.ค. 2569 · Claude Opus)
- ผู้สมัครกรอกที่ `apply.html` (ลิงก์/QR จาก HR › Recruitment › ลิงก์สมัครงาน) → เข้า Recruitment เป็น "ใหม่" ช่องทาง "สมัครออนไลน์" → ขั้นตอนเดิม (นัดสัมภาษณ์ / รับเข้าทำงาน)
- ไฟล์: `apply.html` · `js/apply.js` · `js/recruit-online.js` 1.0.0 · Edge Function `recruit-api` · migration `20261210_job_applications.sql`
- ยังไม่ทำ: แจ้ง HR / Manager ทาง LINE เมื่อมีใบสมัครใหม่ (ต้องทำฝั่ง gas) · ลบข้อมูลผู้สมัครที่ไม่ผ่านอัตโนมัติเมื่อครบ 1 ปี · ใบสมัคร PDF เข้าแฟ้มพนักงานอัตโนมัติ
- ข้อความยินยอม PDPA ร่างโดย AI — ควรให้ทนายตรวจ
- แก้ 10 ธ.ค. บ่าย: พิมพ์ / PDF เปิดเอกสาร A4 ในแท็บใหม่ (iPad สั่งพิมพ์จากหน้าต่างซ้อนไม่ได้) + ปุ่ม "ปิด" (แอปที่ติดตั้งบน iPad ไม่มีปุ่มปิดแท็บ) · หน้า apply.html เอาคำว่า Café Amazon ออก (ยังไม่เปิดร้านจริง)
- test: `tests/recruit/clean_test.ts` (14) · `tests/recruit/ui_test.py` (16)

## ทำตามที่เจ้าของอนุมัติ 3 เรื่อง (10 ธ.ค. 2569 บ่าย · Claude Opus)
- **เข้ารหัสเซิร์ฟเวอร์**: รวม cms-server-src PR #2 + #3 + #4 เป็น **PR #5** (`release/2026-12-10`) — merge #5 แล้วเข้ารหัสครั้งเดียว (ขั้นตอนอยู่ใน PR) · ยังต้องใช้บัญชีที่มี CODE_KEY
- **ปิด iam-authorize / iam-sync-worker / iam-admin-api**: ตอบ 410 แล้ว (ทดสอบสด) · โค้ดเดิม `supabase/functions/<ชื่อ>/archived.ts.txt` · ตาราง iam_* ไม่ได้ลบ
- **ฟังก์ชัน trigger ของ public.staff** (audit_staff_position_change · enqueue_staff_position_sync): ถอนสิทธิ์เรียกจากภายนอก (migration `20261210_revoke_trigger_fn_exec.sql`) · ทดสอบแบบ rollback: trigger ยังทำงาน · `update_order_status` ไม่แตะ (Line-Order ตั้งใจเปิดให้พนักงานที่ล็อกอิน + ตรวจสิทธิ์ในฟังก์ชัน)

## ภาพรวมตอนนี้
- **ระบบทั้งหมดย้ายจาก Google Apps Script → Supabase แล้ว (19 พ.ย. 2569 09:28)**
  - หน้าเว็บ / แอป / LINE LIFF เรียก `AMZ_API` = Edge Function `backoffice` (ดู `js/config.js`)
  - Google Sheet เดิมหยุดอัปเดตแล้ว เป็นสำเนาเก่า **ห้ามแก้ข้อมูลในชีต** (ไม่เข้าระบบ)
  - ตัวส่งต่อใน Apps Script เดิม (`99_ForwardToSupabase.gs`, อยู่นอก repo) ทำงานแล้ว: ลิงก์ `script.google.com/.../exec` เก่าส่งต่อเข้า Supabase พร้อม `__via=google` (บันทึกใน props `LEGACY_LOG`, ระบบ IT ข้อ "การเรียกใช้ที่ยังส่งไป Google")
- Edge Function `backoffice` = **v10**, import `server/*.js` ผ่าน jsDelivr ปักที่ SHA `600f9eda0ac0d5ae7a8a15b115c2512dc32e7d55`
  (แก้ `server/` แล้วต้อง deploy ใหม่ให้ชี้ SHA ใหม่)

## ตรวจสุขภาพทั้งระบบ (10 ธ.ค. 2569 บ่าย · Claude Opus)
- หน้าเว็บ main: regression 22 ชุด + Staff Request (deno) 2 ชุด ผ่านทั้งหมด · link-check ผิดพลาด 0
- ฟังก์ชันที่หลายไฟล์ wrap ซ้อน (openForm 4 ไฟล์ · Calc.payroll 2 · DB.upsertMany 2 · openEmp 2 · userRow 2) ต่อกันถูกลำดับ · แก้: salary-privacy ส่งตัวเลือกที่ 3 ของ DB.upsertMany ต่อให้ fast.js (1.1.1)
- เซิร์ฟเวอร์: รวม cms-server-src PR #2 + #3 + #4 ในเครื่อง → build ผ่าน · test 12 ชุดผ่าน (order-position จับเวลา บางครั้งช้าเกิน 4 วิ ไม่เกี่ยว) → เข้ารหัสพร้อมกันได้ ไม่ทับกัน
- ฐานข้อมูล: cron 6 งานทำงานปกติ ไม่มีล้มใน 1 ชม. · iam_propagate ค้าง 0 · ข้อตรวจค้าง 2: OT ไม่ตรงเวลางาน 3 รายการ (พ.ย.) · IT Advance ยังไม่มีตำแหน่ง Staff
- deploy-state: บันทึก it-control-center v6 · finance-api v16 · hr-position-api v8 · backoffice v15 ตามของจริง (โค้ดที่รันตรงกับ main)
- **ไม่ได้แตะ / ต้องให้เจ้าของตัดสิน**: Edge Function iam-authorize / iam-sync-worker / iam-admin-api ไม่มีซอร์สใน repo และไม่มีหน้าไหนเรียก · ฟังก์ชันฝั่ง Line-Order (audit_staff_position_change, enqueue_staff_position_sync, update_order_status) advisor เตือนว่าเรียกได้จากภายนอก — เป็นของ Line-Order

## เปลี่ยน: เงินเดือนเห็นตามกลุ่ม + Back Office เงินเดือนตายตัว (10 ธ.ค. 2569 · Claude Opus)
- แทนกติกา "เห็นเฉพาะของตัวเอง": สาขา = HR ทุกคน + Owner · Back Office = HR Manager + Owner · เจ้าตัวเห็นของตัวเองเสมอ · Manager สาขาไม่เห็นของลูกน้อง
- Back Office: ไม่คิด OT / ทำงานวันหยุด / เงินได้อื่น · ยังหักขาด/ลาไม่รับค่าจ้าง/สาย/ประกันสังคม/ภาษี
- Payroll: แผ่นรายละเอียดของคนที่มองไม่เห็น = ข้อมูลเวลา/การลา (ไม่มี 0.00 · ไม่มีสลิป) · Back Office ไม่มีช่องเงินได้อื่น
- ฐานข้อมูล: migration `20261210_salary_bo_viewers.sql` (deploy แล้ว: `SALARY_BO_VIEWERS` = Guru) · หน้าเว็บ `js/salary-privacy.js` 1.1.0
- **ค้าง**: เซิร์ฟเวอร์ `cms-server-src` PR #4 (อัปเดตเป็นกติกากลุ่มแล้ว) รอเข้ารหัส `gas.enc` — ก่อนนั้น HR Manager ยังเห็น Back Office เป็น XXXX (ยังไม่มีธง salaryBO) และตัวเลขจริงยังถูกส่งมาที่เครื่อง
- test: `tests/hr/salary_privacy_test.py` (18) · เซิร์ฟเวอร์ `tests/salary-privacy.test.mjs` (20)

## ใหม่: Staff Request › Salary (HR) — ขอปรับ / ขอดู / ขอ export เงินเดือน (10 ธ.ค. 2569 · Claude Opus)
- ยื่นได้เฉพาะ HR · สาย HR Manager → Owner (HR Manager ยื่นเอง → ไป Owner เลย) · ปรับเงินเดือนของตัวเองไม่ได้
- ปรับเงินเดือน: อนุมัติครบ → `sr_apply_due` เขียนอัตราใหม่ในวันที่มีผล + audit · ดูเงินเดือน 24 ชม. · export CSV ครั้งเดียวใน 24 ชม.
- หนังสือรับรองเงินเดือน: ตัวเลขออกเฉพาะผู้ขอ/Owner (HR ที่อนุมัติไม่เห็นตัวเลข)
- ไฟล์: migration `20261210_salary_requests.sql` · `staff-request-api` · `js/staff-request.js` 1.1.0
- test: `tests/staff-request/salary_flow_test.ts` (13) · `tests/staff-request/salary_ui_test.py` (9)

## ใหม่: เงินเดือนเห็นเฉพาะของตัวเอง + Owner (10 ธ.ค. 2569 · Claude Opus)
- หน้าเว็บ `js/salary-privacy.js` 1.0.0 (index.html) + `core.js` 4.7.5 (`fmt('XXXX')`): คนที่ไม่ใช่ Owner เห็นเงินเดือน/ยอดสลิปของคนอื่นเป็น XXXX (รายชื่อ HR, ฟอร์ม, Payroll, export ที่ใช้ข้อมูลเดียวกัน)
  ฟอร์มพนักงานเดิม: ช่องเงินเดือน XXXX แก้ไม่ได้ · บันทึกไม่ส่ง XXXX ไปทับของจริง · พนักงานใหม่ใส่ได้ · Payroll ของคนอื่น XXXX (เงินได้อื่นยังแก้ได้) · ปิดงวดแล้วเซิร์ฟเวอร์คิดยอดจริง
- **ค้าง (สำคัญ)**: เซิร์ฟเวอร์ `cms-server-src` PR #4 (`73_SalaryPrivacy.gs`) ต้องเข้ารหัสลง `gas.enc` โดยบัญชีที่มี CODE_KEY — ก่อนหน้านั้นตัวเลขจริงยังถูกส่งมาที่เครื่อง (หน้าจอซ่อนแล้ว แต่ยังไม่ปลอดภัยเต็มที่)
- ช่วงถัดไป: คำขอปรับเงินเดือน / ขอดู / ขอ export ผ่าน Staff Request (หัวหน้าแผนกผู้ยื่น → HR Manager → Owner) — ยังไม่ได้ทำ
- test: `tests/hr/salary_privacy_test.py` (14) · เซิร์ฟเวอร์ `tests/salary-privacy.test.mjs` (20)

## แก้: ทางเข้าระบบ IT ไม่ถามรหัสซ้ำเมื่อยังอยู่ใน session (10 ธ.ค. 2569 · Claude Opus)
- เดิม: หลังร้าน → กดเข้าสู่ระบบ IT → หน้าแรก (จัดการร้าน / ระบบ IT) → ใส่ชื่อผู้ใช้ + PIN ซ้ำ
- ตอนนี้ (`owner.js` 5.3.2): ยังอยู่ใน session หลังร้าน (แท็บเดียวกัน) → เข้าระบบ IT เลย · Owner → System Health · IT Manager (เซิร์ฟเวอร์ยืนยัน) → AI Analysis
  เข้าระบบในแอป IT ก่อน → กด "จัดการร้าน" ใช้ session เดิม · ออกจากระบบในแอป IT = ล้างทั้งคู่ · admin อื่น/session หมดอายุ = ขั้นตอนเดิม · แอปที่ติดตั้ง (รหัส 6 หลัก) ไม่เปลี่ยน
- test: `tests/applock/it_entry_session_test.py` (13 · แทน it_manager_entry_test.py)

## แก้: IT Manager กด "เข้าสู่ระบบ IT" แล้วไม่เห็นเมนู (10 ธ.ค. 2569 · Claude Opus)
- เดิม: ปุ่มในหลังร้านพาไปหน้าแรก Owner → ต้องเข้าระบบซ้ำ → ไปหน้า Daily History (เซิร์ฟเวอร์ยังเป็นของ Owner) · ไม่มีเมนู AI Analysis ที่ IT ใช้ได้จริง
- ตอนนี้ (`owner.js` 5.3.1): มี session หลังร้าน + เซิร์ฟเวอร์ตอบ access=it → เข้า IT Console ทันที เปิด AI Analysis · เมนูซ้ายมี AI Analysis · หน้าแรก › ระบบ IT ก็ไป AI Analysis
  หน้าที่เซิร์ฟเวอร์ยังเป็นของ Owner (รอ cms-server-src PR #3) ขึ้นข้อความชัด + ปุ่มไป AI Analysis · Owner / admin อื่น = ขั้นตอนเดิม
- test: `tests/applock/it_manager_entry_test.py` (10)

## ใหม่: ระบบ IT สำหรับ IT Manager — ตรวจ/ซ่อมได้ ของ Owner ยังเป็นของ Owner (10 ธ.ค. 2569 · Claude Opus)
- ใครเข้าได้: Owner + บัญชีที่ผูกพนักงานตำแหน่ง **Role Manager ของแผนก IT** (`private.it_access(uid)` = 'it' · ตอนนี้ 1 บัญชี) · admin อื่น/พนักงานเข้าไม่ได้
- Edge Function ที่เปิดให้ IT Manager (deploy ปัก `aa665c3`): it-monitor (`?access=1` บอกสิทธิ์) · it-intelligence-network · it-ai-ops · it-ops-control-center · it-ops-orchestrator
  อนุมัติแผนกู้คืน / รายการ `requires_owner_approval` = Owner เท่านั้น · **it-control-center (IT Control Center) ไม่เปลี่ยน = Owner**
- หน้าเว็บ: `owner.js` 5.3.0 (ถามเซิร์ฟเวอร์ก่อนเข้า · ซ่อน IT Control Center / Sign-in Methods / Devices · เปิดผ่าน hash ก็เด้งไป AI Analysis · หัว IT Console) · `owner-device-center.js` 1.0.1 · `owner-back.js` 4.6.0 (ลิงก์เข้าระบบ IT ในหลังร้าน)
- **ค้าง**: System Health / Daily History / Performance / events ใช้ gas `itApi_` (Owner อย่างเดียว) → ต้องเข้ารหัส `cms-server-src` PR #3 (`72_ITManager.gs`: admin ใช้ได้เฉพาะ status/dash/heal/healAll/perf/events) ลง `server/gas.enc` โดยบัญชีที่มี CODE_KEY · ระหว่างนี้หน้าเหล่านี้ขึ้น "เฉพาะ Owner" สำหรับ IT Manager
- test: `tests/applock/it_manager_app_test.py` (11) · ตรวจหลัง deploy: session ผิด → 403 ทั้ง 5 ตัว · `iam_propagate(false)` 0 รายการ · `iam_sweep` ว่าง

## ตรวจหลัง PR #162 (ถอดดรอปลิสต์กลุ่มระบบ) — สิทธิ์ · การเชื่อมโยง · บั๊ก (10 ธ.ค. 2569 · Claude Opus)
- สิทธิ์/การเชื่อมโยง: `iam_propagate(false)` ไม่มีรายการค้าง (0) · พนักงาน 7 คน ตำแหน่ง/กลุ่มระบบ/บัญชีตรงกันครบ · ค่าในช่องที่ซ่อนยังถูกบันทึก (ช่อง disabled ยังส่งค่า)
  กลุ่มระบบ admin ของพนักงาน (IT Manager) ฐานข้อมูลรู้จักอยู่แล้ว (iam_sweep: ไม่ใช่ Role แปลก · นับเป็น Back Office) · `iam_propagate` ไม่ตั้ง Role พนักงานจาก admin (emp_roles) → หน้าเว็บตั้งให้ตอนบันทึก ไม่วน
- บั๊ก 1: ข้อความ "กลุ่มระบบ: … — ตั้งตามตำแหน่ง" ถูกสร้างในช่องที่ซ่อน → มองไม่เห็น · ย้ายไว้ใต้ 3 ขั้น + บอกบทบาท Finance (ช่องเดิมเคยบอก) · `org-structure.js` 1.3.2
- บั๊ก 2 (ฐานข้อมูล): `iam_sweep` ข้อ IAM_BRANCH_ROLE_NO_BRANCH เตือนพนักงานตำแหน่งส่วนกลาง (Accounting / Finance Manager = staff/manager ทุกสาขา) ว่าไม่มีสาขา · migration `20261210_sweep_central_positions.sql` (ขึ้นระบบแล้ว · ทดสอบด้วยแถวจำลองแล้ว rollback)
- test `org_structure_test.py` (47)

## แก้: ดรอปลิสต์ลอยทะลุหน้ารหัสปลดล็อก (10 ธ.ค. 2569 · Claude Opus)
- iPad: เปิดดรอปลิสต์ในฟอร์มค้างไว้ → แอปล็อก (ไม่ได้ใช้ 1 นาที) → รายการของ iOS ลอยทับหน้ารหัส
- `owner-pwa-lock.js` 2.2.0 `freezeBehind()` / `unfreeze()`: ขึ้นหน้ารหัสแล้ว blur ช่องที่เปิดค้าง + `inert` ทุกอย่างข้างหลัง · ปลดล็อกแล้วคืน (ฟอร์มที่กรอกค้างไม่หาย)
  `app-lock.js` 4.6.6 (แอปพนักงาน): blur ช่องที่เปิดค้างตอนขึ้นหน้ารหัส · test `tests/applock/lock_overlay_test.py`

## แก้: ช่องกลุ่มระบบในฟอร์มพนักงาน/ผู้ใช้ (9 ธ.ค. 2569 · Claude Opus)
- เดิม: ดรอปลิสต์กดได้แต่แก้ไม่ได้ + มี Owner ให้เลือก · ตำแหน่ง IT Manager (กลุ่ม admin ไม่มีในรายการ) → ช่องไม่ล็อก ค่าค้างเป็น Owner
- `org-structure.js` 1.3.1 `groupField()`: ตั้งตามตำแหน่ง = ซ่อนช่อง เหลือข้อความ "กลุ่มระบบ: … — ตั้งตามตำแหน่ง" · กลุ่มที่ไม่มีในรายการ (admin) เพิ่มตัวเลือกให้ตรง · ตัด Owner ออกเสมอ (ยกเว้นแก้คนที่เป็น Owner)
- test `org_structure_test.py` (45)

## ใหม่: ฟอร์มเพิ่ม/แก้ตำแหน่ง แบบเดียวกับฟอร์มพนักงาน (9 ธ.ค. 2569 · Claude Opus)
- `org-structure.js` 1.3.0 `reshapePos()`: 1 แผนก → 2 Role → 3 ชื่อตำแหน่ง → 4 ทำงานที่ไหน (ประจำสาขา / ส่วนกลาง) · สรุป "แผนก › Role › ตำแหน่ง" + สิทธิ์ที่จะได้จาก Role ของแผนก
  รหัสตำแหน่ง · กลุ่มระบบ · บทบาท Finance · สิทธิ์เมนู พับไว้ใน "ตั้งค่าขั้นสูง" (ตั้งให้เอง) · รหัสสร้างจากชื่ออังกฤษ หรือ แผนก_ROLE_ลำดับ · ตำแหน่งใหม่ตั้งประจำสาขา/ส่วนกลางตามตำแหน่งอื่นในแผนก
- test `org_structure_test.py` (42)

## แก้: ฟอร์มพนักงานไม่เห็นตำแหน่งที่สร้างทีหลัง + ข้อมูล Finance (9 ธ.ค. 2569 · Claude Opus)
- ข้อมูลจริง (ผ่าน SQL ตามที่เจ้าของร้านสั่ง · มี audit/outbox แบบเดียวกับ hr-position-api): **Finance › Manager › Finance Manager** (ใหม่ · กลุ่ม manager · ทุกสาขา · Finance manager)
  และ **Finance › Staff › Accounting** (เปิดตำแหน่งเดิม · level Staff · กลุ่ม staff · ทุกสาขา · Finance accountant) · สิทธิ์เมนู sales ทั้งคู่ · เหลือ IT Advance ที่ยังไม่มีตำแหน่ง
- บั๊ก: ทะเบียนตำแหน่งโหลดครั้งเดียวตอนเข้าระบบ → ฟอร์มไม่เห็นตำแหน่งใหม่จนรีเฟรช · `org-structure.js` 1.2.1 เปิดฟอร์มพนักงานแล้วโหลดใหม่เบื้องหลัง (`orgRefreshPositions`) แล้วเติมตัวเลือกโดยไม่ล้างค่าที่เลือก
  และ Role "ตำแหน่งพิเศษ" ไม่ถูกเลือกให้อัตโนมัติอีก (เดิมแผนกที่มีแต่ Final Verifier ทำให้พนักงานใหม่ถูกตั้งเป็น Final Verifier เอง)
- test `org_structure_test.py` (37)

## แก้: หน้า HR › Positions และ Users ให้ตรงโครงสร้างองค์กร (9 ธ.ค. 2569 · Claude Opus)
- **Positions** (`org-structure.js` 1.2.0): ผังองค์กรเป็นรายการหลัก (หัวข้อ + ปุ่มเดิมด้านบน) · ทุกแผนกมีแถว Manager / Assistant Manager (ไม่บังคับ) / Staff พร้อมปุ่ม "+ เพิ่ม" ที่เปิดฟอร์มโดยเลือกแผนก + Role ไว้ให้ (`orgNewPos`)
  เลิกคำอธิบายเก่า "ตำแหน่ง = แม่แบบสิทธิ์ ตั้ง Role สิทธิ์เมนูที่ตำแหน่ง" · รายการตำแหน่งยาว (รวมที่ปิดใช้งาน) พับไว้ใน "รายการตำแหน่งทั้งหมด"
- **Users**: ป้าย "สิทธิ์เฉพาะคน" (ทำให้เข้าใจว่าตั้งรายคน) → "สิทธิ์ตาม Role" (+ เพิ่มรายคน N ถ้ามีสิทธิ์จาก Staff Request) · เพิ่มป้าย "แผนก · Role" หน้าป้ายตำแหน่ง · ป้ายแรก = "กลุ่ม …" · คำอธิบายหน้าใหม่
- test `org_structure_test.py` (35)

## ใหม่: ฟอร์มเพิ่ม/แก้พนักงานเลือกเป็นขั้นตามผังองค์กร (9 ธ.ค. 2569 · Claude Opus)
- เจ้าของร้าน: "Logic ผิดตั้งแต่สร้างพนักงาน" → 1 สังกัด → 2 Role (Manager / Assistant Manager / Staff) → 3 ชื่อตำแหน่ง → 4 สาขา (เฉพาะพนักงานร้าน)
- `org-structure.js` 1.1.0 `steps()`: 3 ช่องแทนรายการยาว (ช่องตำแหน่งเดิมซ่อนไว้ เป็นค่าที่บันทึกจริง) · Role/ตำแหน่งที่มีตัวเลือกเดียวเลือกให้เอง · เปลี่ยนสังกัดต้องเลือก Role ใหม่
  ขั้นสาขาโผล่เฉพาะตำแหน่งขอบเขต "ตามสังกัด" (Back Office ล้างสาขาประจำ) · "ดูแลสาขาเพิ่ม" เฉพาะ Manager / Back Office · สังกัด "ผู้บริหาร" = Final Verifier
  พนักงานใหม่ (ไม่ได้มาจากผู้สมัคร) เริ่มว่าง (เดิมตั้ง บาริสต้า ให้) · บันทึกไม่ได้ถ้ายังไม่ครบ / พนักงานร้านไม่มีสาขา
- test `org_structure_test.py` (29)

## แก้: ระบบ IT ทุกหน้าให้ตรงโครงสร้างองค์กร (9 ธ.ค. 2569 · Claude Opus)
- ไล่ทุกหน้าในแอป Owner: Status · AI Analysis · Daily History · Performance · Permissions & Links (People · Code Dependencies · AI Network) · IT Control Center · Sign-in Methods · Devices
  หน้าที่เกี่ยวกับคน/สิทธิ์ต้องแก้ 2 หน้า ที่เหลือไม่เกี่ยว (ไฟล์ / ความเร็ว / วิธีเข้าระบบ / อุปกรณ์) · ข้อตรวจ ORG_* ขึ้นใน AI Analysis / AI Network แล้ว (ผ่าน it-monitor)
- **People** (`link-web.js` 2.5.4): เลิกเดา "กลุ่ม manager ต้องคู่ตำแหน่งรหัส MANAGER" (ผิดกับ HR Manager) → แสดง Role ในแผนก + กลุ่มระบบ (เทียบกับที่ตำแหน่งกำหนดจริง)
  คนที่ Role ไม่ได้เปิดออเดอร์ (HR) = ไม่ได้ใช้ ไม่ใช่ปัญหา · ตำแหน่งพิเศษ · เมนู → "Role ที่เข้าได้" จากแม่แบบตำแหน่ง (เดิมจากตาราง Role เก่าที่ไม่มีผลกับคนมีตำแหน่ง) · คำว่า "ระดับ" → Role / กลุ่มระบบ
  `positions-sync.js` 1.1.2 เก็บแม่แบบสิทธิ์ไว้ที่ `HR_POSITION_PERMS` (แอป Owner ไม่มี hr-position-perms.js)
- **AI Network** (`it-network.js` 1.1.2 + Edge Function `it-intelligence-network`): บุคลากรเดิมดึงจาก `public.staff` ของ Line-Order (มีเฉพาะคนที่ใช้ออเดอร์) → HR หายจากผัง แผนก HR ขึ้นว่าไม่มีหัวหน้า/Owner รักษาการ ผิด
  → ดึงพนักงาน CMS (ชีตพนักงาน + บัญชีผู้ใช้) จับคู่ตำแหน่งแบบเดียวกับ iam_propagate · หัวหน้าแผนก = Role Manager (level Management) ไม่นับ Assistant Manager · ป้าย CMS Role → กลุ่มระบบ + Role ในแผนก
- Edge Function `it-intelligence-network` deploy v5 (ปัก SHA `bea3ba8`)
- **บั๊กที่เจอระหว่างทดสอบ:** Settings › Permissions › Role วาดซ้ำไม่หยุดเมื่อแม่แบบสิทธิ์ยังไม่ถูกโหลด (posEnsure → render วน) → `perm-roles.js` 1.0.2 โหลดแม่แบบเองครั้งเดียว · test เพิ่มใน `perm_roles_test.py` (26)
- test `it_org_test.py` (11)

## ใหม่: โครงสร้างองค์กร แผนก → Role → ตำแหน่ง → พนักงาน → บัญชีผู้ใช้ (9 ธ.ค. 2569 · Claude Opus)
- ตรวจข้อมูลจริงแล้ว: พนักงาน 7 คน ตำแหน่ง/กลุ่มระบบ/บัญชีตรงกันทุกคน (Final Verifier ไม่มีตำแหน่งตามกติกา) · บัญชีทุกบัญชีผูกพนักงาน
- ที่ยังขาด (ต้องให้ HR สร้างตำแหน่ง): **Finance ไม่มี Manager / Staff** (Accounting ปิดใช้งานอยู่) · **IT Advance ไม่มีตำแหน่งเลย** → ขึ้นใน IT Monitor (ORG_DEPT_INCOMPLETE)
- `js/org-structure.js` + `css/org-structure.css` (ใหม่): ป้าย Role = Manager / Assistant Manager / Staff · บังคับแผนก + Role ตอนบันทึกตำแหน่ง (wrap `hrPositionRequest`) · ผังองค์กรบน HR › Positions
  ฟอร์มพนักงาน: ตำแหน่งจัดกลุ่ม "แผนก · Role" + บอกแผนก/Role/กลุ่มระบบ · กลุ่มระบบล็อกตามตำแหน่ง (ไม่มีตำแหน่ง = Final Verifier) · ฟอร์มผู้ใช้ที่ผูกพนักงาน: กลุ่มระบบ + สิทธิ์ล็อก
- `js/perm-roles.js` 1.0.1: Assistant Manager แยกแถว (ไม่บังคับ) ไม่รวมกับ Manager แล้ว · `PermRoles.roleOf()` ให้ฟอร์มตำแหน่งใส่สิทธิ์ชุดเดียวกับหน้า Role · `hr-position-perms.js` 1.5.2: ป้าย "Role:" → "กลุ่มระบบ:"
- migration `20261209_org_structure_findings.sql` (ขึ้นระบบแล้ว) · test `org_structure_test.py` (20) · `perm_roles_test.py` (25)

## ใหม่: Settings › Permissions แบบ Role ต่อแผนก (9 ธ.ค. 2569 · Claude Opus)
- เจ้าของร้านกำหนด: **ทุกแผนกมี 2 ระดับ Manager / Staff** · ระดับไม่ได้ให้สิทธิ์ระบบออเดอร์เอง (เปิดหมวดออเดอร์เมื่อจำเป็นเท่านั้น)
- `js/perm-roles.js` + `css/perm-roles.css` (ไฟล์ใหม่ ห่อ view ของ Settings › Permissions): แท็บ **Role** · **ตรวจสิทธิ์รายคน** · **ตั้งค่าขั้นสูง** (หน้าเดิมทั้งหมด ไม่ลบ)
  - Role = แผนก × (Manager = ชุด Management + ตำแหน่ง Supervisory · Staff) · เลือกเป็น 8 หมวด × ระดับ (ไม่มี/ดู/อนุมัติ…) ข้างในเป็นรหัสสิทธิ์ชุดเดิม (`AREAS`)
  - บันทึก → `settings.levelPresets` + `save-template` ทุกตำแหน่งในระดับนั้นที่ยังไม่ตรง (ตำแหน่งที่ไม่ใช่ Manager/Staff เช่น Final Verifier ไม่แตะ) → `iam_propagate` ซิงก์ต่อเหมือนเดิม
  - ค่าตั้งต้นของ Role = ของตำแหน่งที่ใช้อยู่จริง (ถ้าตำแหน่งในระดับนั้นเหมือนกันหมด) กันสิทธิ์ที่ใช้อยู่หายเงียบๆ · เพิ่มเงินเดือน/บัญชีผู้ใช้ = แตะยืนยัน 2 ครั้ง
  - ตรวจโครงสร้างด้านบน: ตอนส่งงาน **Finance ยังไม่มีตำแหน่ง Manager/Staff (มีแต่ Final Verifier, Accounting ปิดอยู่) · IT Advance ยังไม่มีตำแหน่งเลย**
- test `tests/hr/perm_roles_test.py` (24)

## แก้: รายชื่อพนักงานในฟอร์ม OT / ยื่นแทน (9 ธ.ค. 2569)
- เดิมโชว์ "รหัส ชื่อ · แผนก" (เช่น MGR Shop) จนเข้าใจผิดว่าเป็นตำแหน่ง → "รหัส ชื่อ — ตำแหน่ง (แผนก ...) · สาขา..." (ไม่สังกัดสาขา = ส่วนกลาง) · ตัวเลือกว่างซ้ำ 2 บรรทัด (เลือก / เลือกพนักงาน) → เหลือบรรทัดเดียว (ot-report 1.2.1 · staff-request 1.0.2)

## ใหม่: OT Report › วิเคราะห์ช่วงเวลา OT (9 ธ.ค. 2569 · Claude Opus)
- `js/ot-report.js` 1.2.0 `analyze()`: กระจายนาที OT ที่อนุมัติแล้วลงชั่วโมงที่เกิดจริง (ข้ามเที่ยงคืนได้) → ช่วงพีค 2 ชม. · วันที่มากสุด/น้อยสุด · เวลาเริ่มค่ากลาง · สัปดาห์ของเดือน · 3 วันที่หนักสุด · สัดส่วน OT วันหยุด
  ตาราง วัน × ชั่วโมง · หลายเดือน = ตารางพีครายเดือน · นาฬิกา 24 ชม. · คาดการณ์จาก 8 สัปดาห์ล่าสุด (กี่ % ของสัปดาห์ที่วันนั้นมี OT + เวลาเริ่มที่พบบ่อย)
- Layout 2 คอลัมน์สูงเท่ากัน: ซ้าย = OT ตามแผนก + วิเคราะห์ · ขวา = ข้อเตือน + การ์ดนาฬิกา/คาดการณ์ (การ์ดสุดท้ายยืดให้เท่ากัน)
- ตัวเลขแจ้งเตือนบนเมนู (Theme prototype/owner) พื้น #ff806e ตัวขาวอ่านยาก → #C8402F (prototype-theme 1.7.4 · owner-theme 1.0.2)
- test เพิ่มใน `ot_report_test.py` (22)

## ใหม่: Payroll › Manage OT + ตรวจความเชื่อมโยงเมนูใหม่ทั้งระบบ (9 ธ.ค. 2569 · Claude Opus)
- **Manage OT** (แท็บที่ 3 ของ Payroll, `js/ot-report.js` 1.1.0): แก้ไข / ลบ / เพิ่มคำขอ OT · ตรวจกับเวลางานจริงทุกครั้ง (กะตอนลงเวลา → ตารางงาน/รูปแบบกะ, เวลาเข้า-ออก) · ปัดนาทีลงทีละ 15 เหมือนแอปพนักงาน · ต่ำกว่า OT ขั้นต่ำ = เตือน
  ซ้อนกับ OT อื่น = บันทึกไม่ได้ · ไม่ตรงเวลางาน + อนุมัติ = ต้องติ๊กยืนยัน · เดือนปิดงวด/Data Lock = แก้ไม่ได้ · ทุกการแก้บันทึกชื่อผู้แก้ใน decideNote · OT Report มีปุ่มแก้ไขในรายการรายครั้ง + ข้อเตือน OT ไม่ตรงเวลางาน
- ฐานข้อมูล (migration `20261209_ot_sync_checks.sql`, ขึ้นระบบแล้ว): `private.ot_findings()` OT อนุมัติแล้ว 45 วันที่ไม่ตรงเวลางาน → IT Monitor · `private.sr_housekeep()` ยกเลิก Staff Request ค้างของคนที่ลาออก/ถูกลบ · ทะเบียนแอป `staff_request` (AI Intelligence Network ใต้ HR)
  ตอนเปิดใช้เจอจริง 3 รายการ (ข้อมูลทดสอบ 15/20 พ.ย.: OT เลยเวลาออกงาน / ทับกะ)
- Permissions & Links (`link-web.js` 2.5.3): เดิมอ่านสิทธิ์เฉพาะคนเฉพาะแบบ JSON → คนที่มีสิทธิ์ตามตำแหน่ง/Staff Request ถูกแสดงตามค่าเริ่มต้นของระดับ (ผิด) · แก้ให้อ่าน "a,b,c" + ไม่เสนอปุ่มคืนสิทธิ์ทั้งระดับเมื่อเป็นสิทธิ์เฉพาะคน
- `it-network.js` 1.1.1 + Edge Function `it-intelligence-network`: เพิ่ม Staff Request ใต้ HR · Payroll ระบุ OT Report · `data/mod-manifest.json` มี Staff Request + แท็บ Payroll ใหม่
- test: `ot_manage_test.py` · `link_perms_test.py`

## ใหม่: Payroll › OT Report (9 ธ.ค. 2569 · Claude Opus)
- `js/ot-report.js` (ไฟล์ใหม่ ไม่แก้ mod-payroll.js): เพิ่มแท็บย่อย Payroll | OT Report · สิทธิ์ = ผู้มีสิทธิ์ `payroll` (ขอบเขตพนักงานตาม empInScope: Manager เห็นสาขาตัวเอง)
- ตัวกรอง เดือน / ไตรมาส / ตั้งแต่ต้นปี · แผนก · สถานะ · เทียบช่วงก่อน · Dashboard: OT รวม ค่า OT คนที่มี OT %ต่อค่าแรง รออนุมัติ · กราฟ แผนก/สาขา/แนวโน้ม/Top 10/วันในสัปดาห์
- ข้อเตือน: OT เกิน 36 ชม./สัปดาห์ · อัตรา OT คงที่ต่ำกว่า 1.5 เท่า · อนุมัติลดชั่วโมง · ค้างอนุมัติเกิน 3 วัน · ตารางรายคนจัดตามแผนก กดดูรายการรายครั้ง
- ตัวเลขมาจาก `calcPayroll()` ตัวเดียวกับหน้าเงินเดือน · แผนกจาก `window.deptOfEmp` (group-by-dept.js 1.0.1)
- Export ผ่าน `ReportExport.R['pay/ot']`: Excel 4 แผ่น (สรุปแผนก/รายคน/รายครั้ง/ข้อเตือน) ยอดรวมเป็นสูตร SUM (`sheet.sumCols` ใหม่ใน report-export.js 1.1.2) · PDF A4 แนวนอน "เอกสารลับ" + ช่องลงนาม HR
- payslip-pdf.js 1.0.1: ปุ่มสลิปขึ้นเฉพาะแท็บ Payroll · test `tests/hr/ot_report_test.py` (ในเครื่องที่ออกเน็ตไม่ได้ ตั้ง EXCELJS_LOCAL)

## ใหม่: จัดกลุ่มรายชื่อตามแผนก (9 ธ.ค. 2569 · Claude Opus)
- `js/group-by-dept.js` (ไฟล์ใหม่ ห่อ view เดิม ไม่แก้ mod-hr.js / mod-users.js): HR › Employees สลับ "แผนก | สาขา" · System › Users สลับ "แผนก | รายชื่อ" · ค่าเริ่มต้น = แผนก · จำค่าในเครื่อง
- แผนก = แผนกของตำแหน่ง (HR › Positions) · ไม่มีตำแหน่ง = "ไม่ระบุแผนก" ท้ายสุด · Users ที่ไม่ผูกพนักงาน = "บัญชีระบบ" · จัดตามแผนกแล้วแถวพนักงานมีป้ายสาขา (เมื่อมีหลายสาขา)
- ตำแหน่งยังโหลดไม่ได้ = แสดงแบบเดิม · test `tests/hr/group_dept_test.py`

## ใหม่: Staff Request — คำขอของพนักงานพร้อมลำดับอนุมัติ (9 ธ.ค. 2569 · Claude Opus · PR #145)
- เมนู Staff Request (People ต่อจาก Time Attendance) กดขยายมีเมนูย่อยภาษาอังกฤษ · แอปพนักงานมีปุ่ม Staff Request แยกจากแท็บเดิม · กติกาทั้งหมดดู AGENTS.md หัวข้อ Staff Request
- 6 เรื่อง: Access Request (Manager → Owner) · Employment Certificate (HR) · Salary Certificate (HR → Final Verifier) · Personal Info Update (HR, แนบได้) · Branch Transfer (Manager เดิม → Manager ปลายทาง → HR) · Resignation (Manager → HR → Owner, ต้องแนบใบลาออก ยกเว้นยื่นแทนกรณีขาดงาน)
- ยื่นแทนได้ (Manager/HR/Admin/Owner) · Access Request ขอได้เฉพาะหน้าจอที่เปิดให้ (ค่าเริ่มต้น 11 หน้าจองานประจำ ไม่รวม User Management / System Admin / Staff Request Settings / หน้าจอเฉพาะ Owner)
- อนุมัติครบ ระบบทำผลเอง: เพิ่มสิทธิ์ (มีวันหมดอายุได้) · ย้ายสาขาในวันที่มีผล · ลาออกวันถัดจากวันสุดท้าย → ปิดบัญชี/ถอน Finance/ถอนสิทธิ์เพิ่ม · แก้ข้อมูลพนักงาน (เฉพาะช่องที่อนุญาต) · หนังสือรับรองพิมพ์/PDF
- ขึ้นระบบแล้ว: migration `20261209_staff_request.sql` · Edge Function `staff-request-api` (ดู data/deploy-state.json) · ค้าง 48 ชม./ทำผลไม่สำเร็จ = IT Monitor
- ทดสอบ: `tests/staff-request/ui_test.py` · `perm_loop_test.py` · `flow_test.ts` (deno) · ทดสอบทำผลกับข้อมูลจริงแบบ rollback แล้ว
- **ยังไม่ได้ทำ: แจ้งเตือน LINE ทุกขั้น** — ต้องเพิ่มใน .gs ของเซิร์ฟเวอร์ backoffice (อ่าน `public.staff_requests` ที่เปลี่ยนสถานะ แล้วส่งหาผู้อนุมัติขั้นถัดไป/ผู้ขอ) · ตอนนี้แจ้งด้วยตัวเลขบนเมนู
- บัญชีที่ไม่ผูกพนักงาน (Owner) ไม่มี New Request / My Requests → เหลือ "Submit on Behalf" (เฉพาะเรื่องที่ยื่นแทนได้ ต้องเลือกพนักงาน) · ดูเรื่องที่ยื่นแทนใน All Requests
- เคยพลาด: ขอ P&L (เฉพาะ Owner) ได้ → อนุมัติแล้วเมนูไม่ขึ้น → ปิดแล้ว + ถอนคืน

## แก้: สร้างตำแหน่งแล้ว "กำลังบันทึก" ไม่หยุด (9 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: ตำแหน่งมีสิทธิ์ `reqadmin` ที่เซิร์ฟเวอร์ backoffice ไม่รู้จัก → บันทึกบัญชีแล้วเซิร์ฟเวอร์ตัดทิ้ง → `hr-position-perms.js` เห็นว่ายังไม่ตรง → บันทึกซ้ำทุก 0.9 วิ (และ iam_propagate ใส่กลับทุกนาที)
- แก้: `hr-position-perms.js` 1.5.1 ไม่เทียบสิทธิ์ใน `window.LOCAL_PERMS` · `staff-request-api` อ่าน `reqadmin` จากฐานข้อมูลด้วย · mock.py ตัด `reqadmin` เหมือนเซิร์ฟเวอร์จริง · test `perm_loop_test.py` (ก่อนแก้ 6 ครั้งใน 9 วิ → หลังแก้ ≤ 1)
- ทางถาวร: ให้อีก Account เพิ่ม `reqadmin` ใน permList ของเซิร์ฟเวอร์ (.gs) แล้วเอาออกจาก LOCAL_PERMS

## แก้: ตัวหนังสืออ่านไม่ออก/ชิดขอบหลายจุด + ตัวกวาดหน้าตาอัตโนมัติ (9 ธ.ค. 2569 · Claude Opus)
- ตัวเลือกหลายข้อ (`.days` — แจ้งเตือน LINE, สิทธิ์เมนูในฟอร์มผู้ใช้): app.css ให้ตัวหนังสือขาวเมื่อเลือก แต่ prototype/owner/forest เปลี่ยนพื้นเป็นเขียวอ่อน → ขาวบนเขียวอ่อน + ไม่มี padding ตัวหนังสือชนเส้น
  แก้ใน `prototype-theme.css` 1.7.3, `owner-theme.css` 1.0.1, `theme-forest.css` 1.0.2 (ไม่แตะ app.css)
- Theme forest (PC): ชื่อผู้ใช้มุมล่างเมนูซ้ายสีเข้มบนพื้นเขียวเข้ม → ขาว · แอป Owner › Permissions & Links ป้าย "ระบบทำแทนไม่ได้" สีอ่อนเกิน (`link-web.js` 2.5.2)
- **ตัวกวาดหน้าตา** `tests/hr/contrast_probe.js` + `sweep_run.py` (เปิดทุกหน้า + ฟอร์ม + แอป Owner ทุกเมนู + หน้าลงเวลา แล้ววัด contrast/ล้นกรอบ) · `theme_contrast_test.py` อยู่ใน run-tests แล้ว
  แก้ Theme/CSS ครั้งต่อไป รัน `python3 tests/hr/sweep_run.py forest prototype owner forest_owner` ก่อนส่ง

## แก้: หน้าแรกแอป Owner (2 ปุ่ม) ใน Theme Forest รูปไม่สวย (9 ธ.ค. 2569 · Claude Opus)
- เดิม `.oc-big:first-of-type` ตรงทั้งสองปุ่ม (a กับ button คนละแท็ก) → ภาพหน้าร้านเล็กซ้อนข้อความทั้งสองการ์ด · การ์ด IT ตัวหนังสือเทาบนพื้นเข้มอ่านไม่ออก
- ใหม่ตามบอร์ดออกแบบ: การ์ดจัดการร้านพื้นเขียวเข้ม + ภาพหน้าร้าน (`assets/forest/storecard.svg`) · การ์ด IT พื้นขาว + ภาพเซิร์ฟเวอร์/โล่ (`itcard.svg`) · ข้อความชิดซ้าย ภาพอยู่ล่างไม่ทับข้อความ · มือถือเรียง 1 คอลัมน์ · theme-forest 1.0.1

## แก้: IT Control Center บันทึก Theme Forest ไม่ได้ (error 500) (9 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: ตาราง `it_control_settings` มี check constraint รับแค่ classic/prototype/owner (Edge Function รับแล้ว แต่ฐานข้อมูลปฏิเสธ) → migration `20261209_it_control_theme_forest.sql` (ขึ้นระบบแล้ว)
- `js/app-scope.js` 1.0.4: เลือก "forest" ให้แอป Owner = ใช้ชุด forest_owner อัตโนมัติ (และกลับกัน) · test เพิ่มใน theme_forest_test.py
- บทเรียน: เพิ่มค่าที่บันทึกได้ใหม่ ต้องเช็ก constraint ของตารางด้วย ไม่ใช่แค่ฝั่งโค้ด

## Theme "Forest & Roast" (9 ธ.ค. 2569 · Claude Opus)
- แบบที่เจ้าของร้านอนุมัติ: บอร์ดออกแบบ claude.ai "Café Amazon Back Office — ออกแบบหน้าตาใหม่" (10 หน้าจอ รวมหน้าปลดล็อก/ตั้ง PIN)
- `css/theme-forest.css` ต่อท้ายชุดเดิม · package ใหม่ใน `js/app-scope.js` THEMES: `forest` (หลังร้าน = prototype + forest) · `forest_owner` (แอป Owner = owner-theme + forest)
- เปิดใช้ทีละ Scope ที่ Owner › IT Control Center (เพิ่มตัวเลือกใน `js/it-control-center.js` + `PACKAGES` ของ Edge Function `it-control-center`) · ค่าเริ่มต้นไม่เปลี่ยน
- ภาพประกอบ `assets/forest/` สร้างจาก `tools/forest-art.py` (หัวโมดูล 14 ภาพ · หน้าร้าน · ในร้าน · หน้าล็อก · โลโก้ · หน้าว่าง) — แก้ภาพให้แก้สคริปต์แล้วรันใหม่
- ครอบ: เมนูซ้าย · หัวโมดูล · Today (แถบหน้าร้าน + การ์ดตัวเลขพื้นขาว) · ปุ่ม/ช่องกรอก/สถานะ · แถบล่าง · หน้าเข้าระบบ · ปลดล็อก PIN หลังร้าน (#applock) + แอป Owner (#owner-lock) · การ์ดลงเวลา (cux) · หน้าว่าง · ปุ่มเสียงแจ้งเตือนเลิกใช้อีโมจิ
- ทดสอบ `tests/hr/theme_forest_test.py` (อยู่ใน tools/run-tests.sh)

## ซิงก์อัตโนมัติทุกนาที + ตัวกวาดข้อมูล + ชุดทดสอบก่อน merge (9 ธ.ค. 2569 · Claude Opus)
- เจ้าของร้าน: แก้ทีละเมนู / ต้องไล่ตรวจเอง · ต้นเหตุ: (1) ซิงก์ตำแหน่ง→บัญชี/Finance อยู่ใน `hr-position-perms.js` ทำงานเฉพาะตอน HR/Owner เปิดหน้า (2) ไม่มีตัวกวาดข้อมูลข้ามระบบ (3) ชุดทดสอบรันแค่ในเครื่อง CI มีแค่ link-check
- (1) `private.iam_propagate()` + pg_cron `iam-auto-sync` ทุกนาที (ขึ้นระบบแล้ว) — กติกาเดียวกับหน้าเว็บ + พนักงาน→บัญชี (Role/สาขา/ลาออก=ปิด) + ปิด Finance ของบัญชีที่ปิด · บันทึกการเปลี่ยนใน `iam_audit_log` (actor `system:auto-sync`) · ทดสอบแบบ rollback: Don→ผู้จัดการ, JJ ลาออก, Chacha ย้ายสาขา → ได้ครบ รอบสองไม่มีอะไรเปลี่ยน
- (2) `private.iam_sweep()` 11 ข้อตรวจ (ไม่มีบัญชี / ไม่ผูกตำแหน่ง / ตำแหน่งไม่ตั้งสิทธิ์ / บัญชีลอย / บัญชีปิดแต่ยังเข้าระบบออเดอร์ได้ / มีสิทธิ์ออเดอร์แต่เข้าไม่ได้ / สาขาไม่มีจริง / พนักงานสาขาไม่มีสาขา / BO มีสาขา / Role ไม่รู้จัก / รหัสซ้ำ) + ตัวซิงก์หยุด → `it-monitor` (Owner › IT Monitor) · ตอนนี้ไม่พบปัญหา
- (3) `tools/run-tests.sh` + `.github/workflows/regression.yml` · `tests/hr/role_contract_test.py` (Role ครบทุกรายการหน้าเว็บ) · link-check ขั้น 4ฉ (CMS_ROLES ของ hr-position-api) · แก้ตัวเลขชุดทดสอบ finance-calculations ที่ผิดมาตั้งแต่ 21 พ.ย.

## แก้: Statement ค่าใช้จ่าย เลือกช่วงแล้วไม่มีรายการ (9 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: กล่องสาขา ตัวเลือก "ทุกสาขา" / "ส่วนกลาง" ไม่ติด selected → เลือกส่วนกลางแล้วจอวาดใหม่ กล่องโชว์ "ทุกสาขา" แต่ยังกรองส่วนกลาง (เอกสารธ.ค. อยู่ B0001/B0002 → 0 รายการ) และเลือก "ทุกสาขา" ซ้ำไม่เกิด change
- แก้ `modules/finance/js/fin-pages-statement.js` v1.0.1 (+ ตัดเวลาออกจากวันที่เอกสาร กันวันสุดท้ายของช่วงหลุด) · fin-core 1.3.3 · finance-embed 1.7.2 · test `tests/finance/statement_test.mjs`

## แก้: บันทึกตำแหน่ง Final Verifier ไม่ได้ "Role ไม่ถูกต้อง" (9 ธ.ค. 2569 · Claude Opus)
- `hr-position-api` มี `CMS_ROLES` ไม่มี `verifier` (หน้าเว็บมีตั้งแต่เพิ่ม Final Verifier) → ทุกทางที่บันทึกตำแหน่งที่ Role = verifier พัง:
  ตารางสิทธิ์เมนูตามตำแหน่ง · ฟอร์มตำแหน่ง · ชุดสิทธิ์ตามแผนก/ระดับ (ใช้ save-template ตัวเดียวกัน)
- เพิ่ม `verifier` + ให้ตั้ง Role นี้ได้เฉพาะ Owner (แบบเดียวกับ admin) · deploy ฟังก์ชันชี้ SHA ใหม่แล้ว

## ชุดสิทธิ์ตาม "แผนก × ระดับ" — ใช้ได้ทุกแผนก รวมแผนกใหม่ (9 ธ.ค. 2569 · Claude Opus)
- ใหม่ `js/level-presets.js` (Settings › Permissions ต่อท้าย): แต่ละแผนก × Staff/Supervisory/Management ตั้ง Role + สิทธิ์เมนู
  เก็บ `settings.levelPresets` (JSON, key = `department_code`) · ค่าเริ่มต้นในโค้ด: OPERATIONS (MGR Shop) = ตรงกับบาริสต้า/ผู้ช่วย/ผู้จัดการร้าน · HR · Finance/IT Advance ว่างให้ Owner ตั้ง
  แผนกใหม่ขึ้นในตารางเอง (อ่าน `HR_DEPARTMENTS`) · `window.LevelPresets.presetFor(deptIdหรือชื่อ, level)`
- บันทึกชุด → ตำแหน่งที่สิทธิ์ตรงชุดเดิมอยู่ ถูก save-template ตามชุดใหม่ (ไม่ส่ง branch_scope = คงขอบเขตเดิม, คง Finance role) → ซิงก์ต่อตามปกติ
  ตำแหน่งที่ปรับเองไว้ไม่ถูกเขียนทับ ขึ้นรายการ "ไม่ตรงชุด" + ปุ่ม "ใช้ชุดนี้" · ระดับแบบอื่น (Financial Control) ไม่ผูกกับชุด
- `position-level.js` v1.1.0: เลิกผูกชุดกับ Role (บั๊ก: Role Staff ของ Finance จะได้ชุดบาริสต้า) → ใช้ แผนก + ระดับ และใส่ Role ให้ด้วย

## ระดับของตำแหน่ง (Staff / Supervisory / Management) ติ๊กสิทธิ์เมนูให้ (8 ธ.ค. 2569 · Claude Opus)
- ปัญหา: ตำแหน่ง HR แยก HR Staff / HR Manager ไม่ได้ — Role มี HR ตัวเดียว (Role = กลุ่ม ใครเห็นใคร) ส่วนช่อง "ระดับ" เป็นข้อความเปล่า ไม่มีผล
- ใหม่ `js/position-level.js` (wrap `openPosition` ของ hr-position-perms.js): ช่องระดับเป็นตัวเลือก · ค่าเดิมที่พิมพ์ไว้ (Financial Control) ยังอยู่
  เลือกระดับ/เปลี่ยน Role → ติ๊กสิทธิ์เมนูตาม `POS_LEVEL_PRESET` (HR: Staff = hr,time,schedule_view · Supervisory = + approve_time,schedule_edit · Management = ค่าเริ่มต้น HR ทั้งชุด)
  ให้ได้เฉพาะสิทธิ์ที่ผู้แก้มี · บันทึกใช้ทางเดิม (save-template → ซิงก์บัญชีผู้ใช้ + Line-Order ใน 1 นาที) · ไม่แตะ Finance role / กลุ่มพนักงาน
- `link-web.js` v2.5.1: "ระดับ ยังไม่ระบุ" บอกว่าไปตั้งที่ HR › Positions
- แยกจริงต้องสร้าง 2 ตำแหน่ง (เช่น HR Officer / HR Manager) ระดับต่างกัน — ระดับเป็นคุณสมบัติของตำแหน่ง ไม่ใช่ของคน

## ระบบ IT รองรับกลุ่มพนักงาน (7 ธ.ค. 2569 · Claude Opus)
- ใยแมงมุมคน (`js/link-web.js` v2.4.0): ช่อง "กลุ่ม" ทุกคน · Back Office/ผู้บริหารไม่มีสาขา = ถูกต้อง (เดิมขึ้น "ยังไม่ได้ระบุสาขา" เป็นข้อมูลขาด) · เตือน: Role ไม่มีกลุ่ม, Back Office/ผู้บริหารตั้งสาขาไว้, ผู้บริหารมีตารางงาน/เงินเดือน/ใบลา · บัญชีกลุ่มสาขาที่เห็นทุกสาขา บอกว่าไม่เห็น Back Office
- ใยแมงมุมโค้ด (`tools/link-check.mjs` ขั้น 4จ → data/link-graph.json): Role ในสัญญาต้องมีกลุ่ม · กลุ่มเว็บ ↔ เซิร์ฟเวอร์ (`role_groups` ใน role-contract.json; ไม่มี = เตือน "เซิร์ฟเวอร์ยังไม่มี 70_RoleGroups.gs") · ไฟล์ที่กรองด้วย inBr(สาขาพนักงาน) เอง · หน้าที่ใช้กลุ่มต้องโหลด role-groups.js
- `tools/role-contract.mjs` ดึง `ROLE_GROUP_` → `role_groups` · **หลังเซิร์ฟเวอร์ขึ้น 70 แล้วให้รันใหม่** คำเตือนจะหายเอง
- owner.html / clock.html โหลด role-groups.js · mod-dash.js guests ผ่าน empInScope
- เซิร์ฟเวอร์ (CMS-server-src `fix/role-groups` 13cacc9): ผลตรวจระบบ IT "พนักงานอยู่ในสาขาที่ไม่มีในระบบ" ไม่นับ Back Office/ผู้บริหาร + ปุ่มซ่อม "ใส่เป็นสาขา …" (ร้านสาขาเดียว) ไม่ใส่สาขาให้ HR/Final อีก + ข้อเตือนใหม่ 3 ข้อ · test `tests/role-groups-it.test.mjs`
- ทดสอบ `tests/hr/it_groups_test.py` 7/7

## แก้ต่อ: ใบลา/คำขอ/ลงเวลา ของ Back Office ยังขึ้นให้ Manager (7 ธ.ค. 2569 · Claude Opus)
- รอบ role-groups ครอบเฉพาะ "รายชื่อพนักงาน" — แถวข้อมูลที่ผูกพนักงานกรองด้วย `inBr((empById(x.empId)||{}).branch)` / `attInBr` ซึ่ง `inBr('')` ผ่านทุกสาขา → Chacha ขึ้นใน Time › Leave
- เพิ่ม `empRowIn(r)` / `rowInScope(a)` ใน `js/role-groups.js` (v1.0.1) · `attInBr` (core.js) เรียกใช้ · เปลี่ยน mod-time.js (Leave + ลาวันนี้), mod-approve.js, approve-history.js
- ทดสอบ `tests/hr/role_groups_test.py` 20/20

## กลุ่มพนักงานจุดเดียว: ผู้บริหาร · Back Office · สาขา (7 ธ.ค. 2569 · Claude Opus)
- เจ้าของร้านเจอ: แก้ทีละหน้าแล้วหลุด (Final ขึ้นหน้า Today ของ Manager) เพราะ 21 จุดตัดสินกลุ่มเอง คนละเกณฑ์ (บางที่ดู Role บางที่ดู "ไม่มีสาขา" ซึ่ง `inBr('')` ผ่านทุกสาขา)
- ใหม่: `js/role-groups.js` — `empGroup` / `viewerGroup` / `canSeeBO` / `empInScope` / `isExecEmp` · `activeEmps` (core.js) เรียกใช้ → ทุกหน้าที่ใช้ activeEmps ได้กติกาเดียวกัน
- เปลี่ยนให้ใช้: core.js · mod-hr.js · mod-payroll.js · mod-schedule.js (homeEmps ใช้กลุ่ม แทน ['manager','staff']) · duealerts.js · hr-documents.js · mod-today.js · schedule-central.js / roster-backoffice.js (แท็บ Back Office = canSeeBO แทน scope '*') · exec-exclude.js
- เซิร์ฟเวอร์: CMS-server-src branch `fix/role-groups` (ต่อจาก `fix/exec-exclude`) `gas/70_RoleGroups.gs` — คนดูกลุ่มสาขาที่ scope '*' ไม่ได้ข้อมูลเต็มของ Back Office/ผู้บริหาร (inScope_ / scopeRows_) · **ต้องให้อีก Account build + เข้ารหัส gas.enc** (รวม 68, 69, 70)
- ไม่กระทบ: Line-Order (ORDER_ROLE ครบ 6 Role · Role ใหม่ = staff), Finance (user_roles แยกชั้น), App Lock, LINE
- ทดสอบ `tests/hr/role_groups_test.py` 14/14 (7 มุมมอง × รายชื่อทำงาน/HR/เงินเดือน/Roster/แท็บ BO + หน้าจริง) · ชุดเดิมผ่าน (ui_test ข้อ "ตำแหน่งที่ยังไม่ตั้ง Role" ไม่ผ่านทั้งบน main เพราะข้อมูลทดสอบค้าง)

## แก้: Today › วันนี้ของสาขา ยังเห็น Final Verifier / Back Office (7 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: `todayRoster()` (mod-dash.js) ใช้ `inBr()` ซึ่งให้คนที่ไม่มีสาขาผ่านทุกสาขา → Manager สาขาเห็น Final + HR ขึ้น "ยังไม่ลงเวลา"
- แก้ใน `js/exec-exclude.js` (v1.0.1, wrap todayRoster): ผู้บริหารไม่ขึ้นเลย · Back Office ขึ้นเฉพาะเมื่อวันนี้ไปทำงานที่สาขา หรือคนดูเป็น Owner / คน Back Office เอง · ทดสอบ `tests/hr/today_exec_test.py`

## แก้: หน้าจอ/รูปโปรไฟล์กระพริบตลอด (บัญชีที่ไม่มีสิทธิ์ HR) (7 ธ.ค. 2569 · Claude Opus)
- ต้นเหตุ: `positions-sync.js` โหลดทะเบียนตำแหน่งทุก 0.7 วิ จนกว่าจะสำเร็จ — บัญชีที่ไม่มีสิทธิ์ HR (เช่น Manager) ได้ 403 ตลอด → ยิง API + วาดหน้าใหม่ทั้งหน้า ~10 ครั้งใน 7 วิ → รูปโปรไฟล์ถูกใส่ใหม่ทุกรอบ (กระพริบ) และเปลืองแบต/เน็ต
- แก้ (v1.1.1): จำว่า token นี้โหลดไม่สำเร็จ ลองใหม่ทุก 5 นาที (เปิดหน้า HR ยังสั่งโหลดใหม่ได้ด้วย `posEnsure(true)`) · ทดสอบ `tests/hr/flicker_test.py` (โค้ดเดิม 10 ครั้ง → ใหม่ ≤1)

## ผู้บริหารสูงสุด (Owner · Final Verifier) ไม่อยู่ในการคำนวณ + ตรวจสิทธิ์ลา (7 ธ.ค. 2569 · Claude Opus)
- เจ้าของร้านกำหนด: Owner และ Final Verifier ไม่คิดเงินเดือน ไม่จัดตาราง ไม่นับวันลา (ยังอยู่ใน HR และอนุมัติได้) · ผู้บริหาร = Role `owner` + `noClockRoles` (ค่าเริ่มต้น verifier) → `isExecEmp()` จุดเดียว
- หน้าเว็บ `js/exec-exclude.js` (ไฟล์ใหม่ wrap): `Calc.payrollEmps` (Payroll) · Time › Leave "สิทธิ์ลาที่ใช้ไป" · Schedule › Back Office · (Roster Back Office ตัด noClockRoles อยู่แล้ว)
- ตรวจสิทธิ์ลา: โควตาเดียวทั้งร้าน (ตั้งค่า: ป่วย 30 · กิจ 3 · พักร้อน 6) คำนวณให้ทุกคน · **เจอไม่ตรงกัน**: หน้าอนุมัติ/สรุปตารางถือว่าพักร้อนเกิดเมื่อครบ 1 ปี แต่ `Calc.payroll` ให้เต็มตั้งแต่วันแรก → แก้ให้ payroll ใช้กติกา 1 ปี (ทั้งหน้าเว็บ และ `69_ExecExclude.gs`)
- เซิร์ฟเวอร์: `CMS-server-src` branch `fix/exec-exclude` (`69_ExecExclude.gs` + test) — **รอเข้ารหัส gas.enc** (พร้อม `fix/clock-no-branch`) · ทดสอบหน้าเว็บ `tests/hr/exec_exclude_test.py` 7/7

## แก้: Sign out บนแอปที่ตั้งรหัสแล้ว error "ROLES is not defined" (7 ธ.ค. 2569 · Claude Opus)
- `app-lock.js` 4.6.5: ตัว wrap `logout` ยังอ้าง `ROLES` ที่ถูกลบตอนเลิกใช้รายชื่อ Role ฝั่งหน้าเว็บ (37ac878) → ใช้ `dev() && S.me` (ผูกเครื่องแล้ว = กลับหน้าใส่รหัส) · ทดสอบ `tests/applock/menu_backoffice_test.py` 6/6

## เมนูตั้งค่า "เข้าใช้งานด้วยรหัส 6 หลัก" — กดเปิดเองได้ (7 ธ.ค. 2569 · Claude Opus)
- `js/applock-menu.js` (ไฟล์ใหม่): แอป Owner › ระบบ IT › วิธีเข้าระบบ → การ์ด "เข้าใช้งานด้วยรหัส 6 หลัก (เครื่องนี้)" (ตั้ง/ยกเลิก) · หลังร้าน › My Account → "ตั้งรหัส 6 หลัก" (บัญชีที่มีชื่อผู้ใช้) · มือถือ/แท็บเล็ตเท่านั้น · ไม่เพิ่มปุ่มหน้าแรก Owner
- ใช้ได้แม้มือถือเปิดแบบเบราว์เซอร์: `owner-pwa-lock.js` 2.1.9 (`localStorage amz.owner.applock.on` → นับเป็นโหมดแอป, `optIn()`) · `app-lock.js` 4.6.4 (`amz.applock.on`, `window.AMZ_APPLOCK.setup()`, กดจากเมนู = ถามทันทีแม้เคยกด "ไว้ทีหลัง")
- การ์ดในหน้า IT ไม่ใช้ h3 (owner-fold.js ย่อ h3 อัตโนมัติ) · ทดสอบ `tests/applock/owner_menu_test.py` 7/7, `menu_backoffice_test.py` 5/5

## แอป Owner: ลบแล้วลงใหม่ ไม่ชวนตั้งรหัสปลดล็อก ต้องใส่ Authenticator ทุกครั้ง (7 ธ.ค. 2569 · Claude Opus)
- ฝั่งเซิร์ฟเวอร์ตั้งรหัสได้ปกติ (ทดสอบ devReg app=owner ผ่าน) · บันทึกการใช้งานจริงเห็น Owner เข้าระบบซ้ำที่ "หลังร้าน" 3 ครั้งใน 3 นาที = แอปไม่ได้อยู่ในโหมดแอป (standalone) → ไม่มีกลไกรหัสปลดล็อกเลย และ session หายเมื่อเปิดใหม่
- สาเหตุที่น่าเป็น: iPhone/iPad เพิ่มไอคอนแบบไม่เปิดเป็นเว็บแอป (สวิตช์ "เปิดเป็นเว็บแอป" ปิด) → เปิดใน Safari
- แก้ (`owner-pwa-lock.js` 2.1.8, `app-lock.js` 4.6.3): เปิดจากไอคอนที่มี `?src=app` (start_url ของทุก manifest) บนมือถือ = โหมดแอป · หน้า Owner บนมือถือที่เปิดผ่านเบราว์เซอร์ขึ้นแถบบอกวิธีติดตั้งที่ถูก · PC ไม่เปลี่ยน · ทดสอบ `tests/applock/owner_lock_test.py` 5/5

## Schedule › Roster: ตารางงาน Back Office รายเดือน (7 ธ.ค. 2569 · Claude Opus)
- `js/roster-backoffice.js` (ไฟล์ใหม่ ต่อท้าย view ของ Roster ไม่แก้ `mod-schedule.js`): ตารางรายวันของคนไม่สังกัดสาขา (ใช้ `isCompanyLevel` ชุดเดียวกับทั้งระบบ) ใต้ตารางสาขา
- กติกาเดิมคงไว้: เห็นเฉพาะคนที่ดูแลทุกสาขา (`allBranch`) · ไม่นับในกำลังคนสาขา · บันทึก `schedule.branch = ''` · Role ใน `noClockRoles` (Final Verifier) ไม่แสดง · ตัวเลือกกะ = กะกลาง (ไม่ผูกสาขา) ถ้าไม่มีใช้ทุกกะ
- ปุ่มลงทะเบียนที่ `ACT` โดยตรง (หมายเหตุ: `mod.acts` ที่เพิ่มหลัง `defMod` ไม่ถูกเรียก — defMod รวม acts ไปแล้ว) · ทดสอบ `tests/hr/roster_bo_test.py` 9/9

## Final Verifier ไม่ได้รับงาน + ตัวเลขรออนุมัติ + ลงเวลาคนไม่สังกัดสาขา (7 ธ.ค. 2569 · Claude Opus)
- **ต้นเหตุงานไม่วิ่งไปผู้ตรวจสุดท้าย**: Final Verifier (E004) เป็น Role `verifier` ที่ "ไม่มีตำแหน่ง" (`js/role-no-position.js`) แต่สิทธิ์ Finance เดิมได้มาจากตำแหน่ง → ตำแหน่งว่าง = ซิงก์ปิดสิทธิ์ verifier ทิ้ง (23 พ.ย.) → ไม่มีผู้ตรวจที่ใช้งานอยู่ คำขอค้างที่ `owner_approved`
  - แก้ `hr-position-api` (v7 deploy แล้ว ปัก `3d81309`): Role ที่ไม่มีตำแหน่งได้บทบาท Finance ตาม Role (`ROLE_FIN = { verifier: 'verifier' }`, `granted_by = 'role:verifier'`, ให้ได้เฉพาะ Owner) · แถว `role:` ปิดได้เฉพาะเมื่อหน้าเว็บส่ง `cms_role` มา (หน้าเว็บรุ่นเก่าปิดไม่ได้) · `hr-position-perms.js` ส่ง `cms_role`
  - ข้อมูลจริง: เปิดสิทธิ์ verifier ของ E004 กลับ (`granted_by='role:verifier'`)
- **ตัวเลขรออนุมัติ**: เมนู Finance / เบิก–เคลียร์ / รออนุมัติ ขึ้นตัวเลขตั้งแต่ยังไม่เปิด Finance (ใช้ข้อมูลกระดิ่ง `WorkInbox`) · "รออนุมัติ" รวมการเคลียร์ที่รอ Owner อนุมัติ + หน้า รออนุมัติ มีส่วน "เคลียร์ค่าใช้จ่าย รออนุมัติ" (`finance-embed.js` 1.3.6, `fin-pages-main.js` 1.1.2)
- **ได้สิทธิ์ Finance แล้วแต่กดเข้าไม่ได้**: `finance-embed.js` จำคำตอบ "ไม่มีสิทธิ์" ทั้ง session → คนที่เพิ่งได้สิทธิ์ (Final Verifier) ไม่เห็นเมนู Finance จนกว่าจะออกจากระบบ · ตอนนี้จำแค่ 2 นาที (อยู่ในหน้า #fin = 15 วิ) · v1.3.7
- **ลงเวลา (คนไม่สังกัดสาขา)**: หน้าเว็บปล่อยผ่านแล้ว แต่เซิร์ฟเวอร์ `locateBranch_` ยังบล็อก → `68_ClockNoBranch.gs` ใน CMS-server-src (ทดสอบ `tests/clock-no-branch.test.mjs`) · **ต้องเข้ารหัสเป็น `server/gas.enc` ก่อนถึงจะมีผล**

## ตารางงาน/กะ ของตำแหน่งที่ไม่ใช่พนักงานสาขา (7 ธ.ค. 2569 · Claude) — PR #89

**กติกาที่เจ้าของร้านกำหนด (อย่าเปลี่ยนโดยไม่ถาม)**
- ตำแหน่งระดับบริษัทไม่สังกัดสาขา → **ไม่เข้าตารางงานของสาขา** และไม่ถูกนับใน "คนที่ต้องการต่อกะ"
- **ลงเวลาเฉพาะตอนไปสาขา** — ไม่ต้องมีกะทุกวัน เว้นวันที่ไม่เข้าสาขาไว้ได้ ไม่ถือว่าขาดงาน
- **เวลาทำงานกำหนดรายตำแหน่ง ไม่เหมือนกัน** — HR, Finance, IT Advance คนละเวลา
- **Final Verifier ไม่มีกะ ไม่มีตารางงาน** (ทำงานตามรอบเอกสาร) → เว้นว่างทั้งแถว = ถูกต้องแล้ว
- `FINAL_VERIFIER` ตั้ง `status='active'` แล้ว (เจ้าของสั่ง) ขอบเขต `cms=all · finance=all`

**ไม่ต้องสร้างกลไกใหม่** — ของเดิมรองรับอยู่แล้ว ใช้ตามนี้:
- กะของตำแหน่งระดับบริษัท = สร้างกะที่ Schedule › Shifts แล้ว**เว้นช่อง "ใช้ที่สาขา" ว่าง** (ว่าง = ทุกสาขา)
- กะประจำสัปดาห์รายคน = ตาราง `รูปแบบกะ` ผูก `empId` ไม่ผูกสาขา อยู่แล้ว
- ไม่โผล่ในตารางงานสาขา = ได้เองเพราะ `branch` ว่าง (`homeEmps()` กรอง `e.branch === b`)

**ช่องว่างเดียวที่ต้องแก้โค้ด** — `pPatterns()` กรองคนด้วย `e.branch === b` คนที่ไม่สังกัดสาขา
จึงไม่โผล่ในหน้าไหนเลย ตั้งกะประจำสัปดาห์ให้ไม่ได้
→ ไฟล์ใหม่ `js/schedule-central.js` ต่อตาราง "ส่วนกลาง — ไม่สังกัดสาขา" ท้ายแท็บ Shift Patterns
  wrap view เดิม ไม่แก้ `mod-schedule.js` · ใช้ `data-a="patCell:"` → `patTap` → `patSave` ชุดเดิมทั้งหมด
  ถอนออกได้ด้วยการลบ `<script>` บรรทัดเดียวใน `index.html`

**ยังไม่ได้ทำ (รอตัวเลขจากเจ้าของร้าน)**: เวลาทำงานจริงของแต่ละตำแหน่ง — ต้องไปสร้างกะเองที่ Shifts
**เตือน**: ฝั่งเซิร์ฟเวอร์ (`gas.enc`) เป็นตัวคิด `my.plan` / การลงเวลา / OT — แก้ไม่ได้จาก repo นี้
ถ้าต้องการให้ "ไม่มีกะ = ไม่ฟ้องขาดงาน" บังคับที่เซิร์ฟเวอร์ ต้องขอไฟล์ .gs จากเจ้าของก่อน

## แก้ข้อมูล org. ให้ตรงทุกชั้น (7 ธ.ค. 2569 · Claude) — PR #89

ต่อจาก #88 (โค้ด) รอบนี้แก้ **ข้อมูลที่ค้างอยู่** ครบทุกชั้น เจ้าของร้านสั่งให้แก้ให้วิ่งตาม org. flow

### แก้แล้ว — ข้อมูล (bump `sheets.ver` ทั้ง 2 ชีตแล้ว)
| ชีต / ตาราง | แถว | เดิม | ใหม่ |
|---|---|---|---|
| `พนักงาน` | r6 `verifier` | `branch=B0001`, `branchAccess=''` | `branch=''`, `branchAccess='*'` |
| `พนักงาน` | r7 `hr` | `branch=B0001`, `branchAccess=''` | `branch=''`, `branchAccess='*'` |
| `ผู้ใช้ระบบ (Users)` | r6 `fv_finalve` | `branch=B0001`, `branchAccess=''` | `branch=''`, `branchAccess='*'` |
| `it_position_permissions` | HR · FINAL_VERIFIER (app `finance`) | `branch_scope='assigned'` | `'all'` (ให้ตรงกับ app `cms`) |

ตรวจหลังแก้: ทั้ง 9 แถว (พนักงาน + ผู้ใช้ระบบ) ผ่านกฎ staff/manager ต้องมีสาขา · นอกนั้นต้องว่าง+`*`
`scopes_match` ทุกตำแหน่งเป็น true · `public.staff` ฝั่ง Line-Order ไม่กระทบ (owner + 2 staff + 1 manager เดิม)

### แก้แล้ว — โค้ด
- `mod-hr.js` / `mod-users.js`: ระดับบริษัทที่ยังไม่ได้เลือก "ดูแลสาขา" → ตั้ง `branchAccess='*'` ให้เอง
  **ถ้าเลือกเฉพาะบางสาขาไว้แล้วจะไม่ถูกทับ** (ตรงกับ help เดิม "HR ที่ดูแลเฉพาะบางสาขา")
- `mod-users.js` ป้ายในการ์ด: เงื่อนไข "ทุกสาขา" เลิกเช็ก `role==='hr'` ตายตัว → ใช้ `roleIsCompany()` ชุดเดียว
  Final Verifier และ Role ระดับบริษัทที่เพิ่มในอนาคตจึงแสดงถูกเองโดยไม่ต้องตามแก้

### ค้างอยู่ — ต้องให้เจ้าของร้านตัดสิน (ไม่เดาแทน)
1. **แผนก IT Advance ไม่มีตำแหน่งเลย** (`hr_positions` มีแต่ Finance 2 · HR 1 · MGR Shop 5)
   → Role `admin` ไม่มีตำแหน่งให้ผูก ถ้าจะเพิ่มต้องตั้งชื่อตำแหน่งกับชุดสิทธิ์เอง
2. **`ACCOUNTING` (Finance) สถานะ `inactive`** → ผูกคนเข้าตำแหน่งนี้ไม่ได้ (`mod-hr.js` onSave ฟ้อง "กรุณาเลือกตำแหน่งที่ Active")
   ตั้งใจปิดไว้หรือตกค้าง ยังไม่ทราบ
3. `FINAL_VERIFIER` `inactive` — **อันนี้ถูกแล้ว** ตั้งใจ ไม่ใช่ตำแหน่งงาน (ดู `js/role-no-position.js`)

### หนี้เก่าที่เจอระหว่างทาง (ยังไม่แก้)
`js/mod-settings.js` มีข้อความ UI อ้าง Google อยู่ ("ตรวจสิทธิ์ที่ฝั่ง Google ทุกครั้ง", "ไฟล์ Google Sheet แยกตามระบบ",
"URL ของ Apps Script Web App") — ขัดกับกติกาใน AGENTS.md แต่เป็นข้อความเดิม ไม่ใช่ของใหม่

## Role ไหนอยู่ใต้สาขา Role ไหนไม่อยู่ (7 ธ.ค. 2569 · Claude) — PR #87

เจ้าของร้านสร้าง HR 1 คน แล้วระบบจับไปอยู่ใต้ "สาขาตลาดทวีสมาน" เอง สั่งให้ตรวจ Role ทุกครั้งที่บันทึก

**กติกาที่ตั้งไว้ — อย่าเปลี่ยนโดยไม่ถามเจ้าของ**

| ระดับ | Role | สาขาประจำ |
|---|---|---|
| **อยู่ใต้สาขา** | `staff` (หน้าร้าน) · `manager` (Manager สาขา) | **ต้องมี** |
| **ระดับบริษัท** | `owner` · `admin` (IT) · `hr` (บุคคล/เงินเดือน) · `verifier` (Final Verifier) | **ต้องว่าง** = ทั้งบริษัท เห็นทุกสาขา |

รายการเดียวที่ต้องแก้เวลาเพิ่ม Role ใหม่: `BRANCH_ROLES` ใน `js/hr-position-perms.js`
อยู่ใต้สาขาให้ใส่ในรายการ นอกนั้นถือเป็นระดับบริษัทเอง (ปลอดภัยกว่า เพราะ Role ใหม่มักเป็นระดับบน)

**ต้นเหตุจริงของบั๊ก** — ไม่ใช่เรื่องขอบเขตตำแหน่งอย่างเดียว:
`mod-hr.js` → `onSave` มีบรรทัด `if (!v.branch) v.branch = oneBranch();` เติมสาขาที่กำลังเปิดอยู่ให้เสมอ
เมื่อช่องสาขาว่าง ทุกคนจึงถูกยัดสาขาปัจจุบัน แม้ตำแหน่งจะตั้งขอบเขตเป็น "ทุกสาขา" ไว้แล้วก็ตาม
ร่างผู้ใช้ใน `mod-users.js` ก็เติม `oneBranch()` ให้เหมือนกัน จึงต้องตรวจทั้ง 2 ที่

**ลำดับการตัดสิน** (`isCompanyLevel(e, role)` ใน `js/hr-position-perms.js`):
1. ตำแหน่งตั้ง "ขอบเขตสาขา = ทุกสาขา" ใน Position Permissions → ระดับบริษัท (ชนะก่อน)
2. ไม่เข้าข้อ 1 → ตัดสินจาก Role ตามตารางข้างบน
3. ไม่มี Role เลย → ถือว่าอยู่ใต้สาขา (พฤติกรรมเดิม)

`orgMismatch(e, role)` เตือนเมื่อ Role กับขอบเขตตำแหน่งขัดกัน — **เตือน ไม่บล็อก** เพราะขอบเขตตำแหน่งเป็นค่าที่ตั้งใจตั้ง

**งานค้างของเจ้าของร้าน**: หลัง merge #87 ให้เข้า HR › พนักงาน › Chacha กดบันทึกอีกครั้ง
สาขาจะเปลี่ยนเป็น "ทั้งบริษัท" (ไม่ได้ไปแก้แถวใน `backoffice` ตรง ๆ ตามกติกาใน AGENTS.md)
หน้า Users แสดง "ทั้งบริษัท" ให้ถูกตั้งแต่ก่อนบันทึกใหม่แล้ว เพราะอ่านจาก Role

## จัดโครงเมนูและสิทธิ์ตามผังองค์กร (7 ธ.ค. 2569 · Claude) — PR #81 #82 #83

เจ้าของสั่งให้ระบบเดินตาม flow องค์กร ล้อกับสิทธิ์ที่ได้รับ และจัดกลุ่มเมนูให้ไม่ต้องแก้ไปมาในอนาคต
แยก PR ต่อเฟส ย้อนกลับได้ทีละเฟส · **PR ซ้อนกัน: #82 base = #81 · #83 base = #82** merge ตามลำดับ

### เฟส 0 — PR #81 แก้ของที่พังอยู่ (ไม่ย้ายเมนู)
1. **เมนู "สาขา" ไม่เคยขึ้นเลย** — `owner-branches.js` ยึด `a[data-oc="home"]` ซึ่งไม่มีใน nav ของ `owner.js` และไม่มีไฟล์ไหนสร้าง เปลี่ยนมาวางต่อจาก IT Control Center
2. **หน้า "ทางเข้าระบบ" (`ocHome`) เข้าไม่ถึง** — มีโค้ดครบรวมลิงก์แท็บเล็ตประจำสาขา เพิ่ม `'home'` เป็นรายการแรกของ nav (ห้ามขึ้นหน้าแรก กติกา 2 ปุ่ม)
3. **2 ไฟล์แย่งกันหน้าแรก** — `order-link.js` เลิกเติม 2 ปุ่มออเดอร์ที่ `owner-landing.js` ลบทิ้งทุก render
4. **แถบเมนูมือถือตรึง `repeat(7,1fr)`** ทั้งที่เมนูมี 10 รายการ → นับจำนวนจริงผ่าน `--oc-nav-n` + เลื่อนข้างได้ (ต้องแก้ก่อนเฟส 2)

### เฟส 1 — ข้อมูล ไม่แตะโค้ด (ทำเสร็จในฐานข้อมูลแล้ว)
- สร้าง `org_organizations` = **PJD WIN** (เดิมว่าง 0 แถว ทั้งที่แผนกมีคอลัมน์ชี้หา)
- แผนกตรงผังจริง: **Finance · HR · IT Advance · MGR Shop** (เดิม `OPERATIONS`) · `FINANCE_ACCOUNTING` ที่ซ้ำถูกตั้ง `inactive` ไม่ลบ
- ซิงก์ `hr_positions.department` ให้ตรงกับชื่อจาก FK `department_id` (เลิกให้ 2 ที่ไม่ตรงกัน)
- ตั้งแม่แบบสิทธิ์ตามตำแหน่งครบ 7 ตำแหน่ง สถานะ `active` (ตัวอ่านใน `hr-position-perms.js` กรอง `status='active'` เท่านั้น)
- ขอบเขตสาขา: `all` ให้ Finance/Final Verifier · `assigned` ให้ 5 ตำแหน่งหน้าร้าน
- **ผลกับคนจริง: Don กับ JJ (บาริสต้า) ไม่เห็นเมนู Inventory อีก** — ตามที่เจ้าของสั่งตัด `stock` ออกจาก staff ทำผ่านแม่แบบตำแหน่งจึงไม่ต้องรอไฟล์ `.gs` · Pae (ผู้จัดการร้าน) ได้สิทธิ์เท่าเดิม
- **แผนก HR · IT Advance · Finance ยังไม่มีตำแหน่งเลย (0)** — ตำแหน่งที่ใช้งานทั้ง 5 สังกัด MGR Shop ทั้งหมด ต้องให้เจ้าของตั้งชื่อตำแหน่งก่อน

### เฟส 2 — PR #82 จัดกลุ่มเมนู + ซ่อนของซ้ำ
ไฟล์ใหม่ **`js/menu-arrange.js`** ไฟล์เดียว · **ซ่อนไม่ลบ** เอา `<script>` ออกจาก `index.html` คือย้อนกลับทั้งหมด
- กลุ่ม 6 → 5: (ภาพรวม) · People · **ร้าน** (สต็อก+ออเดอร์) · **Finance** (บัญชี+ปิดเดือน) · System
- ซ่อน: System Admin › Health Check + System Info · Settings › Branches · Design · รายชื่อผู้รับใน LINE Alerts · ตารางสิทธิ์ตามตำแหน่งใน Settings › Permissions
- **ซ่อนรายชื่อผู้รับ LINE แก้บั๊กไปด้วย**: `mod-notify.js` hardcode ป้ายชื่อเหตุการณ์ไว้ 4 ตัว เหตุการณ์ `pay` จึงขึ้นเป็นคำดิบ
- **Audit Log ไม่ซ่อน** (ที่เก็บถาวร) · ที่ซ่อนคือ "เหตุการณ์" ในแอป Owner ซึ่งเป็นหน้าต่าง 6 ชม. ของข้อมูลชุดเดียวกัน
- **ปิดเดือน (Freeze) ย้ายไปกลุ่ม Finance** เป็นโมดูล `fz` · `perm: ['pnl']` ตัวเดียว **ไม่ใส่ `sales`** เพราะ `sales` เป็นค่าเริ่มต้นของ manager ผู้จัดการร้านจะปิดเดือนได้ ซึ่งไม่ตรงที่เจ้าของสั่ง (Finance ขึ้นไป)
- แอป Owner: เรียง nav ตามกลุ่มงาน (ทางเข้า → เฝ้าระบบ → ตั้งค่าระบบ → ใยแมงมุม) ถอด "เหตุการณ์" ออกจากเมนู โค้ดยังอยู่ เข้าได้ทาง `#events`
- แก้ข้อความสอนทาง 27 จุดตอนแสดงผล (`link-web.js` 14 จุดเป็นหลัก — หน้าใยแมงมุมคนที่บอกผู้ใช้ว่าไปแก้ที่ไหน)
- **ไม่ซ่อน Tools และ Settings › Data & Connection** เพราะแอป Owner ไม่มีทางเรียกคำสั่งนั้น (`API.write({op:'tool'})` คนละชุดกับ `ocCall()`) ซ่อนตอนนี้คือหายไปเลย ไม่ใช่ย้าย
- `tools/link-check.mjs` จับได้ 2 ข้อตอนแรก (เมนู `fz` ไม่มีที่อยู่แบบที่ตัวตรวจเห็น + manifest ไม่ตรง) แก้แล้วทั้งคู่ · ต่อเมนูด้วย `.push('fz')` แยกบรรทัดเพื่อให้ตัวตรวจเห็น

### เฟส 3 — PR #83 ขอบเขตสาขาตามตำแหน่ง
แยกสิทธิ์ 2 แกน: **หน้าที่** (เห็นเมนูอะไร → `perms`) กับ **พื้นที่** (เห็นข้อมูลสาขาไหน → `scope`)
กลไกแกนที่ 2 มีอยู่แล้ว: `core.js:47` คือ `allBranch = () => S.me.scope === '*'` **ไม่ผูกกับ Role เลย** ที่ขาดคือไม่มีหน้าจอตั้งค่าและตำแหน่งไม่ได้เป็นตัวกำหนด
- **`hr-position-api` เป็น Edge Function ไม่ใช่ `gas.enc`** ซอร์สอยู่ที่ `supabase/functions/hr-position-api/index.ts` ปักที่ commit SHA ผ่าน jsDelivr
- `save-template` รับ `branch_scope` · **ไม่ส่งค่ามา = ไม่แตะค่าเดิม** (หน้าเว็บรุ่นเก่าบันทึกได้โดยขอบเขตไม่ถูกรีเซ็ต) · แถว `finance` คงขอบเขตเดิม
- **การ์ด `checkScope`** (เจ้าของอนุมัติ): ตั้ง `'all'` ได้เฉพาะผู้ที่ตัวเองดูแลทุกสาขา · ลดกลับเป็น `'assigned'` ได้เสมอ
- หน้าเว็บ: ช่อง "ขอบเขตสาขา" ใน HR › Positions · ตัวเลือก "ทุกสาขา" โผล่เฉพาะคนที่ `allBranch()` หรือตำแหน่งนั้นตั้งไว้แล้ว
- ซิงก์ต่อถึงคน: ตำแหน่ง `'all'` → ตั้ง `branchAccess = '*'` (คอลัมน์ "ดูแลสาขา" ในชีตผู้ใช้) ซึ่ง `allBranch()` อ่านอยู่แล้ว
- `'assigned'` **ไม่แตะค่าเดิมของผู้ใช้** เป็นการไม่ให้สิทธิ์ ไม่ใช่เพิกถอนสาขาที่เจ้าของมอบไว้รายคน

> **ต้อง deploy `hr-position-api` ให้ชี้ SHA ใหม่หลัง merge** ไม่งั้นโค้ดฝั่งเซิร์ฟเวอร์ไม่มีผล
> ยังไม่ deploy เพราะ commit อยู่บน branch — ถ้า squash-merge แล้ว commit ถูก GC จะทำให้ jsDelivr หาไม่เจอและฟังก์ชันล่ม

### ยังค้าง ต้องมีไฟล์ `.gs` หรือการตัดสินใจของเจ้าของ
- **5 คีย์สิทธิ์ที่ไม่มี Role ไหนได้เลย**: `dash` `pnl` `settings` `approve_stock` `it` — ต้องแก้ `DEFAULT_PERMS` ให้ตรงกันทั้ง `mod-settings.js` และฝั่งเซิร์ฟเวอร์ (ใน `gas.enc`) **ยังไม่แตะทั้งสองฝั่ง** เพื่อไม่ให้ค่าไม่ตรงกัน
  - `pnl` จำเป็นต่อเมนู "ปิดเดือน" ใน PR #82 — ตอนนี้มีแต่ Owner ที่เข้าได้
  - `it` ถูกเช็กใน `it-rum.js` และ `users-purge.js` แต่ไม่มีใน `DEFAULT_PERMS` และไม่มีโมดูลไหนประกาศ จึงมอบให้ใครไม่ได้เลย
- **ตัด `stock` ออกจาก staff ระดับค่าเริ่มต้นทั้งระบบ** — ทำที่ตำแหน่งแล้ว (ครอบคลุมคนที่มีตำแหน่ง) ส่วนค่าเริ่มต้นรวมแก้ได้ที่ Settings › Permissions ติ๊กออก 1 ครั้ง (บันทึกลง `S.settings.perms` ซึ่งทับ `DEFAULT_PERMS`) **ไม่ต้องแก้โค้ด ไม่ต้องรอไฟล์ `.gs`**
- **แอป Owner ไม่มีสิทธิ์ย่อยเลย** — `owner.js` ไม่เรียก `can()` กั้นเมนู ใครเข้าได้เห็นทุกเมนู · **ยังไม่ทำการกั้นเพราะ IT Advance ยังไม่มีคน** กั้นตอนนี้เสี่ยงล็อกเจ้าของออกโดยไม่ได้ประโยชน์
- ตั้งชื่อตำแหน่งของ HR / IT Advance / Finance เพื่อให้ขอบเขต "ทุกสาขา" มีคนใช้งานจริง
- `js/mod-hr.js:12` ฝัง URL ของ `hr-position-api` ไว้ในไฟล์ (AGENTS.md ให้อ่านจาก `js/config.js`) — หนี้เก่า ยังไม่แก้รอบนี้

## ลืม PIN → รับรหัสทาง LINE (22 พ.ย. 2569 · Claude) — แทนรหัสทางอีเมล
- **ผู้ใช้ใหม่**: Owner/Admin สร้างผู้ใช้ → ได้รหัสเปิดใช้งาน 6 หลัก (ใช้ได้ 7 วัน) → พนักงานกด "เข้าใช้งานครั้งแรก" ตั้ง PIN เอง (เดิม ไม่เปลี่ยน)
- **ลืม PIN**: ปุ่ม "ลืม PIN? ขอรหัสทาง LINE" (`js/line-reset.js` แทน `email-otp.js` ซึ่งเลิกโหลดแล้ว) ขึ้น**เฉพาะเมื่อรหัสที่พิมพ์ผูก LINE แล้ว** (ถามเซิร์ฟเวอร์ `lineResetCheck`)
  อยู่ที่: หลังร้าน Sign in (PC/มือถือ/iPad) · หน้าลงเวลา (ขั้นใส่รหัส และขั้นใส่ PIN) · ปุ่ม "ลืมรหัส" ของแอปล็อกเครื่องพากลับมาหน้าเหล่านี้ · ไม่แสดงใน LINE/LIFF และหน้า Owner
- เซิร์ฟเวอร์ `61_LineReset.gs` (ใน gas.enc): `lineResetCheck` / `lineResetSend` / `lineResetVerify` — รหัส 6 หลัก ใช้ได้ 10 นาที ผิดได้ 5 ครั้ง ขอได้วันละ 5 ครั้ง ห่าง 1 นาที ส่งไป LINE ID ที่ผูกไว้เท่านั้น
  **ไม่รวม** Owner/Admin และบัญชีที่ตั้ง Authenticator / Passkey / ยืนยันใน LINE (ต้องให้ Owner กด "รีเซ็ตรหัส") · คนไม่ผูก LINE → ให้ Owner/HR รีเซ็ตรหัส
- `otpSend` / `otpVerify` (อีเมล) ถูกปิด ตอบข้อความให้ใช้ LINE · ไม่ต้องตั้ง `RESEND_API_KEY` อีกต่อไป
- ต้นฉบับ `.gs` ยังอยู่นอก repo (repo นี้ Public) — อย่า commit `.gs` ลงที่นี่ · แก้ logic ฝั่งเซิร์ฟเวอร์ต้องขอซอร์สจากเจ้าของ/repo private แล้วเข้ารหัส `gas.enc` ใหม่

## ส่งต่อให้ AI ตัวถัดไป (22 พ.ย. 2569 · Claude) — อ่านก่อนเริ่ม
- เริ่มทุกครั้ง: `git pull --rebase` → อ่าน `AGENTS.md` + ไฟล์นี้ → ทำงานบน branch ใหม่ → เปิด PR ให้เจ้าของกด merge (merge main ผ่าน API ไม่ได้) → รายงาน commit SHA + รายการไฟล์ที่เปลี่ยน
- เปิด PR จาก Claude Code: `gh pr create` ใช้ไม่ได้ (GraphQL ถูกบล็อก) ให้ใช้ `gh api repos/Centralized-Store-Management-System/CMS/pulls -f title=… -f head=… -f base=main -F body=@ไฟล์`
- **ซอร์สฝั่งเซิร์ฟเวอร์ (อ่าน/แก้ง่าย)**: อยู่ใน repo **Private** `Centralized-Store-Management-System/CMS-server-src` (`gas/*.gs` + `tools/build.mjs` + ทดสอบ + README ขั้นตอนแก้) — ตรงกับ `gas.enc` หลัง PR #35 · แก้ที่นั่น → build → เข้ารหัส → PR `server/gas.enc` ใน repo นี้ · ห้ามเปลี่ยน repo นั้นเป็น Public
- **ซอร์สฝั่งเซิร์ฟเวอร์ (สำรอง)**: `server/gas.enc` ก็คือซอร์ส `.gs` ทั้งหมดที่เข้ารหัสไว้ — ถ้า repo private ไม่มี ก็กู้ได้ ถ้ามีสิทธิ์อ่านกุญแจ `CODE_KEY` (อยู่ใน `backoffice.kv` ns `props` ห้ามใส่ใน repo/log/แชต) ใช้ `tools/gas-crypt.mjs`:
  `CODE_KEY=… node tools/gas-crypt.mjs decrypt server/gas.enc <ที่นอก repo>/all.gs` → แก้ → `… encrypt <ที่นอก repo>/all.gs server/gas.enc` (ถอดกลับเทียบ + ตรวจ syntax ให้เอง) แล้วส่ง PR · **ห้าม commit ซอร์สที่ถอดแล้วลง repo นี้ (Public)** · ซอร์สในไฟล์เดียวต่อกัน คั่นด้วย `// ===== ชื่อไฟล์.gs =====` (ไฟล์ละบรรทัดเดียว บีบแล้ว) · เพิ่มฟีเจอร์ = เพิ่มไฟล์ใหม่ก่อน `zz_overrides.gs`
- ทดสอบฝั่งเซิร์ฟเวอร์ได้โดยไม่แตะระบบจริง: ใช้ `compileGas` + `createRuntime` จาก `server/runtime.js` กับ store จำลองในหน่วยความจำ (เซ็ตค่า `BOOK_core`/`BOOK_hr` ในprops, ชีตมี 2 แถวหัว: ป้ายชื่อ + คีย์ ข้อมูลเริ่มแถว 3)
- ตรวจหน้าจอ: PC 1440 · iPad 820 · iPhone 390 ทั้งหน้าหลังร้าน (`index.html`) และหน้าลงเวลา (`clock.html`) · บางหน้าจอแสดงสิทธิ์/เมนูไม่เหมือนกันตาม Role
- **สถานะ PR เก่า (ตรวจ 22 พ.ย. 2569 — ยังไม่ได้ merge/ปิดอะไร รอเจ้าของตัดสินใจ)**
  - #19 Finance ความปลอดภัยเคลียร์ค่าใช้จ่าย (draft): **main ทำครบแล้วทุกข้อ** (ยอดจ่าย/บัญชีคู่รายการ, migration RLS, Manager เห็น/เคลียร์ได้เฉพาะสาขา = `canSee`/`canManage` ใน `expense-clearances.ts`) — branch ล้าหลัง → ปิดได้ (ตรวจ 22 พ.ย. 2569 รอบสอง แก้ข้อสรุปเดิมที่ว่า "ส่วนสาขายังไม่เข้า" ซึ่งผิด)
  - #5 เครื่องมือ deploy/PWA อัปเดต: ซ้ำกับ `js/app-update.js` + `sw.js` ที่อยู่ใน main แล้ว และแก้ `sw.js` หนัก → น่าจะปิด
  - #1 (draft) Theme International: แก้ `index.html`/`clock.html`/`theme.js` ตรงๆ ขัดกติกา Theme แยกตาม Scope ผ่าน IT Control Center → น่าจะปิดหรือทำใหม่เป็นไฟล์ Theme ของตัวเอง
  - #3 telemetry Login/PIN: rebase แล้วเป็น **PR #39** (เก็บกติกาจอดับของ main + วัดขั้นตอนเข้าระบบ ไม่เก็บ PIN/token/ชื่อผู้ใช้) → ปิด #3 เมื่อ merge #39 · ต้องลองบนเครื่องจริงว่าไม่ช้าลง
  - #4 IT dashboard แท็บ + กระดิ่ง: rebase แล้วเป็น **PR #38** → ปิด #4 เมื่อ merge #38 · ระวัง: ป้ายปกติ/ผิดปกติตัดสินจากการค้นข้อความด้วย regex ตรวจกับของจริงก่อนเชื่อสี

## แก้: สลิปโอนสำเร็จ แต่ LINE ตอบว่าตรวจไม่ผ่าน (23 พ.ย. 2569 · Claude)
- อาการ: ลูกค้าโอนเงินสำเร็จ แต่ LINE OA ตอบ "ระบบตรวจสอบไม่สำเร็จชั่วคราว กรุณาส่งสลิปอีกครั้ง" / "ไม่ผ่านการตรวจสอบ" · ส่งสลิปซ้ำก็เจอเหมือนเดิม
- **ต้นเหตุ 2 ข้อ (คนละชั้น)**
  1. ธนาคาร (โดยเฉพาะกรุงเทพ) เผยแพร่รายการโอนช้ากว่าสลิปหลายสิบวินาที → EasySlip ตอบ `SLIP_PENDING` / `SLIP_NOT_FOUND` (HTTP 404) · โค้ดเดิมนับว่าเป็น "สลิปผิด" แล้วปฏิเสธทันที
  2. `matchedAccount` จะมีก็ต่อเมื่อผูกบัญชีรับเงินไว้ในแดชบอร์ด EasySlip แล้วเท่านั้น · โค้ดเดิมถือว่า "ไม่มีบัญชีผู้รับให้เทียบ" = "บัญชีผู้รับไม่ตรง" → ปฏิเสธเงินที่ลูกค้าโอนมาแล้ว
- **หลักการใหม่: ข้อมูลไม่ครบ ≠ สลิปปลอม** — แยกผลเป็น 3 ทางแทน 2 ทาง
  - `rejected` เฉพาะที่ EasySlip บอกชัด (สลิปซ้ำ / ยอดไม่ตรง / `isAccountMatched===false` / สลิปไม่ถูกต้อง / วันเวลาโอนผิด)
  - `needs_review` เมื่อสลิปจริงแต่ข้อมูลไม่พอให้ยืนยันแทนคน → **รอร้านกดยืนยัน ไม่ตัดเงินลูกค้าทิ้ง**
  - `matched` เฉพาะตอนครบทุกด่าน (ยอดตรง + บัญชีผู้รับตรง + เลขอ้างอิง + กันสลิปซ้ำ)
- **ยิง EasySlip ซ้ำเองเมื่อธนาคารยังไม่เผยแพร่** (ไม่ไล่ลูกค้าส่งสลิปใหม่ เพราะส่งใหม่ก็ได้ผลเดิม) · ข้อความถึงลูกค้าทุกทางเลิกบอก "กรุณาส่งสลิปอีกครั้ง" แล้ว
- **แก้ที่ Edge Function 2 ตัว** (ตรรกะ `runAutoSlipVerification` ซ้ำกันอยู่ทั้งคู่ — แก้ตัวเดียวไม่พอ)
  - `line-webhook` **v37** (สลิปที่ส่งเข้าทาง LINE OA) · ยิงซ้ำสูงสุด 3 ครั้ง
  - `payment-portal` **v18** (สลิปจากหน้า LIFF + ตัวตรวจซ้ำเบื้องหลัง `?__retry=1`) · ยิงซ้ำสูงสุด 4 ครั้ง · เพิ่ม log `EasySlip payload keys` (เก็บเฉพาะ**ชื่อคีย์** ไม่เก็บข้อมูลลูกค้า) ไว้ดูว่าทำไม `matchedAccount` ไม่มา
  - เคสจริงที่พิสูจน์แล้ว: order `…084332-8C0FC4` — line-webhook v37 เจอ 404 SLIP_PENDING 3 ครั้งแล้วพัก `needs_review` ถูกต้อง แต่ตัวตรวจซ้ำของ `payment-portal` (ยังเป็น v17 ตอนนั้น) ปฏิเสธทับในอีก 2 นาที → จึงต้อง deploy ทั้งคู่
- **ตัวตรวจซ้ำเบื้องหลังไม่ได้อยู่ใน `cron.job`** — มีตัวเรียกจากข้างนอกยิง `payment-portal?__retry=1` (ยืนยันด้วย `CRON_KEY`) ทุกนาที → ปิด/แก้พฤติกรรมมันต้อง deploy โค้ดเท่านั้น สั่งหยุดฝั่ง DB ไม่ได้
- **ทดสอบจริงผ่านแล้ว 23 พ.ย. 2569 17:33–17:35** (order `B0001-261123103317-C275A3`, โอน 1 บาท ธนาคารกรุงเทพ) — ผ่านอัตโนมัติทั้งหมด ไม่ต้องให้ร้านกดยืนยัน ไม่ต้องส่งสลิปซ้ำ
  | เวลา | เหตุการณ์ |
  |---|---|
  | 17:33:19 | สร้างรายการชำระเงิน · 17:33 ลูกค้าโอน |
  | 17:34:05 | ส่งสลิปเข้า LINE OA |
  | 17:34:08 / :12 / :18 | `line-webhook` v37 ยิง EasySlip 3 ครั้ง ได้ 404 `SLIP_PENDING` → **พักไว้** ตอบลูกค้าว่าระบบจะตรวจซ้ำให้เอง |
  | 17:35:18 | `payment-portal` v18 ตัวตรวจซ้ำรับงานต่อ |
  | 17:35:35 | `payment_auto_verified` — ยอด 1.00 / Receiver matched / Duplicate check passed → order = **paid** |
  - รวม **90 วินาที** จากส่งสลิปถึงยืนยันเงิน · ยืนยันว่า `matchedAccount` มาแล้ว (บัญชีรับเงินในแดชบอร์ด EasySlip ผูกถูกต้อง)
- **แจ้งลูกค้าทาง LINE เมื่อตรวจผ่าน (`payment-portal` v19)** — ปิดช่องโหว่ "บอกว่าจะแจ้งผล แล้วเงียบ"
  - ปัญหา: `line-webhook` ใช้ได้แต่ `reply` ซึ่งผูกกับ `replyToken` ใช้ครั้งเดียวและหมดอายุในไม่กี่นาที · ผลตรวจจริงมาทีหลัง 1 นาทีจากคนละฟังก์ชัน จึงไม่มีใครบอกลูกค้าเลย
  - แก้: ฟังก์ชันใหม่ `pushLineText()` ใช้ **Push API** (`/v2/bot/message/push`) · token มาจาก `get_line_messaging_configs` และ fallback `LINE_CHANNEL_ACCESS_TOKEN` แบบเดียวกับ `resolveLineOaUrl` (สาขา B0001 ใช้ `use_legacy_env_credentials=true` จึงไม่ต้องตั้งค่าเพิ่ม)
  - **แจ้งเฉพาะตอนตรวจผ่านอัตโนมัติเท่านั้น** (เจ้าของกำหนด 23 พ.ย. 2569) · ไม่แจ้งตอนไม่ผ่าน ตอนร้านกดเอง หรือตอนหมดเวลา
  - กันส่งซ้ำด้วยตัวมันเอง: จุดที่ push อยู่หลัง `.eq("status","submitted")` สำเร็จ จึงยิงได้ครั้งเดียวตอนเปลี่ยนสถานะจริง · push ล้มเหลวไม่ทำให้การยืนยันเงินล้ม (กลืน error) · ไม่บันทึก LINE user id ลง log
  - Push นับโควตาข้อความของ LINE OA (ต่างจาก reply ที่ไม่นับ) — ถ้าออเดอร์เยอะต้องดูแพ็กเกจ OA
- **ข้อความถึงลูกค้าตอนชำระเงิน**: `payment_settings.customer_message` = "กรุณาสแกน QR PromptPay ชำระเงินตามยอดคำสั่งซื้อภายใน 5 นาที แล้วส่งสลิปให้ร้านตรวจสอบ" · **ตั้งใจให้ขอ 5 นาที แต่ระบบยังให้จริง 20 นาที** เป็นกันชน · แก้ข้อความได้เองในหลังร้าน (Payment settings) ไม่ต้องแก้โค้ด
- **ยังค้าง / ต้องให้เจ้าของตัดสิน**
  - `payment_settings.payment_timeout_minutes` = **20 นาที** · ใช้ได้สบายสำหรับเคสผ่านอัตโนมัติ (90 วิ) แต่ถ้าเคสไหนตกมาที่ `needs_review` แล้วร้านไม่กดใน 20 นาที ออเดอร์จะถูกยกเลิกเอง → ถ้าจะให้เวลาร้านตรวจมากกว่านี้ ต้องขยายค่านี้
  - ซอร์สที่ deploy เก็บไว้นอก repo (`/tmp/pp/index.ts`, `/tmp/lw/index.ts`) — **ไม่ได้อยู่ใน repo นี้** ถ้าจะแก้ต่อ ให้ดึงด้วย `get_edge_function` ก่อน

## แก้: เปลี่ยนตำแหน่งพนักงานแล้วเด้งกลับ (23 พ.ย. 2569 · Claude)
- อาการ: แก้ตำแหน่งในฟอร์มพนักงานแล้วบันทึก ตำแหน่งกลับเป็นค่าเดิม (เช่น E001 ค้าง "บาริสต้า" ในใยแมงมุม)
- ต้นเหตุ: `mod-hr.js` หา `matchedPosition` ด้วย `name || code || id` ในรอบเดียว → เจอแถวที่ `id` ตรงกับ `positionId` เดิมก่อนชื่อที่เลือกใหม่ (เรียงชื่อไทย บ < ผ) · แก้: หาจากชื่อที่เลือกก่อน แล้วค่อยรหัส แล้วค่อย id เดิม
- `hr-position-perms.js` v1.0.4: `positions-sync.js` โหลดตำแหน่งให้แล้วแต่ไม่ส่งแม่แบบสิทธิ์ → แม่แบบไม่เคยโหลด (ล็อก Role/ซิงก์สิทธิ์/หน้า Permissions ไม่ทำงาน) · ตอนนี้โหลดแม่แบบเองอีก 1 ครั้ง
- ข้อมูลจริง: ต้องเข้าไปเลือกตำแหน่งที่ถูกให้คนที่ค้างใหม่ 1 ครั้ง (ระบบไม่เดาให้) · ทดสอบ `tests/hr/ui_test.py` 24/24

## HR — ตำแหน่งงาน = แม่แบบสิทธิ์ (22 พ.ย. 2569 · Claude) — ต่อจากงาน GPT `ba83cce`/`0280330`
- **แนวคิด:** ตำแหน่ง (HR › Positions) กำหนด Role ของบัญชี + สิทธิ์เมนู + บทบาท Finance → เลือกตำแหน่งให้พนักงาน (HR › Employees) แล้ว Role พนักงาน / บัญชีผู้ใช้ที่ผูก (`empId`) / `finance.user_roles` ปรับตามเอง · แก้สิทธิ์ตำแหน่ง → ทุกคนในตำแหน่งเปลี่ยนตาม · ระบบออเดอร์ซิงก์ต่อจากสิทธิ์ `orders`/`catalog` (order-link)
- **หน้าเว็บ:** `js/hr-position-perms.js` (ไฟล์ใหม่ wrap `hrLoadPositions`/`openPosition`/`DB.upsertMany`/`userRow`/`openForm`) · หน้า Positions ภาษาไทย + ป้าย Role/สิทธิ์/Finance/จำนวนคน + รายชื่อพนักงานในตำแหน่ง · หน้า Users มีป้ายตำแหน่ง
  - ซิงก์เบื้องหลัง (เฉพาะคนที่มี `hr` / `users`): พนักงาน (ต้องมี `hr`), บัญชีผู้ใช้ (ต้องมี `users` — HR ไม่มีโดยค่าเริ่มต้น → ปรับให้เมื่อ Owner/Admin เปิดระบบ), Finance (ผ่าน API) · ชื่อผู้ใช้เดิมไม่เปลี่ยน · Owner/บัญชีหลัก ไม่ถูกปรับ · ตำแหน่งที่ไม่ตั้ง Role/สิทธิ์ = ไม่แตะสิทธิ์ใคร
  - `mod-hr.js`: เลิกล็อกการบันทึกพนักงานเมื่อโหลดตำแหน่งไม่สำเร็จ (ใช้รายการสำรอง)
- **API `hr-position-api` v5** (โค้ดอยู่ใน repo แล้ว `supabase/functions/hr-position-api/index.ts` · deploy แบบ jsDelivr ปัก SHA เหมือน finance-api):
  - แก้ 403 ของ Manager ที่มีสิทธิ์ `hr` · `save-template` (เก็บใน `it_position_permissions` app `cms` = `role:<r>`+สิทธิ์, app `finance` = `role:<r>`) · `sync-finance` (แตะเฉพาะแถว `granted_by='position:<code>'` — สิทธิ์ที่ Owner ตั้งเองใน Finance คงไว้; ไม่ปรับของตัวเอง)
  - กติกา: HR ให้สิทธิ์ได้ไม่เกินที่ตัวเองมี (คงของเดิมได้) · Role Admin = Owner/Admin · Finance ผู้อนุมัติ/ผู้ตรวจ/บัญชี = Owner เท่านั้น (HR ซิงก์บทบาทระดับนี้ไม่ได้)
- **ทดสอบ:** `tests/hr/` API 23/23 · UI 19/19 (PC / iPad / iPhone, Owner / HR / Manager+HR)
- **ฟอร์มพนักงาน (v1.0.1):** ช่องตำแหน่งอยู่ก่อน Role · ตำแหน่งที่ตั้ง Role ไว้ → Role ตั้งให้เองและล็อก · ตำแหน่งที่ยังไม่ตั้ง → เลือก Role เองได้ (มีข้อความบอก) · UI 23/23
- **งานถัดไป (สำหรับ AI ที่รับต่อ):**
  1. หลัง PR #33 merge: ลองจริงด้วยบัญชี Owner และ HR — ตั้งสิทธิ์ตำแหน่งที่ HR › Positions แล้วดูว่าบัญชีผู้ใช้/Finance ปรับตาม (ดู `finance.user_roles` ที่ `granted_by like 'position:%'`, ตาราง `it_position_permissions`)
  2. PR เก่าที่ยังเปิด (#19 ซ้ำกับงานที่ merge แล้ว, #5 #4 #3 #1) — ตรวจแล้วเสนอเจ้าของปิด/merge
  3. ถ้าแก้ `supabase/functions/*/index.ts` ต้อง push แล้ว deploy ใหม่ให้ชี้ SHA ใหม่ (ดูวิธีด้านบน) · ห้ามแตะ `server/gas.enc`, schema/Storage `backoffice`

## Finance — เบิก–เคลียร์ค่าใช้จ่าย ครบตามแผนภาพ (21 พ.ย. 2569 · Claude) — ใช้งานจริงแล้ว
- **Live:** Edge Function `finance-api` **v10 = โค้ดใน repo** (VERSION 1.3.0) · migration `finance_expense_flow_complete` apply แล้ว (สำเนา `supabase/migrations/20261121235000_finance_expense_flow_complete.sql`) — รวม PR #18/#19 ของ GPT
- **ขั้นตอน (เอกสารเดียวตลอดทาง):** Manager/Staff สร้างคำขอ + แนบใบเสนอราคา → ส่ง → Owner อนุมัติ/ตีกลับ (อนุมัติ = `approved` ยังไม่ลงบัญชี) → บันทึกจ่ายเงิน + แนบหลักฐาน + เคลียร์ (ค่าใช้จ่ายจริง/เงินคืน, บันทึกร่างได้) → ส่งเคลียร์ → Owner อนุมัติ/ส่งกลับ → ผู้ตรวจสุดท้าย ยืนยัน/ส่งกลับ → **ปิดงาน = ลงบัญชี + ภาษีซื้อ/หัก ณ ที่จ่าย** (เอกสาร `posted`) → รายงาน/แดชบอร์ดอัปเดตเอง
  - ผู้ตรวจส่งกลับแล้วยอดไม่เปลี่ยน → กลับไปผู้ตรวจเลย · ยอดเปลี่ยน → Owner ตรวจใหม่ · เคลียร์บางส่วน: VAT/WHT ตามสัดส่วน
  - SoD: ผู้สร้าง ผู้ส่งเคลียร์ Owner ผู้อนุมัติเคลียร์ เป็นผู้ตรวจสุดท้ายไม่ได้ · Manager เห็นเฉพาะสาขาตัวเอง (`public.staff.branch_id`)
- **API ใหม่:** `expense-flow`, `expense-flow-item`, `expense-clearance.verifier-return`, `expense-file.delete`, upload `expense-request.file.upload` (`expense-flow.ts`, `expense-clearances.ts`)
- **หน้าเว็บ:** เมนู "เบิก–เคลียร์ค่าใช้จ่าย" (`#fin/expflow`, `modules/finance/js/fin-pages-flow.js`, `css/fin-flow.css`) แท็บ ต้องทำ/กำลังดำเนินการ/ปิดแล้ว/ทั้งหมด · หน้ารายละเอียดมี stepper 6 ขั้น + ปุ่มตามบทบาท · `finance-embed.js` V 1.2.0
- **แก้บั๊ก live:** อัปโหลดหลักฐานเคลียร์ไม่ได้ (check `document_files`), Owner อนุมัติ/ผู้ตรวจยืนยันเคลียร์ error (check `approval_events.action`), ล้างข้อมูลทดสอบล้มเมื่อมีรายการเคลียร์, ชื่อไฟล์ภาษาไทยเพี้ยน, deep link `#fin/...` ค้างหน้า Today
- **ทดสอบ:** API E2E 178/178 · flow_ui 28/28 · ui 38/38 · embed 29/29 · live smoke 401 ไทย
- **ตั้งค่าก่อนใช้:** Finance › ตั้งค่า › ผู้ใช้งาน → กำหนด manager / staff / verifier (ผู้ตรวจต้องเป็นคนอื่น)
- **หนังสือรับรองหัก ณ ที่จ่าย 50 ทวิ (V 1.3.0 · API v11 / 1.4.0):** ตาราง `finance.wht_certificates` (migration `finance_wht_certificates`) ผูก `document_id` · เลขที่ `WTI-YYYYMM-0001` (document_sequences type `wht_certificate`)
  - API `wht-certificates.ts`: `wht-certificate-draft` (ดึงบริษัท/ผู้รับเงิน/ยอดจากคำขอ — เคลียร์บางส่วนคิดตามสัดส่วน), `wht-certificates`, `wht-certificate`, `wht-certificate.save` (สร้าง/แก้ — แก้ไม่ได้หลังปิดงาน), `wht-certificate.void`
  - หน้าเว็บ `fin-pages-wht.js` (`#fin/wht50/new:<คำขอ>` · `edit:<id>` · `<id>`): ฟอร์มตามแบบ + พิมพ์ A4 แนวนอน 2 ฉบับ (ฉบับที่ 1/2 ขนาด A5) ตามแบบกรมสรรพากร · ปุ่ม "บันทึก + สร้างหนังสือหัก ณ ที่จ่าย" ในฟอร์มขอเบิก · ส่วน "หนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ)" ในหน้าคำขอ (พิมพ์/ดู/แก้/ยกเลิก) · `FIN.load(key)` โหลดไฟล์หน้าล่วงหน้า
  - ทดสอบ: API 193/193 · wht_ui 19/19 · embed 34/34 · flow_ui 28/28 · ui 38/38
- **เปลี่ยนหน้า Finance ลื่น (V 1.2.2):** `fin-core.go` วาดแต่ละหน้าลงกล่องใหม่ `.fm-host` — หน้าเดิมแสดงจาง (`#fmContent.fm-busy`) จนหน้าใหม่พร้อม (เกิน 0.7 วิ ค่อยแสดงสถานะโหลด) · แก้บั๊กตัวดักคลิกของหน้า (เบิก–เคลียร์/ตรวจเอกสาร/ผู้ใช้/ผังบัญชี) ซ้อนบน `#fmContent` จนกดครั้งเดียวยิง API หลายรอบ
- **เมนู Finance บนมือถือไม่ครบ/เกิน (V 1.3.3):** เมนูบนสุดของมือถือวาดก่อนรู้บทบาท แล้วไม่วาดใหม่ → Owner ไม่เห็น อนุมัติและตรวจสอบ/ผู้ใช้งาน/ตั้งค่าระบบ · Manager/Staff เห็นกลุ่มที่เข้าไม่ได้ · แก้: `mnav()` วาดใหม่ทุกครั้งใน `decorate()` (ชุดเดียวกับแถบซ้าย PC/iPad) · embed 40/40
- **เมนู Finance บนมือถือ (V 1.3.2):** ลูกศรกลุ่มเมนูค้างชี้ขึ้นทุกกลุ่ม (CSS ของ `.fin-mnav summary` ไหลไปโดนกลุ่มย่อย → ใช้ `>`) · หน้าหลังร้านวาดใหม่แล้วเมนู/กลุ่มที่กางไว้ไม่หุบเอง · embed 37/37
- **หน้าอนุมัติแยกหน้าที่ผู้เบิก/ผู้อนุมัติ (V 1.3.1 · API v12):** Owner/ผู้อนุมัติ เห็นเฉพาะ "อนุมัติคำขอเบิก" / "ส่งกลับให้แก้" ในคำขอของคนอื่น — ไม่เห็น ส่งขออนุมัติ/แก้ไข/แนบไฟล์/ส่งเคลียร์/สร้าง 50 ทวิ และ API ปฏิเสธ (403) ด้วย (`canManage` ใน `expense-clearances.ts`, `documents.ts` update/submit, `expense-flow.ts` mine) · แท็บ "ต้องทำ" ไม่โชว์ร่างของคนอื่น · Owner ยังยกเลิกเอกสาร/50 ทวิ ได้ · ทดสอบ API 201/201 · flow_ui 31/31
  - **วิธี deploy `finance-api` ตั้งแต่ v12:** ฟังก์ชันเป็น `index.ts` บรรทัดเดียว import `supabase/functions/finance-api/index.ts` ผ่าน jsDelivr **ปักที่ commit SHA** (เหมือน backoffice) — v12 ชี้ `76700e3` · แก้ไฟล์ .ts แล้ว push → deploy ใหม่ให้ชี้ SHA ใหม่ ไม่งั้นไม่มีผล
- **กดเมนูย่อย Finance ไม่ refresh ทั้งหน้าแล้ว** (`finance-embed.js` V 1.2.1): ย้ายหน้า `#fin/a → #fin/b` ข้าม `App.render` ของหลังร้าน เปลี่ยนเฉพาะเนื้อหา Finance (`FIN.go`) · กลุ่มเมนูที่กางไว้ไม่หุบ · ไม่แก้ `app.js`

## Finance & Accounting (21 พ.ย. 2569 — Claude, branch `feature/finance-module-foundation`, PR #6) — merge เข้า main แล้ว 21 พ.ย. 2569 16:3x (`63669a0`) หน้า Finance ขึ้นจริงแล้ว
- **API จริง:** Edge Function `finance-api` (v5, `verify_jwt=false`) โค้ด `supabase/functions/finance-api/*.ts` · schema `finance` · migration `finance_operational_v1` (สำเนา `supabase/migrations/202611210004_*.sql`)
  - ยืนยันตัวตนด้วย CMS session เดิม: เรียก `backoffice?action=me&t=<token>` (แคช 30 วิ) → ไม่สร้าง login ใหม่ · CMS Owner = Finance owner อัตโนมัติ
  - สิทธิ์: owner / approver / accountant / viewer (หน้า "ผู้ใช้") · Maker–Checker: คนสร้างอนุมัติเองไม่ได้ (ยกเว้น owner เปิด `allow_self_approval` สำหรับทดสอบคนเดียว — บันทึก audit แยก)
  - อนุมัติเอกสาร = ลงบัญชีอัตโนมัติ (สมดุล, VAT/WHT เข้า tax_transactions) · จ่าย/รับเงิน pending→approved→paid · งวดบัญชี ปิด/เปิดใหม่ (ต้องใส่เหตุผล) · ยื่น ภ.พ.30 / ภ.ง.ด.3 / 53 · รายงาน TB, P&L, งบดุล, แยกประเภท, อายุหนี้
  - ข้อมูลที่ลงบัญชีแล้วแก้/ลบไม่ได้ (trigger `guard_locked_transition`) — แก้ด้วยการกลับรายการเท่านั้น
- **หน้าเว็บ (21 พ.ย. 16:5x):** Finance อยู่ **ในหน้าจัดการร้าน (index.html)** ไม่ใช่หน้าแยก — `js/finance-embed.js` (defMod `fin`, กลุ่มเมนู Finance)
  - แถบซ้าย: เมนูหลัก "Finance & Accounting" กดแล้วเมนูย่อยลงมา (21 รายการ) · มือถือ: "เมนู Finance" พับได้บนสุดของหน้า · เส้นทาง `#fin/<หน้า>`
  - หน้าย่อยมาจาก `modules/finance/js/fin-*.js` (fin-core มีโหมดฝัง `window.FIN_EMBED`) · CSS `modules/finance/css/fin-embed.css` (สร้างจาก finance.css + fin-ui.css ด้วย `tests/finance/build-embed-css.cjs` ครอบ `.fin-embed` — อย่าแก้ตรง)
  - พื้นที่แสดงผลคงอยู่เมื่อหน้าหลังร้านวาดใหม่ (live.js) ฟอร์มที่กรอกไม่หาย · `finance.html` เปิดตรง → พาไป `index.html#fin/…` (`?standalone=1` = หน้าแยกไว้ทดสอบ)
  - แอป Owner หน้าแรกกลับเป็น 2 ปุ่ม (ตัดปุ่ม Finance ที่ GPT เพิ่ม) · การ์ด Finance ใน "ระบบเข้าร้าน" ชี้ `index.html?from=owner#fin`
- **ทดสอบ:** API E2E 112/112, UI E2E 37/37 (PC+iPhone, หน้าแยก), ฝังในหลังร้าน `embed.py` 29/29 (`tests/finance/e2e/`, รันด้วย Deno+Postgres+mock CMS ในเครื่อง) · Live smoke: ไม่มี token/token ผิด → 401 ข้อความไทย, origin แปลก → 403
- **เริ่มใช้งานจริง:** บริษัทใน DB ตอนนี้ `environment='uat'` ชื่อ "Café Amazon – CMS Finance Test Workspace" → ตอนเปิดร้าน: หน้า ตั้งค่า > ล้างข้อมูลทดสอบ (`purge_company_transactions`, เฉพาะ uat) → แก้ชื่อบริษัท/เลขภาษี → กด "เริ่มใช้งานจริง" (`go_live`, ย้อนกลับไม่ได้)
- ค้าง/ข้อควรระวัง: ฟังก์ชันเก่า `supabase/functions/finance` ไม่ได้แตะ (ไม่มีหน้าไหนเรียกแล้ว)

## ทำเสร็จแล้ว (ล่าสุดก่อน)
1. **ข้อความ Google → Supabase ทุกหน้าจอ** (`js/supa-ui.js`): แทนคำในหน้าจอแบบไม่แก้ไฟล์เดิม — "ชีต" → "ตาราง", "Apps Script" → "เซิร์ฟเวอร์", Drive → ที่เก็บไฟล์, หน้า Settings > Data แสดง Supabase
   - โหลดเฉพาะ `index.html`, `owner.html` (ไม่โหลดใน `clock.html` / LIFF เพื่อให้เบา — หน้า clock ไม่มีคำ Google ที่ผู้ใช้เห็น)
   - คงไว้โดยตั้งใจ: "Google Authenticator", "นำเข้าจาก Excel หรือ Google Sheet" (ผู้ใช้วางจากชีตของตัวเอง), ข้อตรวจ IT เรื่องตัวส่งต่อ Google เดิม
   - ฝั่งเซิร์ฟเวอร์ `59_SupaLabels.gs` เปลี่ยนชื่อข้อตรวจ IT (runtime/edit_trigger/photos)
   - **ข้อความใหม่ห้ามเขียนว่า Google Sheet / Apps Script** — ใช้ "ฐานข้อมูล" / "เซิร์ฟเวอร์"
2. **Settings > Permissions**: หน้าเว็บแสดงค่าเริ่มต้น `orders`/`catalog` ตรงกับเซิร์ฟเวอร์แล้ว (`js/mod-settings.js` `DEFAULT_PERMS`)
   - ค่าเริ่มต้น (ตอนยังไม่เคยกด "บันทึกสิทธิ์"): Admin/Manager = orders+catalog, Staff = orders, HR = ไม่มี
   - ค่าเริ่มต้นฝั่งเซิร์ฟเวอร์อยู่ `54_OrderLink.gs` — **ถ้าเปลี่ยน ต้องแก้ทั้ง 2 ที่ให้ตรงกัน**
   - เอาติ๊กออก + บันทึก → ภายใน ~1 นาที เมนูระบบออเดอร์หาย + บัญชีใน Line-Order ถูกปิด (ซิงก์ `orderSync`)
   - ข้อจำกัด: Line-Order แยกสิทธิ์ตาม role ไม่ได้แยก orders/catalog รายคน (เข้าแล้วเปิด Web Admin Portal ได้ตามระดับ) — ยังไม่ได้แก้
3. ตัวส่งต่อ Apps Script → Supabase (ทดสอบแล้ว 16:15)
4. แอป Owner หน้าแรก 2 ปุ่ม (`js/owner-landing.js`) · ระบบ IT เพิ่ม `58_ITPlus.gs` (อนุมัติค้าง/ตาราง/HR/Supabase/อีเมล/Google เดิม/LINE ต่อสาขา)
5. Approvals: ประวัติรายวัน (`js/approve-history.js`) · ไม่ขอ OT อัตโนมัติ (`57_NoAutoOT.gs` + `js/no-auto-ot.js`)
6. คำขอผ่าน LINE LIFF ไม่เข้า Approvals → แก้ `js/core.js` (ไม่ใช้ `?api=` ของ Google) + ย้าย 3 รายการค้าง
7. ซิงก์ CMS ↔ Line-Order: สาขา (B0001 = สาขาตลาดทวีสมาน, เดิม PKT001), ผู้ใช้, SSO, ตรวจ IT 7 ข้อ, เปลี่ยนชื่อสาขาในแอป Owner > ระบบ IT > สาขา

## แอป Owner ปลดล็อกด้วยรหัส 6 หลัก (19 พ.ย. 2569 รอบ 2 — Claude แทนที่รุ่นเก็บ token)
- **สาเหตุที่รุ่นก่อนยังขึ้น Authenticator:** vault เก็บ session token ซึ่งหมดอายุใน 6 ชม. (`SESSION_SECONDS`) → เปิดแอปวันถัดไป `me` = SESSION → ลบ vault → กลับไป Login + Authenticator · และหน้า "จัดการร้าน" (index.html) ไม่ได้รับ session ต่อ
- **ตอนนี้:** ใช้กลไกเดียวกับแอปพนักงาน (48_AppLock) — เซิร์ฟเวอร์ผูกเครื่อง `60_OwnerAppLock.gs` (ใน gas.enc): `devReg {app:'owner'}` (ต้องผ่าน Authenticator แล้ว `af` ตรงวิธีที่ตั้ง) · `devUnlock` เครื่อง uid=`owner` → ออก session Owner ใหม่ทุกครั้ง
- หน้าเว็บ `js/owner-pwa-lock.js` (โหลดใน `owner.html` และท้าย `index.html` — ทำงานเฉพาะแอปที่ติดตั้ง/`?app=1` + เปิดจากแอป Owner + มีรหัสแล้ว)
  - เก็บกุญแจเครื่อง `{id, secret}` แบบ AES-256-GCM (PBKDF2-SHA256 310,000 รอบ, salt/IV สุ่ม) ใน localStorage `amz.owner.pwa.v2` · ไม่เก็บรหัส
  - เปิดแอป → หน้ารหัส → ถอดกุญแจในเครื่อง → `devUnlock` (เซิร์ฟเวอร์ตรวจรหัสอีกชั้น ผิด 5 = ล็อกเครื่อง)
  - session หมดระหว่างใช้ → ต่ออายุเงียบ (ห่อ `API.call`) · ออกจากแอป > 1 นาที → ล็อก · เปิดหน้าจัดการร้านส่ง session ต่อ (`amz.tok`)
  - ผิด 5 ครั้งพัก 5 นาที (จำในเครื่อง) · ผิดรวม 10 ลบกุญแจ · เน็ตหลุดไม่ลบกุญแจ · Logout = ลบกุญแจ + `devForget`
  - Owner ยกเลิกเครื่องได้ที่ ระบบ IT > วิธีเข้าระบบ (รายการเดียวกับแอปพนักงาน)
- ลำดับในแอป (ตามที่เจ้าของกำหนด): เปิดแอปครั้งแรก → หน้าเข้าระบบทันที (ก่อนเมนู) → User + PIN + Authenticator → ตั้งรหัส 6 หลัก → หน้าหลัก · ครั้งต่อไป เปิดแอป → รหัส 6 หลัก → หน้าหลัก (ทั้ง 2 เมนูเข้าได้เลย)
- ปุ่ม "ออกจากระบบ" ในแอป = จบ session แต่เก็บรหัส (เข้าใหม่ใช้รหัส) · ล้างจริงใช้ "ลืมรหัส" ที่หน้ารหัส
- เฉพาะมือถือ/แท็บเล็ต: แอปที่ติดตั้งบน PC ใช้ระบบเดิม (รหัสที่เคยตั้งบน PC ถูกล้างอัตโนมัติ)
- ไม่กระทบ: PC/เบราว์เซอร์ปกติ (Owner ยังใช้ Authenticator), Mgr/Staff (app-lock.js เดิม), LINE
- ทดสอบแล้ว: gasmock `test/ownerlock.test.js` 5 ข้อ + ทดสอบหน้าเว็บจริง (Chromium จำลอง iPhone) 24 ข้อ — **ยังไม่ได้ทดสอบบน iPhone / Android จริง**
- ข้อจำกัด: ถ้าได้ไฟล์ localStorage ไป ยังเดารหัส 6 หลักแบบ offline ได้ (ช้าเพราะ PBKDF2) แต่ต้องมีกุญแจ + รหัสตรงที่เซิร์ฟเวอร์ และ Owner ยกเลิกเครื่องได้ทันที

### แอปได้เวอร์ชันใหม่ทันทีหลัง deploy (21 พ.ย. 2569 · Claude)
- สาเหตุที่แอปช้าสุดหลัง deploy: GitHub Pages ให้เบราว์เซอร์จำไฟล์ 10 นาที (`max-age=600`) และแอปที่เปิดค้าง (สลับแอปไปมา) ไม่โหลดหน้าใหม่เอง · ของเดิม (GPT 19 พ.ย.) แค่เปลี่ยนชื่อ cache ใน `sw.js` ไม่ได้แก้ต้นเหตุ
- `sw.js` (`amz-app-v4`): หน้า html ขอเซิร์ฟเวอร์ทุกครั้งด้วย `cache:'no-cache'` (เช็ค ETag ได้ 304) · ไฟล์ js/css ที่มี `?v=` ใช้ที่จำไว้ทันที (เปิดเร็วขึ้น) + โหลดใหม่เบื้องหลังกันลืมเปลี่ยนเลข · เก็บแต่ละไฟล์รุ่นล่าสุดรุ่นเดียว
- `js/app-update.js` (ใหม่ · โหลดใน `index.html`, `owner.html`, `clock.html` ต่อจาก `pwa.js`): กลับมาที่แอป (ซ่อน ≥ 30 วิ) หรือทุก 10 นาที → เทียบ `?v=` ใน html ล่าสุดกับที่โหลดอยู่ ต่างกัน = แถบ "มีเวอร์ชันใหม่ · แตะเพื่ออัปเดต" (ไม่รีโหลดเอง กันข้อมูลที่กรอกค้างหาย) + สั่ง `sw.js` ตรวจรุ่นใหม่
- **กติกา: แก้ js/css ต้องเพิ่ม `?v=` เสมอ** — แถบอัปเดตอาศัยเลขนี้ตัดสินว่ามีเวอร์ชันใหม่
- ทดสอบ PC + iPhone (จำลอง) 16/16: แก้ html เปิดใหม่ได้ทันที, เปลี่ยน `?v=` → มีแถบ → แตะแล้วได้ไฟล์ใหม่, ไม่เปลี่ยน → ไม่มีแถบ · ชุดเดิมผ่านครบ (fold 18, scope 18, owner lock 27+4)

## ค้าง / รอเจ้าของ
- ~~อีเมล (Resend)~~ **เลิกใช้แล้ว (22 พ.ย. 2569)** — ไม่มีโดเมนส่งอีเมล เข้าระบบครั้งแรก = รหัสเปิดใช้งานที่ Owner/HR ออกให้ · ลืม PIN = รับรหัสทาง LINE (ดูหัวข้อด้านล่าง) · ข้อ IT `auth_mail` ตอนนี้เป็นข้อความแจ้งเฉยๆ ไม่เตือนแล้ว
- (เสนอไว้) แยกสิทธิ์ orders/catalog รายคนใน Line-Order
- (เสนอไว้) เก็บ Apps Script deployment เดิมหลัง 1–2 สัปดาห์ที่ไม่มีคำขอ `__via=google`

## ข้อควรระวัง
- โค้ดเซิร์ฟเวอร์อยู่ใน `server/gas.enc` (เข้ารหัส) — ต้นฉบับ .gs อยู่นอก repo, ห้ามแก้ไฟล์ .enc ด้วยมือ
- `js/order-link.js` GPT แก้ล่าสุด (หน้าออเดอร์ในแอป Owner) — Claude ไม่ได้แตะหลังจากนั้น
- อย่าใส่คีย์ลับใดๆ ในไฟล์ / แชต


## แก้ปัญหา Login กระพริบระหว่างทำงาน (19 พ.ย. 2569)
- ตรวจพบต้นเหตุใน `js/owner-pwa-lock.js`: ตัวครอบ `renderLogin()` วาด Login เดิมก่อนเริ่ม `unlockFlow()` แบบ asynchronous และ `unlockFlow()` ไม่รวมคำขอปลดล็อกซ้อนกัน
- อีกจุดใน `js/owner.js`: `ocGo()` ส่งทั้ง `SESSION` และ `PERM` ไปหน้า Login อัตโนมัติ; ปรับให้ `PERM` แจ้งสิทธิ์ในหน้าเดิม และ `SESSION` คงหน้า Owner Console พร้อมปุ่มให้ผู้ใช้เลือกเชื่อมต่อใหม่
- แก้แล้ว: ไม่วาด Login ระหว่าง Owner PWA กำลังปลดล็อก, รวมคำขอปลดล็อกเป็น Promise เดียว, คงหน้าเดิมเมื่อ session/permission error, เพิ่มปุ่มเชื่อมต่อใหม่; bump `owner-pwa-lock.js` เป็น v2.1.2 ใน `owner.html` และ `index.html`
- Function ที่เชื่อมต่อ: `login`, `auth2`, `me`, `logout`, `devReg`, `devUnlock`, `devForget`, `it` (ops: `status/dash/perf/events/authList/healAll/heal/authSet`), `staff`, `orderTicket`
- รายงาน IT: `docs/IT-REPORT-OWNER-AUTH-FLOW.md`
- Scope review รอบสอง: เทียบกับ `js/app-lock.js` พบว่า Staff/Manager lock มี guard `fromOwner`; เพิ่ม `ownerContext()` ใน `js/owner-pwa-lock.js` ให้ทำงานเฉพาะ `owner.html` หรือ Back Office ที่เปิดจาก Owner และจำกัด `renderLogin` wrapper ด้วย `fromOwner()` เพื่อไม่ให้ PWA พนักงาน/Manager ที่เปิดตรงได้รับ Owner PIN prompt
- Cache version ล่าสุด `owner-pwa-lock.js?v=2.1.3` ทั้ง `owner.html` และ `index.html`
- Commits: `df2181a` (Owner PWA lock), `90bd7a0` (Owner Console session handling), `d5ecd06` (scope guard Owner context), `ce3b8c7` (`owner.html` cache-bust), `6778080` (`index.html` cache-bust), `5d9840f` (IT report update), `983a45d` (IT report initial)
- ขอบเขต: Front-end เท่านั้น ไม่แก้ Edge Function หรือ `server/gas.enc`; ยังต้องทดสอบบน iPhone/Android จริงก่อนปิดงาน

## HR Documents + Birthdays + Advanced IT Monitor (19 พ.ย. 2569)
- HR Employees: เพิ่มวันเกิดวันนี้/พรุ่งนี้ใต้รายชื่อ โดยกรองเฉพาะพนักงาน active ตาม scope/branch ที่ผู้ใช้เห็น (js/mod-hr.js)
- HR Employee Documents: เพิ่มแผงเอกสารรายบุคคล PDF/JPG/PNG/WEBP ไม่เกิน 20MB; category Resume, ID card, Education, Contract, Bank, Medical, Social Security, PDPA, Other (js/hr-documents.js)
- เอกสารเก็บใน Private Storage bucket hr-employee-documents, Signed URL อายุ 5 นาที; Edge Function hr-documents ตรวจ CMS session ผ่าน Back Office bootstrap, permission hr/Owner และ branch scope ก่อนอ่าน/เพิ่ม/ดู/ลบ; log upload/view/delete
- DB migration: public.hr_employee_documents, public.hr_employee_document_audit; RLS enabled; revoke client privileges (anon, authenticated); service_role only
- Owner > ระบบ IT: js/it-ai.js + js/owner.js เพิ่ม Diagnostic Engine v1 วิเคราะห์ it/status, it/perf, it/events, it/dash(days=7); Risk Score/anomaly rules และ refresh ทุก 5 นาทีขณะเปิดหน้า IT
- หมายเหตุ: IT Monitor v1 เป็น rule-based diagnostic ไม่ใช่ Generative AI/ChatGPT; ยังไม่มี LLM provider/API key
- ไม่แก้ server/gas.enc, Back Office v10, Branch/Employee master, Staff/Manager App Lock, LINE/LIFF/Clock, Line-Order
- Migration applied; RLS/privileges verified; JavaScript syntax passed; Edge Function hr-documents ACTIVE v1
- ยังต้องทดสอบ end-to-end ด้วย HR account จริง, PDF/รูปภาพ upload-preview-delete, branch isolation, iPhone/Android และ refresh monitor 5 นาที
- รายงาน IT: docs/IT-REPORT-HR-DOCUMENTS-AND-AI.md
- Commits: 1ee228c (birthdays), a8481a6 (document UI), bec3f35 (register HR module), ceafff8 (document service), 6dba685 (secure URL/bucket lazy check), 0c0d9a4 (URL parser fix), 60a57ff (scope formats), 0b28b5d (transactional metadata/audit), bc8f4b5 (single auth check preview), 9436cbf (IT diagnostic engine), 12f2da3 + 2846692 (IT integration), 6c0609e (Owner script), b64d349 (IT report), d3a0299 (report update)

### Always-on IT Background Monitor (19 พ.ย. 2569)
- เพิ่ม Edge Function `it-monitor` ACTIVE v1 และ pg_cron job `it-monitor-every-5-minutes` job_id=2 schedule `*/5 * * * *` active=true — ตรวจต่อเนื่องทุก 5 นาทีแม้ Owner ปิดหน้า IT/ปิดอุปกรณ์
- ใช้ `CRON_KEY` ที่มีอยู่ใน backoffice.kv; internal cron endpoint validates key; GET/manual run validates CMS Owner session
- ตาราง `public.it_monitor_runs` เก็บ Risk Score, Findings, Metrics 90 วัน; RLS on, anon/authenticated privileges revoked, service_role only; advisory lock ป้องกัน job ซ้อน
- ตรวจ Supabase heartbeat, Order heartbeat, Back Office Cron, Cron failures, outbox errors, Order Sync errors, SSO failures, orders 24h/stale >90m, active branches, HR private bucket readiness
- Owner > ระบบ IT อ่านผลล่าสุดจาก server และปุ่ม `ตรวจระบบเดี๋ยวนี้` สั่ง run ทันที; in-page browser perf/events/incident drilldown ยังคงทำงานเพิ่มเมื่อเปิดหน้า IT
- ทดสอบ manual cron endpoint ด้วย pg_net ได้ HTTP 200; snapshot แรก healthy / Risk 100; job ตรวจทุก 5 นาทีตั้ง active แล้ว
- ข้อจำกัด: monitor ตรวจเฉพาะ backend/database telemetry; ไม่อาจตรวจ UI บนอุปกรณ์ที่ปิดอยู่. Engine เป็น rule-based diagnostic ไม่ใช่ LLM
- Files: `supabase/functions/it-monitor/index.ts`, `js/it-ai.js`, `js/owner.js`, `owner.html`; report: `docs/IT-REPORT-HR-DOCUMENTS-AND-AI.md`
- Commits: `12c3069` (monitor service), `dc931a1`/`be48f15` (background UI), `402fe3a` (manual run), `70e33f8` (cache bust), `e9ed458` (report)


### HR Documents Directory tab (19 พ.ย. 2569)
- เพิ่มแท็บ `Documents` ใน HR navigation ต่อจาก Employees และ Recruitment (`#hr/docs`)
- หน้าแรกแสดงรายชื่อพนักงานในขอบเขตสาขาที่ผู้ใช้มีสิทธิ์; กดชื่อเพื่อดูเอกสารของพนักงานคนนั้น
- รายการเอกสารเรียงตาม `created_at` จากใหม่ไปเก่า (อัปโหลดล่าสุดอยู่ด้านบน); View ใช้ signed URL อายุ 5 นาทีเหมือนเดิม
- ปุ่ม `จัดการ / เพิ่มเอกสาร` เปิด Employee form เดิมซึ่งมีส่วนอัปโหลดเอกสารอยู่แล้ว; ไม่เปลี่ยน schema/API/ระบบอื่น
- Files: `js/mod-hr.js`, `js/hr-documents.js`, `index.html` (cache bust `mod-hr 4.5.5`, `hr-documents 1.1.0`)
- Commits: `db0bc09` (directory/viewer), `ff2ac4b` (HR tab), `8759026` (asset cache bust)
- ยังต้องทดสอบด้วยบัญชี HR/Owner จริงและตรวจสิทธิ์ข้ามสาขาใน production หลัง deployment; การตรวจในรอบนี้ยืนยันว่า code changes อยู่บน `main` เท่านั้น


### HR Documents Failed to fetch / CORS fix (19 พ.ย. 2569)
- ตรวจ Supabase Edge Logs พบ `OPTIONS | 403` สำหรับ `hr-documents?action=list` ใน Function v5 ก่อน request GET จะถูกส่ง ทำให้ browser แสดง `Failed to fetch`
- สาเหตุ: CORS allowlist มีเฉพาะ `https://centralized-store-management.github.io` แต่หน้าที่ใช้งานจริงเปิดจาก `https://centralized-store-management-system.github.io`
- เพิ่ม allowlist ให้รองรับทั้งสอง exact origins; ไม่ใช้ wildcard
- Deploy `hr-documents` ACTIVE v6; source mirror `supabase/functions/hr-documents/index.ts` commit `390f36a`
- ยืนยันจาก Supabase Function metadata ว่า v6 ACTIVE และ allowlist มีทั้งสอง origins; ต้อง reload หน้า HR เพื่อให้เกิด request ใหม่และยืนยัน end-to-end จาก browser


### Owner Console: dedicated AI Monitoring Advanced menu (19 พ.ย. 2569)
- ก่อนแก้ Advanced panel ถูกฝังไว้ท้ายหน้า `ตรวจ & ซ่อมอัตโนมัติ` เท่านั้น จึงไม่ปรากฏเป็นเมนูแยกใน sidebar ตามที่ผู้ใช้คาดหวัง
- เพิ่ม nav route `#ai` และเมนู `AI Monitoring · Advanced` ภายใต้ `2. Super Advance IT` แยกจาก `ตรวจ & ซ่อมอัตโนมัติ`
- หน้า Advanced ดึง 4 แหล่งเดิม: IT Status, Performance, Event History และ Incident Dashboard 7 วัน; แสดงผลจาก `ocAiPanelHtml()` เดิมและ Background IT Monitor
- เปิดหน้า AI แล้วตั้ง refresh ทุก 5 นาที; ออกจากหน้าจะ clear timer ตามกลไก `ocGo()` เดิม. Server-side pg_cron monitor ยังคงทำงานทุก 5 นาทีโดยไม่ขึ้นกับหน้าเว็บ
- เอา AI panel ออกจากหน้า `ตรวจ & ซ่อมอัตโนมัติ` เพื่อลดความซ้ำซ้อน; ไม่แตะระบบซ่อม/คำสั่ง heal และไม่แก้ Edge Function เดิม
- Files: `js/owner.js`, `owner.html` (cache bust owner.js 4.9.3)
- Commit: `258cb16` (dedicated route), `77eebce` (asset cache bust)


### HR Document upload 500 correction (19 พ.ย. 2569)
- ตรวจ Supabase logs: CORS ผ่านแล้ว (OPTIONS 200, GET list 200) แต่ POST upload ตอบ 500 เพราะ `ensurePrivateBucket()` ตรวจ storage bucket ที่ยังไม่มีอยู่ และ Storage API ตอบ HTTP 400 พร้อม `NoSuchBucket` แทน 404
- ปรับ `supabase/functions/hr-documents/index.ts` ให้ตรวจ `NoSuchBucket` response และสร้าง bucket ได้อย่างถูกต้อง; deploy Edge Function `hr-documents` ACTIVE v7 (ไม่แก้ backoffice v10)
- สร้าง bucket `hr-employee-documents` ผ่าน migration `20261119150233_create_private_hr_employee_documents_bucket`; ยืนยัน DB แล้วว่า `public=false`, size limit 20MB, MIME จำกัด PDF/JPG/PNG/WEBP
- GitHub: function fix commit `87c3ef5`; migration mirror commit ด้านล่าง
- ยังไม่ทดสอบไฟล์จริง end-to-end หลัง deployment; ให้ผู้ใช้ลอง upload ใหม่แล้วตรวจ POST result/storage object/metadata row ใน logs ก่อนปิดงาน


### IT Monitor CORS + diagnostic severity tuning; HR Documents row actions (19 พ.ย. 2569)
- ตรวจ screenshot/production logs: `it-monitor` browser preflight OPTIONS ถูก 403 เพราะ allowlist เดิมมีเพียง `centralized-store-management.github.io`; เพิ่ม exact origin `https://centralized-store-management-system.github.io` โดยไม่เปิด wildcard และ deploy `it-monitor` ACTIVE v2. Cron endpoint ยังคง POST 200 ตามรอบทุก 5 นาที
- ปรับ `js/it-ai.js`: isolated/small sample failures ไม่ถูกจัดเป็นระบบผิดปกติระดับ bad อีกต่อไป; classify as warning. Critical คงไว้เมื่อ P95 >=15s, max >=30s หรือ failure count >=5 และเท่ากับ/มากกว่าจำนวน sample; 8s/15s latency เป็น warning
- HR Documents directory: filename กดเพื่อ View ได้ทันที; แสดงปุ่ม View | ลบ ในแถวรายการ; ลบผ่าน authenticated `hr-documents` API และ update list หลัง success
- Cache bust: `owner.html` it-ai 1.0.2; `index.html` hr-documents 1.1.1
- Verified JS source syntax for `it-ai.js`, `hr-documents.js`, `owner.js`; verified `it-monitor` ACTIVE v2; verified document bucket private; DB check found 2 active doc rows and both have matching Storage objects (no filename/employee PII printed). Function logs show upload POST 200, document listing GET 200, and view GET 200
- Commits: monitor CORS `2b7cd1b`; AI thresholds `515799f`; HR row actions `d66030a`; cache bust `c04ebbb` + `e481111`

- ปรับ KPI counts ให้สรุปจำนวน Finding ระดับ critical/warning ตามรายการวิเคราะห์จริง รวม performance warnings ด้วย; commit `288fc37`, Owner cache bust `it-ai.js?v=1.0.3`.


## IT Control Center — Phase A isolation (20 Nov 2026)
- Added `css/owner-theme.css` as a dedicated Owner visual stylesheet, copied from the current prototype theme to preserve the existing Owner appearance at the point of separation.
- `owner.html` now loads `css/owner-theme.css?v=1.0.0` and declares `data-app="owner"`.
- `index.html`, `clock.html`, and `line.html` now declare `data-app="backoffice"`, `staff`, and `line` respectively.
- Back Office and Staff continue to load `css/prototype-theme.css`; Owner no longer loads that shared stylesheet. Future Owner Theme changes must be made only in `css/owner-theme.css`.
- This is asset isolation only. No authentication, permissions, business logic, feature flags, or production lock controls were changed. Device-specific PC/Mobile/iPad previews and secure server-side IT Control Center controls remain pending.


## IT Control Center Phase B/C/D (20 Nov 2026)
- Phase B: Owner Theme rollout scopes separated for PC/Mobile/iPad web and installed Mobile/iPad app; Owner theme enabled in 5 scopes. Added device preview selector (responsive-size mock, not physical-device capture).
- Phase C: Added `public.it_control_settings` and `public.it_control_audit` with RLS enabled and anon/authenticated direct privileges revoked. Added `it-control-center` Edge Function v1 (ACTIVE); requires valid CMS Owner session via Back Office bootstrap for reads/writes. 16 scopes seeded across Owner, Back Office, Staff, LINE and Registration.
- Phase D: Authentication policy draft stored independently per scope. `auth_enforcement_enabled=false` for all scopes; no existing login, Authenticator, Owner PIN, Staff App Lock, or LINE login behavior changed.
- Verification query: 16 scopes total; 5 Owner Theme scopes ON; 11 non-Owner scopes rollout-locked; 0 auth enforcement enabled.
- Pending QA: live authenticated Owner GET/POST, audit log end-to-end, physical device visual review, browser regression. Do not enable auth enforcement or unlock non-Owner rollout until QA and explicit approval.


## Staff Theme isolation / restore (20 พ.ย. 2569)
- เจ้าของยืนยันให้ Staff กลับไปใช้ Theme เดิมทั้งหมด จนกว่าจะเปิดระบบ Theme ใหม่หรืออนุมัติรูปแบบแยกตามอุปกรณ์
- แก้ `clock.html`: ถอด `css/prototype-theme.css?v=1.7.0` ออกจากหน้า Staff Time Clock; คง `css/app.css` และ `css/theme-b.css` ตามเดิม เพื่อให้ระบบใช้ Theme เดิม/ค่ารูปแบบเดิมที่ตั้งไว้
- ครอบคลุมหน้า Staff Time Clock ที่เปิดผ่าน PC, Mobile Web, iPhone/Android PWA และ iPad Web/PWA เพราะทั้งหมดใช้ `clock.html` และ responsive layout ชุดเดียวกัน
- ไม่แก้ `index.html` / Back Office Theme, `owner.html` / Owner Theme, JavaScript, Login, สิทธิ์, API, ข้อมูล หรือ workflow
- ยังไม่เปลี่ยน Theme ภายในหน้าที่ Staff เปิดผ่าน Back Office (`index.html`); การแก้ครั้งนี้จำกัดเฉพาะ Staff Time Clock/PWA เพื่อไม่กระทบ Back Office ทั้งระบบ
- Commit: `d39c8d739390a10c7517ee5a60eacdc31f45c348`
- หลัง deploy ให้ทดสอบ PC, iPhone/Android PWA และ iPad; บนเครื่องที่ติดตั้งแอปอาจต้องปิด/เปิดแอปใหม่ขณะออนไลน์เพื่อดึง HTML เวอร์ชันล่าสุด


## IT Control Center — ใช้งานจริง: Theme แยกตาม Scope (20 พ.ย. 2569 · Claude)
- **ปัญหาเดิม:** ตาราง `it_control_settings` เป็นแค่บันทึก ไม่มีหน้าไหนอ่าน · Theme ยังเขียนตายตัวใน html (`prototype-theme.css` + `module-headers.css` ใน index.html ใช้กับทุกคนที่เปิดหลังร้าน) → แก้ของ Owner ทีไรกระทบทุกระบบ
- **ตอนนี้:** `js/app-scope.js` (โหลดใน `<head>` ของ owner/index/clock แทน `<link>` Theme เดิม) หา Scope ของเครื่อง = ระบบ × ช่องทาง (web / installed_app / line_liff) × อุปกรณ์ (pc / mobile / ipad) แล้วโหลด CSS ตามที่ตั้งใน IT Control Center
  - Theme เป็น "ชุด" (`theme_package`): `classic` (ไม่มี) · `prototype` (prototype-theme + module-headers) · `owner` (owner-theme) — รายการไฟล์อยู่ที่ `THEMES` ใน `js/app-scope.js` ที่เดียว (**ห้ามใส่ `<link>` Theme ตรงใน html อีก** · bump `?v=` ของ CSS Theme ที่ไฟล์นี้)
  - จำค่าไว้ใน localStorage `amz.itcc.pub.v1` (ไม่กระพริบ) · ไม่มีเน็ต/ครั้งแรก ใช้ค่าตั้งต้น = หน้าตาเดิม · โหลดค่าใหม่หลังหน้าเสร็จ + ทุกครั้งที่กลับเข้าแอป
  - Scope ใหม่ `backoffice_owner_web` / `backoffice_owner_app` = หน้าจัดการร้านที่เปิดจากแอป Owner (`from=owner`) → ตั้ง Theme ให้ Owner ได้โดยไม่กระทบพนักงาน
- DB: migration `it_control_theme_package_and_owner_handoff` (คอลัมน์ `theme_package` + 2 scope ใหม่ · ค่าเริ่มต้นตรงกับหน้าตาปัจจุบัน: Owner=owner, หลังร้าน=prototype, Staff/LINE/ลงทะเบียน=classic)
- Edge Function `it-control-center` **v2** (ต้นฉบับ `supabase/functions/it-control-center/index.ts`): `GET ?public=1` ไม่ต้องเข้าระบบ คืนเฉพาะค่า Theme · POST รับ `theme_package` · Scope ที่ล็อกเปลี่ยน Theme ไม่ได้ (409) · Owner เท่านั้นที่แก้ได้ + Audit Log
- หน้า Owner > ระบบ IT > IT Control Center: ทุกแถวมี เลือก Theme / เปิด-ปิด / ล็อก-ปลดล็อก แยกกัน · แสดงว่า "เครื่องนี้" อยู่ Scope ไหน
- ทดสอบ (Chromium จำลอง PC / iPhone / แอปที่ติดตั้ง): 18 ข้อผ่าน — ค่าตั้งต้นและลำดับ CSS เหมือนเดิมทุกหน้า, เปลี่ยน Scope หนึ่งไม่กระทบ Scope อื่น · Owner lock ชุดเดิม 27+4 ข้อผ่าน — **ยังไม่ได้ทดสอบบนเครื่องจริง**
- สถานะ Phase: A เสร็จ · B (แยก Scope + ตั้งค่า) ใช้งานได้จริงแล้ว · C (เก็บค่า/Audit บนเซิร์ฟเวอร์) ใช้งานจริง · D (Authentication Policy) ยังเป็น Draft ไม่บังคับใช้ — ตั้งใจไม่ผูก Login กับค่าที่แก้ผ่านเว็บจนกว่าจะอนุมัติ
- ยังไม่ครอบคลุม: `line.html` (LINE) ไม่โหลดตัวเลือก (ต้องเบา) · ฟีเจอร์/JS เฉพาะระบบ (ยังแยกด้วยโค้ด เช่น owner-pwa-lock ตรวจ owner context)
- Commits: `64dfdd8` (ตัวเลือก Theme + หน้าตั้งค่า + function source) และ commit นี้ (HANDOFF)

### หัวหน้ามือถือ + Approvals ล้นจอ (20 พ.ย. 2569 · Claude)
- ปัญหา: บนมือถือ หลังร้านแสดงทั้งแถบหัว (topbar) และการ์ดหัวใหญ่ (`.mhead`) ซ้ำกัน ชื่อเมนูติดกับคำอธิบาย ปฏิทินซ้ำ 2 ที่ · รูปประกอบหัวอยู่ใต้ปฏิทิน/ปุ่ม/ไอคอน · Approvals แถว "มีกะตามตาราง แต่ไม่พบการลงเวลา" ปุ่ม 5 ปุ่มล้นจอเลื่อนไม่ได้ · การ์ด "รออนุมัติ" ตัวหนังสือชิดขอบ
- แก้ (ไม่แตะ CSS ที่ใช้ร่วม): `css/prototype-fix.css` (ใหม่ · อยู่ในชุด Theme `prototype` ใน `js/app-scope.js`) — มือถือ <960px ใช้แถบหัวอย่างเดียวตามแบบเดิมของระบบ, รูปประกอบแสดงเฉพาะหัวที่ด้านขวาว่าง, ไอคอนขาวชัด, ปฏิทินเป็นเม็ดยาไม่ล้น, `.sumbox` มีระยะขอบ · จอ PC ไม่เปลี่ยน
- `css/mobile-fix.css` (ใหม่ · ลิงก์ใน index.html เป็นการจัดวาง ไม่ใช่ Theme): แถวที่มีปุ่ม ≥3 ปุ่ม บนจอ ≤680px ปุ่มขึ้นบรรทัดใต้ชื่อและตัดบรรทัดได้
- ตรวจด้วย Chromium จำลอง iPhone 13 / iPhone SE / PC ครบ 16 เมนู: ไม่มีส่วนหัวทับกัน ไม่มีหน้าล้นแนวนอน · PC ยังแสดงการ์ดหัวใหญ่เหมือนเดิม — ยังไม่ได้ดูบน iPhone จริง


### Super Advance IT — AI Operations Copilot Phase 1 (20 พ.ย. 2569)
- ตรวจระบบจริงก่อนต่อยอด: Supabase project ytxbnqosenolojifeikf ACTIVE_HEALTHY; it-monitor ACTIVE v2; it-monitor-every-5-minutes ทำงานทุก 5 นาทีอยู่แล้ว; Diagnostic Engine ปัจจุบันเป็น rule-based ไม่ใช่ LLM
- เพิ่ม AI Operations Copilot ในหน้า AI Monitoring: คำถามภาษาไทย + prompt shortcuts + คำตอบจาก OpenAI Responses API โดยใช้เฉพาะ health metrics / findings ที่ผ่าน whitelist; ไม่ส่งชื่อพนักงาน ลูกค้า หรือข้อความ LINE
- เพิ่ม Edge Function it-ai-ops: ตรวจ CMS Owner session ผ่าน Back Office bootstrap, CORS allowlist แบบ exact origins, จำกัดคำถาม 1,500 ตัวอักษร, context whitelist, timeout 30 วินาที, store=false, ไม่เปิด tool calling และไม่ execute คำสั่ง/แก้ production
- โหมดเริ่มต้น Read-only เท่านั้น; ระบบ monitor เดิมยังคงตรวจทุก 5 นาทีโดยไม่เปลี่ยน Cron หรือ Edge Function เดิม
- ต้องตั้ง Supabase Edge Function Secret OPENAI_API_KEY ก่อน AI Chat ใช้งานได้; ตั้ง OPENAI_MODEL ได้ (default gpt-6.2-astra). API usage/billing แยกจาก ChatGPT subscription
- ยังไม่ตั้ง secret และยังไม่ทดสอบ AI response จริง; หลังตั้ง secret ต้องทดสอบด้วยบัญชี Owner และตรวจ provider quota/model access ก่อนเปิดใช้
- Files: js/it-ops.js (ใหม่), supabase/functions/it-ai-ops/index.ts (ใหม่), js/owner.js, owner.html, css/owner.css
- Safety backlog: เพิ่ม durable audit/approval queue, action allowlist และ rollback verification ก่อนเปิด automatic remediation; ห้ามให้ AI execute SQL, change RLS/Auth, delete data หรือ deploy production เอง

- Post-deploy verification: client JS syntax ผ่าน; Owner JS syntax ผ่าน; Edge Function it-ai-ops ACTIVE v2; monitor cron เดิมยัง Active ที่ */5 * * * *; owner.html cache-bust owner.js 4.9.6 / owner.css 4.8.4 / it-ops.js 1.0.0
- หมายเหตุทดสอบ: ยังไม่สามารถทดสอบ AI provider response ได้จนกว่าจะตั้ง OPENAI_API_KEY; deployment สำเร็จไม่ได้แปลว่า AI chat พร้อมใช้งานทันที

### Super Advance IT — Phase 2 Observe-only Automation (20 Nov 2026)
- Added database tables: public.it_ops_incidents, public.it_ops_action_queue, public.it_ops_audit. RLS enabled; direct anon/authenticated table privileges revoked; service_role only. No public Data API grant.
- Deployed Edge Function it-ops-orchestrator v2. Uses existing backoffice CRON_KEY for scheduled invocation and existing Owner bootstrap session for read/approve/reject. It consumes latest it_monitor_runs, deduplicates incidents by fingerprint and monitor run, creates safe investigation proposals, and writes audit trail.
- Added Cron job it-ops-orchestrator-every-5-minutes (jobid 3, */5 * * * *) alongside existing it-monitor-every-5-minutes (jobid 2); existing monitor job unchanged.
- Added Incident & Approval Center to AI Operations Copilot. Owner can view recent incidents and approve/reject investigation plans. Approval only records human approval; it does NOT execute an action.
- Verified orchestrator v1 manually through pg_net HTTP response 200 and audit row: monitorRunId 302, findings 0, proposals 0, mode observe_only. Function subsequently updated to v2 for idempotent per-monitor-run counting and ALL_CLEAR filtering; scheduled deployment now v2.
- No automated remediation, DB writes from AI, resend/retry, cron restarts, permission changes, RLS changes, or deployments are enabled. All production-changing operations remain manual.
- AI model API key remains separate prerequisite for AI narrative analysis; scheduled deterministic triage does not depend on OpenAI key.
- Frontend versions: owner.js 4.9.6; owner.css 4.8.5; it-ops.js 1.1.0.
- Current health snapshot at test: latest monitor run had zero findings, so empty incident/approval queues are expected.
- Next Phase 2.1: after Owner UI verification, add explicit per-action allowlist, timeouts, cooldowns, rollback checks and an isolated dry-run executor; only then consider low-risk automatic remediation. No automatic repair until these controls and owner policy are tested.

### Super Advance IT — Phase 2.1 Controlled Dry-run (20 Nov 2026)
- Added `public.it_ops_action_runs` to record read-only dry-run simulations. RLS enabled; anon/authenticated privileges revoked; service_role only.
- Upgraded Edge Function `it-ops-orchestrator` to v3 (ACTIVE). Added exact action allowlist for dry-run, Owner session validation, approved-status requirement, approval expiry check, 30-minute cooldown per queue item, preflight evidence, simulation result and rollback-readiness metadata.
- Dry-run actions only read aggregated/system-health data: Outbox error counts by kind (no recipient/body), Cron job state/history, and latest IT Monitor metrics. No mail resend, cron enable/restart, order sync/retry, status edits, permissions changes, deploys, or production remediation.
- GET response now includes action-run history. Owner UI now shows approved items and a "ทดสอบ Dry-run" button only for allowlisted actions; pending approvals still require Owner decision.
- Frontend `js/it-ops.js` bumped to v1.2.0; `owner.html` references CSS v4.8.6. JavaScript syntax check passed.
- Verified `it-ops-orchestrator` deployed ACTIVE v3; Cron jobs `it-monitor-every-5-minutes` and `it-ops-orchestrator-every-5-minutes` remain active at 5-minute intervals. Database permissions check: RLS on; anon/authenticated SELECT denied; service_role SELECT allowed for all four ops tables.
- Current observed Outbox state: 1 mail error in last 24 hours. Current Monitor run had findings `OUTBOX_ERRORS` and `MAIL_NOT_CONFIGURED`. This should be investigated; no retry was performed.
- Supabase security advisors still report pre-existing broader project notices (RLS-enabled/no-policy tables, pg_net in public schema, one SECURITY DEFINER RPC, and leaked-password protection disabled). No unrelated security settings were changed in this phase.
- Phase 2.1 is a controlled dry-run only. No production-changing action executor is enabled. Next gate: test an actual Owner-approved dry-run from mobile/desktop Owner UI, then design a separately reviewed remediation adapter with tested rollback before enabling any automatic repair.

- Phase 2.1 follow-up verification fix: `it_monitor_runs.findings` and `metrics` are returned by the Postgres driver as JSON strings in this project. Orchestrator v4 now safely parses JSONB strings before triage/dry-run; without this fix, Monitor findings would have been incorrectly treated as empty. Next scheduled 5-minute cycle should now create the OUTBOX_ERRORS incident and Owner approval proposal from the live finding.

- Post-v4 deployment snapshot: Monitor run 303 contains `OUTBOX_ERRORS` + `MAIL_NOT_CONFIGURED`; the most recent orchestrator request visible in `net._http_response` was still the pre-v4 cycle (run 302), so the new JSONB parser has not yet been observed processing run 303. At snapshot time, incidents=0, pending approvals=0, dry-run records=0. Verify after the next scheduled orchestrator tick before considering Phase 2.1 end-to-end tested.

### Super Advance IT — Phase 2.2 Root Cause & Predictive Signals (20 Nov 2026)
- Added `public.it_ops_metric_history` and `public.it_ops_diagnostics` with RLS enabled; anon/authenticated privileges revoked; service_role only.
- Deployed `it-ops-orchestrator` v5 (ACTIVE). Each monitor cycle stores one deduplicated metric snapshot, derives evidence-based root-cause hypotheses from known finding codes, compares six system metrics against the previous five samples, and records low-confidence baseline signals. No production changes are executed.
- Owner GET response now includes latest diagnostic history and metric history. Owner Console shows Root Cause hypotheses, evidence, recommended verification steps, metric direction and forecast caveats.
- Verified manual scheduled invocation returned HTTP 200 for monitor run 304: 2 findings, 2 incidents updated, 0 new proposals (idempotent proposal keys), root-cause hypotheses for OUTBOX_ERRORS and MAIL_NOT_CONFIGURED; metrics show outbox errors stable at 1, stale orders 0, Supabase/Order heartbeats current, sync errors 0, SSO failures 0. Trend currently has only 2 samples and is explicitly marked baseline/low confidence; this is not statistical prediction.
- UI JavaScript syntax passed; UI parses JSONB arrays whether returned as native arrays or serialized JSON strings.
- Both Cron jobs remain active at */5 * * * *. Security verification: new diagnostic/history tables have RLS enabled; anon and authenticated SELECT denied; service_role SELECT allowed.
- Existing issue remains: 1 Outbox error in 24h and mail provider is not configured (MAIL_NOT_CONFIGURED). No resend or secret changes performed.
- Phase 2.2 is deployed and the first end-to-end diagnostic run succeeded. Next: collect a longer metric window (at least 24h / 288 five-minute samples) before fitting any meaningful forecast; consider AI-assisted diagnosis only after OPENAI_API_KEY and model configuration are confirmed. No autonomous remediation is enabled.


## Super Advance IT — Phase 2.3 (2026-11-20)

- Added isolated tables: `it_ops_anomaly_events`, `it_ops_dependency_map`, `it_ops_learning_feedback`. RLS enabled; anon/authenticated have no table privileges; service_role has access.
- Seeded 7 curated dependency relationships spanning Owner Console, Backoffice, Supabase, IT Monitor, IT Orchestrator, AI context, Mail provider, and Order pipeline.
- Deployed `it-ops-orchestrator` version 6. It now performs read-only anomaly checks for outbox errors, stale orders, order sync/SSO errors, and heartbeat age. Count-based anomaly checks require at least 5 prior samples and use a median baseline; heartbeat age has a fixed 10-minute threshold. Anomaly records are upserted and auto-resolved when readings return within thresholds. No remediation is triggered.
- Added Owner-only learning feedback POST with validated feedback types and audit logging. Feedback is stored for evaluation only; it does not train a model or alter thresholds automatically.
- GET response now exposes anomaly events, dependency map, and feedback history to the existing Owner UI.
- Owner UI adds Anomaly Detection, dependency map, and feedback controls. Asset versions: `it-ops.js?v=2.3.0`, `owner.css?v=4.8.8`.
- Verified JavaScript syntax with `new Function`. Manually invoked Cron endpoint: HTTP 200, monitor run 305, 2 findings, 2 incident upserts, 1 proposal, no anomalies detected. Existing Outbox issue and missing mail-provider configuration remain unresolved.
- Metric history is only 3 samples as of this deployment. Count-based anomaly detection remains in warm-up until 5 prior samples are available; no statistical forecasting or autonomous recovery is enabled.
- Production safety: no business/order/customer data was modified; no secrets, Cron schedules, authentication policies, or remediation actions changed.
- Commits: UI `28676ad34d41c830accc0c97e7ebaf17342b6af8`; Owner asset versions `82eb5b8418d5ac3ef22f4f6f108080e88b298cff`, `8802bfa3d01a6f9d93a3f0484d237d06951f324d`; CSS `0439b95453107dbc67d75ac42ccc7453cda98a51`.


## Phase 2.4–2.9 Production Foundation (20 พ.ย. 2569)
- Applied additive Supabase migration `it_ops_phases_24_29_foundation` to project `ytxbnqosenolojifeikf`.
- Added six tables: `it_ops_recovery_plans`, `it_ops_alerts`, `it_ops_notification_deliveries`, `it_ops_governance`, `it_ops_integration_test_runs`, `it_ops_forecast_snapshots`.
- Enabled RLS on all six tables; revoked client privileges from anon/authenticated; granted service_role.
- Added indexes for alert status, recovery plan status, notification delivery lookup, and integration test history.
- Seeded governance controls with safe defaults: autonomous remediation OFF, email notifications OFF, LINE notifications OFF, production-write stress tests OFF.
- Verified all six tables exist with RLS enabled.
- Verified both existing cron jobs remain active at */5 * * * *.
- Scope delivered: production database foundation only. Phase 2.4–2.9 application workflows, Owner UI, alert dispatch integrations, forecast engine, recovery execution, and end-to-end/stress testing are NOT complete yet. Existing orchestrator function was intentionally not replaced in this migration because current deployed implementation and repository source need reconciliation before a safe production function deployment.
- No production business/order/customer data changed; no cron schedules or secrets changed; no autonomous remediation enabled.

## ตรวจงาน GPT + แก้ 6 จุด (21 พ.ย. 2569 · Claude)
ตรวจ 78 commit ของ GPT (48ee867 → 6bb1cca) — แก้แล้ว:
1. **IT Ops Control Center ตอบ 500 ทุกครั้ง** (`URL is not a constructor`): `supabase/functions/it-ops-control-center` ตั้งตัวแปรชื่อ `URL` ทับ `new URL()` → เปลี่ยนเป็น `SUPABASE_URL` · deploy v5 · **อย่าตั้งชื่อตัวแปรทับของระบบ (URL, Request, Response, fetch)**
2. **หลังร้านมือถือ: เมนูล่างบังปุ่มในป๊อปอัปทุกอัน** — Theme Prototype/Owner ตั้ง `.bottom{z-index:50}` สูงกว่า `.scrim{z-index:20}` → `css/mobile-fix.css` ตั้ง `.scrim{z-index:60}` · เพิ่ม fixed element ใหม่ให้ต่ำกว่า 60 ถ้าไม่ใช่ป๊อปอัป
3. **Mgr/Staff ตั้งรหัสแอปบนหน้าหลังร้านไม่ได้** (`C is not defined`) — `js/app-lock.js` อ้าง `C` ที่มีเฉพาะ clock → ตรวจ `typeof C` ก่อน · เครื่องที่ผูกค้างจากช่วงพัง ลบได้ที่ ระบบ IT > วิธีเข้าระบบ
4. **`owner.html` มี `\n` ตัวอักษรจริง 2 จุด** (หลุดขึ้นจอ + CSS/สคริปต์ไปอยู่ใน body) → แก้เป็นขึ้นบรรทัดจริง
5. **IT Ops เสนองานตรวจซ้ำทุก 5 นาที** (95 รายการใน 11 ชม.) — `it-ops-orchestrator` v10: เสนอ 1 รายการต่อ incident+งาน ถ้ายังมีรายการรออนุมัติ/อนุมัติแล้วที่ยังไม่หมดอายุ · รายการซ้ำเดิม 47 รายการเปลี่ยนเป็น `expired` (ไม่ลบ)
   - **ไฟล์ใน repo เดิมเก่ากว่าที่ deploy** (ขาด anomaly/learning feedback) — ตอนนี้ `supabase/functions/it-ops-orchestrator/index.ts` = ตัวที่ deploy จริง · **deploy แล้วต้อง commit ต้นฉบับทุกครั้ง**
6. **ข้อมูล IT Ops ไม่มีการลบของเก่า** (~1.4 MB/วัน) — migration `it_ops_dedupe_queue_and_retention`: `private.it_ops_prune()` + pg_cron `it-ops-prune-daily` 03:23 น.: ผลตรวจ/diagnostics/metric 90 วัน, คิวที่จบแล้ว 90 วัน, anomaly ที่ปิดแล้ว 90 วัน, audit 365 วัน
- เพิ่ม: IT Ops ไม่เก็บอีเมล Owner ลง audit แล้ว (ใช้ username)
- ไม่แก้ตามเจ้าของสั่ง: #7 ผู้ช่วย AI (`it-ai-ops`) พักไว้ — ต้องซื้อ API ก่อน · #8 toast กลางจอทุกแอป — เจ้าของยืนยันให้คงไว้
- ทดสอบ: Owner lock 27/27 + 4/4, Theme scope 18/18, ชุดแก้ใหม่ 5/5, ฟังก์ชัน IT Ops ทดสอบด้วย stub (เดิม 500 → 200, dedupe ถูก) — ยังไม่ได้ลองกดหน้า IT Ops ด้วย session Owner จริง
- ยังค้าง (เล็ก): Line-Order มีไฟล์ทดลองค้างบนเว็บ (`sw.js`, `manifest.webmanifest` ไม่มีใครใช้, `international-sidebar-prototype.html`, `native-app/` GPS) · `it-dialog.js` ไม่ล้างตัวดักคีย์บอร์ดเมื่อปิดด้วยคลิก

### แอป IT: ย่อหัวข้อ + สถานะ + กระดิ่ง (21 พ.ย. 2569 · Claude)
- `js/owner-fold.js` (ใหม่ · โหลดท้าย `owner.html`): ทุกหน้าของ Owner Console ย่อหัวข้อไว้ก่อน แตะเพื่อขยาย — หัวข้อ `h3.h3` + เนื้อหาถัดไป และการ์ดที่มีหัวข้อในตัว (`section.group.pad` ที่มี `.h2`, `.oc-ops-panel`, การ์ดใน IT Control Center)
  - หัวข้อแสดง `ผิดปกติ N · ควรดู N · ปกติ N` (นับแถวละ 1 สถานะจาก `.oc-dot`/`.chip`) · มีผิดปกติ/ควรดู → กระดิ่ง 🔔 สั่น · เมนู "ตรวจ/ซ่อม" มีกระดิ่ง+จำนวน (จาก `OC.status`)
  - จำหัวข้อที่เปิดไว้ใน sessionStorage `ocf.open.v1` (คีย์ = หน้า + คำแรกของหัวข้อ) · ปุ่มขยาย/ย่อทั้งหมด · ส่วนสรุปบนสุด (hero/คะแนน/ปุ่มเครื่องมือ) ไม่ย่อ
  - ไม่แก้โค้ดหน้าเดิม: จัดรูปหลังวาดเสร็จด้วย MutationObserver — **ถ้าเพิ่มหัวข้อใหม่ ใช้ `<h3 class="h3">` หรือการ์ด `section.group.pad > .h2` จะได้ย่อ/นับสถานะอัตโนมัติ**
- ทดสอบ PC + iPhone (จำลอง) 18/18: หน้า IT สูงจาก ~3,800px เหลือ ~1,700px ตอนย่อ, ปุ่มในเนื้อหา/กราฟยังทำงาน
- ปรับรอบ 2 (ตามเจ้าของ): **หน้าแดชบอร์ดไม่ย่อ** (`SKIP.dash`) · กระดิ่งเป็นไอคอนเส้น (SVG) ในวงกลมสีอ่อน + จุดสี (เหลือง=ควรดู, แดง=ผิดปกติ) · หัวข้อเป็นการ์ดของตัวเอง ขยายแล้วการ์ดเนื้อหาเดิมต่อด้านล่าง (ไม่ซ้อนการ์ด) · มือถือสถานะอยู่บรรทัดเดียวกับหัวข้อถ้าพอ
  - บั๊กที่แก้: คลาส `ocf-b` ชนกับป้ายสถานะ ทำให้การ์ดใน AI Monitoring กว้างเกินจอ → ใช้ `ocf-card` / `ocf-inner`
  - IT Control Center: แถว Theme บนมือถือ ปุ่มกินที่จนชื่อแถวเหลือคำละบรรทัด (จากปุ่มที่เพิ่มเมื่อ 20 พ.ย.) → จอ ≤640px ปุ่มลงบรรทัดใต้ชื่อ
- ปรับรอบ 3 (21 พ.ย. · `owner-fold.js?v=1.2.0`): กระดิ่งไปติดปุ่ม "ตรวจใหม่" (ใช้ `data-oc="it"` เหมือนเมนู) → ใส่เฉพาะเมนู (`:not(.btn):not(.oc-card)`) · การ์ดหัวข้อใหญ่ขึ้นแบบการ์ด AI Monitoring + ไอคอนสถานะซ้าย (✓ / ! / ×) + บรรทัดสรุป `.ocf-sub`: ชื่อรายการที่ผิดปกติ/ควรดู (สูงสุด 2 + "และอีก N") · มีปัญหารายการเดียวแสดงรายละเอียดสั้นด้วย · ปกติหมด = "ตรวจ N รายการ · ปกติทั้งหมด"
- รอบ 4 (`owner-fold.js?v=1.2.2`): IT Control Center การ์ด **Theme Rollout** + **Owner Theme Preview** ย่อ/ขยายพร้อมกัน (`GROUPS` → `data-grp`, คีย์จำสถานะร่วม `<view>:grp:theme`) · Authentication Policy = ร่างข้อความเท่านั้น (`auth_profile` ใน `it_control_settings`) ไม่มีโค้ดไหนอ่านไปใช้ ไม่มีผลกับการเข้าระบบจริง (วิธีเข้าระบบจริงอยู่หน้า "เข้าระบบ")
- รอบ 5 (`owner-fold.js?v=1.3.0`): **Incident & Approval Center** แยกออกจากการ์ด AI Copilot เป็นการ์ดของตัวเองใต้ Copilot (`SOLO` ย้าย `#oc-ops-queue` ออกมา · id เดิม `it-ops.js` วาด/รีเฟรชได้ตามเดิม) ย่อไว้ก่อน · หัวการ์ดอ่านจาก `.oc-ops-queue-summary`: ป้าย "เหตุการณ์เปิด N / รออนุมัติ M" + กระดิ่ง · บรรทัดสรุป = ชื่อแผนที่รออนุมัติ
- **คะแนน System Health 84** (เจ้าของถามว่าผิดปกติไหม): สูตร `42_SuperIT.gs` = 100 − ผิดปกติ×15 − ควรดู×4 → ควรดู 4 รายการ (ตาราง `IT สรุปรายวัน` 21 พ.ย.):
  1) ส่งอีเมล — ยังไม่ตั้ง `RESEND_API_KEY` · 2) เซิร์ฟเวอร์ Supabase — ส่งออก mail ล้มเพราะคีย์เดียวกัน → **ข้อ 1–2 หายเมื่อเจ้าของตั้ง Resend secret**
  3) "ระบบเกิดข้อผิดพลาด 4 ครั้ง (7 วัน)" — error เก่าสมัย Google (MailApp/liffInfo_ 14–15 พ.ย.) หลุดช่วง 7 วันเองราว 22–23 พ.ย.
  4) "คำสั่งที่ช้า: delta 30 วิ (หน้าเว็บ)" — **ไม่ใช่ระบบช้า**: มือถือจอดับระหว่างรอ เวลาที่วัดได้ = timeout · แก้ `js/it-rum.js?v=4.5.5` ไม่นับคำสั่งที่ระหว่างรอหน้าถูกซ่อน (จอดับ/สลับแอป)


## Finance CMS — Manager / Staff + Final Verification (21 พ.ย. 2569 · branch `feat/finance-manager-final-verification`)
- **สถานะ branch ล่าสุด:** `59d53b521e4e7e24edd49e615ba492083b4cde3b` · ahead `main` 41 commits · behind 0 · ยังไม่ merge เข้า main
- Workflow: Manager/Staff สร้างคำขอ → Owner อนุมัติเอกสารรายจ่าย → Manager/Staff สร้างรายการจ่ายที่เชื่อมเอกสาร (ระบบส่งสถานะเป็น approved พร้อมบันทึกผู้อนุมัติเดิม) → ดำเนินการจ่ายเงินจริง → แนบหลักฐานใน private Storage → Final Verifier ตรวจและยืนยันความครบถ้วน
- Role codes: `manager`, `staff`, `verifier` ถูกเพิ่มใน schema/API และหน้าจัดการผู้ใช้; **ยังไม่มีการมอบสิทธิ์ให้ผู้ใช้จริงโดยอัตโนมัติ** เจ้าของระบบต้องกำหนดจาก CMS users
- Manager/Staff ได้สิทธิ์สร้างคำขอและบันทึกการจ่ายหลังอนุมัติ แต่ไม่มีสิทธิ์อนุมัติเอกสารหรือยืนยันเอกสารขั้นสุดท้าย
- Final Verifier มีสิทธิ์ดูคิวตรวจเอกสาร/เปิด signed URL และยืนยันเอกสารเท่านั้น ไม่มีสิทธิ์อนุมัติ จ่ายเงิน หรือแก้ยอดเงิน
- **Segregation of Duties:** ผู้สร้างรายการ, ผู้อนุมัติ และผู้บันทึกการจ่าย ห้ามเป็นผู้ตรวจเอกสารขั้นสุดท้ายของรายการเดียวกัน; API ตรวจ actor ทั้งสามและปฏิเสธเมื่อซ้ำกัน (403) · ตรวจซ้ำรายการที่ Verified แล้วจะถูกปฏิเสธ (409)
- หลักฐานจัดเก็บใน private Storage bucket จำกัดชนิดไฟล์ PDF/JPG/PNG/WEBP ขนาดไม่เกิน 20 MB; หลัง Verified แล้วห้ามแนบ/เปลี่ยนหลักฐานผ่าน workflow นี้
- E2E เพิ่มกรณี Manager/Staff/Verifier, multipart upload และ mock private Storage; **ยังไม่ได้ยืนยันผลรันชุด E2E ในรอบนี้ และยังต้องเพิ่มกรณีทดสอบ SoD actor ซ้ำโดยตรง**
- Migration `202611210006_finance_manager_final_verification.sql` เป็น additive; **ยังไม่ apply กับ Supabase และยังไม่ deploy Edge Function** · ห้ามนำขึ้น Production ก่อนรัน migration + E2E + UAT และตรวจ regression ของ CMS login/Finance roles
- Commits ล่าสุดที่รับเข้าประวัติ: `033ecb3` (SoD final verifier), `dd6a68b` (ส่งต่อ Owner approval ไปยัง disbursement ที่ผูกกับเอกสาร), `59d53b5` (เพิ่ม E2E ตรวจการอนุมัติ Owner ก่อนจ่าย)

## สิทธิ์ตามตำแหน่ง (รวม Finance) ที่ Settings › Permissions
- `js/perms-positions.js` (ใหม่, โหลดหลัง `hr-position-perms.js`): ตารางตำแหน่ง → Role หลังร้าน · บทบาท Finance · จำนวนเมนู · ปุ่มแก้ไข (เปิดฟอร์มตำแหน่งเดิม)
- ฟอร์มพนักงาน: ใต้ช่อง Role แสดงบทบาท Finance ตามตำแหน่ง (อ่านอย่างเดียว) — Role ในฟอร์มคือสิทธิ์หลังร้าน (Staff/Manager/HR/Owner) บทบาท Finance (ผู้อนุมัติ/ผู้ตรวจสุดท้าย/บัญชี) ตั้งที่ตำแหน่งเท่านั้น
- `hr-position-perms.js` เปิด `window.PosPerms` (อ่านอย่างเดียว) ให้ไฟล์ใหม่ใช้
- ตัวเลือก Owner ในฟอร์มพนักงานแสดงเฉพาะ Owner อยู่แล้ว (`ROLE_OPTS` ใน mod-hr.js); ยังไม่ได้ตรวจว่าเซิร์ฟเวอร์กันซ้ำ

## HR → Users → รหัสเปิดใช้งาน → ตารางงาน (ซิงก์ให้ต่อกัน)
สาเหตุที่เจอ: (1) สร้างบัญชีให้เฉพาะตอนเพิ่มพนักงานครั้งแรก เปลี่ยน Role ทีหลัง (เช่น Owner → Staff) ไม่สร้าง (2) บัญชีที่สร้างอัตโนมัติไม่มีรหัสเปิดใช้งาน เจ้าตัวเข้าไม่ได้ (3) หน้า Users ไม่บอกว่าใครยังไม่มีรหัส (4) ตารางงานแสดง Manager/Staff ทุกตำแหน่ง
- เซิร์ฟเวอร์ `62_HrAccess.gs` (ซอร์สใน CMS-server-src): บันทึกพนักงานทุกครั้ง → สร้างบัญชีที่ขาด (ยกเว้น Role Owner / ลาออก / ใช้ PIN เดิมของ HR) · ธง `noCode` ในรายการ users · op `hrEmpAccess` (สร้างบัญชี + ออกรหัส; Owner/Admin ทุกคน, HR เฉพาะ Staff/Manager ที่ยังไม่ตั้ง PIN ในสาขาที่ดูแล) · op `hrSyncUsers` (Owner/Admin) · `PUBLIC_SETTINGS` เพิ่ม `noSchedPos`
- `js/hr-access.js`: เพิ่มพนักงานใหม่ → ขึ้นรหัสเปิดใช้งานทันที · หน้า Users แผง "ต้องทำต่อ" (ออกรหัส / สร้างบัญชี + ออกรหัส / สร้างให้ทุกคน)
- `js/sched-positions.js` + คอลัมน์ "จัดตารางงาน" ที่ Settings › Permissions: ตำแหน่งที่เอาติ๊กออกไม่ขึ้นในตารางงาน (เก็บที่ `settings.noSchedPos`; คนที่มีกะ/รูปแบบกะอยู่แล้วยังแสดง)
- แก้บั๊กปุ่ม "แก้ไข" ในตารางสิทธิ์ตามตำแหน่ง: ACT ถูกคัดลอกตอน `defMod` — action ที่เพิ่มทีหลังต้องใส่ `ACT` เองด้วย
- Role Owner ของพนักงานใน HR (เช่น Final Verifier E004) สร้างบัญชีเองไม่ได้โดยตั้งใจ — ต้องตั้ง Role เป็น Manager/Staff ก่อน
- ทดสอบ: `tests/hr-access.test.mjs` (server) ใน CMS-server-src
- **ลงทะเบียนผ่าน LINE ยังใช้ได้ตามเดิม** (`19_LineReg.gs` + `44_OneReg.gs`) และไม่ชนกับการสร้างบัญชีอัตโนมัติ: `regCore_` เรียก `upsertMany_` ภายในเซิร์ฟเวอร์ ซึ่งไม่ผ่าน `hrUserSyncAfter_` จึงไม่สร้างบัญชีซ้ำ · คนที่ HR ออกรหัสไว้แล้วแต่ไปลงทะเบียน LINE จะได้ PIN จากการ์ด LINE แทน และรหัสเปิดใช้งานเดิมถูกล้างทิ้ง (ใช้ไม่ได้อีก) · คนที่ตั้ง PIN แล้ว ลงทะเบียน LINE ไม่เปลี่ยน PIN
- ปุ่ม "ออกรหัส" ในแผงต้องทำต่อ ใช้ `hrEmpAccess` (ไม่ใช่ `resetUserPin`) สำหรับบัญชีที่ผูกพนักงาน เพื่อให้เซิร์ฟเวอร์ปฏิเสธถ้าเจ้าตัวเพิ่งตั้ง PIN เอง แล้วโหลดข้อมูลใหม่ · บัญชีที่ไม่ผูกพนักงานยังใช้ `resetUserPin`
- ทดสอบเพิ่ม: `tests/line-reg.test.mjs` (25 ข้อ) ใน CMS-server-src
- แก้ตาราง "สิทธิ์ตามตำแหน่ง" ค้างที่ "กำลังโหลด": หน้า Settings › Permissions สั่ง `hrLoadPositions()` เองแล้ว (เดิมต้องเปิด HR › Positions ก่อน) · ไม่ใช้ `PosPerms.ready()` ซึ่งบังคับว่าต้องมีตำแหน่งที่ตั้งสิทธิ์แล้วอย่างน้อย 1 รายการ · โหลดไม่สำเร็จมีปุ่ม "ลองใหม่"
- ตรวจการลบแล้ว: ลบพนักงาน → `afterRemoveLink_` (46_ITLinks.gs) ลบบัญชีผู้ใช้ที่ผูกไว้ให้ด้วย · ลบพนักงานที่มีประวัติเวลา/เงินเดือนไม่ได้ (ให้เปลี่ยนเป็น "ลาออก" ซึ่งปิดบัญชีให้เอง) · "ลบถาวร" (45_ITPurge.gs) ลบ PIN/LINE/Authenticator และตัด session

## Role ใหม่: Final Verifier (verifier) + สิทธิ์เมนูตามตำแหน่งในหน้า Permissions
- เซิร์ฟเวอร์ `63_RoleVerifier.gs`: `ROLES.verifier`, `ROLE_PREFIX.verifier='fv_'`, `DEFAULT_PERMS.verifier=['approve_time','approve_stock','time','schedule_view']`, `ORDER_ROLE.verifier='manager'` (Line-Order), `HR_PREFIXES` เพิ่ม `fv_`, override `scopeFor_` → เห็นทุกสาขา, ข้อตรวจ IT `role_verifier`
- หน้าเว็บ `js/role-verifier.js`: `ROLE_NAME`/`UPREFIX`/`DEFAULT_PERMS`/`PERM_ROLES` + override `savePerms` (ของเดิมฮาร์ดโค้ด 4 ระดับ จะตกระดับใหม่) + เพิ่มตัวเลือกในช่อง Role ของฟอร์มพนักงานและฟอร์มผู้ใช้ + เติมหัวคอลัมน์และแถวขอบเขตสาขาในตารางสิทธิ์
- **ค่าเริ่มต้นสิทธิ์ของ verifier ต้องตรงกันทั้ง 2 ไฟล์เสมอ** (กติกาเดียวกับ mod-settings.js)
- `js/hr-position-perms.js`: `EMP_ROLES` / `ROLE_TH` / ตัวเลือกใน `openPosition` เพิ่ม verifier (ตำแหน่งตั้ง Role นี้ให้พนักงานได้)
- `js/perms-positions.js`: ตารางที่ 2 "สิทธิ์เมนูตามตำแหน่ง" (แถว = เมนู, คอลัมน์ = ตำแหน่ง) บันทึกผ่าน `save-template` เฉพาะตำแหน่งที่เปลี่ยน และคง Role/บทบาท Finance ของตำแหน่งไว้
- ทดสอบ: `tests/role-verifier.test.mjs` (22 ข้อ) + หน้าเว็บ PC/iPad/iPhone 24 ข้อ

## ผลตรวจทั้งระบบ 22 พ.ย. 2569 13:35
**ปกติดี** — gas.enc บน main ตรงกับซอร์สใน CMS-server-src · ไม่มี action/op ที่หน้าเว็บเรียกแล้วเซิร์ฟเวอร์ไม่มี · ค่าเริ่มต้นสิทธิ์เว็บ = เซิร์ฟเวอร์ ทุกระดับรวม verifier · cron 4 งานสำเร็จหมด ไม่ล้มเหลวใน 24 ชม. · ซิงก์ Line-Order ไม่มี error · พนักงาน 3 ↔ บัญชีผู้ใช้ 3 ↔ staff 4 (รวม owner) ครบ ไม่มีบัญชีกำพร้า · สาขา CMS 1 ↔ Line-Order 1

**แก้แล้วใน PR นี้** — เลข `?v=` ไม่ตรงกันข้ามหน้า (`app-scope` 1.0.1/1.0.2, `toast-ux` 4.5.4/4.5.5, `order-link` 4.8.5/4.7.0 → เสี่ยงบางหน้าใช้ไฟล์เก่าจากแคช) · ลบ `js/email-otp.js` ที่ไม่มีใครโหลดแล้ว

**ยังค้าง รอเจ้าของตัดสินใจ**
1. **ตำแหน่งผูกด้วยชื่อ ไม่ใช่ id** — พนักงานทั้ง 3 คนมี `positionId` ว่าง มีแต่ `position="บาริสต้า"` · `posOfEmp` จึงต้องเทียบด้วยชื่อ ถ้าเปลี่ยนชื่อตำแหน่งใน Positions สิทธิ์/Role ตามตำแหน่งจะหลุดเงียบๆ (คนที่บันทึกใหม่หลังจากนี้ได้ `positionId` แล้ว) → ควร backfill ครั้งเดียว
2. **ตำแหน่งไม่ซิงก์ไป Line-Order** — `order-link.js` ซิงก์ชื่อ/Role/สาขา แต่ไม่ซิงก์ `staff.position_id` · ตอนนี้ Pae = ผู้จัดการร้าน ใน Line-Order แต่ CMS = บาริสต้า, Don/JJ เป็น null
3. **iam_sync_outbox ไม่มีตัวประมวลผล** — `hr-position-api` เขียน event อย่างเดียว (มี 1 รายการค้าง pending ตั้งแต่ 11:59) และ `iam_principal_role_grants` = 0 ทั้งที่ `iam_position_role_bindings` มี 2 → ระบบ IAM ต่อไม่ครบ ยังไม่กระทบการใช้งาน
4. **แจ้งเตือนซ้ำที่ auto-heal แก้ไม่หาย** — "คำสั่งช้า delta → อุ่นแคชทั้งหมด (แก้อัตโนมัติ 3 ครั้งแล้วยังเกิดซ้ำ)" 13:20
5. **เรื่องอีเมลค้างเป็น incident เปิดอยู่** — `it_ops_incidents` id 2 "ยังไม่ได้ตั้งค่าระบบอีเมล" + `SUPA_IT.lastErr` = RESEND_API_KEY · เลิกใช้อีเมลแล้ว (61_LineReset) ควรปิดหรือซ่อนข้อตรวจนี้
6. **PR เก่าค้าง 5 รายการ** — #3 และ #4 ถูกแทนที่ด้วย #39/#38 ที่ merge แล้ว · #19 ถูกแทนที่ · #5 ซ้ำกับระบบอัปเดตที่มีอยู่ · #1 ขัดกติกา Theme แยก Scope

## แก้ 6 เรื่องที่ค้างจากผลตรวจ (22 พ.ย. 2569 บ่าย)
1. **ตำแหน่งผูกด้วยรหัสแล้ว** — ต้นเหตุจริง: คอลัมน์ `positionId` / `positionCode` มีอยู่ในแผ่นพนักงาน แต่ **ไม่เคยประกาศใน `TABLES`** เซิร์ฟเวอร์จึงทิ้งค่าที่หน้าเว็บส่งมาทุกครั้ง · แก้ที่ `66_PositionId.gs` (ประกาศคอลัมน์ + ข้อตรวจ IT `pos_link`) และ `js/pos-id-fix.js` (เติมรหัสอัตโนมัติทุกครั้งที่บันทึก + ปุ่ม "ซ่อมการเชื่อมตำแหน่ง" สำหรับข้อมูลเก่า)
2. **ตำแหน่งซิงก์ไป Line-Order** — `64_OrderPosition.gs` ส่ง `position` / `positionCode` / `positionId` ไปกับ roster · `server/order-link.js` แปลงเป็น `hr_positions.id` แล้วเขียน `staff.position_id` (หาไม่เจอ = คงค่าเดิม ไม่ล้างทิ้ง) · **ต้อง deploy ฟังก์ชัน `backoffice` ให้ชี้ SHA ใหม่**
3. **IAM outbox** — ไม่มีตัวรับจริง (hr-position-api เขียนอย่างเดียว) จึงทำให้ "เห็น" แทนการซ่อน: หน้า Settings › Permissions แสดงจำนวนที่ค้างพร้อมบอกว่ายังไม่มีระบบปลายทาง ถ้าไม่ต่อระบบอื่นก็ปล่อยไว้ได้
4. **แจ้งเตือน delta ช้าซ้ำ** — ต้นเหตุ: `it-rum.js` ส่งเวลาที่วัดจาก**เบราว์เซอร์ผู้ใช้** (รวมเน็ต) เข้าถังเดียวกับเวลา**ฝั่งเซิร์ฟเวอร์** ข้อตรวจจึงเห็นเป็นวินาทีแล้วสั่ง "อุ่นแคช" ซึ่งแก้ไม่ได้ → เตือนวนไม่จบ · ข้อมูลจริง: delta ฝั่งเซิร์ฟเวอร์ = 2 มิลลิวินาที, ฝั่งเบราว์เซอร์ 0.9–9 วินาที · แก้ที่ `65_PerfSplit.gs` แยกเป็นคนละข้อ (ฝั่งผู้ใช้ไม่มีปุ่มแก้อัตโนมัติ เกณฑ์ 8 วิ) และเปลี่ยนป้าย "Google" เป็น "เซิร์ฟเวอร์"
5. **อีเมล** — ตัดข้อตรวจ `MAIL_NOT_CONFIGURED` ออกจาก `supabase/functions/it-monitor/index.ts` (ระบบเลิกใช้อีเมลแล้ว) · it-ops-orchestrator จะปิด incident เองเมื่อไม่เห็น finding นี้อีก · **ต้อง deploy ฟังก์ชัน `it-monitor`**
6. PR เก่า #1 #3 #4 #5 #19 ปิดแล้ว พร้อมเหตุผลในแต่ละอัน

## Deploy ฟังก์ชัน (22 พ.ย. 2569 14:00)
- `backoffice` version 14 — ปักที่ SHA `ac379f700b202502532fc0ad76e5b223a4a25147` (main หลัง merge PR #45) เพื่อให้ `server/order-link.js` ฉบับที่ซิงก์ `staff.position_id` มีผล
  **แก้ `server/*.js` ครั้งต่อไปต้อง deploy ฟังก์ชันใหม่ให้ชี้ SHA ใหม่เสมอ** (ของ `gas.enc` ไม่ต้อง — โหลดเองทุก 60 วิ)
- `it-monitor` version 6 — ตัดข้อตรวจ `MAIL_NOT_CONFIGURED` ออก

## Role Final Verifier: ปรับให้เป็นงานตรวจสอบล้วน (22 พ.ย. 2569 เย็น)
1. **ตัดสิทธิ์ `time` (Time Attendance)** ออกจากค่าเริ่มต้นของ verifier — เหลือ `approve_time`, `approve_stock`, `schedule_view` (แก้ทั้ง `63_RoleVerifier.gs` และ `js/role-verifier.js` ให้ตรงกัน)
2. **ตั้งรหัสปลดล็อกแอป (App Lock) ได้แล้ว** — ต้นเหตุ: `APP_LOCK_ROLES={staff,manager}` ใน `48_AppLock.gs` ไม่มี verifier → `devReg(check)` ตอบ `allowed:false` แอปเลยไม่ชวนตั้งรหัส · เพิ่ม `APP_LOCK_ROLES.verifier = 1` ใน `63_RoleVerifier.gs`
3. **หน้า Today ของ Role นี้เปลี่ยนใหม่** (`js/today-verifier.js`): ตัด "ของฉัน" (ปุ่มลงเวลา/กะ/ชั่วโมง) และ "วันนี้ของสาขา" ออก · แทนด้วยการ์ดสรุป (อนุมัติ / ไม่อนุมัติ / รออนุมัติ) + เลือกดูย้อนหลังรายวัน + รายการที่ตรวจไปแล้ว · Role อื่นใช้หน้าเดิมไม่เปลี่ยน
4. **การ์ดหัวหน้าใหม่** gradient เขียวพร้อมตราตรวจสอบ ทักทายตามเวลา บอก Role/สาขา และจำนวนที่ตรวจแล้ว
- `js/approve-history.js` เปิด `window.ApproveHistory = { items }` (อ่านอย่างเดียว) ให้ today-verifier ใช้ข้อมูลชุดเดียวกับหน้า Approvals
5. **รหัสปลดล็อกแอปใช้ได้ทุกระดับแล้ว** (`67_AppLockRoles.gs` + `js/app-lock-roles.js`): เดิม `APP_LOCK_ROLES` เป็นรายชื่อตายตัว {staff, manager} → HR / Admin / Role ใหม่ไม่เห็นเมนูและไม่มีใครรู้ · ตอนนี้คิดจาก `ROLES` ทั้งหมดทุกครั้งที่ใช้ และเจ้าของร้านปิดเป็นราย Role ได้ที่ Settings › Permissions (เก็บที่ `settings.appLockOff` · ว่าง = เปิดทุกระดับ) · บัญชีหลัก owner ยังใช้ทางของตัวเองใน `60_OwnerAppLock.gs`
6. **My Workspace / แท็บ Clock ซ่อนสำหรับ Role ที่ไม่ลงเวลา** — เดิมเงื่อนไขคือ `S.me.empId` อย่างเดียว ใครผูกพนักงานก็เห็นหมด · เพิ่ม `myWorkspace()` ใน `js/app.js` (3 จุด) อ่านจาก `settings.noClockRoles` (ค่าเริ่มต้น `verifier`) · เซิร์ฟเวอร์เพิ่มคีย์นี้ใน `PUBLIC_SETTINGS` (63_RoleVerifier.gs)
7. **app-lock.js มีรายชื่อ Role ซ้ำอีกชุดฝั่งหน้าเว็บ** (`ROLES = {staff, manager}`) — แก้เซิร์ฟเวอร์อย่างเดียวจึงไม่พอ แอปไม่เคยถามเซิร์ฟเวอร์ด้วยซ้ำ · ตัดรายชื่อฝั่งหน้าเว็บทิ้ง ให้ `devReg check` ของเซิร์ฟเวอร์เป็นคนตัดสินที่เดียว
8. **ปุ่มแป้นรหัสปลดล็อกเป็นวงรี** — CSS เดิมเอาความกว้างจากคอลัมน์ grid (68–72px) แต่เอาความสูงจาก `clamp(..,vh,..)` คนละทาง ทำให้สองค่าไม่เท่ากันเกือบทุกจอ · แก้เป็น `aspect-ratio:1` แล้วให้ทุก breakpoint ย่อที่ "ความกว้างคอลัมน์" แทนการตั้งความสูง · ทดสอบ 8 ขนาดจอ (รวมแนวนอนและจอเตี้ย) ปุ่มกลมครบ ไม่ล้นจอ กดได้ทุกจอ (>=44px)

## หนังสือรับรองหัก ณ ที่จ่าย (50 ทวิ) — ต้นฉบับ / สำเนา
- เดิมพิมพ์ 2 ใบต่อรายการ แต่ใบแรกใช้ **เลขลำดับรายการ** มาเป็นเลขฉบับ (`'ฉบับที่ ' + (i+1)`) ทำให้รายการที่ 2 กลายเป็น "ฉบับที่ 2 — ผู้มีหน้าที่หักภาษี" ซึ่งผิด และไม่มีคำว่าต้นฉบับ/สำเนา
- แก้ที่ `modules/finance/js/fin-pages-docs.js`: ทุกรายการพิมพ์ **ต้นฉบับ (ฉบับที่ 1) — สำหรับผู้ถูกหักภาษี ณ ที่จ่าย ใช้แนบพร้อมกับแบบแสดงรายการภาษี** และ **สำเนา (ฉบับที่ 2) — เก็บไว้เป็นหลักฐาน** · ใส่กรอบให้คำว่าต้นฉบับ/สำเนาเด่นเวลาพิมพ์
- bump `fin-pages-docs.js?v=1.2.2` ใน `fin-core.js` และ `V=1.3.4` ใน `js/finance-embed.js`
## กระดิ่ง "งานที่รอคุณ" รวม 2 ระบบ + Today ของ Final Verifier เห็นงาน Finance
- `js/work-inbox.js` (ใหม่): รวมงานค้างจากหลังร้าน (`approvals()` ใช้ข้อมูลในเครื่อง ไม่เรียกเซิร์ฟเวอร์เพิ่ม) กับงานเบิก–เคลียร์ (`finance-api?action=expense-flow&tab=todo` ถามครั้งเดียวแล้วจำ 60 วิ · 401/403 = ปิดถามถาวรสำหรับบัญชีนั้น) · แสดงกระดิ่งใน `.topbar .tools` ทุกหน้าจอ · กดแล้วเห็นรายการพร้อมลิงก์ไปถูกระบบ
- เปิด `window.WorkInbox = { total, finTodo, finItems, refresh }` ให้ไฟล์อื่นใช้ตัวเลขชุดเดียวกัน
- `js/today-verifier.js`: ไทล์ "รออนุมัติตอนนี้" และการ์ดหัว นับรวมงาน Finance แล้ว + เพิ่มส่วน "เบิก–เคลียร์ค่าใช้จ่าย ที่รอคุณตรวจ" พร้อมลิงก์เข้าใบนั้นตรงๆ (แก้ปัญหา Role นี้ไม่มีหน้า Approvals ของตัวเอง)
- **บทเรียน**: `MutationObserver` ที่เรียกฟังก์ชันซึ่งเขียน DOM กลับเข้าไปในขอบเขตที่เฝ้าอยู่ = วนลูปไม่รู้จบ (เจอตอนเทสต์ เบราว์เซอร์ค้าง) · แก้ด้วยการเขียน DOM เฉพาะตอนค่าเปลี่ยนจริง + รวมรอบด้วย `requestAnimationFrame` · มีเทสต์กันไว้แล้ว

### แก้ต่อ (22 พ.ย. 2569 กลางคืน) — `work-inbox.js?v=1.1.0`
เจ้าของร้านเจอ: กระดิ่งขึ้น 1 แต่ Today ของ Final Verifier บอก "ไม่มีค้าง" แล้วสักพักเลขบนกระดิ่งหายไปเอง — เป็นคนละบั๊ก 2 ตัวในไฟล์เดียวกัน ทั้งคู่มาจากการแก้ลูป MutationObserver รอบที่แล้ว
1. **หน้าไม่วาดใหม่หลังคำตอบจากการเงินมาถึง** — หน้า Today อ่าน `finTodo()` ตอนวาด แต่ `finance-api` ตอบทีหลัง เดิมมีแค่ `paint()` (วาดเลขบนกระดิ่ง) ไม่ได้สั่งวาดหน้าใหม่ → กระดิ่งถูก หน้าเป็น 0 · แก้: `afterFin()` สั่ง `App.render()` เฉพาะตอนตัวเลขเปลี่ยนจริง (`drawn`) — วาดหน้าใหม่ไม่ยิงเซิร์ฟเวอร์ซ้ำ จึงไม่วนลูป
2. **เลขหายเมื่อหน้าวาดใหม่** — `paint()` กันลูปด้วยตัวแปร `shown` (เขียน DOM เฉพาะตอนค่าเปลี่ยน) แต่เวลาหน้าวาดใหม่ ปุ่มกระดิ่งเดิมหายไปทั้งปุ่ม แล้ว `put()` สร้างปุ่มใหม่ที่ยังว่าง · `shown` ยังจำเลขเดิมอยู่ → `paint()` คิดว่า "ค่าเท่าเดิม ไม่ต้องเขียน" ปุ่มเลยว่างตลอด · แก้: ตั้ง `shown = -1` ทุกครั้งที่สร้างปุ่มใหม่
- เทสต์ใหม่จำลองลำดับเหตุการณ์จริง (การเงินตอบช้า → หน้าวาดใหม่) ทั้ง PC และมือถือ · ยืนยันว่าเทสต์จับบั๊กได้จริงโดยรันกับไฟล์ก่อนแก้แล้วตก 2 ข้อ

### แก้ต่อรอบ 3 (22 พ.ย. 2569 กลางคืน) — `work-inbox.js?v=1.2.0`
อาการที่เจ้าของร้านเจอ: **เปิดแอปครั้งแรกไม่เห็นงาน ครั้งที่สองเห็น วนแบบนี้** · ตรวจฝั่งเซิร์ฟเวอร์แล้วไม่ใช่ที่ข้อมูล (`finance.expense_clearances` มี 1 ใบสถานะ `owner_approved` = คิวผู้ตรวจ · `finance.user_roles` มี `verifier` active · log ของ `finance-api` ตอบ 200 ทุกครั้ง)
ต้นเหตุคือ **ถามครั้งเดียวต่อการเปิดแอป ถ้าครั้งนั้นพลาดก็จบ**: `finFetch` ถูกเรียกจาก `put()` เฉพาะตอนสร้างปุ่มกระดิ่งใหม่ และไม่ว่าสำเร็จหรือไม่ก็ตั้ง `F.at = now` = จำว่า "ถามแล้ว" 60 วิ · ไม่มีใครถามซ้ำอีกเลยทั้งรอบการใช้งาน · เปิดแอปครั้งแรกเป็นจังหวะที่พลาดง่ายที่สุด (ฟังก์ชันเพิ่งตื่น เน็ตมือถือยังไม่นิ่ง session เพิ่งต่อ) → ครั้งแรกเห็น 0 ครั้งที่สองเห็น 1
1. **ไม่สำเร็จ = ถามใหม่เอง** 6, 12, 18, 24, 30 วินาที (สูงสุด 5 ครั้ง) แล้วปล่อยให้รอบเช็คปกติรับช่วง
2. **401 ไม่ใช่คำตอบสุดท้ายอีกต่อไป** — เดิม 401 (session ยังไม่พร้อม) ปิดการถามถาวรทั้งรอบ · ตอนนี้ลองได้ 3 ครั้งก่อนเลิก · **403 เท่านั้น** ที่แปลว่าไม่มีสิทธิ์ Finance จริง (ตรงกับที่ `finance-embed.js` ทำอยู่แล้ว)
3. **รอบเช็คทุก 2 นาที** ระหว่างเปิดแอปค้างไว้ + ถามใหม่เมื่อค่าเก่าเกิน 60 วิ ตอนวาดหน้า → เปิดแอปทิ้งไว้ก็เห็นงานใหม่เอง ไม่ต้องปิดเปิด
- เทสต์ `wi3`: ครั้งแรก 500 / ครั้งแรก 401 → ต้องถามใหม่เองจนกระดิ่งขึ้นโดยไม่ปิดเปิดแอป · 403 → ถามครั้งเดียวแล้วเลิก ไม่ยิงซ้ำ

### รายการ "รหัสปลดล็อกแอป" ตัวหนังสืออ่านไม่ออก — `app-lock-roles.js?v=1.1.0`
- ของเดิมยืมคลาส `.days` (ช่องเลือกวันในตารางงาน) ซึ่งตั้งไว้สำหรับตัวอักษรสั้นๆ และ `app.css` บังคับ `color:#fff` ตอนติ๊ก · Theme ทุกชุดเปลี่ยนพื้นหลังตอนติ๊กเป็นสีอ่อน (`#eaf4ed`) ด้วย `!important` แต่ไม่ได้แก้สีตัวอักษร → **ขาวบนเขียวอ่อน อ่านไม่ออก** (วัดได้ contrast 1.1 ต่ำกว่าเกณฑ์ 4.5 มาก) และกล่องสูงแค่ 40px
- แก้โดย**ไม่แตะ CSS ที่ใช้ร่วม** (กติกาใน AGENTS.md): ทำคลาสของตัวเอง `.alr` ใส่ `<style id="alr-css">` ในไฟล์นี้ · ไม่บังคับสีตัวอักษรเลย ใช้สีของ Theme · ติ๊กแล้วบอกด้วยกรอบสี ไม่ใช่พื้นทึบ · กล่องสูง 46px · เรียงเป็นคอลัมน์อัตโนมัติตามความกว้างจอ
- เทสต์ `alr2` วัด contrast จริงจากหน้าเว็บ 4 Theme × 2 ขนาดจอ (พื้นฐาน / owner / prototype / theme-b) ได้ 16.5 ทุกชุด · รันกับไฟล์ก่อนแก้ได้ 1.1 และตกตามคาด

## อนุมัติแล้วหน้าจอเปลี่ยนทันที (perf)
- **วัดจากข้อมูลจริงก่อนแก้**: ฝั่งเซิร์ฟเวอร์ 1–3 มิลลิวินาที (`it_perf` via=s) แต่เวลาที่วัดจากเครื่องผู้ใช้ (via=w) 0.4–23 วินาที → คอขวดคือการเดินทางไป–กลับของเน็ต ไม่ใช่เซิร์ฟเวอร์ อย่าไปไล่ปรับฝั่งเซิร์ฟเวอร์
- `js/approve-fast.js` (ใหม่): ทับเฉพาะ action ที่ยืนรอผลกลับ — `apFix` (ขอแก้เวลา) และ `apAll` (อนุมัติทั้งหมด หมวด FIX) เปลี่ยนไปใช้ `DB.bg` · เวลาทำงานที่เซิร์ฟเวอร์คำนวณกลับมา (`extra.attendance`) ยังลงครบ แค่ลงเมื่อผลมาถึง · ล้มเหลวเมื่อไร `DB.bg` คืนค่าเดิมและเตือนให้เอง
- ทุก action อนุมัติ อัปเดตเลขบนกระดิ่งด้วย (เรียก `WorkInbox.refresh(false)` ใช้ค่าที่จำไว้ ไม่ยิงเซิร์ฟเวอร์ซ้ำ)
- **ฝั่ง Finance ยังไม่แก้**: `fin-pages-flow.js` ทำ `api.post` แล้วตามด้วย `F.reload()` = ไป–กลับ 2 รอบเรียงกัน เป็นดีไซน์ของโมดูลนั้น ถ้าจะทำให้ทันทีต้องแก้แกนกลางของโมดูล Finance — รอเจ้าของร้านตัดสินใจ

## AI Intelligence Network (PR #59–#63 ของอีก AI) — ตรวจและปิดช่องโหว่ 23 พ.ย. 2569
ของเดิมทำไว้ดีหลายอย่าง: ตรวจสิทธิ์ Owner ที่เซิร์ฟเวอร์จริง · `SET TRANSACTION READ ONLY` · จำกัด Origin · escape HTML ครบ · แยกไฟล์ใหม่ + bump `?v=`
สิ่งที่แก้รอบนี้ (ไม่เปลี่ยนพฤติกรรมฝั่งเซิร์ฟเวอร์ ไม่ deploy ใหม่):

1. **ซอร์สใน repo ไม่ตรงกับของที่รันอยู่จริง (สำคัญที่สุด)** — ฟังก์ชัน `it-intelligence-network` ที่ deploy อยู่คือ **version 3** (`ezbr_sha256 27c6e3d8…`, updated 22 พ.ย. 22:53) มี `incident_center` และอ่านอีก 6 ตาราง (`it_ops_incidents`, `it_ops_dependency_map`, `it_ops_diagnostics`, `it_ops_action_queue`, `it_ops_notification_deliveries`, `it_ops_alerts`) แต่ไฟล์ใน repo ยังเป็นรุ่นแรกจาก PR #59 ที่ไม่มีส่วนนี้ → deploy จาก repo เมื่อไหร่ ศูนย์สั่งการ Incident หายทั้งแผง · **แก้: นำซอร์สที่รันจริงกลับเข้า repo แล้ว** (อ่านจาก Supabase โดยตรง) · หมายเหตุ: `data_sources` ในคำตอบยังไม่ได้ลิสต์ตาราง `it_ops_*` — ปล่อยไว้ให้ตรงกับของที่ deploy จริง ถ้าจะแก้ต้อง deploy พร้อมกัน
2. **เส้น Owner → ทุกแผนกเป็นแดงประตายตัว** (`'missing'` ฝังไว้คงที่) ขัดกับคำอธิบายของตัวเอง · แก้ให้สะท้อนของจริง: เขียวเมื่อแผนกนั้นมี Department Record ใน `org_departments` แดงประ + ป้าย "ไม่มี Department Record" เมื่อเป็นกลุ่มงานที่ยังไม่มีหน่วยงานในฐานข้อมูล
3. **ผังตรึงไว้ที่ 5 แผนก / 4 แอป** — `xCenters` มี 5 ค่า แผนกที่ 6 ได้พิกัด `undefined` → กล่องหาย · แอปตัวที่ 5 ทับแถว Database · แก้ให้คำนวณความกว้าง/ความสูง/จุดกึ่งกลางจากจำนวนจริงทุกครั้ง
4. **ที่อยู่ API ฝังไว้ในไฟล์** → อ่านจาก `AMZ_API` ใน `js/config.js` ตามกติกา (เหลือค่า fallback เดิมไว้)
5. **รีเฟรช 5 นาทีแล้วเด้งกลับจุดเริ่มต้น** — ของเดิมวาดใหม่ทั้งหน้า · เพิ่ม `itnAutoRefresh()` ที่จำสิ่งที่กำลังดู (`ITN.selected`) และตำแหน่งเลื่อนจอ และคงภาพเดิมเมื่อเน็ตสะดุด · `js/owner.js` เรียกตัวนี้แทน · ตัวจับเวลา**ไม่รั่ว** (ตรวจแล้ว `ocGo` เคลียร์ก่อนทุกครั้ง)

**สิ่งที่ยังไม่ใช่บั๊กแต่ต้องรู้ก่อนเชื่อหน้านี้** (ข้อมูลจริง ณ 23 พ.ย.): `iam_principal_role_grants` active = **0** · `iam_position_role_bindings` active = **0** · `org_organizations` = **0** · `org_departments` มี 3 (OPERATIONS, FINANCE, FINANCE_ACCOUNTING) ไม่มี HR และ IT → สองแผนกนี้ขึ้น Acting Owner ตลอด · `staff` 4 คน ผูกตำแหน่งแล้ว 3 · แปลว่าแผนที่ตอนนี้สะท้อน "ยังไม่ได้ผูก" ไม่ใช่ "ระบบพัง"

เทสต์ `itn` (PC + มือถือ): 6 แผนก/5 แอป → ผังกว้างพอ กล่องไม่ทับกัน พิกัดไม่ NaN · เส้นเขียว 4 แดง 2 ตรงกับข้อมูล · ที่อยู่ API มาจาก config · จำสิ่งที่เลือกไว้ได้และของที่หายไปไม่ทำให้หน้าพัง

## ใยแมงมุม · ตัวตรวจความเชื่อมโยง (23 พ.ย. 2569)
เจ้าของร้านต้องการเลิกแก้ที่ปลายเหตุ: บั๊กที่เจอซ้ำๆ ทุกตัวมีรูปแบบเดียวกัน — **ของที่ต้องตรงกันอยู่คนละที่ 2 จุด แล้วไม่มีใครตรวจ**
(รายชื่อ Role ฝั่งเว็บ vs เซิร์ฟเวอร์ · แก้ js แล้วลืม bump `?v=` · ปุ่มเรียก action ที่ไม่มีคนรับ · ซอร์ส Edge Function ใน repo ไม่ตรงกับที่ deploy)

### 3 ชิ้นที่ทำไว้
1. **`tools/link-check.mjs`** — ตัวตรวจ (Node ล้วน ไม่มี dependency) `node tools/link-check.mjs` ตรวจ + เขียน `data/link-graph.json` · `--check` ตรวจอย่างเดียว (ใช้ใน CI) · `--baseline` ยกของค้างเป็นหนี้เก่า
   กฎที่ตรวจตอนนี้: `script-missing` (โหลดไฟล์ที่ไม่มีจริง) · `script-orphan` (ไฟล์ที่ไม่มีใครโหลด) · `action-missing` (ปุ่มที่ไม่มีตัวรับ — นับว่าไม่มีก็ต่อเมื่อชื่อนั้นไม่ปรากฏที่อื่นเลย จึงไม่ตีความผิดกับตัวรับของ Finance/LIFF ที่เขียนคนละแบบ) · `dup-global` (ประกาศชื่อซ้ำในหน้าเดียวกัน = หน้าพังทั้งหน้า) · `fn-drift` (**ซอร์สใน repo ไม่ตรงกับที่ deploy จริง**) · `fn-unregistered` / `fn-unverified` · `api-hardcoded` · `version-stale` (**แก้ js แล้วไม่ bump `?v=`** เทียบกับ origin/main) · `graph-stale` (ผลตรวจใน repo เก่ากว่าโค้ด)
2. **`.github/workflows/link-check.yml`** — รันทุก PR และทุก push เข้า main · **บล็อกเฉพาะปัญหาที่เกิดใหม่** ของค้างเดิม 22 รายการยกไว้ใน `data/link-baseline.json` (ทยอยลบออกทีละบรรทัดเมื่อแก้แล้ว) · 2 กฎที่ห้ามเข้า baseline เพราะเป็นหัวใจ: `fn-drift` และ `version-stale`
3. **`js/it-linkmap.js`** → Owner › **ใยแมงมุม** (`owner.html#links`) — อ่าน `data/link-graph.json` มาวาด: การ์ดปัญหาพร้อมวิธีแก้และลิงก์เปิดไฟล์บน GitHub · ใยแมงมุมรอบจุดที่เลือก (ซ้าย = ใครเรียกจุดนี้ ขวา = จุดนี้เรียกต่อไปที่ไหน) กดเดินทีละจุดได้ · รายการทุกจุดพร้อมค้นหาและตัวกรอง "เฉพาะจุดที่มีปัญหา" · ไม่เรียกเซิร์ฟเวอร์ ไม่ใช้สิทธิ์เพิ่ม

### ไฟล์ข้อมูล
- `data/link-graph.json` — ผลตรวจล่าสุด (170 จุด · 323 เส้นเชื่อม) **ต้อง commit ทุกครั้งที่โค้ดเปลี่ยน** ไม่งั้น CI ฟ้อง `graph-stale`
- `data/deploy-state.json` — ลายเซ็น sha256 ของซอร์ส Edge Function ที่ตรงกับของที่ deploy จริง · **deploy แล้วต้องอัปเดตไฟล์นี้** · ตอนนี้ `verified: true` เฉพาะ `it-intelligence-network` (ตัวเดียวที่อ่านซอร์สจริงมาเทียบแล้ว) ที่เหลือเป็น `false` รอทยอยเทียบ
- `data/link-baseline.json` — หนี้เก่า 22 รายการ

**`data/link-graph.json` ชน (conflict) เกือบทุกครั้งที่มี PR มากกว่า 1 ใบ** — เป็นไฟล์ที่เครื่องมือสร้าง
**อย่าแก้มือ** ให้ทำแบบนี้แทน (เคยใช้กับ PR #85 และ #94 มาแล้ว):

```bash
git merge origin/main              # ปล่อยให้ชนไว้ก่อน
node tools/mod-manifest.mjs
node tools/link-check.mjs          # สร้างไฟล์ใหม่จากโค้ดจริง ทับของที่ชน
git add -A && git commit
```

แล้วตรวจว่าของทั้ง 2 ฝั่งอยู่ครบ (`grep` ชื่อไฟล์ที่แต่ละฝั่งเพิ่ม) ก่อน push
`generated_at` ไม่ใช่ต้นเหตุ — เครื่องมือเทียบเนื้อหาโดยไม่สนฟิลด์นี้อยู่แล้ว จะเขียนไฟล์ใหม่เฉพาะตอนเนื้อหาเปลี่ยนจริง

### รอบที่ 2 (23 พ.ย. 2569) — เพิ่ม 3 กฎที่ค้างไว้ ครบแล้ว
1. **`role-drift` — Role / สิทธิ์เริ่มต้น เว็บ ↔ เซิร์ฟเวอร์** (นี่คือบั๊ก "ตั้งรหัสปลดล็อกแอปไม่ได้" เมื่อวาน)
   โค้ดเซิร์ฟเวอร์อยู่ใน `server/gas.enc` ที่เข้ารหัส และต้นฉบับ .gs อยู่นอก repo → CI อ่านเองไม่ได้
   จึงเพิ่ม **`tools/role-contract.mjs`** ถอดค่าที่ต้องตรงกันออกจากซอร์ส .gs จริงมาเก็บเป็น **`data/role-contract.json`**
   แล้ว `link-check` เทียบฝั่งหน้าเว็บ (`ROLE_NAME`, `UPREFIX`, `DEFAULT_PERMS`, `PERM_ROLES` — อ่านทั้งค่าตั้งต้นและที่ไฟล์อื่นเติมทีหลัง เช่น `js/role-verifier.js`) กับไฟล์นี้ทุก PR
   **แก้ค่าฝั่งเซิร์ฟเวอร์เมื่อไหร่ ต้องรัน `node tools/role-contract.mjs --src <โฟลเดอร์ .gs>` ใหม่แล้ว commit**
   ตรวจครอบคลุม: Role ที่ขาด/เกิน · ชื่อ Role ไม่ตรง · คำนำหน้าชื่อผู้ใช้ไม่ตรง · สิทธิ์เริ่มต้นไม่ตรง · ตารางสิทธิ์ขาดคอลัมน์ของ Role (ผลคือเจ้าของร้านตั้งสิทธิ์ระดับนั้นไม่ได้)
2. **`sql-unknown-table` — ชื่อตารางใน SQL ต้องมีจริง** เทียบกับ **`data/schema-tables.json`** (93 ตาราง + 25 ฟังก์ชัน/มุมมอง)
   นับเฉพาะที่อยู่หลังคำสั่ง SQL จริง (`from` / `join` / `into` / `update` / `rpc`) ในไฟล์ `supabase/functions/**/*.ts` เท่านั้น — ลองแบบกว้างกว่านี้แล้วไปจับ path ไฟล์ (`modules/finance/finance.html`) และ property ของ object ใน js กลายเป็น false positive
3. **`pin-stale` — commit ที่ `backoffice` ปักไว้ต้องไม่เก่ากว่าไฟล์ใน `server/`**
   `backoffice` import `server/runtime.js` · `store-pg.js` · `order-link.js` ผ่าน jsDelivr ที่ปัก commit SHA · แก้ไฟล์เหล่านี้แล้วไม่ deploy ใหม่ = โค้ดใหม่ไม่มีผล
   บันทึก `pinned_commit` + `pinned_files` ไว้ใน `data/deploy-state.json` แล้วให้ตัวตรวจถาม git ว่ามี commit ใหม่กว่าหรือยัง
   (ไม่นับ `server/gas.enc` เพราะฟังก์ชันโหลดใหม่เองทุก 60 วิ ไม่ต้อง deploy)
   พร้อมกฎแถม **`fn-missing-in-repo`** — ตอนนี้ฟ้อง `backoffice` ซึ่ง **deploy อยู่ (version 14) แต่ไม่มีซอร์สใน repo เลย**

### ยังไม่ได้ทำ (รอบถัดไป)
- **นำซอร์ส `backoffice` (ฟังก์ชันหลักของทั้งระบบ) กลับเข้า repo** — ตอนนี้ขึ้นเป็นหนี้เก่าในตัวตรวจแล้ว
- เทียบระดับ **คอลัมน์** ไม่ใช่แค่ชื่อตาราง (ต้องเก็บ snapshot คอลัมน์เพิ่มใน `data/schema-tables.json`)
- รวมข้อมูลฝั่งข้อมูลจริง (IAM grants, org_departments) เข้ามาในใยแมงมุมเดียวกัน โดยดึงจาก `it-intelligence-network` ตอนเปิดหน้า
- ให้ `tools/role-contract.mjs` รันอัตโนมัติตอน deploy `gas.enc` (ตอนนี้ต้องรันมือ)

## ใยแมงมุมระบบ (มุมเจ้าของร้าน) — `js/link-web.js` 23 พ.ย. 2569
เจ้าของร้านบอกว่าใยแมงมุมเดิม (Owner › ใยแมงมุม) **ใช้ยากและลงลึกไม่ได้** เพราะเป็นใยของ *ไฟล์โปรแกรม* ซึ่งเป็นมุมคนเขียนระบบ
สิ่งที่ต้องการคือ: **กดชื่อพนักงาน / เมนู แล้วเห็นว่าเชื่อมกับระบบใดบ้าง และตรงไหนยังไม่เชื่อม**

เพิ่มเมนูใหม่ในเว็บหลังร้าน (`index.html` › System › **ใยแมงมุมระบบ**) สิทธิ์ `admin` หรือ `users`
- เลือกดูได้ 5 ชนิด: **พนักงาน · บัญชีผู้ใช้ · ตำแหน่ง · เมนู/ระบบ · สาขา**
- กดแล้ววาดใยแมงมุมแบบวงกลม: ศูนย์กลาง = สิ่งที่เลือก · รอบๆ = สิ่งที่เชื่อม · **เส้นทึบเขียว = เชื่อมแล้ว · เส้นประแดง/ส้ม = ยังไม่เชื่อม**
- กดกล่องรอบๆ เพื่อเดินต่อไปยังสิ่งนั้น (พนักงาน → สาขา → พนักงานคนอื่น …) หรือกระโดดไปหน้าที่แก้ได้
- ใต้ภาพมีใบ "สิ่งที่ยังไม่เชื่อม" บอกวิธีแก้และปุ่มไปหน้านั้น · ด้านบนสรุปทั้งระบบว่าค้างกี่จุด
- ใช้ข้อมูลที่หน้าเว็บโหลดไว้แล้ว (`S.t.employees/users/branches/devices`, `HR_POSITIONS`, `MODS`, `currentPerms()`) **ไม่เรียกเซิร์ฟเวอร์เพิ่ม**

เส้นที่ตรวจให้ต่อพนักงาน 1 คน: สาขา · ตำแหน่ง · บัญชีเข้าใช้งาน · รหัส PIN · LINE · เครื่องที่ผูกรหัสปลดล็อก · ระบบออเดอร์ · เมนูที่เข้าได้ · สถานะลาออก
**ของที่ติดเป็นลูกโซ่จะไม่ถูกซ่อน** — ไม่มีบัญชี ก็ยังแสดง PIN/เครื่อง/ออเดอร์/เมนู พร้อมบอกว่าติดเพราะยังไม่มีบัญชี

**เรื่องที่เจอระหว่างทำ (สำคัญ):** `HR_POSITIONS` มีรายการสำรองในตัว (`js/mod-hr.js`) และการจับคู่ตำแหน่งยอมให้ match ด้วย *ชื่อ* ได้
→ พนักงานที่ไม่มี `positionId` จะ "ดูเหมือนมีตำแหน่งแล้ว" ทั้งที่ระบบออเดอร์และสิทธิ์ตามตำแหน่งมองไม่เห็น (ต้นเหตุเดียวกับที่ตำแหน่งไม่ซิงก์)
ใยแมงมุมจึงแยกสองกรณีนี้ออกจากกัน: ผูกครบ (เขียว) vs **ผูกด้วยชื่อเท่านั้น ยังไม่มีรหัสตำแหน่ง** (ส้ม พร้อมบอกให้กด "ซ่อมการเชื่อมตำแหน่ง")

เทสต์ `wb` (PC + มือถือ 28 ข้อ): วาดครบ · เส้นประแดงขึ้นจริง · กดเดินต่อได้ · แท็บ/ค้นหาทำงาน · ลูกโซ่จากการไม่มีบัญชีแสดงครบ · ไม่มี JS error

### ซ่อมให้ (รอบ 2 ของใยแมงมุมระบบ) — `link-web.js?v=1.1.0`
เจ้าของร้านถามว่า "ของที่ควรใช้ได้แต่ใช้ไม่ได้ หรือที่ต้องเพิ่ม AI จัดการให้ยังไง เพราะแค่แสดงไม่ได้แก้" → เพิ่มปุ่ม **ซ่อมให้** ในใบปัญหา

**ซ่อมอัตโนมัติได้ 6 อย่าง** (ทั้งหมดผ่าน API ที่มีอยู่แล้ว ไม่มี endpoint ใหม่):
| จุด | ปุ่ม | ทำอะไร |
|---|---|---|
| พนักงานไม่มีบัญชี | สร้างบัญชีให้เลย | สร้าง `users` ตั้งชื่อผู้ใช้จาก `UPREFIX[role] + รหัสพนักงาน` (กันชนซ้ำ) ผูก empId/สาขา แล้วแสดงรหัสเปิดใช้งาน |
| ตำแหน่งผูกด้วยชื่อ | เติมรหัสตำแหน่งให้ | เขียน `positionId` + `positionCode` ลงประวัติพนักงาน |
| ยังไม่ตั้ง PIN | ออกรหัสเปิดใช้งาน | `resetUserPin` แล้วโชว์รหัสให้ยื่นต่อ (ระบบตั้ง PIN แทนไม่ได้) |
| บัญชีถูกปิดแต่ยังทำงาน | เปิดใช้งานบัญชี | `status = active` |
| ลาออกแล้วบัญชียังเปิด | ปิดบัญชีให้ | `status = disabled` |
| ระดับไม่มีสิทธิ์ orders | ให้สิทธิ์ orders กับระดับนี้ | เขียน `settings.perms` ของระดับนั้น |

**กติกาความปลอดภัย**: ต้องมีสิทธิ์ `users` หรือเป็น Owner ถึงจะเห็นปุ่ม · ทุกปุ่มต้อง **กดยืนยันสองครั้ง** (`armed`) · ใบปัญหาบอกล่วงหน้าว่า "สิ่งที่จะเกิดขึ้น" คืออะไร · ทุกการเขียนผ่าน `DB.upsert`/`API.write` เดิม จึงขึ้น Audit log ตามปกติ
**ของที่ระบบทำแทนไม่ได้** (ตั้ง PIN แทนเจ้าตัว · ผูก LINE · ผูกเครื่อง · พิกัดสาขา) จะไม่มีปุ่มซ่อม แต่ขึ้นข้อความ "ระบบทำแทนไม่ได้ ต้องให้คนทำ" พร้อมบอกว่าต้องทำอะไร

**แก้ข้อผิดพลาดของตัวเองที่เจอระหว่างทดสอบ**: `S.t.devices` ไม่มีในเว็บหลังร้าน (ตาราง `devices` ไม่ได้อยู่ใน `TABLES` ของ `js/core.js` — มีเฉพาะแอป Owner ผ่าน `ocCall('devices')`) หน้าเดิมจึงรายงานผิดว่า "ยังไม่มีเครื่องผูกไว้" กับทุกคน · เปลี่ยนเป็นข้อความบอกว่าดูได้ที่แอป Owner แทน ไม่เดาแทนข้อมูลที่ไม่มี

เทสต์ `wb` เพิ่มเป็น **40 ข้อ** (PC + มือถือ): มีปุ่มซ่อม · กดครั้งเดียวยังไม่ลงมือ · ยืนยันครั้งที่สองแล้วเขียนข้อมูลจริงลงตารางที่ถูกต้อง · ให้สิทธิ์แล้วเขียนลง `settings.perms` · คนไม่มีสิทธิ์ `users` ไม่เห็นปุ่มเลย

### ทางลัดและการแยกชื่อ (23 พ.ย. 2569 เช้า)
เจ้าของร้านเปิด **แอป Owner › ใยแมงมุม** แล้วไม่เห็นของใหม่ เพราะของใหม่อยู่คนละแอป — ปัญหาการค้นหา ไม่ใช่โค้ด แก้โดย:
- เปลี่ยนชื่อเมนูในแอป Owner เป็น **"ใยแมงมุมโค้ด · ตรวจก่อนขึ้นระบบ"** (เดิม "ใยแมงมุม · ตรวจความเชื่อมโยง") จะได้ไม่สับสนกับของใหม่
- เพิ่มปุ่มเขียว **"ใยแมงมุมของคนและระบบ ›"** บนหัวหน้านั้น ลิงก์ไป `index.html?from=owner#web` พร้อมบรรทัดอธิบายว่าสองหน้าต่างกันอย่างไร
- ฝั่งเว็บหลังร้าน เพิ่มลิงก์กลับไป `owner.html#links` (เห็นเฉพาะ Owner)

**สรุปให้ชัด:** `owner.html#links` = ใยของ *ไฟล์โปรแกรม* (กันโค้ดพังก่อน merge) · `index.html#web` = ใยของ *คน ตำแหน่ง เมนู สาขา* (ดูว่าใครเชื่อมครบหรือยัง + ปุ่มซ่อมให้)

### อ่านง่ายขึ้น: ตอบคำถามก่อน แผนผังทีหลัง — `link-web.js?v=1.2.1`
เจ้าของร้านบอกว่า "ดูใช้งานยากไป" และถามตรงๆ ว่า *กดชื่อพนักงานแล้วอยากรู้ว่าตอนนี้เชื่อมกับฟังก์ชันอะไรบ้าง และระบบไหนยังไม่เชื่อม*
ของเดิมเอาแผนผังขึ้นก่อน และซ่อนคำตอบไว้ในบรรทัด "เมนูที่เข้าได้ 12 เมนู" → สลับลำดับใหม่ทั้งหมด:

1. **หัวข้อสรุป** — "ใช้งานได้ 8 อย่าง · ยังใช้ไม่ได้ 21 อย่าง"
2. **ตอนนี้ใช้งานได้** — ชิปเขียวไล่ชื่อฟังก์ชันจริง (เข้าเว็บหลังร้าน · ลงเวลาด้วย PIN · ลงเวลาผ่าน LINE · ระบบออเดอร์ · และทุกเมนูที่สิทธิ์เปิดให้)
3. **ยังใช้ไม่ได้ · แก้ที่ต้นเหตุ** — `groupByCause()` รวบตาม **ต้นเหตุ** ไม่ใช่รายอย่าง
   ("ยังไม่มีบัญชีเข้าใช้งาน → ทำให้ใช้ไม่ได้ 20 อย่าง: …" + ปุ่มเดียว) เพราะของเดิมขึ้น 21 ใบที่เหตุผลเดียวกันหมด ยาวจนอ่านไม่ไหวและมองไม่เห็นว่าแก้จุดเดียวจบ
4. **รายละเอียดการเชื่อมต่อ** และ **แผนผังใยแมงมุม** ย้ายลงไปอยู่ใน `<details>` ที่พับไว้ (กดเปิดเมื่ออยากดู)

ชนิดที่ไม่ใช่คน (ตำแหน่ง / เมนู / สาขา) ใช้รูปแบบเดียวกัน: ชิป "เชื่อมอยู่กับ" + ใบ "ยังไม่เชื่อม"
`features()` คือตัวแปลงเรื่องเทคนิค (บัญชี/PIN/สิทธิ์/LINE) เป็นรายการงานที่เจ้าของร้านใช้ตัดสินใจได้ · บล็อกเมนูที่ติดเพราะสิทธิ์มีปุ่ม "ให้สิทธิ์ X กับระดับ Y" ให้กดได้ทันที
เทสต์ `wb` เพิ่มเป็น **48 ข้อ** (เพิ่มเรื่องหัวข้อ ชิป และการพับแผนผัง)

### บั๊กจริง: เมนูไม่โผล่เลยสักหน้าจอ — `link-web.js?v=1.3.0` + กฎใหม่ `mod-not-in-menu`
เจ้าของร้านบอก "ไม่เห็นเมนูที่คุณส่งมาทุกหน้าจอ" — ตรวจแล้วเป็นบั๊กจริง ไม่ใช่หาไม่เจอ

**ต้นเหตุ**: `js/app.js` ไล่คีย์เมนูไว้ตายตัวใน `GROUPS` และ `NAV_ORDER = GROUPS.flatMap(...)` คำนวณ **ครั้งเดียวตอนโหลด**
`defMod()` แค่เพิ่มโมดูลเข้า `MODS` เฉยๆ — **ไม่ได้ทำให้โผล่ในเมนู** ถ้าคีย์ไม่อยู่ใน `GROUPS` ผู้ใช้จะไม่เห็นเลยทุกหน้าจอ
(`js/finance-embed.js` และ `js/order-link.js` ทำถูกอยู่แล้วด้วย `GROUPS.splice(...)` + คำนวณ `NAV_ORDER` ใหม่ ผมพลาดเอง)

**แก้**: `js/link-web.js` ต่อคีย์เข้ากลุ่ม System เองแล้วคำนวณ `NAV_ORDER` ใหม่ (ไม่แก้ `js/app.js`)

**กฎใหม่ในตัวตรวจ `mod-not-in-menu`** (error): ทุกคีย์ที่ประกาศด้วย `defMod` ต้องอยู่ใน `GROUPS` หรือมีไฟล์ไหนใส่เข้าไป (`.push('key')` / `GROUPS.splice(..., ['กลุ่ม', ['key']])`) ไม่งั้นฟ้องทันที
ตัวเก็บคีย์**ตัดคอมเมนต์ออกก่อน** เพราะตอนทดสอบพบว่าถ้าไม่ตัด โค้ดที่ถูกคอมเมนต์ไว้จะหลอกให้กฎผ่าน
ยืนยันว่าจับได้จริงโดยลบบรรทัด `push` ออกจาก `link-web.js` แล้วรัน → ฟ้อง `mod-not-in-menu | web` · ใส่คืน → เขียว
เทสต์ `linkcheck` เพิ่มเป็น **22 ข้อ** (เพิ่ม repo จำลองที่มีโมดูลผีกับโมดูลที่ใส่เมนูถูกต้อง) · `wb` เพิ่มเป็น **52 ข้อ** (เพิ่มตรวจว่า `visibleMods()` มีคีย์นี้จริง)

### ย้ายไปแอป Owner › ระบบ IT + เปลี่ยนชื่อเป็น "ใยแมงมุมคน" (23 พ.ย. 2569 · Claude)
เจ้าของร้านสั่ง: *"ทำไมใยแมงมุมมาโผล่หน้านี้ ไม่อยู่ในหน้า IT หรอ ย้ายไปพร้อมเปลี่ยนชื่อด้วย"* — ถูกแล้ว ของเจ้าของร้านควรอยู่ในแอปที่เขานั่งทำงานทั้งวัน

**ตอนนี้อยู่ที่: แอป Owner › ระบบ IT › "ใยแมงมุมคน · สิทธิ์และการเชื่อมต่อ"** (`owner.html#people`)
เว็บหลังร้านไม่มีเมนูนี้แล้ว (ถอด `<script>` ออกจาก `index.html` และถอดโค้ดที่ต่อคีย์เข้า `GROUPS` ออก) — ของเดิมในเว็บหลังร้านไม่ถูกแตะเลย

| ไฟล์ | ทำอะไร |
|---|---|
| `js/web-host-owner.js` (ใหม่) | เตรียมของที่แอป Owner ยังไม่มีให้ `link-web.js` ใช้ได้: `S.t` (เรียก `bootstrap()` ของ core.js), รายการเมนูหลังร้าน, ค่าเริ่มต้นสิทธิ์, `App.render`, ตัวส่งต่อปุ่ม `data-a`, กล่องแสดงรหัสเปิดใช้งาน |
| `js/positions-sync.js` (ใหม่) | โหลดทะเบียนตำแหน่งครั้งเดียวให้ทุกหน้า (ดูหัวข้อถัดไป) โหลดทั้ง `index.html` และ `owner.html` |
| `tools/mod-manifest.mjs` + `data/mod-manifest.json` (ใหม่) | รายการเมนูหลังร้านจริง สร้างโดยเปิด `index.html` ด้วย Chromium แล้วอ่าน `MODS` (ไม่ใช่เดาด้วย regex) |
| `js/link-web.js` → `?v=2.0.0` | เปลี่ยนชื่อเป็น "ใยแมงมุมคน" · ลิงก์ "ไปหน้าที่แก้ได้" ชี้ `index.html?from=owner#…` (ข้ามแอป) · ใช้ข้อมูลเครื่องจริงจาก `ocCall('devices')` ได้แล้ว (เว็บหลังร้านไม่มีตารางนี้) |
| `js/owner.js` → `?v=5.1.0` | เพิ่ม 1 แถวในเมนู + 1 บรรทัดใน `ocGo` เท่านั้น |

**ห้ามพิมพ์ค่าซ้ำ**: แอป Owner ไม่รู้จักเมนูหลังร้านและค่าเริ่มต้นสิทธิ์ จึงอ่านจาก `data/mod-manifest.json` และ `data/role-contract.json` (ดึงจากเซิร์ฟเวอร์) ไม่ได้ก๊อปค่ามาเขียนไว้เป็นชุดที่ 3

**กฎใหม่ในตัวตรวจ `manifest-stale`** (error): เพิ่ม/ลบเมนูใน `index.html` แล้วไม่สร้าง `data/mod-manifest.json` ใหม่ → ฟ้องทันที (ยืนยันแล้วโดยลบ `hr` ออกจาก manifest → ฟ้อง · ใส่คืน → เขียว)
กฎ `mod-not-in-menu` ขยายให้ยอมรับโมดูลที่ **แอปอื่นหยิบ view ไปวาดเอง** (`MODS.find(x => x.key === '…')`) ไม่ใช่เฉพาะที่อยู่ใน `GROUPS`

เทสต์: `people` **25 ข้อ** (แอป Owner: เมนูขึ้น · ข้อมูลครบ · กดชื่อแล้วตอบถูก · ปุ่มซ่อม · รหัสเปิดใช้งานขึ้นจริง · เปิดซ้ำไม่โหลดซ้ำ) · `bo` **10 ข้อ** (เว็บหลังร้านไม่กระทบ) · `linkcheck` **23 ข้อ**

## ตำแหน่ง/พนักงาน "ไม่ซิงก์กัน แสดงไม่เหมือนกัน" — หาต้นเหตุแล้ว (23 พ.ย. 2569 · Claude)
เจ้าของร้านสั่งให้ไปตรวจเอง · ตรวจกับข้อมูลจริงใน Supabase แล้วเจอ 2 เรื่อง

### 1) ทะเบียนตำแหน่งเป็นคนละชุดกันในแต่ละหน้า — **แก้แล้ว** (`js/positions-sync.js`)
`HR_POSITIONS` ใน `js/mod-hr.js` ตั้งต้นเป็น**รายการสำรองที่เขียนไว้ในโค้ด 5 ตำแหน่ง (ไม่มี Final Verifier)**
และจะถูกแทนที่ด้วยของจริงก็ต่อเมื่อ **เปิดหน้า HR** เท่านั้น (`pPositions()` / `pEmp()` / `perms-positions.js`)
→ หน้าอื่นที่ใช้รายการตำแหน่ง (ใยแมงมุม · `pos-id-fix.js` · `sched-positions.js`) เห็นแค่ 5 ตำแหน่ง จนกว่าจะเปิด HR สักครั้ง **= เปิดหน้าเดียวกันสองรอบเห็นไม่เท่ากัน**
ซ้ำร้าย รหัสตำแหน่งคนละชุด (สำรอง = `legacy-xxx` · จริง = UUID) อะไรที่ผูกด้วยรหัสจึงเพี้ยนตาม

ของจริงใน `public.hr_positions`: ใช้งานอยู่ 6 ตำแหน่ง (บาริสต้า · แคชเชียร์ · ผู้จัดการร้าน · ผู้ช่วยผู้จัดการ · พาร์ทไทม์ · Final Verifier) + ปิดอยู่ 1 (Accounting)

**แก้**: `js/positions-sync.js` โหลดทะเบียนจริงทันทีที่เข้าสู่ระบบ แล้วตั้ง `HR_POSITION_LOADED` ให้ของเดิมไม่โหลดซ้ำ — ไม่แก้ `mod-hr.js` เลย
ทดสอบแล้ว: ก่อนเข้าระบบเห็นรายการสำรอง · เข้าระบบแล้วได้ของจริงอัตโนมัติโดยไม่ต้องเปิด HR · ยิงครั้งเดียวไม่วนซ้ำ

### 2) ระดับ Final Verifier ถูกบันทึกสิทธิ์ไว้เป็น "ว่าง" — **ยังไม่แก้ รอเจ้าของตัดสินใจ**
ค่าที่บันทึกไว้จริงในตั้งค่า `perms` คือ `"verifier": []` (ว่างเปล่า)
แต่ฝั่งเซิร์ฟเวอร์ `63_RoleVerifier.gs` ตั้งค่าเริ่มต้นไว้ `approve_time`, `approve_stock`, `schedule_view`
**ค่าที่บันทึกไว้ชนะค่าเริ่มต้นเสมอ** (`currentPerms()`: `p[r] || DEFAULT_PERMS[r]` — `[]` เป็น truthy) → Final Verifier จึงไม่มีสิทธิ์อะไรเลยจริงๆ ตามที่ใยแมงมุมรายงาน

น่าจะเกิดตอนกด "บันทึกสิทธิ์" ครั้งแรกหลังเพิ่มระดับนี้ (`savePerms` เขียน `P[r] = []` ให้ทุกระดับ แล้วเก็บช่องที่ติ๊กไว้)
**เรื่องนี้จะเกิดซ้ำกับทุก Role/สิทธิ์ที่เพิ่มใหม่ในอนาคต**

ทางแก้ที่เสนอ (ยังไม่ทำ — กระทบหน้า Settings › Permissions ที่ใช้งานอยู่):
- **ทางลัดที่ทำได้เลยวันนี้**: เปิดใยแมงมุมคน → เลือกบัญชี `fv_finalve` → กดปุ่ม "ให้สิทธิ์ … กับระดับ Final Verifier" (หน้านี้ซ่อมให้ได้อยู่แล้ว)
- **แก้ถาวร**: ให้ `savePerms` ไม่เขียนค่าว่างทับระดับที่ไม่มีช่องให้ติ๊กในตาราง และ/หรือเตือนก่อนบันทึกเมื่อมีระดับที่ไม่ได้ติ๊กเลย
- หมายเหตุ: หัวตาราง `<thead>` ใน `pPerms()` ยังเขียนตายตัว 5 คอลัมน์ (Owner/Admin/HR/Manager/Staff) แต่ตัวตารางวาดตาม `PERM_ROLES` ซึ่ง `role-verifier.js` ใส่ `verifier` เพิ่ม → **คอลัมน์ Final Verifier ไม่มีหัวตาราง** ควรแก้พร้อมกัน

### ที่ตรวจแล้ว "ไม่ใช่บั๊ก"
`public.staff` (ฝั่ง Line-Order) มี 4 แถว ไม่มี Final Verifier — ถูกต้องตามกติกาใน AGENTS.md (ต้อง active + ตั้ง PIN แล้ว + มีสิทธิ์ `orders`/`catalog`)
**แก้คำที่เขียนไว้ผิดรอบแรก**: บัญชี `fv_finalve` **ตั้ง PIN แล้ว** (`pinHash` และ `pinSetAt` มีค่าครบทั้ง 4 บัญชี) ที่ไม่ถูกซิงก์เพราะ**ไม่มีสิทธิ์ `orders`/`catalog`** ซึ่งมาจากข้อ 2 ข้างบน ไม่ใช่เรื่อง PIN


## เจ้าของร้านจับผิดหน้าใยแมงมุมคน — เจอบั๊กจริง 3 เรื่อง (23 พ.ย. 2569 · Claude) `link-web.js?v=2.1.0`
เจ้าของร้านส่งภาพหน้าจอจริงมาแล้วบอก *"เช็คดูดีๆ"* — ตรวจแล้วผิดจริงทั้ง 3 เรื่อง

### 1) ฟ้องว่า "ยังไม่ได้ตั้ง PIN" ทั้งร้าน ทั้งที่ทุกคนตั้งแล้ว
เซิร์ฟเวอร์ `stripUser_()` / `stripEmp_()` **ลบ `pinHash` ทิ้งก่อนส่งมาเสมอ** แล้วส่ง `hasPin` มาแทน
`link-web.js` เช็ค `u.pinHash` → เป็นเท็จกับทุกคน → หัวข้อสรุปขึ้น "Don: รหัส PIN · JJ: รหัส PIN · Pae: รหัส PIN · Final: รหัส PIN · Owner: รหัส PIN"
ตรวจฐานข้อมูลจริง: คอลัมน์ `pinHash` และ `pinSetAt` มีค่าครบทั้ง 4 บัญชี `setupHash` ว่างทั้งหมด = **ตั้ง PIN กันครบแล้วจริง**
**แก้**: ใช้ `hasPin(x)` ที่อ่าน `x.hasPin` ก่อน แล้วค่อย fallback `pinHash`

### 2) เสนอปุ่ม "ให้สิทธิ์ admin กับระดับ Staff" — อันตราย
ของเดิมถือว่า **ทุกเมนูที่คนนั้นเข้าไม่ได้ = ปัญหาที่ต้องซ่อม** บาริสต้าคนหนึ่งจึงได้ปุ่มกดเดียว 12 ปุ่ม รวมถึง
`perm:admin:staff` (System Admin) · `perm:users:staff` · `perm:settings:staff` · `perm:payroll:staff` · `perm:hr:staff` · `perm:__fin:staff` · `perm:sales:staff`
**กดปุ่มเดียว = ยกระบบทั้งร้านให้พนักงานทุกคนระดับ Staff**

**แก้**: แยก "ควรใช้ได้แต่ใช้ไม่ได้" ออกจาก "ไม่ได้ตั้งใจให้เข้าตั้งแต่แรก" โดยใช้ `meantFor(role)` = ค่าเริ่มต้นของระดับนั้นจากฝั่งเซิร์ฟเวอร์ (`data/role-contract.json`)
- อยู่ในค่าเริ่มต้นแต่เข้าไม่ได้ → เป็นปัญหา ปุ่มเขียนว่า "**คืน**สิทธิ์ X ให้ระดับ Y"
- ไม่อยู่ในค่าเริ่มต้น → ย้ายไป `<details>` "**ปิดไว้ตามระดับ N อย่าง (ไม่ใช่ปัญหา)**" ชิปสีเทา **ไม่มีปุ่มให้กด** พร้อมบอกว่าถ้าจะเปิดจริงต้องไปตั้งที่ Settings › Permissions เอง
- คนที่ยังไม่มีบัญชี ใช้ `e.role` จากประวัติพนักงานแทน จะได้ไม่เหมารวมทุกเมนูในระบบ

ผลกับ Final Verifier ในข้อมูลทดสอบ: จาก "ยังใช้ไม่ได้ 21 อย่าง" เหลือ **8 อย่าง · ปิดไว้ตามระดับอีก 13**

### 3) เลขไม่ตรงกันเอง
ข้างรายชื่อขึ้น "ค้าง 3" แต่แผงขวาบอก "ยังใช้ไม่ได้ 15" เพราะนับคนละเรื่อง (เส้นเชื่อม vs ฟังก์ชัน)
**แก้**: คนและบัญชีให้นับเรื่องเดียวกับแผงขวา (ไม่รวมของที่ปิดไว้ตามระดับ)

เทสต์ `people` เพิ่มเป็น **37 ข้อ** · พิสูจน์แล้วว่าเทสต์ใหม่ **ฟ้องจริงกับโค้ดเก่า** (รันกับไฟล์ก่อนแก้ → ตก 6 ข้อ เห็นปุ่ม `perm:admin:staff` ครบ)

### ระดับ (Role) กับ ตำแหน่ง (Position) ไม่ตรงกัน — เคส Pae (23 พ.ย. 2569) `link-web.js?v=2.2.0`
เจ้าของร้านทักว่า *"Pae ยังเป็นบาริสต้า"* — ตรวจข้อมูลจริงแล้ว **ข้อมูลใน CMS เป็นบาริสต้าจริง** ไม่ใช่หน้าจอแสดงผิด

| ช่อง | ค่าปัจจุบันของ Pae (E001) |
|---|---|
| ระดับ (Role) | `manager` · ชื่อผู้ใช้ `mgr_narongsr` |
| ตำแหน่ง (Position) | `บาริสต้า` / `BARISTA` |

**เคยเป็นผู้จัดการร้านแล้วถูกเขียนทับ** — `public.staff_position_history` บันทึกไว้ชัด:
- 21 พ.ย. 23:13 — baseline: Pae = **ผู้จัดการร้าน (MANAGER)** (`change_source: baseline.existing_assignment`)
- 22 พ.ย. 14:01 — **MANAGER → BARISTA** โดย `changed_by: system` (`change_source: staff.position.update`)

รอบเดียวกันนั้นเขียน BARISTA ให้อีก 2 คนพร้อมกัน = รอบซิงก์ CMS → Line-Order เอาค่าจาก CMS (บาริสต้า) ไปทับค่าในทะเบียนตำแหน่ง (ผู้จัดการร้าน)
ทิศทางนี้**ถูกตามกติกาใน AGENTS.md** (CMS เป็นเจ้าของข้อมูล) — ตัวซิงก์ไม่ได้พัง **แต่ค่าใน CMS ผิด** แล้วมันก็ซื่อสัตย์พาค่าที่ผิดไปทับค่าที่ถูก
ตรวจ `mod-hr.js` แล้ว ทางบันทึกตำแหน่งทำงานถูกต้อง (จับคู่ `name_th` → เขียน `positionId`/`positionCode`/`position` ครบ) ไม่ใช่บั๊กตอนบันทึก

**เพิ่มการตรวจจับ**: ใยแมงมุมคนเพิ่มเส้น **"ระดับกับตำแหน่ง"** — ถ้าระดับนั้นมีตำแหน่งรหัสเดียวกันอยู่ในทะเบียน (`manager` ↔ `MANAGER`) แต่คนนั้นถือตำแหน่งอื่น จะขึ้นเตือนสีส้มว่า *"ระดับ Manager แต่ตำแหน่งเป็นบาริสต้า"*
**ไม่มีปุ่มซ่อมโดยตั้งใจ** — การเปลี่ยนตำแหน่งงานของคนเป็นการตัดสินใจของเจ้าของร้าน ไม่ใช่สิ่งที่ระบบควรกดเปลี่ยนให้เอง

**ยังไม่ได้แก้ข้อมูลของ Pae** — รอเจ้าของร้านยืนยันว่าจะให้เป็น "ผู้จัดการร้าน" หรือคงไว้ที่ "บาริสต้า" (แก้ที่ HR › พนักงาน › Pae › ตำแหน่ง)

เทสต์ `people` เพิ่มเป็น **40 ข้อ** · พิสูจน์แล้วว่าเทสต์ใหม่ฟ้องจริงกับโค้ดก่อนแก้

## Final Verifier = สิทธิ์อนุมัติ ไม่ใช่ตำแหน่งงาน + แก้ตำแหน่ง Pae (23 พ.ย. 2569 · Claude)
เจ้าของร้านยืนยัน 2 เรื่อง: **Pae = ผู้จัดการร้าน** · **Final Verifier ไม่มีตำแหน่ง เป็นผู้อนุมัติเอกสารลำดับสุดท้าย**

### แก้ข้อมูลแล้ว (ตรวจผลหลังรอบซิงก์แล้ว)
| ใคร | เปลี่ยนเป็น |
|---|---|
| Pae (E001) | ตำแหน่ง **ผู้จัดการร้าน** (`MANAGER`) — ซิงก์เข้า `public.staff` ครบใน 1 นาที บันทึกใน `staff_position_history` แล้ว |
| Final (E004) | **ไม่มีตำแหน่ง** (ล้าง `position` / `positionId` / `positionCode`) |
| ทะเบียนตำแหน่ง | ปิด **Final Verifier** เป็น `inactive` + บันทึก `hr_position_audit` |

เขียนผ่าน SQL ตรงเพราะเจ้าของร้านสั่งให้จัดการให้ · bump `backoffice.sheets.ver` ทั้งสองครั้งตามกติกาใน AGENTS.md

**ตรวจก่อนปิดตำแหน่งว่าไม่กระทบสิทธิ์**: Finance หาสิทธิ์จาก `finance.user_roles` ตาม `cms_actor_ref` (`supabase/functions/finance-api/auth.ts`) **ไม่ได้ผูกกับตำแหน่ง** · `iam_position_role_bindings` ของตำแหน่งนี้เป็น `status: draft` อยู่แล้ว ไม่ได้ให้สิทธิ์จริง
→ `u:u_da8846c9cb21` ยังเป็น `verifier` ใน `finance.user_roles` เหมือนเดิม สิทธิ์อนุมัติไม่หาย

### แก้โค้ดให้รองรับ "ระดับที่ไม่มีตำแหน่ง"
**`js/role-no-position.js` (ใหม่)** — `ROLE_NO_POSITION = ['verifier']` + `needsPosition(role)` ใช้ร่วมกันทั้งเว็บหลังร้านและแอป Owner · เพิ่มระดับใหม่แก้ที่รายการเดียวตรงนี้

| ไฟล์ | เปลี่ยนอะไร |
|---|---|
| `js/mod-hr.js` → `?v=5.1.0` | ฟอร์มพนักงาน: ระดับที่ไม่ต้องมีตำแหน่งมีตัวเลือก **"ไม่มีตำแหน่ง (เป็นสิทธิ์อนุมัติ)"** และบันทึกผ่านโดยไม่ติด error "กรุณาเลือกตำแหน่งที่ Active" (ระดับอื่นยังบังคับเหมือนเดิม) |
| `js/link-web.js` → `?v=2.3.0` | ไม่ฟ้อง "ยังไม่กำหนดตำแหน่ง" กับระดับอนุมัติ · ขึ้นเป็นเส้นปกติพร้อมเหตุผลแทน |

เทสต์: `people` **43 ข้อ** · `bo` **13 ข้อ** (เพิ่มตรวจว่าฟอร์ม HR มีตัวเลือก "ไม่มีตำแหน่ง" เฉพาะระดับอนุมัติ ระดับปกติไม่มี)

## Web Admin Portal ฝังในหน้าหลังร้าน: เลื่อนไม่ถึง (23 พ.ย. 2569 · Claude) `order-link.js?v=4.9.0`
เจ้าของร้านแจ้ง: เปิดจากแอป Owner → เมนู Web Admin Portal **เลื่อนไม่ได้ แต่ข้อมูลที่แสดงเลื่อนได้ปกติ**

**วัดของจริงด้วย Chromium**: หน้านี้ตั้ง `main#view{height:calc(100vh - 16px);overflow:hidden}` → **`document.scrollingElement` เลื่อนได้ 0 px** ทุกขนาดจอ
เมนูหลังร้าน (`.side`) ยาว **1602 px** บนจอสูง 768 px — ตัวมันเองมี `overflow:auto` จึงเลื่อนได้ถ้าเอาเมาส์ไปชี้ตรงแถบเมนู (ทดสอบแล้วเลื่อนได้จริง)
แต่ถ้าของที่ล้นอยู่**ในกรอบ iframe** (เมนูของ Web Admin Portal เอง ซึ่งเป็นคนละแอปคนละ origin) เราเลื่อนให้จากฝั่งนี้ไม่ได้เลย

**แก้**
- เพิ่มปุ่ม **"⤢ เปิดเต็มจอ"** ข้างปุ่มโหลดใหม่ ทั้งในเว็บหลังร้านและแอป Owner → ขอตั๋ว SSO ใหม่ (ตั๋วใช้ครั้งเดียว) แล้วเปิดแท็บใหม่
  เปิดแท็บ**ก่อน** `await` เพื่อไม่ให้โดนตัวบล็อกป๊อปอัป · ถ้าขอตั๋วไม่สำเร็จจะปิดแท็บแล้วแจ้งเตือน
- `main#view` เปลี่ยน `overflow:hidden` → `auto` และกรอบฝังมี `min-height:560px` → จอเตี้ยแล้วยังเลื่อนถึงได้ ไม่ใช่ตันแบบเดิม

ทดสอบ 1366×768 และ 1280×620: มีปุ่ม · พื้นที่ฝังเลื่อนได้ · เมนูหลังร้านเลื่อนได้ · กดแล้วเปิดแท็บไปโดเมนพอร์ทัลจริง (ใช้ stub แทนเน็ต) · ไม่มี error — ผ่าน 10 ข้อ

### รอบ 2 — ยังเลื่อนไม่ได้ · เจ้าของร้านยืนยันว่าต้องใช้ได้ในหน้า Owner ไม่ใช่เด้งไปแท็บอื่น `order-link.js?v=4.9.1`
ปุ่ม "เปิดเต็มจอ" ไม่ใช่คำตอบ (เจ้าของร้าน: *"ฉันต้องการดูจากจอ Owner ไม่ต้องเปิดไปที่อื่น"*) · เก็บปุ่มไว้เป็นทางเลือก แต่ต้องแก้ให้ใช้ได้ในหน้า

**ต้นเหตุจริง (วัดแล้ว)**: `main#view` ถูกล็อก `height:calc(100vh - 16px)` → **หน้าเว็บไม่มีอะไรให้เลื่อนเลย (0 px)**
และ **ล้อเมาส์ที่หมุนอยู่เหนือกรอบ iframe จะถูกส่งเข้าไปในกรอบ (คนละ origin)** หน้าข้างนอกจึงไม่ขยับ
ผู้ใช้เลยรู้สึกว่า "ข้อมูลข้างในเลื่อนได้ แต่หน้าเลื่อนไม่ได้" — ตรงกับที่แจ้งมาเป๊ะ

**แก้**: เลิกล็อกความสูง ปล่อยให้ **ทั้งหน้า** ยาวตามเนื้อหา → แถบเลื่อนของหน้าต่างกลับมาทำงาน (ล้อเมาส์นอกกรอบ · ลากแถบเลื่อน · ปุ่ม End ใช้ได้หมด)
- `main#view` เอา `height` + `overflow` ออก
- กรอบฝัง `height:calc(100vh - 164px)` (164 = ระยะเหนือกรอบ วัดจากหน้าจริง → จอสูงพอก็พอดีจอ) **`min-height:820px`** เผื่อให้เมนูของพอร์ทัลข้างในแสดงครบ จอเตี้ยก็เลื่อนทั้งหน้าลงไปดูได้
- จอแคบ (≤959px) ใช้ `calc(100dvh - 150px)` / `min-height:720px`

วัดผล: 1366×768 → เลื่อนได้ 216 px · 1280×600 → 384 px · 1920×940 → 44 px · กรอบสูง 820 px ทุกจอ
เทสต์ `portal` **16 ข้อ** (ทั้งหน้าเลื่อนได้ · ล้อเมาส์นอกกรอบเลื่อนได้ · ปุ่ม End ถึงล่างสุด · กรอบสูงพอ · เมนูหลังร้านยังเลื่อนได้ · ปุ่มเปิดเต็มจอยังใช้ได้ · ไม่มี error)

**หมายเหตุ**: ถ้าเมนูข้างในของ Web Admin Portal ยังแสดงไม่ครบแม้กรอบสูง 820 px ต้องไปแก้ที่ repo `cafe-order-web-admin-portal/Line-Order` (ให้ sidebar ของมันเป็น `overflow:auto`) — แก้จาก repo นี้ไม่ได้


### รอบ 3 — คำถามที่ถูกคือ "ทำไมเมนูไม่ขึ้นครบ" ไม่ใช่ "เลื่อนยังไง" `order-link.js?v=4.9.3`
เจ้าของร้าน: *"ก็เมนูข้างล่างมันยังมีอีกไง ทำไมต้องเลื่อนล่ะ"* — ถูกต้อง ปัญหาคือเมนูถูกตัด ไม่ใช่หาวิธีเลื่อน

**วัดแล้วพบตัวกินที่**: การ์ดหัวเรื่องของเมนู `.mhead` (เขียนว่า "Web Admin Portal · ระบบออเดอร์ สินค้า ราคา เปิดขาย")
สูง **116 px** และ**ซ้ำกับแถบเครื่องมือในกรอบอยู่แล้ว** บวกกับ padding ของ `main#view` อีก 22 px
→ กรอบเหลือ **588 px** บนจอ 768 px ขณะที่เปิดเต็มจอได้ 768 px · ระบบออเดอร์ข้างในจึงวางเมนูไม่ครบ

**แก้**: ซ่อน `.mhead` ในโหมดฝัง + ลด padding เหลือ `0 8px 8px` + กรอบ `height:calc(100vh - 8px)`
(ต้องใช้ `flex:0 0 auto` ด้วย ไม่งั้น `flex:1` + `flex-basis:0` จะทับค่า `height` แล้วยุบเหลือ min-height)

| จอ | กรอบเดิม | กรอบใหม่ | ต้องเลื่อนไหม |
|---|---|---|---|
| 1366×768 | 588 px | **760 px** | ไม่ต้อง |
| 1920×940 | 760 px | **932 px** | ไม่ต้อง |
| 1280×600 | 420 px | **592 px** | ไม่ต้อง |

ปุ่ม "⇕ ขยายกรอบ" ยังอยู่ เผื่อเมนูของระบบออเดอร์ยาวกว่าจอจริงๆ · ปุ่ม "⤢ เปิดเต็มจอ" ก็ยังอยู่เป็นทางเลือก
เทสต์ `portal` **22 ข้อ** (กรอบได้ความสูงเกือบเต็มจอ · ไม่ต้องเลื่อนหน้าเลย · หัวเรื่องซ้ำถูกซ่อน · ปุ่มขยาย/ย่อทำงาน · เมนูหลังร้านยังเลื่อนได้)

**บทเรียน**: แก้ 3 รอบแรกผิดทางเพราะเดาจากภาพที่ครอบตัด แทนที่จะวัดว่า "อะไรกินความสูงไปบ้าง" ตั้งแต่แรก

---

## 8 ธ.ค. 2569 — แถบแท็บของหน้า Permissions & Links หายเวลากดปุ่มในหน้า

**อาการ** (เจ้าของร้านเจอทันทีหลัง merge #120): เปิดเมนู Permissions & Links เห็นแท็บ
People / Code Dependencies / AI Network ครบ พอกดปุ่มในหน้า (พนักงาน · บัญชีผู้ใช้ · ตำแหน่ง · เมนู / ระบบ · สาขา) แถบแท็บหายไปทั้งแถบ

**ต้นเหตุ** — บั๊กของ #120 เอง: `js/web-host-owner.js` มี `App.render()` ของตัวเองที่เขียน
`#oc-main.innerHTML` **ตรงๆ** ไม่ผ่าน `ocMain()` ซึ่งเป็นตัวเดียวที่เติมแถบแท็บให้
(`link-web.js` เรียก `App.render()` ทุกครั้งที่กดปุ่ม → แถบหาย) หน้าแท็บอื่นไม่เป็น
เพราะ `it-linkmap.js` และ `it-network.js` วาดผ่าน `ocMain()` อยู่แล้ว

**กติกาที่ตามมา: ในแอป Owner ห้ามเขียน `#oc-main.innerHTML` ตรงๆ — ต้องวาดผ่าน `ocMain()` เสมอ**
ไม่งั้นของที่ `ocMain` เติมให้ (ตอนนี้คือแถบแท็บ ต่อไปอาจมีอย่างอื่น) จะหายเงียบๆ เฉพาะบางหน้า

**เก็บคำเปรียบเปรยที่ค้างด้วย** (ต่อจากกติกาใน AGENTS.md): ข้อความที่ผู้ใช้เห็นไม่มีคำว่า
"ใยแมงมุม" เหลือแล้วใน `link-web.js`, `it-linkmap.js`, `web-host-owner.js`, `owner.js`
— เหลือแต่ในคอมเมนต์ของโค้ด · ลิงก์ที่เคยชี้ไป "เมนูใยแมงมุมโค้ด" เปลี่ยนเป็นแท็บ **Code Dependencies**
และ `MODS` entry ของ `link-web.js` เปลี่ยน label เป็น **People**

เทสต์ `tabs-people-test.js` 10 เคส — พิสูจน์ย้อนกลับแล้วว่าโค้ดเดิมตก 4 เคส โค้ดใหม่ผ่านหมด
(กดซ้ำ 5 ครั้งไม่สะสมแถบ · หน้าที่ไม่มีแท็บไม่โผล่แถบมาเอง)

---

## 8 ธ.ค. 2569 (รอบสี่) — กะ Back Office ไปโผล่ในตารางของสาขา

**เจ้าของร้านทักว่าตกหล่น — ถูกต้อง และผมเขียนคำแนะนำผิดไว้ด้วย**

ช่อง "ใช้ที่สาขา" ของกะมีแค่ *ทุกสาขา / สาขาใดสาขาหนึ่ง* ไม่มีขอบเขต Back Office
`shiftsFor()` ใน `js/core.js` ถือว่า **กะที่เว้นช่องสาขาว่าง = ใช้ได้ทุกสาขา**

แต่ `js/schedule-central.js` ที่ผมเขียนเองกลับบอกว่า *"สร้างกะของตัวเองที่แท็บ Shifts เว้นช่อง ใช้ที่สาขา ว่าง"*
→ คำแนะนำนั้นผลิตกะที่โผล่ในตารางของ **ทุกสาขา** ซึ่งขัดกับกติกา "สาขาไม่เห็นตารางและไม่ตั้งกะของ Back Office"
ในฐานข้อมูลมีกะ `B / Back Office` (สร้าง 7 ธ.ค.) `branch = ''` อยู่จริง

**แก้ที่ `js/core.js` จุดเดียว** (เป็นที่ตัดสินขอบเขตกะอยู่แล้ว):
```js
const SHIFT_BO = '__BO';                 // รหัสสาขาจริงเป็น B0001 จึงไม่ชนกัน ไม่ต้องเพิ่มคอลัมน์ในชีต
const shiftsFor = (b, mode) => ...       // mode 'bo' = เฉพาะกะ Back Office · ปกติ = ตัดกะ Back Office ออก
const shiftsForEmp = e => ...            // เลือกชุดกะจาก empGroup(e) — กลุ่มตัดสินที่ js/role-groups.js จุดเดียว
```
`exec` (Owner · Final Verifier) คืน `[]` เพราะกติกาบอกว่าไม่อยู่ในตารางงาน — **เทสต์เป็นคนจับข้อนี้ได้**
ตอนแรกเขียนให้ exec ได้กะของสาขามาด้วย

**ผลที่ตามมาโดยไม่ต้องแก้เพิ่ม**: กำลังคนต่อกะ (`needShifts`) · แปรงระบายกะ · พิมพ์ตาราง (`schedprint.js`)
· ส่งออก Excel — ทุกตัวเรียก `shiftsFor(b)` อยู่แล้ว จึงตัดกะ Back Office ออกให้เองหมด

**ฝั่งหน้าจอ**: ช่องเปลี่ยนชื่อเป็น "ใช้ที่" มีตัวเลือก *Back Office เท่านั้น (ไม่ประจำสาขา)*
โผล่เฉพาะคนที่ `canSeeBO()` · แสดงช่องนี้แม้ร้านมีสาขาเดียว ไม่งั้นตั้งกะ Back Office ไม่ได้เลย
· รายการกะซ่อนกะ Back Office จากสาขา · ติดป้าย "Back Office" ให้ชัด

### ต้องทำด้วยมือครั้งเดียว
กะ **B (Back Office)** ที่มีอยู่ยังเป็น `branch = ''` → เปิด Schedule › Shifts › กะ B
ตั้ง **ใช้ที่ = Back Office เท่านั้น** แล้วบันทึก (ไม่แก้แถวในฐานข้อมูลตรงๆ ตามกติกา)

เทสต์ `shift-bo-test.js` 14 เคส — ดึง `shiftsFor`/`shiftsForEmp` ตัวจริงจาก `core.js` มารัน ไม่ได้พิมพ์ซ้ำ

---

## 8 ธ.ค. 2569 (รอบหก) — สาขาใหม่ได้กติกาลงเวลาคนละชุดโดยไม่มีใครรู้ตัว

**เจ้าของร้านให้เช็คการลงเวลาของพนักงาน B0002 — เจอว่าไม่ใช่บั๊กของหน้าลงเวลา แต่เป็นค่าตั้งต้นตอนสร้างสาขา**

| สาขา | รัศมี | GPS คลาดเคลื่อน | ต้องถ่ายรูป |
|---|---|---|---|
| B0001 ตลาดทวีสมาน | 3000 ม. | 3000 ม. | **ไม่** |
| B0002 Lotus Krabi | **80 ม.** | **100 ม.** | **ใช่** |

`openBranch()` เขียนค่าตั้งต้นไว้ตายตัวในโค้ด: `{ radius: 80, maxAccuracy: 100, requireSelfie: true }`
สาขาใหม่จึงได้เงื่อนไขลงเวลาคนละชุดกับสาขาเดิมเสมอ พนักงานสาขาใหม่เจอ "ต้องถ่ายรูปก่อนลงเวลา"
และรัศมี 80 ม. ทั้งที่อีกสาขาไม่มีทั้งสองอย่าง — ไม่มีใครตั้งใจ และไม่มีอะไรบอก

**แก้**: `newBranchDefaults()` ลอก `CLOCK_RULE_KEYS` = `radius · maxAccuracy · requireSelfie · allowLine · allowKiosk`
จากสาขาที่เปิดอยู่และแก้ล่าสุด · ไม่ลอกพิกัด ที่อยู่ เงินลงทุน หรือเงื่อนไขทางการค้า
· สาขาแรกของร้าน (ไม่มีต้นแบบ) ยังใช้ค่าเดิม · ฟอร์มบอกว่าลอกมาจากสาขาไหนและแก้ได้ก่อนบันทึก
· รายการสาขาเพิ่มป้าย "ต้องถ่ายรูปตอนลงเวลา" จะได้เห็นว่าสาขาไหนตั้งคนละแบบ

### ต้องทำด้วยมือครั้งเดียว
B0002 ที่สร้างไปแล้วยังเป็นค่าเก่า → Settings › Branches › Lotus Krabi
ตั้ง **รัศมี 3000 · GPS คลาดเคลื่อน 3000 · เอาติ๊ก "ต้องถ่ายรูป" ออก** ให้ตรงกับตลาดทวีสมาน

เทสต์ `branch-defaults-test.js` 10 เคส

---

## 8 ธ.ค. 2569 (รอบเจ็ด) — Finance: ใครเห็นเอกสารของใคร

**เจ้าของร้านทัก**: คนที่ได้สิทธิ์ Finance เห็นค่าใช้จ่ายของทุกคนทุกแผนก

ของเดิมใน `listDocuments()` มีเงื่อนไขเดียว:
```sql
and (${u.role !== "staff"} or d.created_by = ${u.actorRef})
```
แปลว่า **ทุกคนที่ไม่ใช่ role `staff` เห็นหมดทั้งบริษัท** — Pae (ผู้จัดการตลาดทวีสมาน) เห็นของ Pok (Lotus Krabi)
และเห็นของแผนก HR ด้วย · หน้า Export ใช้ endpoint เดียวกัน จึงหลุดตามไปทั้งไฟล์

น่าสังเกต: ฝั่ง **เบิก–เคลียร์ค่าใช้จ่าย** มี `scopeSql()` กรองตามสาขาอยู่แล้ว (`expense-clearances.ts`)
แต่ **หน้ารายรับ/รายจ่าย + Export ไม่ได้ใช้** — รั่วอยู่จุดเดียวนี้

**กติกาที่เจ้าของร้านกำหนด** (อย่าเปลี่ยนโดยไม่ถาม) — อยู่ใน `supabase/functions/finance-api/scope.ts` จุดเดียว:

| ใคร | เห็นอะไร |
|---|---|
| Owner | ทุกแผนกทุกสาขา |
| ตำแหน่ง **Accounting** (CMS position `ACCOUNTING`) | ทุกแผนกทุกสาขา |
| **Final Verifier** | เฉพาะรายการที่รอเขาอนุมัติ (`approved` + clearance `owner_approved`) |
| พนักงานสาขา | เฉพาะสาขาตัวเอง |
| Back office (ไม่ประจำสาขา) | เฉพาะแผนกตัวเอง |
| หาโปรไฟล์ไม่ได้ | เฉพาะเอกสารของตัวเอง (แคบไว้ก่อน) |

**ทำไมอ่านจาก `backoffice.rows` ไม่ใช่ `public.staff`**: `public.staff` มีเฉพาะคนที่มีสิทธิ์ `orders`/`catalog`
คน Back office อย่าง Chacha (HR) **ไม่อยู่ในนั้น** แหล่งความจริงของ ตำแหน่ง→แผนก คือชีต CMS + `public.hr_positions`

**ขอบเขตใหม่ใช้ AND กับเงื่อนไขเดิมเสมอ** = ทำให้แคบลงได้อย่างเดียว ไม่ทำให้ใครเห็นมากกว่าเดิม
ผลข้างเคียงที่ตั้งใจ: Chacha เป็น finance role `staff` → ยังเห็นเฉพาะเอกสารตัวเอง ไม่ใช่ทั้งแผนก HR
ถ้าเจ้าของร้านอยากให้เห็นทั้งแผนก ต้องเลื่อน role ใน Finance › ผู้ใช้งาน ไม่ใช่แก้โค้ด

### ตรวจกับข้อมูลจริงแล้ว (รันคิวรีนี้ซ้ำได้)
Owner 10 · **Pae 7 (เดิม 10)** · **Pok 1 (เดิม 10)** · Chacha 0 (ยังไม่มีเอกสาร HR) · Final 0 (ไม่มีรายการค้างตรวจ)
เอกสาร 2 ใบที่ Owner สร้างไม่มีสาขา → สาขาไม่เห็น ถูกต้องเพราะเป็นเอกสารส่วนกลาง

### ต้อง deploy
`finance-api` เป็น shim ชี้ commit SHA ผ่าน jsDelivr — **merge แล้วต้อง deploy ให้ชี้ SHA ใหม่** ไม่งั้นไม่มีผล

---

## 8 ธ.ค. 2569 (รอบแปด) — Finance ยังรั่วที่หน้าภาพรวม (ตามจาก PR #124)

**เจ้าของร้านทดสอบด้วยบัญชี Pok (Manager · Lotus Krabi) แล้วยังเห็น** — ผมแก้ไม่ครบรอบที่แล้ว
#124 กรองแค่ `documents` / `document` แต่หน้า **ภาพรวม** ดึงจาก `action=summary` ซึ่งอ่าน
**สมุดรายวันของทั้งบริษัท** (`finance.journal_entries`) คนละทางกันหมด

ไล่ action ที่ผู้จัดการสาขาเรียกได้ (`limitedReads.manager` ใน `index.ts`) แล้วเจอที่ยังไม่กรองอีก 4 ตัว:

| action | เดิม | แก้เป็น |
|---|---|---|
| `summary` | สมุดรายวัน + เงินสด/ลูกหนี้/เจ้าหนี้/VAT ของทั้งบริษัท | `scopedSummary()` คิดจากเอกสารในขอบเขต · ตัวเลขระดับบริษัทส่ง `null` |
| `payments` | ทุกสาขา | กรองตามเอกสารต้นทาง |
| `open-documents` | ทุกสาขา | `scopeWhere()` |
| `verification-queue` | ทุกสาขา | กรองตามเอกสารต้นทาง |

`wht-certificates` ไม่ต้องแก้ — เรียก `canSee()` ต่อเอกสารอยู่แล้ว

**ทำไมไม่กรองสมุดรายวันตามสาขา**: `finance.journal_lines` ไม่มีสาขา และยอดเงินสด/ลูกหนี้/เจ้าหนี้/ภาษี
เป็นตัวเลขระดับบริษัทที่แยกตามสาขาไม่ได้จริง → **ไม่ส่งไปเลย (null)** ไม่ใช่ส่ง 0
ถ้าส่ง 0 คนอ่านจะเข้าใจว่าเงินสดเหลือศูนย์ · หน้าเว็บซ่อนการ์ดพวกนั้นเมื่อ `s.scoped`

**กันลิงก์ตาย**: ผู้จัดการสาขาเรียก `#profit-loss` `#journals` `#balance-sheet` `#aging` `#approvals` ไม่ได้ (403)
เดิมการ์ด KPI กดได้และพาไปเจอ error → ตอนที่จำกัดขอบเขตจะไม่ทำเป็นลิงก์ และ "งานที่ต้องทำ" ชี้ไป `#expense` แทน

ตรวจกับข้อมูลจริง: **Pok เห็นเอกสาร 1 ใบ (฿1,000) จากทั้งหมด 10 ใบ** — เดิมเห็นสมุดรายวัน 12 รายการของทั้งบริษัท

### บทเรียนที่ควรจำ
กติกาการเห็นข้อมูลต้องไล่ **ทุก action ที่ role นั้นเรียกได้** ไม่ใช่แค่หน้าที่ผู้ใช้บ่น
รายชื่อ action ต่อ role อยู่ที่ `limitedReads` ใน `supabase/functions/finance-api/index.ts`

## 8 ธ.ค. 2569 — Live Orders ในกรอบ (มือถือ): แถบล่างจม + Owner กลับหน้าออเดอร์ไม่ได้
1. **แถบเมนูล่างของระบบออเดอร์จมใต้แถบ Today/Approvals** — กรอบสูง `calc(100dvh - 120px)` ไม่ได้หักแถบล่าง `.bottom` (~60px + ขอบล่าง iPhone)
   แก้: `fitOwnerFrame()` ใน `js/order-link.js` วัดตำแหน่งจริงบนจอ < 960px (ขยายกรอบ / จอใหญ่ = ค่าเดิม) · เทสต์ `fit-test.js`: iPhone 13 เดิมทับ 10px → ไม่ทับ, iPad แนวนอนไม่เปลี่ยน
2. **Owner กดไปหน้าสินค้าแล้วกลับ LIVE ORDERS ไม่ได้** — Line-Order ซ่อนปุ่มสำหรับ super_admin เพราะต้องใช้ตั๋ว SSO ใหม่ทุกครั้ง
   แก้คู่กับ Line-Order PR (`liveLink()`): ระบบออเดอร์ส่ง `postMessage` → `order-link.js` รับ (เฉพาะ `PORTAL_ORIGINS` + กรอบของเรา) แล้วขอตั๋วใหม่เปิดหน้าออเดอร์ให้ (เว็บ: `#orders` · แอป Owner: `ocGo('orders')`)

## 8 ธ.ค. 2569 — เปลี่ยนชื่อ "ปิดเดือน" (Freeze) → **Data Lock**
เจ้าของกำหนด เหตุผล: "ปิดเดือน" ชนกับ "ปิดงวดบัญชี" ของ Finance (`period.close` ใน finance-api) ซึ่งเป็นคนละเรื่อง
- ชื่อเมนู `fz` = Data Lock · ข้อความในหน้าใช้ "ล็อก / ปลดล็อก" แทน Freeze / Unfreeze · แถบเตือนบนหน้าที่มีเลือกเดือน (`app.js`) ชี้ไป Finance › Data Lock
- เปลี่ยนเฉพาะข้อความ — คำสั่งเซิร์ฟเวอร์ (`freeze`, `unfreeze`, `freezeStatus`, `freezeAuto`), key `fz`, ชื่อฟังก์ชัน เหมือนเดิม
- ข้อความ error จากเซิร์ฟเวอร์ (17_Freeze.gs ใน gas.enc) อาจยังมีคำว่า Freeze

## 8 ธ.ค. 2569 — Data Lock ค้าง "กำลังตรวจสถานะ…"
`loadFreeze()` วาดหน้าใหม่เฉพาะเมื่ออยู่แท็บเดิม `admin/freeze` — ตั้งแต่ย้ายเป็นเมนู `fz` (PR #82) โหลดเสร็จแล้วไม่วาด ต้องกดเมนูอื่นก่อนถึงเห็น
แก้: เช็ค `S.route.mod === 'fz'` ด้วย · เทสต์ดึงฟังก์ชันจริง: เดิม render 0 ครั้ง → ใหม่ 1 ครั้ง (แท็บเดิม/หน้าอื่นไม่เปลี่ยน)
## 8 ธ.ค. 2569 — ดาวน์โหลดรายงานรายเดือน Excel + PDF (`js/report-export.js` ไฟล์ใหม่)
ปุ่ม "Excel" และ "PDF รายงาน" บน 4 หน้า: เวลาทำงาน › Attendance · สต็อก › Movements · บัญชี › Daily Sales · บัญชี › Expenses
- **ข้อมูลชุดเดียวกับที่หน้าแสดง** (ตัวกรองเดียวกันทุกตัว: `attInBr` / `inBr` / ตัวกรองพนักงาน / ประเภท) — ห้ามดึงกว้างกว่าหน้า
- Excel (ExcelJS ชุดเดียวกับ schedprint.js): แผ่น "ข้อมูลรายงาน" (เลขที่ สาขา สถานะ Data Lock ตัวเลขสรุป) + แผ่นสรุป + แผ่นรายละเอียด · หัวตารางค้าง กรองได้ พิมพ์ A4 หัวซ้ำทุกหน้า มีเลขหน้า
- PDF: หน้าพิมพ์ A4 (หน้าต่างใหม่ → พิมพ์ / บันทึกเป็น PDF) หัวเอกสาร เลขที่ `RPT-<ชนิด>-<YYYYMM>-<สาขา|ALL>` ตัวเลขสรุป ตาราง ช่องลงนาม ผู้จัดทำ/ผู้ตรวจสอบ/ผู้อนุมัติ
- เพิ่มหน้าใหม่: เพิ่ม `R['<mod>/<sub>'] = m => ({ ... })` ในไฟล์เดียว
- เทสต์ Playwright ด้วยข้อมูลจำลอง 4 หน้า + ขอบเขตสาขา (เลือก B0002 → ได้แค่ 7 แถวของ B0002) · Excel ทดสอบกับ ExcelJS จำลอง (เครื่องทดสอบโหลด CDN ไม่ได้) — ลองเปิดไฟล์จริงหลัง merge

## 8 ธ.ค. 2569 — สลิปเงินเดือน PDF · Statement ค่าใช้จ่าย (Finance) · ปุ่มปิดหน้าพิมพ์
1. **ปุ่ม "✕ ปิด" ในหน้าต่างพิมพ์** (report-export.js `openDoc` · schedprint.js) — บน iPad / แอปบนหน้าจอโฮม หน้าต่างใหม่ไม่มีแถบเบราว์เซอร์ ปิดไม่ได้
   `ReportExport.openDoc / docHead / signBlock / meta` ใช้ร่วมกันได้แล้ว (หน้าใหม่ไม่ต้องเขียน CSS เอกสารเอง)
2. **สลิปเงินเดือน PDF** `js/payslip-pdf.js` (ไฟล์ใหม่) — สลิปเดิมพิมพ์ทั้งหน้าเว็บด้วย `window.print()` ใช้ไม่ได้บน iPad
   แทน `openSlip()` ของ mod-payroll.js · เพิ่มปุ่ม "สลิปทุกคน (PDF)" แผ่นละคน · รายชื่อ = `calcPayroll()` ชุดเดียวกับหน้า
   รายได้/รายการหัก 2 ฝั่ง · เงินสุทธิเป็นตัวอักษร (`PaySlip.bahtText`) · งวดที่ยังไม่ปิดมีแถบ "ฉบับร่าง" · เลขบัญชีแสดง 4 ตัวท้าย
3. **Statement ค่าใช้จ่าย** `modules/finance/js/fin-pages-statement.js` (ไฟล์ใหม่ · เมนู Finance › รายการธุรกรรม)
   ข้อมูลจาก action `documents` (kind=expense) ที่เซิร์ฟเวอร์กรองตามสิทธิ์อยู่แล้ว — หน้ากรองเพิ่มได้อย่างเดียว · Manager / Staff เปิดได้ (เพิ่มใน `canSeePage`)
   ต้องเพิ่ม "statement" ทั้ง `canSeePage` (finance-embed.js) และ `rolePages` (fin-core.js) — มี 2 ที่
   PDF / Excel ผ่าน ReportExport · ไม่นับเอกสารยกเลิก/กลับรายการเป็นค่าเริ่มต้น · finance-embed `V` = 1.7.0

## 8 ธ.ค. 2569 — Finance กดเมนูแล้วเหมือนรีเฟรช / แถบเมนูเลื่อน
อาการที่เจ้าของร้านยืนยัน: กดจากเมนูอื่นเข้า Finance → หน้าเด้งขึ้นบน + แถบเมนูซ้ายเลื่อนกลับขึ้นบน (ทุกจอ ทุก user)
วัดด้วย Playwright (หน่วงเซิร์ฟเวอร์ 1.2 วิ ให้เหมือนของจริง):
- เมนูอื่นใช้ข้อมูลในเครื่อง ขึ้นทันที · Finance ดึงจากเซิร์ฟเวอร์ทุกครั้ง และ `fin-core.js go()` สลับเป็น "กำลังโหลด…" ที่ 0.7 วิ → จอโล่ง หน้าสั้นลง เด้งขึ้นบน
- แก้: มีหน้าเดิมอยู่ = คงหน้าเดิม (จาง + แถบโหลดบาง ๆ ด้านบน) จนหน้าใหม่พร้อมแล้วสลับทีเดียว · สลับเป็นหน้าโหลดเมื่อช้าเกิน 8 วิ
- แถบเมนูซ้าย: ในการจำลองตำแหน่งเลื่อนไม่หาย (ทั้งธีม prototype) จับอาการจริงไม่ได้ · ใส่ตัวคงตำแหน่งเลื่อน `.side` / `#nav` ใน renderNav ของ finance-embed.js ไว้กัน — **ถ้าเจ้าของร้านยังเจอ ต้องดูบนเครื่องจริง**

## 8 ธ.ค. 2569 — แอป Owner: เมนูซ้ายมีแถบสี 2 อัน (iPad)
จอสัมผัสค้างสถานะ `:hover` ไว้ที่เมนูที่แตะก่อนหน้า และธีม owner ใช้สีเดียวกับเมนูที่เลือก (`.oc-side a:hover,.oc-side a[aria-current]`) → ดูเหมือนเลือก 2 เมนู
แก้ใน `css/owner.css` (`@media (hover:none)`): เมนูที่ไม่ได้เลือกไม่มีสีชี้/โฟกัสบนจอสัมผัส · PC ที่มีเมาส์ยังมีสีชี้ตามเดิม
เทสต์: iPad จำลองชี้ค้างที่ Permissions & Links ตอนอยู่ IT Control Center — เดิมสีเท่ากัน 2 เมนู → ใหม่เหลือ 1 · PC ไม่เปลี่ยน

## 8 ธ.ค. 2569 — Back Office ลงเวลาแล้วขึ้นชื่อสาขา (Chacha · HR)
ต้นเหตุ: เซิร์ฟเวอร์ใส่ "สาขาที่ใกล้ที่สุด" ลงแถวลงเวลาของคนไม่สังกัดสาขา (8 ธ.ค. = B0002 ระยะ 200,454 ม.) · ตารางงานและกะ B (`__BO`) ถูกต้องแล้ว
ผลเสียจริง: หน้า Payroll ปันค่าแรง HR ไปสาขาตามแถวลงเวลา (เดิม B0001 50% · B0002 50%) → งบกำไรขาดทุนรายสาขาเพี้ยน
แก้หน้าเว็บ (ใช้ `empGroup` ของ role-groups.js):
- Time Attendance: ป้าย "Back Office" แทนชื่อสาขา · ไม่แสดงระยะห่างร้าน
- แก้เวลาด้วยมือ: คน Back Office บันทึกสาขาเป็นว่าง
- Payroll: ค่าแรง Back Office / ผู้บริหาร = ส่วนกลาง 100%
- รายงาน Excel/PDF ลงเวลา: สาขา = Back Office
**ยังค้างฝั่งเซิร์ฟเวอร์ (gas.enc)**: ตอนลงเวลา ไม่ควรใส่สาขาให้คนไม่สังกัดสาขา · และการคิดเงินเดือนตอน "ปิดงวด" ฝั่งเซิร์ฟเวอร์ (25_Payroll.gs) อาจยังปันค่าแรงตามสาขาในแถวลงเวลา — ต้องขอไฟล์ .gs จากเจ้าของก่อนแก้
แถวเก่า 2 แถวของ E005 (7–8 ธ.ค.) ยังเก็บสาขาไว้ในข้อมูล ไม่ได้แก้ตรงในฐานข้อมูล (หน้าเว็บไม่แสดงแล้ว)
- (ต่อ) **ฝั่งเซิร์ฟเวอร์แก้แล้ว**: `71_BoAttendance.gs` (CMS-server-src PR #1 · branch `fix/bo-attendance-branch`) เข้ารหัสลง `server/gas.enc` แล้ว
  ถอด gas.enc เดิมเทียบ main ของ CMS-server-src ตรงทุกไบต์ก่อนเข้ารหัส · ของใหม่ต่างแค่เพิ่มไฟล์ 71 · test 8 ข้อผ่าน (ไม่มี 71 ไม่ผ่าน 3)
  **merge CMS-server-src PR #1 ด้วย** ไม่งั้นซอร์สล้าหลัง gas.enc · ใช้ CODE_KEY ในรอบนี้ (เจ้าของอนุญาต) → **ต้องเปลี่ยน CODE_KEY** (ค้างอยู่แล้ว)
