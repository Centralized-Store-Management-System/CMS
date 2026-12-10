// iam-sync-worker — ปิดใช้งานแล้ว (10 ธ.ค. 2569 · เจ้าของอนุมัติ)
// ระบบสิทธิ์รุ่นเก่า (ร่าง ยังไม่เคยเปิดใช้จริง · ไม่มีหน้าไหนเรียก) — สิทธิ์ทั้งหมดอยู่ที่ private.iam_propagate + Settings › Permissions แล้ว
// โค้ดเดิมเก็บไว้ที่ archived.ts.txt ในโฟลเดอร์นี้ · เปิดกลับ: เปลี่ยนชื่อเป็น index.ts แล้ว deploy
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type,x-cms-session", "access-control-allow-methods": "GET,POST,OPTIONS" };
Deno.serve((req) => req.method === "OPTIONS" ? new Response("ok", { headers: CORS }) :
  new Response(JSON.stringify({ ok: false, error: "ฟังก์ชันนี้ปิดใช้งานแล้ว — สิทธิ์ตั้งที่ Settings › Permissions" }), { status: 410, headers: { ...CORS, "content-type": "application/json; charset=utf-8" } }));
