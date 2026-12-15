// เอกสารการเงิน: สาขาประทับตอนสร้าง ไม่ย้ายตามคน (บั๊ก 11 ธ.ค. 2569: ย้าย Pae B0001 → B0002 เอกสารเก่าย้ายตามไปด้วย)
// + ภาพรวมของสาขานับเฉพาะเอกสารที่ลงบัญชีแล้ว (คำขอเบิกที่อนุมัติแต่ยังไม่เคลียร์ ไม่ใช่ค่าใช้จ่าย)
import { readFileSync, existsSync } from 'node:fs';
const F = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
const api = f => F('supabase/functions/finance-api/' + f);
const scope = api('scope.ts'), docs = api('documents.ts'), rep = api('reports.ts');
const branchBlock = scope.slice(scope.indexOf('s.kind === "branch"'), scope.indexOf('// แผนกของเอกสาร'));
ok('ขอบเขตสาขาใช้สาขาที่ประทับในเอกสารเท่านั้น (ไม่ถอยไปดูสาขาปัจจุบันของผู้สร้าง)', /d\.branch_code = \$\{s\.code\}/.test(branchBlock) && !/backoffice\.rows/.test(branchBlock));
ok('รวมยอดสาขา (branchOnly) ไม่รวมเอกสารที่ตัวเองทำไว้ตอนอยู่สาขาอื่น', /if \(branchOnly\) return sql`d\.branch_code = \$\{s\.code\}`/.test(scope));
ok('สร้างเอกสาร: ไม่ส่งสาขามา → ประทับสาขาปัจจุบันของผู้สร้าง', /actorBranch\(tx, u\)/.test(docs) && /\$\{opt\(body\.notes, 2000\)\}, \$\{branch\}/.test(docs));
ok('แก้เอกสาร: ไม่ส่งสาขามา → คงสาขาเดิม (ไม่ล้างเป็นว่าง)', /old\.branch_code : \(opt\(body\.branch_code, 20\) \|\|/.test(docs));
ok('รายการเอกสาร/Export ไม่เดาสาขาจากผู้สร้างแล้ว', !/'creator'/.test(docs) && !/ub\.code/.test(docs));
ok('ภาพรวมสาขา: นับเฉพาะ posted', /const DONE = \["posted"\];/.test(rep) && /and \$\{total\}`/.test(rep));
const calls = ['expense-flow.ts', 'expense-clearances.ts', 'wht-certificates.ts'].flatMap(f => (api(f).match(/await can(Manage|See)\([^)]*\)/g) || []));
ok('สิทธิ์ Manager ผูกกับสาขาของเอกสาร (ทุกจุดส่ง branch)', calls.length >= 12 && calls.every(c => c.split(',').length === 4));
const flow = F('modules/finance/js/fin-pages-flow.js');
ok('ฟอร์มขอเบิกมีช่องสาขา + ส่ง branch_code', /name=\\?"branch_code\\?"/.test(flow) && /branch_code: form\.branch_code\.value/.test(flow));
ok('เลขที่เอกสารแสดงสาขา (ภาพรวม · คำขอเบิก · รออนุมัติ)', /F\.branch\(/.test(F('modules/finance/js/fin-pages-main.js')) && /F\.branch\(/.test(flow) && /window\.finBranchLabel =/.test(F('modules/finance/js/fin-branch.js')));
ok('มี migration ประทับสาขาเอกสารเก่า', existsSync(new URL('../../supabase/migrations/20261211_finance_doc_branch_backfill.sql', import.meta.url)));
const main = F('modules/finance/js/fin-pages-main.js');
ok('ภาพรวม: "เอกสารของสาขานี้" นับเฉพาะสาขา (ไม่ปนใบจากสาขาเดิม)', /d\.status = any\(\$\{\["approved", "posted"\]\}\) and \$\{total\}/.test(rep) && /'เอกสารของสาขานี้'/.test(main));
ok('ภาพรวม: "งานค้างของฉันจากสาขาเดิม" เฉพาะใบของตัวเอง สาขาอื่น ยังไม่ปิด', /d\.created_by = \$\{u\.actorRef\}\s+and d\.branch_code is distinct from \$\{scope\.code\} and d\.status = any\(\$\{\["draft", "pending_review", "approved"\]\}\)/.test(rep) && /งานค้างของฉันจากสาขาเดิม/.test(main));
ok('Export: พนักงานสาขาได้เฉพาะสาขาตัวเอง (strict=1 → branchOnly)', /strict: 1/.test(F('modules/finance/js/fin-pages-export.js')) && /scopeWhere\(sql, u, scope, strict\)/.test(docs));
ok('แผนก Finance ทั้งแผนกเห็นทุกที่ · Final Verifier ยังเห็นเฉพาะรายการรอตรวจ (ตรวจก่อน)', /SEE_ALL_DEPTS = \["Finance"\]/.test(scope) && scope.indexOf('NOT_ALL_POSITIONS.includes(pos)) v = { kind: "verify" }') > 0 && scope.indexOf('kind: "verify" }') < scope.indexOf('SEE_ALL_DEPTS.includes(dept)'));
// ทุกหน้าจอของขั้นตอนเบิก/อนุมัติ ต้องบอกว่ามาจากสาขาไหน (เจ้าของกำหนด 11 ธ.ค. 2569)
const has = (file, re) => re.test(F(file));
ok('ตัวช่วยกลาง F.branch()', has('modules/finance/js/fin-core.js', /const branch = \(code, dept\) =>/));
ok('รายการเบิก + หน้ารายละเอียด (หัว + แถว "สาขา")', has('modules/finance/js/fin-pages-flow.js', /<dt>สาขา<\/dt><dd>\$\{esc\(F\.branch\(d\.branch_code, d\.department\)\)\}/) && (F('modules/finance/js/fin-pages-flow.js').match(/F\.branch\(/g) || []).length >= 3);
ok('รออนุมัติ: เอกสาร · เคลียร์ · รับ/จ่าย · รอบันทึกจ่าย', (F('modules/finance/js/fin-pages-main.js').match(/F\.branch\(r\.branch_code, r\.department\)/g) || []).length >= 5);
ok('ตรวจเอกสารจ่าย (Final Verifier)', has('modules/finance/js/fin-pages-verification.js', /F\.branch\(p\.branch_code, p\.department\)/) && /coalesce\(d\.branch_code, ''\) as branch_code/.test(api('verification.ts')));
ok('เอกสาร (รายการ/รายละเอียด) · รับ-จ่าย · 50 ทวิ', (F('modules/finance/js/fin-pages-docs.js').match(/F\.branch\(/g) || []).length >= 4 && (F('modules/finance/js/fin-pages-wht.js').match(/F\.branch\(/g) || []).length >= 2);
ok('หน้า Today / กล่องงาน (นอก Finance)', /it\.branch_code/.test(F('js/work-inbox.js')) && /it\.branch_code/.test(F('js/today-verifier.js')));
// หน้ารายจ่ายหลังร้านถอดแล้ว (12 ธ.ค. 2569) — รายจ่ายทุกบาทบันทึกที่ Finance ซึ่งประทับสาขาเอง
ok('หลังร้านไม่มีหน้าบันทึกรายจ่ายแยกแล้ว (ไม่มีเส้นทางส่งรายจ่ายโดยไม่ผ่าน Finance)', !/syncExpenseToFinance|source_system: 'manager_expenses'/.test(F('js/mod-acct.js')));
// ไม่สังกัดสาขา = "Back Office · แผนก" (เจ้าของเลิกใช้คำว่า "ส่วนกลาง")
const finUi = ['fin-core.js', 'fin-branch.js', 'fin-pages-main.js', 'fin-pages-flow.js', 'fin-pages-docs.js', 'fin-pages-export.js', 'fin-pages-statement.js', 'fin-pages-verification.js', 'fin-pages-wht.js']
  .map(f => F('modules/finance/js/' + f).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')).join('\n');
ok('หน้าจอ Finance ไม่มีคำว่า "ส่วนกลาง" แล้ว', !/ส่วนกลาง/.test(finUi) && !/ส่วนกลาง/.test(F('js/work-inbox.js') + F('js/today-verifier.js')));
ok('ป้ายส่ง department ทุกจุด (F.branch(…, แผนก))', (finUi.match(/F\.branch\([^)]*\)/g) || []).every(c => c.includes(',')));
ok('ประทับแผนกตอนสร้าง + ขอบเขตแผนกใช้แผนกในเอกสาร', /actorDept\(tx, u\)/.test(docs) && /\$\{branch\}, \$\{dept\}/.test(docs) && /d\.department = \$\{s\.dept\}/.test(scope));
ok('มี migration แผนกของเอกสาร', existsSync(new URL('../../supabase/migrations/20261211_finance_doc_department.sql', import.meta.url)));
ok('หน้ารายละเอียดเอกสารมีแถว "สาขา"', /<dt>สาขา<\/dt><dd>\$\{esc\(F\.branch\(d\.branch_code, d\.department\)\)\}/.test(F('modules/finance/js/fin-pages-docs.js')));
ok('คนประจำสาขาส่งสาขาว่าง → ใช้สาขาตัวเอง (ไม่ตกเป็น Back Office)', /opt\(body\.branch_code, 20\) \|\| mine\)/.test(docs) && /one\.length === 1 \? one\[0\]\.code/.test(F('modules/finance/js/fin-branch.js')));
// ทุกหน้าจอ/ไฟล์ของเอกสาร Finance: เลขที่ + สาขา (หรือ Back Office · แผนก) — รวมสมุดรายวัน · บัญชีแยกประเภท · อายุหนี้ · ภาษี (เจ้าของกำหนด 11 ธ.ค. 2569)
const pages = f => F('modules/finance/js/' + f);
ok('สมุดรายวัน (รายการ · รายละเอียด · รออนุมัติ · ภาพรวม) มีสาขา/แผนก + เอกสารต้นทาง', /F\.branch\(x\.branch_code, x\.department\)/.test(pages('fin-pages-acct.js')) && /F\.branch\(j\.branch_code, j\.department\)/.test(pages('fin-pages-acct.js')) && /jeUnitCols\(sql\)/.test(api('journals.ts')) && /jeUnitCols\(sql\)/.test(api('admin.ts')) && /jeUnitCols\(sql\)/.test(rep));
ok('บัญชีแยกประเภท + อายุหนี้ (จอ + CSV)', (pages('fin-pages-reports.js').match(/F\.branch\(r\.branch_code, r\.department\)/g) || []).length >= 3 && /coalesce\(d\.branch_code, ''\) as branch_code, coalesce\(d\.department, ''\) as department, p\.id as partner_id/.test(rep));
ok('รายงานภาษี VAT / หัก ณ ที่จ่าย (จอ + CSV)', (pages('fin-pages-tax.js').match(/F\.branch\(x\.branch_code, x\.department\)/g) || []).length >= 4 && /coalesce\(d\.branch_code, je\.branch_code, ''\) as branch_code, coalesce\(d\.department, je\.department, ''\) as department/.test(api('tax.ts')));
ok('CSV รายการเอกสาร + ป้ายเอกสารตอนรับ/จ่าย', /'สาขา \/ แผนก', 'ประเภท'/.test(pages('fin-pages-docs.js')) && /label: d\.document_number \+ ' · ' \+ F\.branch/.test(pages('fin-pages-docs.js')));
const flow2 = F('modules/finance/js/fin-pages-flow.js');
ok('ขอเบิก/เคลียร์ แสดงเลขที่เอกสาร (ฟอร์ม · หน้ารายละเอียด · ขั้นเคลียร์ · แจ้งเตือนหลังบันทึก)', /เลขที่เอกสาร: \$\{id \? esc\(d\.document_number\) : 'ออกให้อัตโนมัติเมื่อบันทึก'\}/.test(flow2) && /<dt>เลขที่เอกสาร<\/dt><dd><b>\$\{esc\(d\.document_number/.test(flow2) && /บันทึกจ่ายเงิน \+ เคลียร์ · \$\{esc\(d\.document_number/.test(flow2) && /'เลขที่ ' \+ x\.no/.test(flow2));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`); if (R.some(x => !x)) process.exit(1);
