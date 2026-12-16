// Controller ดู Dashboard / P&L / Cost Insights ได้อย่างเดียว (16 ธ.ค. 2569 · เจ้าของร้าน) — บันทึก/ปิดเดือน/สั่ง AI ยังเป็นของ Owner
import fs from 'node:fs';
const R = p => fs.readFileSync(p, 'utf8');
let n = 0; const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } n++; };
const pnl = R('supabase/functions/finance-api/pnl.ts'), ins = R('supabase/functions/finance-api/insights.ts'), ci = R('js/cost-insights.js');
const body = (s, fn) => s.slice(s.indexOf('export async function ' + fn + '('), s.indexOf('export async function ' + fn + '(') + 400);
ok(/u\.cmsRole !== "verifier"/.test(pnl) && /u\.cmsRole !== "verifier"/.test(ins), 'ownerOrCtrl: Owner + Controller (cmsRole verifier)');
ok(body(pnl, 'pnlMonth').includes('ownerOrCtrl(u)'), 'Monthly P&L / YTD: Controller ดูได้');
ok(body(ins, 'costInsights').includes('ownerOrCtrl(u)') && body(ins, 'costInsightItem').includes('ownerOrCtrl(u)'), 'Cost Insights: Controller ดูได้');
for (const fn of ['pnlSave', 'pnlClose', 'pnlReopen']) ok(body(pnl, fn).includes('  owner(u);'), fn + ': Owner เท่านั้น');
ok(body(ins, 'costInsightsAI').includes('  ownerOrFinCtrl(u);'), 'สั่ง AI: Owner + Finance Controller (16 ธ.ค. 2569)');
ok(ci.includes("if (S.me && S.me.role !== 'owner') return;"), 'หน้า Cost Insights: Controller ไม่สั่งวิเคราะห์อัตโนมัติ');
console.log('controller_view_test: ' + n + ' passed');
