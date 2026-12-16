// เบิก–เคลียร์ค่าใช้จ่าย: ใครเห็นอะไร = กติกาเดียวกับเอกสารการเงินทุกหน้า (docScope)
// บั๊ก 12 ธ.ค. 2569: Pae (Manager สาขา B0001) เห็นคำขอเบิก Back Office · ผู้บริหาร ของ Owner
//   ต้นเหตุ: เงื่อนไขเดิมของเอกสารที่ไม่มีสาขา เทียบสาขาใน public.staff (ข้อมูลระบบออเดอร์) — Owner ก็มีสาขาในนั้น
import { readFileSync } from 'node:fs';
const F = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
const flow = F('supabase/functions/finance-api/expense-flow.ts'), clr = F('supabase/functions/finance-api/expense-clearances.ts');
ok('รายการ + รายละเอียดคำขอเบิก ใช้ docScope (AND กับเงื่อนไขเดิม)', /ROW_SQL = \(sql: Tx, u: User, scope: DocScope\)/.test(flow) && /\$\{scopeSql\(sql, u\)\} and \$\{scopeWhere\(sql, u, scope\)\}/.test(flow)
  && (flow.match(/ROW_SQL\(sql, u, await docScope\(sql, u\)\)/g) || []).length === 2 && !/ROW_SQL\(sql, u\)/.test(flow));
ok('รายการเคลียร์ค่าใช้จ่าย ใช้ docScope ด้วย', /scopeSql\(sql, u\)\} and \$\{scopeWhere\(sql, u, await docScope\(sql, u\)\)\}/.test(clr));
ok('ไม่ใช้ public.staff (ข้อมูลระบบออเดอร์) ตัดสินสิทธิ์เอกสารการเงินแล้ว', !/public\.staff/.test(clr) && !/public\.staff/.test(flow));
ok('เอกสารไม่มีสาขาของ Owner: Manager ไม่เห็น / จัดการแทนไม่ได้', /d\.created_by <> 'owner'/.test(clr) && /creator === "owner" \? null/.test(clr));
ok('เอกสารไม่มีสาขา: เทียบสาขาใน CMS ของผู้เบิกกับของ Manager', /const mine = await actorBranch\(sql, u\), theirs =/.test(clr) && /if \(mine && theirs && mine === theirs\) return;/.test(clr));
ok('HR Controller (viewer) เห็นเอกสารเบิกเฉพาะรายการของตนเอง และ cache แยกตาม role', /const cacheKey = u\.actorRef \+ ":" \+ u\.role;/.test(scope) && /cache\.get\(cacheKey\)/.test(scope) && /if \(u\.role === "viewer"\) \{\s*cache\.set\(cacheKey/.test(scope));
ok('HR Controller (viewer) เห็น/เปิดไฟล์รายการเคลียร์ของตนเองเท่านั้น', /if \(u\.role === "viewer"\) \{\s*if \(creator !== u\.actorRef\) fail\(403/.test(clr) && clr.includes("or (${u.role} = 'viewer' and d.created_by = ${u.actorRef})"));
const scope = F('supabase/functions/finance-api/scope.ts');
ok('กติกาขอบเขตเดิม: Owner เห็นทุกที่ · พนักงานสาขาเห็นเฉพาะสาขาตัวเอง + ของที่ตัวเองสร้าง', /if \(u\.actorRef === "owner"\) return \{ kind: "all" \}/.test(scope) && /return sql`\(d\.created_by = \$\{u\.actorRef\} or d\.branch_code = \$\{s\.code\}\)`/.test(scope));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
if (!R.every(Boolean)) process.exit(1);
