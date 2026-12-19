// HR Controller ดูกำไรขาดทุนได้ทุกหน้า (19 ธ.ค. 2569 · เจ้าของร้าน) — เดิม finance-api ตอบ "บทบาทนี้ไม่มีสิทธิ์ดูข้อมูลส่วนนี้" (บทบาท Finance viewer ถูกจำกัดการอ่าน)
import fs from 'node:fs';
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) { pass++; console.log('✓ ' + n); } else { fail++; console.log('✗ ' + n, x === undefined ? '' : JSON.stringify(x)); } };
const rd = f => fs.readFileSync(new URL('../../supabase/functions/finance-api/' + f, import.meta.url), 'utf8');
const list = JSON.parse(rd('pnl-view.ts').match(/PNL_VIEW_READS = (\[[^\]]*\])/)[1]);
const idx = rd('index.ts'), map = rd('exec-map.ts'), pnl = rd('pnl.ts'), ins = rd('insights.ts');
ok('ครบทุกหน้ากำไรขาดทุน (Monthly · YTD · Cost Insights · ภาพรวม · งบกำไรขาดทุน)', ['pnl-month', 'recurring', 'cost-insights', 'cost-insights.item', 'summary', 'profit-loss'].every(a => list.includes(a)), list);
ok('อ่านอย่างเดียว (ไม่มีคำสั่งเขียน)', list.every(a => !/\.(save|close|reopen|set|ai|create|post)$/.test(a)), list);
ok('ทุกรายการมีใน READ ของ finance-api', list.every(a => new RegExp(`"?${a.replace('.', '\\.')}"?: [A-Z]+\\.`).test(idx.slice(idx.indexOf('const READ'), idx.indexOf('const WRITE') > 0 ? idx.indexOf('const WRITE') : undefined))), list);
ok('ทุกรายการผูกเมนู Executive Access (Owner ยังปิดได้)', list.every(a => new RegExp(`(^|[\\s{,])"?${a.replace('.', '\\.')}"?:`).test(map)), list);
ok('เปิดเฉพาะ HR Controller (viewer + verifier) · ก่อนตรวจรายการอ่าน', /user\.role === "viewer" && user\.cmsRole === "verifier"\) limitedReads\.viewer = limitedReads\.viewer\.concat\(PNL_VIEW_READS\)/.test(idx) && idx.indexOf('concat(PNL_VIEW_READS)') < idx.indexOf('const allowedReads'));
ok('หน้ากำไรขาดทุน/วิเคราะห์ฝั่งเซิร์ฟเวอร์ยอม Controller', /ownerOrCtrl\(u: User\) \{ if \(u\.role !== "owner" && u\.cmsRole !== "verifier"\)/.test(pnl) && /ownerOrCtrl\(u: User\) \{ if \(u\.role !== "owner" && u\.cmsRole !== "verifier"\)/.test(ins));
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
