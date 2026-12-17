# ตรวจความถูกต้องทางบัญชี (14 ธ.ค. 2569 · เจ้าของร้าน: Accounting Validation + Minimal Improvement)
# ผลตรวจบนข้อมูลจริงพบ 4 จุดที่โค้ดคำนวณไม่ตรงกัน → แก้เฉพาะจุด + ตั้งข้อตรวจอัตโนมัติใน IT Monitor
import re, subprocess, json
R = []
def ok(n, c, x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ') + n, '' if c else x)
rd = lambda p: open(p, encoding='utf-8').read()
rep, ins, plus, jr = rd('supabase/functions/finance-api/reports.ts'), rd('supabase/functions/finance-api/insights.ts'), rd('supabase/functions/finance-api/insights-plus.ts'), rd('supabase/functions/finance-api/journals.ts')
mig = rd('supabase/migrations/20261214_finance_findings.sql')
sc = rep[rep.index('async function scopedSummary'):rep.index('async function scopedSummary') + 4000]
# 1. หน้าแรก Finance ของสาขา: เดิมใช้ grand_total (+VAT −หัก ณ ที่จ่าย) → ไม่ตรงงบ (พ.ย. B0001 4,934.96 vs จริง 4,637.18)
ok('1. Dashboard สาขา: รายรับ/รายจ่ายจากสมุดรายวันที่ลงบัญชี ไม่ใช่ grand_total', 'then d.grand_total end' not in sc and "a.account_type = 'expense' then x.debit - x.credit" not in sc and "x.account_type = 'expense' then x.debit - x.credit" in sc and 'finance.journal_lines jl' in sc)
ok('1. Dashboard สาขา: นับตามวันที่ลงบัญชี (เหมือน Monthly P&L)', 'x.journal_date >= ${m0}' in sc and "to_char(x.journal_date, 'YYYY-MM')" in sc)
# 2. Cost Insights เทียบยอดขายรวม VAT ขณะที่ P&L ใช้ก่อน VAT (74.99% vs 80.24%)
ok('2. Cost Insights: ยอดขายก่อน VAT เมื่อจด VAT (เหมือน P&L)', 'P.salesMap(sd, u.vatRegistered)' in ins and ins.count('P.salesMap(sd, u.vatRegistered)') == 2 and 'c.sales / 1.07' in plus)
ok('2. Cost Insights: ไม่หาร VAT ซ้ำในสัดส่วนวัตถุดิบ', '(a.total.sales[m] || 0) / (vat ? 1.07 : 1)' not in ins)
# 3. เดือนก่อน: P&L หักเฉพาะลงบัญชีแล้ว · Cost Insights เคยนับเอกสารอนุมัติแล้วด้วย
cr = ins[ins.index('async function costRows'):ins.index('async function costRows') + 3000]
ok('3. Cost Insights: นับเฉพาะปิดงาน ลงบัญชีแล้ว (ไม่นับเอกสารอนุมัติแล้ว · 17 ธ.ค. 2569)', "d.status = 'approved'" not in cr and 'const d: Record<string, unknown>[] = [];' in cr)
# 4. สมุดรายวันทำมือลงหัวข้อหมวดได้ (พบ 5300 ค้าง 3,120.86)
ok('4. สมุดรายวันทำมือ: ห้ามเดบิตหัวข้อหมวด · เครดิตได้ (ย้ายยอดเก่าออก)', 'a.allow_post === false && Number(l.debit) > 0' in jr)
# 5. ข้อตรวจอัตโนมัติ
codes = re.findall(r"'code', '(FIN_[A-Z_]+)'", mig)
ok('5. ข้อตรวจบัญชีครบ (สมดุล · งบทดลอง · ยอดเอกสาร · สมุดรายวันหาย/ซ้ำ · ยกเลิกแล้วยังลงบัญชี · จ่ายเกิน · หัวหมวด · 50 ทวิ · เงินเดือนไม่ผ่านตรวจ)',
   all(c in codes for c in ['FIN_JE_UNBALANCED', 'FIN_TB_UNBALANCED', 'FIN_DOC_TOTALS', 'FIN_DOC_JOURNAL', 'FIN_VOID_POSTED', 'FIN_OVERPAID', 'FIN_HEADER_POSTED', 'FIN_WHT_NO_CERT', 'FIN_WHT_CERT_DIFF', 'FIN_PAYROLL_UNCHECKED']), codes)
ok('5. ไม่ตรวจซ้ำกับรายการ "ไม่ระบุหมวด" ของ Monthly P&L', 'FIN_UNCODED' not in codes)
ok('5. ต่อเข้า iam_auto_cycle → IT Monitor · คำนวณใหม่ไม่เกินชั่วโมงละครั้ง · ผิดพลาดไม่ล้มรอบซิงก์', "private.security_findings() || private.finance_findings()" in mig and "interval '1 hour'" in mig and 'FIN_CHECK_ERROR' in mig)
ok('5. ปิดสิทธิ์ anon/authenticated', mig.count('from public, anon, authenticated') >= 3)
ok('5. อ่านอย่างเดียว (ไม่แก้ข้อมูล finance)', not re.search(r'(update|delete from|insert into)\s+finance\.', mig, re.I))
print(f'ผ่าน {sum(R)} / {len(R)}')
raise SystemExit(0 if all(R) else 1)
