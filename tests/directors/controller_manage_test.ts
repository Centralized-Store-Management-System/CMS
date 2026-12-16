// Controller เทียบ Owner เฉพาะฝ่าย (16 ธ.ค. 2569 · เจ้าของร้าน) — deno run --allow-read --allow-env tests/directors/controller_manage_test.ts
import { CAN, capabilities, type User } from "../../supabase/functions/finance-api/auth.ts";
import { otherFinDir } from "../../supabase/functions/finance-api/director-flow.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const F = (p: string) => Deno.readTextFileSync(new URL("../../" + p, import.meta.url));
const has = (cap: keyof typeof CAN, r: string) => (CAN[cap] as readonly string[]).includes(r);

ok("Finance Controller บันทึก/จัดทำ/จ่ายได้ (write + request)", has("write", "verifier") && has("request", "verifier"));
ok("อนุมัติ + ตั้งค่าบริษัท ยังเป็นของ Owner", !has("approve", "verifier") && !has("admin", "verifier"));
const cap = capabilities({ role: "verifier" } as User), capV = capabilities({ role: "viewer" } as User);
ok("ผังบัญชี (coa): Finance Controller ได้ · HR Controller (viewer) ไม่ได้", cap.coa === true && capV.coa === false && capV.write === false);
const idx = F("supabase/functions/finance-api/index.ts");
ok("ไม่จำกัดรายการเขียนของ Finance Controller แล้ว", !/^\s+verifier: \[/m.test(idx));
ok("ปิดเดือน: Finance Controller จัดทำได้ (รอ Owner อนุมัติ)", /u\.role !== "owner" && u\.role !== "verifier"\) fail\(403, "สร้างรายการสิ้นเดือน/.test(F("supabase/functions/finance-api/monthend.ts")));
ok("ยื่น/จ่ายภาษีหลัง Owner อนุมัติ: Finance Controller ทำได้", (F("supabase/functions/finance-api/tax.ts").match(/if \(u\.role !== "verifier"\) need\(u, "approve"\);/g) || []).length === 2);
ok("สั่ง AI วิเคราะห์ค่าใช้จ่าย: Owner + Finance Controller", /ownerOrFinCtrl\(u\);/.test(F("supabase/functions/finance-api/insights.ts")));
ok("ผังบัญชี: เซิร์ฟเวอร์ให้ Finance Controller", /if \(u\.role !== "verifier"\) need\(u, "admin"\);/.test(F("supabase/functions/finance-api/admin.ts")));
// Controller ส่งเคลียร์ของตัวเอง → ข้ามไป Owner ตรวจแทน
ok("มี Controller คนอื่น → Owner ตรวจเคลียร์แทนไม่ได้", otherFinDir(["u:fc"], ["u:staff"]) === true);
ok("Controller เป็นผู้ส่งเอง (คนเดียว) → Owner ตรวจแทนได้", otherFinDir(["u:fc"], ["u:fc"]) === false);
ok("ไม่มี Controller → Owner ทำแทนได้", otherFinDir([], ["u:staff"]) === false);
const cl = F("supabase/functions/finance-api/expense-clearances.ts"), rj = F("supabase/functions/finance-api/reject.ts");
ok("ทุกจุดตรวจเคลียร์ส่งผู้ส่งเข้าไปเช็ก", /needClearanceChecker\(tx, u, \[c\.submitted_by\]\)/.test(cl) && /needClearanceChecker\(db\(\), u, \[c\?\.submitted_by\]\)/.test(cl) && /needClearanceChecker\(tx, u, \[c\.submitted_by\]\)/.test(rj));
const mig = F("supabase/migrations/20261216_controller_cms_perms.sql");
ok("หลังร้าน: Finance Controller ไม่มี admin / reqadmin / approve_time / schedule_edit", /'admin', 'reqadmin', 'approve_time', 'schedule_edit'/.test(mig) && /position_code = 'DIR_FIN'/.test(mig));
ok("หน้าผังบัญชีใช้สิทธิ์ coa", (F("modules/finance/js/fin-pages-acct.js").match(/F\.can\('coa'\)/g) || []).length === 2);
ok("HR Controller (viewer) ขอเบิก/ขออนุมัติเดินทางได้ · เขียนอย่างอื่นไม่ได้", has("request", "viewer") && !has("write", "viewer") && /^\s+viewer: \["document\.create", "document\.update", "document\.submit"/m.test(idx));
const viewerRead = idx.split("\n").find(x => x.includes('viewer: [') && x.includes('HR Controller: อ่านเฉพาะข้อมูลที่ใช้ในเบิก'));
ok("HR Controller อ่านชุด API เบิก–เคลียร์แบบ Staff", !!viewerRead && viewerRead.includes('"expense-flow"') && viewerRead.includes('"expense-flow-item"') && !viewerRead.includes('"approvals"'));
const uploadBlock = idx.slice(idx.indexOf('if (contentType.includes("multipart/form-data"))'), idx.indexOf('const raw = await req.text();'));
ok("Controller แนบไฟล์คำขอและหลักฐานเคลียร์ได้", uploadBlock.includes('"verifier", "viewer"'));
ok("อัปโหลดไฟล์จ่ายเงินทั่วไปยังใช้ allowlist เดิม", uploadBlock.includes('uploadAction === "file.upload"') && uploadBlock.includes('["owner", "manager", "staff", "approver", "accountant"]'));
const embed = F("js/finance-embed.js"), core = F("modules/finance/js/fin-core.js");
ok("HR Controller เห็นเฉพาะเมนูเบิก–เคลียร์ · Finance Controller ไม่ถูกจำกัดเมนู", embed.includes("viewer: ['expflow']") && core.includes("viewer: ['expflow']") && !/verifier:\s*\[/.test(embed + core));
const sc = F("supabase/functions/finance-api/scope.ts"), cl2 = F("supabase/functions/finance-api/expense-clearances.ts");
ok("ขอบเขต API HR Controller จำกัดเฉพาะรายการของตนเอง", sc.includes('if (u.role === "viewer")') && cl2.includes('if (u.role === "viewer")') && cl2.includes("or (${u.role} = 'viewer' and d.created_by = ${u.actorRef})"));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
