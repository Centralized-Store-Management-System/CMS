// ใบสมัครงานออนไลน์: ตรวจข้อมูล — RA_TEST=1 deno run --allow-env tests/recruit/clean_test.ts
import { cleanApplication, applicantRow } from "../../supabase/functions/recruit-api/index.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean, x: unknown = "") => { total++; console.log((c ? "✓ " : "✗ ") + n, c ? "" : JSON.stringify(x)); if (!c) fail++; };
const opts = { branches: ["B0001", "B0002"], positions: ["บาริสต้า", "พาร์ทไทม์"] };
const yearsAgo = (y: number) => new Date(Date.now() - y * 365.25 * 864e5).toISOString().slice(0, 10);
const base = { position: "บาริสต้า", branch: "B0001", type: "ประจำ", days: ["จ", "อ", "xx"], shifts: ["เช้า"], firstName: "สมชาย", lastName: "ใจดี", birthDate: yearsAgo(20),
  phone: "081-234-5678", address: "ตลาดทวีสมาน", emergencyName: "แม่", emergencyPhone: "0891112222", consent: true, truth: true, experience: [{ company: "ร้าน A", role: "พนักงาน" }, {}, {}, { company: "เกิน" }] };
const err = (b: Record<string, unknown>) => { try { cleanApplication(b, opts); return ""; } catch (e) { return (e as Error).message; } };
const o = cleanApplication(base, opts);
ok("ข้อมูลครบ → ผ่าน · เบอร์ตัดขีด · วันที่ไม่รู้จักถูกตัด", o.phone === "0812345678" && o.days.join() === "จ,อ");
ok("ประสบการณ์: เก็บสูงสุด 3 รายการ ตัดแถวว่าง", o.experience.length === 1, o.experience);
ok("ตำแหน่งที่ไม่เปิดรับ → ไม่ผ่าน", /ตำแหน่ง/.test(err({ ...base, position: "ผู้จัดการ" })));
ok("สาขาที่ไม่มี → ไม่ผ่าน", /สาขา/.test(err({ ...base, branch: "X" })));
ok("ไม่ยินยอม PDPA → ไม่ผ่าน", /ยินยอม/.test(err({ ...base, consent: false })));
ok("ไม่ยืนยันข้อมูลจริง → ไม่ผ่าน", /ความจริง/.test(err({ ...base, truth: "yes" })));
ok("เบอร์ผิด → ไม่ผ่าน", /เบอร์/.test(err({ ...base, phone: "123" })));
ok("อายุต่ำกว่า 15 ปี → ไม่ผ่าน (กฎหมายแรงงาน)", /15/.test(err({ ...base, birthDate: yearsAgo(14) })));
ok("อายุ 16 ปี → ผ่าน + ติดธงต่ำกว่า 18", cleanApplication({ ...base, birthDate: yearsAgo(16) }, opts).under18 === true);
ok("ไม่เลือกวันทำงาน → ไม่ผ่าน", /วัน/.test(err({ ...base, days: [] })));
ok("ไม่มีผู้ติดต่อฉุกเฉิน → ไม่ผ่าน", /ฉุกเฉิน/.test(err({ ...base, emergencyPhone: "" })));
ok("ตัดอักขระควบคุม / ความยาวเกิน", cleanApplication({ ...base, note: "a\u0000b" + "x".repeat(500) }, opts).note.length === 300);
ok("ไม่เก็บเลขบัตร/บัญชีที่แอบส่งมา", !("idCard" in cleanApplication({ ...base, idCard: "1234567890123", bankAcct: "1" }, opts)));
const r = applicantRow("webabc", { ...o, startDate: "2026-12-20", expectedPay: "12000" });
ok("สรุปลงชีตผู้สมัคร: ช่องทาง สมัครออนไลน์ · สถานะ ใหม่ · ชื่อเต็ม · เวลาที่ทำงานได้", r.source === "สมัครออนไลน์" && r.status === "ใหม่" && r.name === "สมชาย ใจดี" && r.availability.includes("ประจำ · จ อ · เช้า · เริ่มได้ 2026-12-20"), r);
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
