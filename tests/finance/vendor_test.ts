// ฐานข้อมูล Vendor ตอนเคลียร์ + Dashboard Vendor (16 ธ.ค. 2569 · เจ้าของร้าน) · deno run --allow-read tests/finance/vendor_test.ts
import { summarize } from "../../supabase/functions/finance-api/vendor-insights.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean, x?: unknown) => { total++; console.log((c ? "✓ " : "✗ ") + n + (c ? "" : "  → " + JSON.stringify(x))); if (!c) fail++; };
const L = (partner_id: string, name: string, item: string, amount: number, tx: string, at = "2026-12-10") => ({ partner_id, name, tax_id: "0105500000001", branch: "00000", phone: "", item, amount, tx, at });
const rows = [
  L("A", "Makro", "วัตถุดิบ", 1000, "r:1"), L("A", "Makro", "วัตถุดิบ", 500, "r:2"), L("A", "Makro", "บรรจุภัณฑ์", 200, "r:3", "2026-12-12"),
  L("B", "Lotus", "วัตถุดิบ", 300, "r:4"), L("B", "Lotus", "นม", 100, "r:5"), L("B", "Lotus", "นม", 50, "r:6"), L("B", "Lotus", "นม", 50, "r:7"), L("B", "Lotus", "นม", 50, "r:8"),
  L("C", "ช่างแอร์", "ค่าซ่อมแอร์", 5000, "d:9"), L("C", "ช่างแอร์", "อะไหล่", 800, "d:9"),
];
const s = summarize(rows, 12, 8);
ok("รวมผู้ขาย 3 ราย · ยอดรวม 8,050", s.vendors === 3 && s.total === 8050, s);
ok("มูลค่าสูงสุด = ช่างแอร์ (5,800) แล้ว Makro", s.top_value[0].id === "C" && s.top_value[1].id === "A", s.top_value.map(v => v.id));
ok("รายการเยอะสุด = Lotus (5 รายการ)", s.top_count[0].id === "B" && s.top_count[0].count === 5, s.top_count);
ok("เอกสารเดียวหลายบรรทัด = 1 รายการ (ช่างแอร์ 1 รายการ)", s.top_value[0].count === 1, s.top_value[0]);
ok("การ์ดสินค้าซื้อเยอะสุดต่อผู้ขาย: Makro = วัตถุดิบ 1,500 (2 รายการ)", s.cards.find(v => v.id === "A")!.items[0].name === "วัตถุดิบ" && s.cards.find(v => v.id === "A")!.items[0].amount === 1500 && s.cards.find(v => v.id === "A")!.items[0].count === 2);
ok("ซื้อล่าสุด · เฉลี่ยต่อรายการ", s.cards.find(v => v.id === "A")!.last === "2026-12-12" && s.cards.find(v => v.id === "A")!.avg === 566.67);
ok("สัดส่วน % ของยอดรวม", s.top_value[0].share === 72.05, s.top_value[0].share);
ok("ไม่มีข้อมูล = ว่าง ไม่ error", summarize([], 12, 8).vendors === 0);
const R = (p: string) => Deno.readTextFileSync(new URL("../../" + p, import.meta.url));
const vi = R("supabase/functions/finance-api/vendor-insights.ts"), rc = R("supabase/functions/finance-api/receipts.ts"), ui = R("modules/finance/js/fin-receipts.js"), idx = R("supabase/functions/finance-api/index.ts");
ok("Dashboard: นับเฉพาะปิดงาน/ลงบัญชี · ยอดก่อน VAT (ไม่ใช้ grand_total) · จำกัดบริษัท", /const DONE = \["posted"\]/.test(vi) && !/\.grand_total/.test(vi) && (vi.match(/company_id = \$\{u\.companyId\}::uuid/g) || []).length >= 4);
ok("Dashboard: Owner / ผู้อนุมัติ / บัญชี / Controller เท่านั้น · route", /const VIEW = \["owner", "approver", "accountant", "verifier", "viewer"\]/.test(vi) && /"vendor-insights": vendorInsights/.test(idx));
ok("ค้นร้าน: ชื่อ · ชื่อตามกฎหมาย · เลขภาษี · เบอร์โทร (ไม่สนช่องว่าง/ขีด) · จำกัดบริษัท · คืนที่อยู่", /regexp_replace\(coalesce\(phone, ''\), '\[\^0-9\]', '', 'g'\) like/.test(rc) && /legal_name, ''\) ilike/.test(rc) && /address->>'text', ''\) as address/.test(rc) && /where company_id = \$\{u\.companyId\}::uuid and is_active and tax_id/.test(rc));
ok("ใบเต็มรูป: ที่อยู่ผู้ขายเก็บลงฐานข้อมูล Vendor (findVendor) · ส่งต้องมี", /address: r\.vendor_address \}/.test(rc) && /ต้องมีที่อยู่ผู้ขาย/.test(rc));
ok("หน้าจอ: หลายรายการ = ให้เลือก ไม่เลือกให้ (เลขภาษี/ชื่อ/เบอร์)", /else if \(l\.length > 1\) choose\(row, l\)/.test(ui) && (ui.match(/choose\(row, l\)/g) || []).length >= 2);
ok("หน้าจอ: ดึงอัตโนมัติแล้วล็อกที่อยู่ · แก้เลขภาษี = ปลดล็อก · ไม่ทับเลขที่/วันที่ใบกำกับ", /a\.readOnly = true/.test(ui) && /unlock\(row\); await lookupTax\(row\)/.test(ui) && !/applyVendor[\s\S]{0,900}tax_invoice_no/.test(ui.slice(ui.indexOf("function applyVendor"), ui.indexOf("function choose"))));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
