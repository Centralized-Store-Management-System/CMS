// Finance API (Supabase Edge Function) — ระบบการเงินและบัญชีของ CMS
// เบราว์เซอร์ส่ง CMS Session ใน header x-cms-session · ข้อมูลอยู่ใน schema finance (เข้าถึงได้เฉพาะฝั่งเซิร์ฟเวอร์)
// GET  ?action=<อ่าน>&...      POST {action:"<เขียน>", ...}   (+ header idempotency-key สำหรับสร้างเอกสาร/รายการรับจ่าย)
import { db, dbError, HttpError, text } from "./util.ts";
import { authenticate, capabilities, User } from "./auth.ts";
import { EXEC_MAP } from "./exec-map.ts";
import { ExecDenied, execGate } from "../_shared/exec-gate.ts";
import * as D from "./documents.ts";
import * as P from "./payments.ts";
import * as J from "./journals.ts";
import * as T from "./tax.ts";
import * as R from "./reports.ts";
import * as A from "./admin.ts";
import * as V from "./verification.ts";
import * as C from "./expense-clearances.ts";
import { setTaxInvoice } from "./tax-invoice.ts";
import * as RJ from "./reject.ts";
import { endorseDocument } from "./director-flow.ts";
import { recallClearance, recallDocument } from "./recall.ts";
import * as RC from "./receipts.ts";
import * as TV from "./travel.ts";
import * as EC from "./expense-categories.ts";
import { vendorInsights } from "./vendor-insights.ts";
import * as EF from "./expense-flow.ts";
import * as W from "./wht-certificates.ts";
import * as PL from "./pnl.ts";
import * as CI from "./insights.ts";
import * as FA from "./assets.ts";
import * as PR from "./payroll.ts";
import * as PP from "./payroll-pay.ts";
import * as ME from "./monthend.ts";
import * as ADJ from "./adjust.ts";

const ORIGINS = new Set([
  "https://centralized-store-management.github.io",
  "https://centralized-store-management-system.github.io",
  ...String(Deno.env.get("FINANCE_TEST_ORIGINS") || "").split(",").map(s => s.trim()).filter(Boolean),
]);
const VERSION = "1.16.0";

type Reader = (url: URL, u: User) => Promise<unknown>;
type Writer = (body: Record<string, unknown>, u: User, rid: string, idem: string) => Promise<unknown>;

