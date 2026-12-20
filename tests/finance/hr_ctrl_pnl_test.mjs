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
// 20 ธ.ค. 2569 (เจ้าของร้าน "บักไหม ต้อง Read ได้สิ HR Controller"): หน้า Finance & Accounting › ภาพรวม ขึ้น "ไม่มีสิทธิ์เข้าถึง"
//   ต้นเหตุ: หน้าเว็บจำกัดบทบาท viewer ไว้แค่ expflow ทั้งที่เซิร์ฟเวอร์เปิดให้อ่านแล้ว → HR Controller (viewer + verifier) เปิดภาพรวม + งบกำไรขาดทุน
const core = fs.readFileSync(new URL('../../modules/finance/js/fin-core.js', import.meta.url), 'utf8');
const emb = fs.readFileSync(new URL('../../js/finance-embed.js', import.meta.url), 'utf8');
const main = fs.readFileSync(new URL('../../modules/finance/js/fin-pages-main.js', import.meta.url), 'utf8');
const ctrlPages = src => { const m = src.match(/role === 'viewer' && [^\n]*cmsRole === 'verifier'\) [a-zA-Z.]+ = (\[[^\]]*\])/); return m ? JSON.parse(m[1].replace(/'/g, '"')) : []; };
ok('หน้าเว็บ Finance (fin-core): HR Controller เปิดภาพรวม + งบกำไรขาดทุนได้', ['dashboard', 'profit-loss', 'expflow'].every(k => ctrlPages(core).includes(k)), ctrlPages(core));
ok('เมนู Finance ในหลังร้าน (finance-embed): ตรงกับ fin-core', JSON.stringify(ctrlPages(emb)) === JSON.stringify(ctrlPages(core)), [ctrlPages(emb), ctrlPages(core)]);
ok('เฉพาะ viewer ที่เป็นกลุ่มระบบ verifier (viewer ทั่วไปยังเห็นแค่เบิก–เคลียร์)', /viewer: \['expflow'\]/.test(core) && /viewer: \['expflow'\]/.test(emb));
ok('หน้าภาพรวมอ่านแค่ summary (อยู่ในรายการที่เซิร์ฟเวอร์เปิด)', /api\.get\('summary'\)/.test(main) && list.includes('summary') && list.includes('profit-loss'));
const rep = rd('reports.ts'), pv = rd('pnl-view.ts');
ok('ภาพรวมการเงิน (summary): HR Controller เห็นทั้งบริษัท ไม่ใช่เฉพาะเอกสารตัวเอง (เดิมยอด 0)', /isHrCtrl\(u\) \? \{ kind: "all" \} : await docScope\(sql, u\)/.test(rep) && /u\.role === "viewer" && u\.cmsRole === "verifier"/.test(pv));
console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
