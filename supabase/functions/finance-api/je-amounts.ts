// ยอดของสมุดรายวันสำหรับแสดงผล (18 ธ.ค. 2569 · เจ้าของร้าน): ยอดรวมเดบิตของเคลียร์ที่มีเงินคืนรวมขาเงินคืนด้วย (เช่น จ่าย 2,100 คืน 300 → เดบิต 2,100)
// คนอ่านเข้าใจว่าใช้ไป 2,100 → หน้าจอแสดง "ผลต่อกำไรขาดทุน" (ค่าใช้จ่าย/รายได้ ตามบรรทัดจริง = ฐานเดียวกับ P&L) + จ่ายจริง/เงินคืนของการเคลียร์
// ไม่เปลี่ยนการลงบัญชี · ใช้ในภาพรวม (รายการบัญชีล่าสุด) และสมุดรายวัน
import type { Tx } from "./util.ts";
export function jeAmountCols(sql: Tx) {
  return sql`(select coalesce(sum(jl.debit - jl.credit), 0) from finance.journal_lines jl join finance.chart_of_accounts a on a.id = jl.account_id and a.account_type = 'expense' where jl.journal_entry_id = je.id) as pl_expense,
    (select coalesce(sum(jl.credit - jl.debit), 0) from finance.journal_lines jl join finance.chart_of_accounts a on a.id = jl.account_id and a.account_type = 'revenue' where jl.journal_entry_id = je.id) as pl_revenue,
    (select ec.actual_paid_amount from finance.expense_clearances ec where ec.journal_entry_id = je.id limit 1) as clr_paid,
    (select ec.refund_amount from finance.expense_clearances ec where ec.journal_entry_id = je.id limit 1) as clr_refund`;
}
