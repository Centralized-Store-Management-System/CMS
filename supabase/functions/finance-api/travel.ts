// คำขออนุมัติการเดินทาง (15 ธ.ค. 2569 · เจ้าของร้าน): ใช้ flow เดียวกับขอเบิก (ขอ → Owner อนุมัติ → จ่าย + เคลียร์ใบเสร็จ → ตรวจ → ปิดงาน)
// แยกด้วย documents.expense_kind = 'travel' + documents.travel → รายงานค่าใช้จ่ายการเดินทางแยกได้
// 17 ธ.ค. 2569 (เจ้าของร้าน): ต้นทาง → ปลายทาง เลือกอำเภอ/จังหวัด · เดินทางโดย (ตัวเลือก) · ผู้เดินทางค่าเริ่มต้น = ผู้เบิก
//   Owner / Controller เลือกพนักงานคนอื่นได้ (travel.people) · คนอื่นใส่ได้แค่ตัวเอง (หรือรายชื่อเดิมของเอกสาร) · ประมาณการแยก 3 ช่อง (ไม่บังคับ)
import { date, db, fail, text, Tx } from "./util.ts";
import type { User } from "./auth.ts";
import { sheetRows } from "./payroll.ts";

export const TRAVEL_MODES = ["plane", "car_fuel", "car_ev", "car_gas", "bus", "boat"] as const;
export const MODE_LABEL: Record<string, string> = { plane: "เครื่องบิน", car_fuel: "รถยนต์ - น้ำมัน", car_ev: "รถยนต์ - ไฟฟ้า", car_gas: "รถยนต์ - แก๊ส", bus: "รถบัส", boat: "เรือ" };

export type Travel = {
  origin?: string; origin_province?: string; origin_district?: string;
  destination: string; province?: string; district?: string; place?: string; mode?: string;
  start_date: string; end_date: string; purpose: string; travelers: string; traveler_ids?: string[];
  estimate?: { transport: number; lodging: number; allowance: number };   // แบบเดิม (เอกสารก่อน 18 ธ.ค. 2569)
  estimate_items?: { code: string; name: string; amount: number; note: string }[];   // แยกตามหมวด (18 ธ.ค. 2569)
};

/** เลือกผู้เดินทางคนอื่นได้: Owner · Finance/HR Controller (กลุ่ม verifier) */
export const canPickTravelers = (u: User) => u.role === "owner" || u.role === "verifier" || u.cmsRole === "verifier";

const estMoney = (v: unknown) => { const n = Math.round(Number(v || 0) * 100) / 100; if (!Number.isFinite(n) || n < 0 || n > 10_000_000) fail(400, "การเดินทาง: ประมาณการไม่ถูกต้อง"); return n; };

/** อ่านจาก body · kind ไม่ส่งมา = ไม่เปลี่ยน (null) */
export function parseTravel(body: Record<string, unknown>): { kind: "general" | "travel"; travel: Travel | null } | null {
  if (body.expense_kind === undefined || body.expense_kind === null || body.expense_kind === "") return null;
  if (body.expense_kind !== "travel") {
    if (body.expense_kind !== "general") fail(400, "ประเภทคำขอไม่ถูกต้อง");
    return { kind: "general", travel: null };
  }
  const t = (body.travel || {}) as Record<string, unknown>;
  const province = text(t.province, 80), district = text(t.district, 80), place = text(t.place, 150);
  const destination = text(t.destination, 200) || [district, province].filter(Boolean).join(" ");
  const purpose = text(t.purpose, 500), travelers = text(t.travelers, 300);
  if (!destination) fail(400, "การเดินทาง: เลือกปลายทาง (อำเภอ / จังหวัด)");
  const oProv = text(t.origin_province, 80), oDist = text(t.origin_district, 80);
  const origin = text(t.origin, 200) || [oDist, oProv].filter(Boolean).join(" ");
  if (!purpose) fail(400, "การเดินทาง: กรอกวัตถุประสงค์");
  if (!travelers) fail(400, "การเดินทาง: เลือกผู้เดินทาง");
  const mode = t.mode === undefined || t.mode === null || t.mode === "" ? "" : String(t.mode);
  if (mode && !(TRAVEL_MODES as readonly string[]).includes(mode)) fail(400, "การเดินทาง: วิธีเดินทางไม่ถูกต้อง");
  if (mode && !origin) fail(400, "การเดินทาง: เลือกต้นทาง (จาก)");   // ฟอร์มใหม่ (มีวิธีเดินทาง) ต้องมีต้นทาง · เอกสารเดิมไม่บังคับ
  const start = date(t.start_date, "วันเดินทางไป"), end = date(t.end_date, "วันเดินทางกลับ");
  if (end < start) fail(400, "วันเดินทางกลับต้องไม่ก่อนวันเดินทางไป");
  const ids = Array.isArray(t.traveler_ids) ? [...new Set((t.traveler_ids as unknown[]).map(x => text(x, 40)).filter(Boolean))].slice(0, 30) : [];
  const out: Travel = { destination, start_date: start, end_date: end, purpose, travelers };
  if (origin) out.origin = origin;
  if (oProv) out.origin_province = oProv;
  if (oDist) out.origin_district = oDist;
  if (province) out.province = province;
  if (district) out.district = district;
  if (place) out.place = place;
  if (mode) out.mode = mode;
  if (ids.length) out.traveler_ids = ids;
  const e = (t.estimate || null) as Record<string, unknown> | null;
  if (e) { const est = { transport: estMoney(e.transport), lodging: estMoney(e.lodging), allowance: estMoney(e.allowance) }; if (est.transport + est.lodging + est.allowance > 0) out.estimate = est; }
  // ประมาณการแยกตามหมวด (18 ธ.ค. 2569 · เจ้าของร้าน): แถวละหมวด · ไม่เกิน 20 แถว · ยอด 0 ไม่เก็บ · เป็นข้อมูลประกอบการอนุมัติ (ลงบัญชีตามใบเสร็จตอนเคลียร์)
  if (Array.isArray(t.estimate_items)) {
    const items = (t.estimate_items as Record<string, unknown>[]).slice(0, 20).map(x => ({ code: text(x && x.code, 10), name: text(x && x.name, 80), amount: estMoney(x && x.amount), note: text(x && x.note, 100) })).filter(x => x.amount > 0);
    if (items.some(x => !/^\d{3,6}$/.test(x.code))) fail(400, "การเดินทาง: ประมาณการต้องเลือกหมวดค่าใช้จ่ายทุกรายการ");
    if (items.length) out.estimate_items = items;
  }
  return { kind: "travel", travel: out };
}

