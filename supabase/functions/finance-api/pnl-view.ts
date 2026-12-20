// หน้ากำไรขาดทุนที่ HR Controller (Finance viewer + กลุ่มระบบ verifier) อ่านได้ — 19 ธ.ค. 2569 · เจ้าของร้าน
// Monthly / YTD P&L · Cost Insights · ภาพรวม · งบกำไรขาดทุน · อ่านอย่างเดียว (การเขียนยังจำกัดเหมือนเดิม) · เมนูยังต้องเปิดใน Executive Access
// ชุดทดสอบ tests/finance/hr_ctrl_pnl_test.mjs
export const PNL_VIEW_READS = ["company", "pnl-month", "recurring", "cost-insights", "cost-insights.item", "summary", "profit-loss", "aging", "journals", "journal", "periods"];

/** HR Controller = บทบาท Finance viewer + กลุ่มระบบ verifier (20 ธ.ค. 2569: ภาพรวมการเงินเห็นทั้งบริษัท อ่านอย่างเดียว · เดิมเห็นเฉพาะเอกสารที่ตัวเองสร้าง = ยอด 0 ทุกช่อง) */
export const isHrCtrl = (u: { role: string; cmsRole?: string | null }) => u.role === "viewer" && u.cmsRole === "verifier";
