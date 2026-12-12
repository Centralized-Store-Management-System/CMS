// รหัสรายจ่ายกลาง (12 ธ.ค. 2569 · เจ้าของร้าน): ทุกบรรทัดของเอกสารรายจ่ายต้องมีรหัสบัญชีย่อย
// เพื่อให้หน้ากำไรขาดทุนจัดหมวดได้ถูกเสมอ (ดู migration 20261212_pnl_expense_codes.sql · finance.chart_of_accounts.pnl_group)
import { fail, Tx } from "./util.ts";
import type { User } from "./auth.ts";

// หมวดจากหน้า "รายจ่าย" ในหลังร้าน (js/mod-acct.js EXP_CATS) → รหัสกลาง · ส่งเข้า Finance แล้วได้รหัสเดียวกันทุกครั้ง
export const MANAGER_CATS: Record<string, string> = {
  "ค่าเช่าพื้นที่": "5201", "ค่าไฟ": "5301", "ค่าน้ำ": "5302", "อินเทอร์เน็ต/โทรศัพท์": "5303",
  "GP เดลิเวอรี่": "5701", "ค่าธรรมเนียมบัตร/QR": "5702", "วัสดุสิ้นเปลือง": "5602", "ซ่อมบำรุงเครื่อง": "5601",
  "การตลาดของร้าน": "5501", "ค่าขนส่ง": "5901", "ภาษี/ใบอนุญาต": "5902", "อื่นๆ": "5900",
};

/** หมวดจากข้อความบรรทัดที่หน้ารายจ่ายหลังร้านส่งมา ("<หมวด> · <บันทึก> · ผู้รับเงิน: …") */
export function managerCode(description: string): string | null {
  const cat = String(description || "").split(" · ")[0].trim();
  return MANAGER_CATS[cat] || null;
}

type L = { description: string; account_code: string | null };

/** เอกสารรายจ่าย: ทุกบรรทัดต้องมีรหัส · รหัสต้องเลือกใช้ได้ (allow_post) · รายจ่ายหลังร้านเติมรหัสให้จากหมวด */
export async function requireExpenseCodes(tx: Tx, u: User, lines: L[], source: string | null) {
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.account_code && source === "manager_expenses") l.account_code = managerCode(l.description) || "5900";
    if (!l.account_code) fail(400, "บรรทัดที่ " + (i + 1) + ": เลือกหมวดค่าใช้จ่าย (รหัสรายจ่าย) ก่อนบันทึก");
    const [a] = await tx`select allow_post, account_type from finance.chart_of_accounts
      where company_id = ${u.companyId}::uuid and account_code = ${l.account_code} and is_active`;
    if (!a) fail(400, "ไม่พบรหัสบัญชี " + l.account_code + " หรือถูกปิดใช้งาน");
    if (a.allow_post === false) fail(400, "บรรทัดที่ " + (i + 1) + ": รหัส " + l.account_code + " เป็นหัวข้อหมวด ให้เลือกรหัสย่อยในหมวดนั้น");
  }
}