/** บันทึกลงเอกสาร (เฉพาะเอกสารรายจ่าย · ใช้ใน transaction ของผู้เรียก) · u + เดิม = ตรวจสิทธิ์เลือกผู้เดินทาง */
export async function applyTravel(tx: Tx, docId: string, docType: string, body: Record<string, unknown>, u?: User, old?: Record<string, unknown> | null) {
  const p = parseTravel(body);
  if (!p) return null;
  if (!["expense", "bill"].includes(docType) && p.kind === "travel") fail(400, "คำขอเดินทางใช้กับเอกสารรายจ่ายเท่านั้น");
  if (p.travel && u && !canPickTravelers(u)) {
    // คนทั่วไป: ผู้เดินทาง = ตัวเอง หรือรายชื่อเดิมของเอกสาร (Owner/Controller เคยใส่ไว้)
    const keep = old && Array.isArray((old as Travel).traveler_ids) ? (old as Travel).traveler_ids! : [];
    const ids = p.travel.traveler_ids || [];
    const me = await selfEmp(tx, u);
    const sameAsOld = keep.length && ids.length === keep.length && ids.every(x => keep.includes(x));
    if (!sameAsOld) {
      if (ids.some(x => x !== (me && me.id))) fail(403, "การเดินทาง: เลือกผู้เดินทางคนอื่นได้เฉพาะ Owner / Controller");
      p.travel.travelers = me ? me.name : (u.displayName || p.travel.travelers);
      if (me) p.travel.traveler_ids = [me.id]; else delete p.travel.traveler_ids;
    } else p.travel.travelers = String((old as Travel).travelers || p.travel.travelers);
  }
  await tx`update finance.documents set expense_kind = ${p.kind}, travel = ${p.travel ? tx.json(p.travel) : null} where id = ${docId}::uuid`;
  return p;
}

type Emp = { id: string; name: string; nickname: string; position: string; branch: string };
const empName = (e: Record<string, string>) => [e.firstName, e.lastName].filter(Boolean).join(" ") || e.nickname || e.code || e.id;
const active = (e: Record<string, string>) => e.id && !/ลาออก|พ้นสภาพ|inactive|resigned/i.test(e.status || "") && (!e.endDate || e.endDate >= new Date().toISOString().slice(0, 10));
const toEmp = (e: Record<string, string>): Emp => ({ id: e.id, name: empName(e), nickname: e.nickname || "", position: e.position || "", branch: e.branch || "" });

/** พนักงานของผู้ใช้ (u:<id> → ชีตผู้ใช้ empId · e:<empId>) */
async function selfEmp(sql: Tx, u: User): Promise<Emp | null> {
  const ref = u.actorRef || "";
  let empId = ref.startsWith("e:") ? ref.slice(2) : "";
  if (!empId && ref.startsWith("u:")) {
    // อ่านเฉพาะคอลัมน์ id + empId (ไม่ดึงคอลัมน์อื่นของบัญชีผู้ใช้)
    const [h] = await sql`select vals from backoffice.rows where sheet = 'ผู้ใช้ระบบ (Users)' and r = 2`;
    const keys = h ? (h.vals as unknown[]).map(String) : [], iId = keys.indexOf("id"), iEmp = keys.indexOf("empId");
    if (iId >= 0 && iEmp >= 0) {
      const [r] = await sql`select vals->>${iEmp}::int as emp from backoffice.rows where sheet = 'ผู้ใช้ระบบ (Users)' and r > 2 and vals->>${iId}::int = ${ref.slice(2)} limit 1`;
      empId = (r && r.emp) || "";
    }
  }
  if (!empId) return null;
  const emps = await sheetRows(sql, "พนักงาน");
  const e = emps.find(x => x.id === empId);
  return e ? toEmp(e) : null;
}

/** GET travel.people — ผู้เดินทางค่าเริ่มต้น (ตัวเอง) + รายชื่อพนักงานให้ Owner/Controller เลือก · ส่งแค่ชื่อ ชื่อเล่น ตำแหน่ง สาขา */
export async function travelPeople(_url: URL, u: User) {
  const sql = db();
  const me = await selfEmp(sql, u);
  const pick = canPickTravelers(u);
  const people = pick ? (await sheetRows(sql, "พนักงาน")).filter(active).map(toEmp).sort((a, b) => a.branch.localeCompare(b.branch) || a.name.localeCompare(b.name, "th")) : [];
  return { me, self_name: me ? me.name : u.displayName, can_pick: pick, people, modes: TRAVEL_MODES.map(k => ({ key: k, label: MODE_LABEL[k] })) };
}
