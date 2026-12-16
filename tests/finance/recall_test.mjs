// เรียกคืนคำขอ/เคลียร์ของผู้เบิก (16 ธ.ค. 2569 · เจ้าของร้าน) — ดึงกลับมาแก้เองก่อนผู้อนุมัติทำ
import fs from 'node:fs';
const R = p => fs.readFileSync(p, 'utf8');
let n = 0; const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } n++; };
const rc = R('supabase/functions/finance-api/recall.ts'), idx = R('supabase/functions/finance-api/index.ts'),
  ef = R('supabase/functions/finance-api/expense-flow.ts'), ui = R('modules/finance/js/fin-pages-flow.js');
ok(/status !== "pending_review"\) fail\(409/.test(rc) && /set status = 'draft' where id/.test(rc), 'คำขอ: เรียกคืนได้เฉพาะรออนุมัติ → ร่าง');
ok(/status !== "pending_owner_review"\) fail\(409/.test(rc), 'เคลียร์: เรียกคืนได้เฉพาะรอ Finance Controller ตรวจ (ตรวจผ่านแล้วไม่ได้)');
ok((rc.match(/await needRecall\(tx, u,/g) || []).length === 2 && /await canManage\(tx, u, creator, branch\)/.test(rc), 'เฉพาะผู้ส่ง / ผู้สร้าง / Manager สาขาเดียวกัน (canManage)');
ok((rc.match(/"recalled"/g) || []).length === 2 && /audit\(tx, u, "recall"/.test(rc), 'บันทึกประวัติ + audit');
ok(/"document\.recall": recallDocument, "expense-clearance\.recall": recallClearance/.test(idx), 'route');
ok((idx.match(/"document\.void", "document\.recall", "expense-clearance\.recall",/g) || []).length === 3, 'Manager + Staff + HR Controller เรียกคืนได้ โดย API จำกัด HR Controller ไว้เฉพาะเอกสารรายจ่ายของตนเอง');
ok(!/verifier: \[[^\]]*recall/.test(idx), 'Finance Controller ไม่มีปุ่มเรียกคืน (ไม่ใช่ผู้เบิก)');
ok(/recall_request: st === "request_review" && \(manage \|\| doc\.submitted_by === u\.actorRef\)/.test(ef) && /recall_clearance: st === "clear_review"/.test(ef), 'flag ปุ่มตามขั้น');
ok(/data-do="\$\{a\.recall_request \? 'recall-request' : 'recall-clearance'\}"/.test(ui) && /api\.post\('document\.recall'/.test(ui) && /api\.post\('expense-clearance\.recall'/.test(ui), 'ปุ่มหน้าจอ');
console.log('recall_test: ' + n + ' passed');
// บั๊ก 16 ธ.ค. 2569: approval_events_action_check ไม่รับ 'recalled' → กดเรียกคืนแล้ว error
const mig = R('supabase/migrations/20261216_approval_events_recalled.sql');
if (!/approval_events_action_check check \(action = any \(array\[[^\]]*'recalled'/.test(mig)) { console.error('FAIL migration ต้องเพิ่ม recalled'); process.exit(1); }
console.log('recall_test: migration ok');