import { PNL_VIEW_READS } from "./pnl-view.ts";
const READ: Record<string, Reader> = {
  company: A.getCompany, accounts: A.listAccounts, partners: A.listPartners, users: A.listUsers, "cms-users": A.cmsUsers,
  approvals: A.approvalsQueue, audit: A.listAudit,
  documents: D.listDocuments, document: D.getDocument,
  payments: P.listPayments, "open-documents": P.openDocuments,
  "verification-queue": V.verificationQueue, "payment-files": V.listPaymentFiles, "file-url": V.fileUrl,
  "expense-flow": EF.listFlow, "expense-flow-item": EF.getFlowItem, "expense-receipt.vendors": RC.listVendors, "expense-receipt.dup": RC.checkDuplicate, "travel.people": TV.travelPeople, "expense-categories": EC.expenseCategories, "vendor-insights": vendorInsights, "expense-category-items": EC.expenseCategoryItems,
  "wht-certificates": W.listWht, "wht-certificate": W.getWht, "wht-certificate-draft": W.whtDraft,
  "expense-clearances": C.listClearances, "expense-clearance-files": C.listClearanceFiles, "expense-clearance-file-url": C.clearanceFileUrl,
  journals: J.listJournals, journal: J.getJournal, periods: J.listPeriods,
  "tax-report": T.taxReport, filings: T.listFilings,
  "adjust.list": ADJ.listAdjust,
  "pnl-month": PL.pnlMonth, recurring: PL.recurringOf, "cost-insights": CI.costInsights, "cost-insights.item": CI.costInsightItem,
  assets: FA.listAssets, asset: FA.getAsset,
  summary: R.summary, "trial-balance": R.trialBalance, "profit-loss": R.profitLoss, "balance-sheet": R.balanceSheet, ledger: R.ledger, aging: R.aging,
};
const WRITE: Record<string, Writer> = {
  "adjust.request": ADJ.requestAdjust, "adjust.decide": ADJ.decideAdjust, "adjust.cancel": ADJ.cancelAdjust,   // ขอลบ/แก้ไขค่าใช้จ่ายที่ลงบัญชีแล้ว (19 ธ.ค. 2569)
  "company.update": A.updateCompany, "setup.defaults": A.setupDefaults, "account.save": A.saveAccount, "partner.save": A.savePartner,
  "user.set": A.setUser, "company.purge-test-data": A.purgeTestData, "company.go-live": A.goLive,
  "document.create": D.createDocument, "document.update": D.updateDocument, "document.submit": D.submitDocument, "document.return": D.returnDocument,
  "document.void": D.voidDocument, "document.approve": D.approveDocument, "document.endorse": endorseDocument, "document.recall": recallDocument, "expense-clearance.recall": recallClearance, "document.reverse": D.reverseDocument,
  "payment.create": P.createPayment, "payment.approve": P.approvePayment, "payment.reject": P.rejectPayment, "payment.cancel": P.cancelPayment, "payment.mark-paid": P.markPaid,
  "payment.verify-documents": V.verifyPaymentDocuments,
  "expense-clearance.submit": C.submitClearance, "expense-clearance.approve": C.approveClearance, "expense-clearance.return": C.returnClearance, "expense-clearance.verify": C.verifyClearance,
  "expense-clearance.verifier-return": C.verifierReturnClearance, "expense-clearance.tax-invoice": setTaxInvoice, "expense-clearance.receipts": RC.reviewReceipts,
  "document.reject": RJ.rejectDocument, "expense-clearance.reject": RJ.rejectClearance, "journal.reject-final": RJ.rejectJournalFinal, "tax.reject": RJ.rejectFiling, "expense-file.delete": EF.deleteFile,
  "wht-certificate.save": W.saveWht, "wht-certificate.void": W.voidWht,
  "journal.create": J.createJournal, "journal.submit": J.submitJournal, "journal.post": J.postJournal, "journal.reject": J.rejectJournal, "journal.delete": J.deleteDraftJournal, "journal.reverse": J.reverseJournal,
  "period.create-year": J.createPeriods, "period.close": J.closePeriod, "period.reopen": J.reopenPeriod,
  "pnl.save": PL.pnlSave, "pnl.close": PL.pnlClose, "pnl.reopen": PL.pnlReopen, "month-end.create": ME.monthEndCreate, "payroll.check": PR.payrollCheck, "payroll.pay": PP.payrollPay, "cost-insights.ai": CI.costInsightsAI, "recurring.set": PL.recurringSet,
  "asset.save": FA.saveAsset, "asset.dispose": FA.reportDisposal, "asset.dispose.check": FA.checkDisposal, "asset.dispose.approve": FA.approveDisposal, "asset.settings": FA.saveAssetSettings,
  "tax.prepare": T.prepareFiling, "tax.submit-review": T.submitFilingReview, "tax.return": T.returnFiling, "tax.approve": T.approveFiling, "tax.mark-submitted": T.markFiled, "tax.mark-paid": T.markFilingPaid, "tax.cancel-approved": T.cancelApprovedFiling,
};

