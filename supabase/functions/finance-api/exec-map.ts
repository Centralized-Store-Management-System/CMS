// Executive Access (17 ธ.ค. 2569): action ของ finance-api → เมนูที่ต้องเปิด (อย่างน้อย 1 รายการ) สำหรับ Finance/HR Controller
// เพิ่ม action ใหม่ต้องใส่ที่นี่ด้วย (ชุดทดสอบ exec_access_test ตรวจว่าทุก action ใน READ/WRITE มีเมนู · ไม่มี = Controller ถูกปฏิเสธ)
const F = (...k: string[]) => k.map(x => x === "" ? "cms.fin" : "cms.fin." + x);
const ROOT = F("");
const DOCS = F("expflow", "pay.payments", "pay.statement", "tax.wht", "approvals", "report.export", "ledger.assets");
const PNL = ["cms.acct.pnlm", "cms.acct.pnlytd", "cms.acct.insights", "cms.fin.dashboard"];
export const EXEC_MAP: Record<string, string[]> = {
  // อ่าน — ข้อมูลพื้นฐานที่ทุกหน้า Finance ใช้ = แค่เปิดเมนู Finance
  company: ROOT, accounts: ROOT, partners: ROOT, "file-url": ROOT,
  users: F("setup.users"), "cms-users": F("setup.users"), approvals: F("approvals"), audit: F("setup.audit"),
  documents: DOCS, document: DOCS,
  payments: F("pay.payments", "pay.statement", "expflow"), "open-documents": F("pay.payments", "pay.statement", "expflow"),
  "verification-queue": F("pay.payments", "expflow"), "payment-files": F("pay.payments", "expflow"),
  "expense-flow": F("expflow"), "expense-flow-item": F("expflow"), "expense-receipt.vendors": F("expflow"), "expense-receipt.dup": F("expflow"), "travel.people": F("expflow"),
  "expense-categories": F("report.expcat"), "expense-category-items": F("report.expcat"), "vendor-insights": F("pay.vendor-dash"),
  "wht-certificates": F("tax.wht", "expflow"), "wht-certificate": F("tax.wht", "expflow"), "wht-certificate-draft": F("tax.wht", "expflow"),
  "expense-clearances": F("expflow", "pay.statement"), "expense-clearance-files": F("expflow", "pay.statement"), "expense-clearance-file-url": F("expflow", "pay.statement"),
  journals: F("ledger.journals", "ledger.paydocs", "dashboard"), journal: F("ledger.journals", "ledger.paydocs", "dashboard"), periods: F("ledger.periods", "ledger.journals"),
  "tax-report": F("tax.vat", "tax.wht", "tax.filings"), filings: F("tax.filings"),
  "adjust.list": F("expflow", "approvals", "ledger.journals"), "adjust.request": F("expflow", "ledger.journals"), "adjust.cancel": F("expflow", "ledger.journals"), "adjust.decide": F("approvals"),
  "pnl-month": PNL, recurring: ["cms.acct.pnlm"], "cost-insights": ["cms.acct.insights"], "cost-insights.item": ["cms.acct.insights"],
  assets: F("ledger.assets"), asset: F("ledger.assets"),
  summary: F("dashboard"), "trial-balance": F("report.trial-balance"), "profit-loss": F("report.profit-loss", "dashboard"), "balance-sheet": F("report.balance-sheet"),
  ledger: F("report.ledger", "ledger.accounts"), aging: F("report.aging", "dashboard"),
  // เขียน
  "company.update": F("setup.company"), "setup.defaults": F("setup.settings"), "company.purge-test-data": F("setup.settings"), "company.go-live": F("setup.settings"),
  "account.save": F("ledger.accounts"), "partner.save": F("pay.partners", "expflow"), "user.set": F("setup.users"),
  "document.create": F("expflow", "pay.payments"), "document.update": F("expflow", "pay.payments"), "document.submit": F("expflow", "pay.payments"),
  "document.return": F("expflow", "approvals"), "document.void": F("expflow", "pay.payments"), "document.approve": F("expflow", "approvals"),
  "document.endorse": F("expflow"), "document.recall": F("expflow"), "expense-clearance.recall": F("expflow"), "document.reverse": F("expflow", "pay.payments"),
  "payment.create": F("pay.payments", "expflow"), "payment.approve": F("pay.payments", "approvals"), "payment.reject": F("pay.payments", "approvals"),
  "payment.cancel": F("pay.payments", "expflow"), "payment.mark-paid": F("pay.payments", "expflow"), "payment.verify-documents": F("pay.payments"),
  "expense-clearance.submit": F("expflow"), "expense-clearance.approve": F("expflow"), "expense-clearance.return": F("expflow"), "expense-clearance.verify": F("expflow"),
  "expense-clearance.verifier-return": F("expflow"), "expense-clearance.tax-invoice": F("expflow"), "expense-clearance.receipts": F("expflow"),
  "document.reject": F("expflow", "approvals"), "expense-clearance.reject": F("expflow"), "journal.reject-final": F("ledger.journals", "approvals"), "tax.reject": F("tax.filings"),
  "expense-file.delete": F("expflow"), "wht-certificate.save": F("tax.wht", "expflow"), "wht-certificate.void": F("tax.wht", "expflow"),
  "journal.create": F("ledger.journals"), "journal.submit": F("ledger.journals"), "journal.post": F("ledger.journals", "approvals"), "journal.reject": F("ledger.journals", "approvals"),
  "journal.delete": F("ledger.journals"), "journal.reverse": F("ledger.journals"),
  "period.create-year": F("ledger.periods"), "period.close": F("ledger.periods"), "period.reopen": F("ledger.periods"),
  "pnl.save": ["cms.acct.pnlm"], "pnl.close": ["cms.acct.pnlm"], "pnl.reopen": ["cms.acct.pnlm"], "month-end.create": ["cms.acct.pnlm"],
  "payroll.check": F("ledger.paydocs"), "payroll.pay": F("ledger.paydocs", "pay.payments"), "cost-insights.ai": ["cms.acct.insights"], "recurring.set": ["cms.acct.pnlm"],
  "asset.save": F("ledger.assets"), "asset.dispose": F("ledger.assets"), "asset.dispose.check": F("ledger.assets"), "asset.dispose.approve": F("ledger.assets"), "asset.settings": F("ledger.assets"),
  "tax.prepare": F("tax.filings"), "tax.submit-review": F("tax.filings"), "tax.return": F("tax.filings"), "tax.approve": F("tax.filings"),
  "tax.mark-submitted": F("tax.filings"), "tax.mark-paid": F("tax.filings"), "tax.cancel-approved": F("tax.filings"),
  // อัปโหลดไฟล์
  "file.upload": F("pay.payments"), "expense-clearance.file.upload": F("expflow"), "expense-request.file.upload": F("expflow"),
};
