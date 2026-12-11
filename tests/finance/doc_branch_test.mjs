// เอกสารการเงิน: สาขาประทับตอนสร้าง ไม่ย้ายตามคน (บั๊ก 11 ธ.ค. 2569: ย้าย Pae B0001 → B0002 เอกสารเก่าย้ายตามไปด้วย)
// + ภาพรวมของสาขานับเฉพาะเอกสารที่ลงบัญชีแล้ว (คำขอเบิกที่อนุมัติแต่ยังไม่เคลียร์ ไม่ใช่ค่าใช้จ่าย)
import { readFileSync, existsSync } from 'node:fs';
const F = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
const api = f => F('supabase/functions/finance-api/' + f);
const scope = api('scope.ts'), docs = api('documents.ts'), rep = api('reports.ts');
const branchBlock = scope.slice(scope.indexOf('s.kind === "branch"'), scope.indexOf('return sql`(d.created_by = ${u.actorRef} or exists'));
ok('ขอบเขตสาขาใช้สาขาที่ประทับในเอกสารเท่านั้น (ไม่ถอยไปดูสาขาปัจจุบันของผู้สร้าง)', /d\.branch_code = \$\{s\.code\}/.test(branchBlock) && !/backoffice\.rows/.test(branchBlock));
ok('รวมยอดสาขา (branchOnly) ไม่รวมเอกสารที่ตัวเองทำไว้ตอนอยู่สาขาอื่น', /if \(branchOnly\) return sql`d\.branch_code = \$\{s\.code\}`/.test(scope));
ok('สร้างเอกสาร: ไม่ส่งสาขามา → ประทับสาขาปัจจุบันของผู้สร้าง', /actorBranch\(tx, u\)/.test(docs) && /\$\{opt\(body\.notes, 2000\)\}, \$\{branch\}/.test(docs));
ok('แก้เอกสาร: ไม่ส่งสาขามา → คงสาขาเดิม (ไม่ล้างเป็นว่าง)', /old\.branch_code : opt\(body\.branch_code, 20\)/.test(docs));
ok('รายการเอกสาร/Export ไม่เดาสาขาจากผู้สร้างแล้ว', !/'creator'/.test(docs) && !/ub\.code/.test(docs));
ok('ภาพรวมสาขา: นับเฉพาะ posted', /const DONE = \["posted"\];/.test(rep) && /and \$\{total\}`/.test(rep));
const calls = ['expense-flow.ts', 'expense-clearances.ts', 'wht-certificates.ts'].flatMap(f => (api(f).match(/await can(Manage|See)\([^)]*\)/g) || []));
ok('สิทธิ์ Manager ผูกกับสาขาของเอกสาร (ทุกจุดส่ง branch)', calls.length >= 12 && calls.every(c => c.split(',').length === 4));
const flow = F('modules/finance/js/fin-pages-flow.js');
ok('ฟอร์มขอเบิกมีช่องสาขา + ส่ง branch_code', /name=\\?"branch_code\\?"/.test(flow) && /branch_code: form\.branch_code\.value/.test(flow));
ok('เลขที่เอกสารแสดงสาขา (ภาพรวม · คำขอเบิก · รออนุมัติ)', /finBranchLabel/.test(F('modules/finance/js/fin-pages-main.js')) && /finBranchLabel/.test(flow) && /window\.finBranchLabel =/.test(F('modules/finance/js/fin-branch.js')));
ok('มี migration ประทับสาขาเอกสารเก่า', existsSync(new URL('../../supabase/migrations/20261211_finance_doc_branch_backfill.sql', import.meta.url)));
const main = F('modules/finance/js/fin-pages-main.js');
ok('ภาพรวม: "เอกสารของสาขานี้" นับเฉพาะสาขา (ไม่ปนใบจากสาขาเดิม)', /d\.status = any\(\$\{\["approved", "posted"\]\}\) and \$\{total\}/.test(rep) && /'เอกสารของสาขานี้'/.test(main));
ok('ภาพรวม: "งานค้างของฉันจากสาขาเดิม" เฉพาะใบของตัวเอง สาขาอื่น ยังไม่ปิด', /d\.created_by = \$\{u\.actorRef\}\s+and d\.branch_code is distinct from \$\{scope\.code\} and d\.status = any\(\$\{\["draft", "pending_review", "approved"\]\}\)/.test(rep) && /งานค้างของฉันจากสาขาเดิม/.test(main));
ok('Export: พนักงานสาขาได้เฉพาะสาขาตัวเอง (strict=1 → branchOnly)', /strict: 1/.test(F('modules/finance/js/fin-pages-export.js')) && /scopeWhere\(sql, u, scope, strict\)/.test(docs));
ok('แผนก Finance ทั้งแผนกเห็นทุกที่ · Final Verifier ยังเห็นเฉพาะรายการรอตรวจ (ตรวจก่อน)', /SEE_ALL_DEPTS = \["Finance"\]/.test(scope) && scope.indexOf('NOT_ALL_POSITIONS.includes(pos)) v = { kind: "verify" }') > 0 && scope.indexOf('kind: "verify" }') < scope.indexOf('SEE_ALL_DEPTS.includes(dept)'));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`); if (R.some(x => !x)) process.exit(1);