function cors(origin: string): Record<string, string> {
  return origin ? {
    "access-control-allow-origin": origin, "vary": "Origin",
    "access-control-allow-headers": "content-type, x-cms-session, idempotency-key, x-request-id",
    "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-max-age": "600",
  } : {};
}
const json = (body: unknown, status: number, origin: string) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store, private", "x-content-type-options": "nosniff", ...cors(origin) },
});

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  if (origin && !ORIGINS.has(origin)) return json({ ok: false, error: "origin_not_allowed" }, 403, "");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "GET" && req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, origin);
  const rid = text(req.headers.get("x-request-id"), 64) || crypto.randomUUID();
  try {
    const url = new URL(req.url);
    // HR ส่งเงินเดือนเข้า Finance: ไม่ต้องมีบทบาท Finance (ตรวจสิทธิ์ HR/Owner/payroll ใน payroll.ts) — 12 ธ.ค. 2569
    const qa = url.searchParams.get("action") || "";
    // วิเคราะห์ค่าใช้จ่ายอัตโนมัติรายวัน (pg_cron finance-ai-insights · ตรวจ header x-fin-cron กับ private.fin_cron) — 14 ธ.ค. 2569
    if (qa === "cost-insights.cron" && req.method === "POST") return json({ ok: true, data: await CI.costInsightsCron(req) }, 200, origin);
    if (qa === "payroll-status" && req.method === "GET") return json({ ok: true, data: await PP.withPayment(await PR.payrollStatus(url, req.headers.get("x-cms-session") || "")) }, 200, origin);
    if (qa === "payroll-evidence" && req.method === "GET") return json({ ok: true, data: await PR.payrollEvidence(url, req.headers.get("x-cms-session") || "") }, 200, origin);
    // HR Controller ยืนยันผลการจ่ายเงินเดือน (ขั้นสุดท้าย · 15 ธ.ค. 2569) — สิทธิ์ HR/payroll/Owner เหมือน payroll.send
    if (qa === "payroll.confirm" && req.method === "POST") {
      const raw = await req.text(); let b: Record<string, unknown> = {};
      try { b = JSON.parse(raw || "{}"); } catch (_) { throw new HttpError(400, "รูปแบบข้อมูลไม่ถูกต้อง"); }
      return json({ ok: true, data: await PP.payrollConfirm(b, req.headers.get("x-cms-session") || "", rid) }, 200, origin);
    }
    if (qa === "payroll.send" && req.method === "POST") {
      const raw = await req.text(); let b: Record<string, unknown> = {};
      try { b = JSON.parse(raw || "{}"); } catch (_) { throw new HttpError(400, "รูปแบบข้อมูลไม่ถูกต้อง"); }
      return json({ ok: true, data: await PR.payrollSend(b, req.headers.get("x-cms-session") || "", rid) }, 200, origin);
    }
    const user = await authenticate(req.headers.get("x-cms-session") || "");
    // Executive Access ชั้นที่ 2 (17 ธ.ค. 2569): Controller ต้องได้เปิดเมนูของ action นี้ด้วย · ไม่เพิ่มสิทธิ์ (สิทธิ์เดิมยังตรวจต่อด้านล่าง)
    const gate = async (act: string) => { if (user.cmsRole === "verifier" && act !== "session") await execGate(db(), user.actorRef, EXEC_MAP[act]); };
    if (req.method === "GET") {
      const action = url.searchParams.get("action") || "session";
      await gate(action);
      if (action === "session") return json({ ok: true, data: {
        version: VERSION,
        actor: { displayName: user.displayName, role: user.role, ref: user.actorRef, cmsRole: user.cmsRole },
        company: { id: user.companyId, name: user.companyName, currency: user.currency, environment: user.environment, vatRegistered: user.vatRegistered, allowSelfApproval: user.allowSelfApproval },
        capabilities: capabilities(user),
      } }, 200, origin);
      const limitedReads: Record<string, string[]> = {
        manager: ["summary", "accounts", "expense-receipt.vendors", "expense-receipt.dup", "travel.people", "partners", "documents", "document", "payments", "open-documents", "verification-queue", "payment-files", "file-url", "expense-clearances", "expense-clearance-files", "expense-clearance-file-url", "expense-flow", "expense-flow-item", "wht-certificates", "wht-certificate", "wht-certificate-draft", "assets", "asset"],
        staff: ["accounts", "expense-receipt.vendors", "expense-receipt.dup", "travel.people", "partners", "documents", "document", "payments", "open-documents", "verification-queue", "payment-files", "file-url", "expense-clearances", "expense-clearance-files", "expense-clearance-file-url", "expense-flow", "expense-flow-item", "wht-certificates", "wht-certificate", "wht-certificate-draft"],
        viewer: ["accounts", "expense-receipt.vendors", "expense-receipt.dup", "travel.people", "travel.people", "partners", "documents", "document", "expense-clearances", "expense-clearance-files", "expense-clearance-file-url", "expense-flow", "expense-flow-item", "wht-certificates", "wht-certificate", "wht-certificate-draft"], // HR Controller: อ่านเฉพาะข้อมูลที่ใช้ในคำขอ/เคลียร์ของตนเอง
        // verifier (Finance Controller · 15 ธ.ค. 2569): ดูได้ทุกหน้าเหมือน Owner — ไม่จำกัดการอ่านแล้ว (เขียน/อนุมัติยังจำกัดตาม limitedWrites)
      };
      // HR Controller (บทบาท Finance viewer + กลุ่มระบบ verifier) ดูกำไรขาดทุนได้ทุกหน้า (19 ธ.ค. 2569 · เจ้าของร้าน · อ่านอย่างเดียว · เมนูยังต้องเปิดใน Executive Access)
      if (user.role === "viewer" && user.cmsRole === "verifier") limitedReads.viewer = limitedReads.viewer.concat(PNL_VIEW_READS);
      const allowedReads = limitedReads[user.role];
      if (allowedReads && !allowedReads.includes(action)) throw new HttpError(403, "บทบาทนี้ไม่มีสิทธิ์ดูข้อมูลส่วนนี้");
      if (action === "approvals" && !capabilities(user).approve) throw new HttpError(403, "เฉพาะ Owner หรือผู้อนุมัติเท่านั้น");
      const fn = READ[action];
      if (!fn) throw new HttpError(404, "ไม่พบ Finance API action");
      return json({ ok: true, data: await fn(url, user) }, 200, origin);
    }
    const contentType = (req.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("multipart/form-data")) {
      const declaredLength = Number(req.headers.get("content-length") || 0);
      if (declaredLength > 20 * 1024 * 1024 + 256 * 1024) throw new HttpError(413, "ไฟล์ต้องมีขนาดไม่เกิน 20 MB");
      const form = await req.formData();
      const uploadAction = text(form.get("action"), 40);
      await gate(uploadAction);
      if (!["file.upload", "expense-clearance.file.upload", "expense-request.file.upload"].includes(uploadAction)) throw new HttpError(404, "ไม่พบ Finance API action");
      // Controller แนบได้เฉพาะไฟล์ของคำขอ/เคลียร์ของตนเอง (ตัว handler ตรวจ canManage ซ้ำ)
      // การอัปโหลดไฟล์จ่ายเงินทั่วไปยังคงสิทธิ์เดิม ไม่เปิดให้ Controller ผ่านทางนี้
      const uploadRoles = uploadAction === "file.upload"
        ? ["owner", "manager", "staff", "approver", "accountant"]
        : ["owner", "manager", "staff", "approver", "accountant", "verifier", "viewer"];
      if (!uploadRoles.includes(user.role)) throw new HttpError(403, "บทบาทนี้ไม่มีสิทธิ์แนบเอกสาร");
      const data = uploadAction === "expense-clearance.file.upload" ? await C.uploadClearanceFile(form, user, rid)
        : uploadAction === "expense-request.file.upload" ? await EF.uploadRequestFile(form, user, rid) : await V.uploadPaymentFile(form, user, rid);
      return json({ ok: true, data }, 201, origin);
    }
    const raw = await req.text();
    if (raw.length > 200_000) throw new HttpError(413, "ข้อมูลใหญ่เกินไป");
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch (_) { throw new HttpError(400, "รูปแบบข้อมูลไม่ถูกต้อง"); }
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new HttpError(400, "รูปแบบข้อมูลไม่ถูกต้อง");
    const action = text(body.action, 40);
    await gate(action);
    const limitedWrites: Record<string, string[]> = {
      manager: ["document.create", "document.update", "document.submit", "document.void", "document.recall", "expense-clearance.recall", "payment.create", "payment.mark-paid", "payment.cancel", "expense-clearance.submit", "expense-file.delete", "wht-certificate.save", "wht-certificate.void", "asset.dispose"],
      staff: ["document.create", "document.update", "document.submit", "document.void", "document.recall", "expense-clearance.recall", "payment.create", "payment.mark-paid", "payment.cancel", "expense-clearance.submit", "expense-file.delete", "wht-certificate.save", "wht-certificate.void"],
      viewer: ["document.create", "document.update", "document.submit", "document.void", "document.recall", "expense-clearance.recall", "expense-clearance.submit", "expense-file.delete", "wht-certificate.save", "wht-certificate.void"],   // HR Controller: คำขอ/เคลียร์ของตนเองเท่านั้น · ไม่ทำรายการรับ–จ่ายเงินทั่วไป
      // Finance Controller (verifier): จัดการได้ทุกอย่างของ Finance แล้ว (16 ธ.ค. 2569) — ไม่จำกัดรายการเขียน · อนุมัติ/ตั้งค่า ตรวจในแต่ละฟังก์ชัน
    };
    const allowedWrites = limitedWrites[user.role];
    if (allowedWrites && !allowedWrites.includes(action)) throw new HttpError(403, "บทบาทนี้ไม่มีสิทธิ์ทำรายการนี้");
    const fn = WRITE[action];
    if (!fn) throw new HttpError(404, "ไม่พบ Finance API action");
    const idem = text(req.headers.get("idempotency-key") || body.idempotency_key, 120);
    const data = await fn(body, user, rid, idem);
    return json({ ok: true, data }, action.endsWith(".create") ? 201 : 200, origin);
  } catch (e) {
    if (e instanceof ExecDenied) return json({ ok: false, error: e.message, code: "EXEC_ACCESS" }, 403, origin);
    const he = e instanceof HttpError ? e : dbError(e);
    if (!he) console.error("finance-api", rid, e);
    return json({ ok: false, error: he ? he.message : "Finance API ขัดข้องชั่วคราว (รหัส " + rid.slice(0, 8) + ")" }, he ? he.status : 500, origin);
  }
});
