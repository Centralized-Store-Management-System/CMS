// Executive Access (17 ธ.ค. 2569) — node tests/directors/exec_access_test.mjs
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const R = new URL('../../', import.meta.url);
const F = p => readFileSync(new URL(p, R), 'utf8');
let n = 0, bad = 0; const ok = (c, name, x) => { n++; if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + name + (c || x === undefined ? '' : '  → ' + JSON.stringify(x).slice(0, 300))); };

// 1) ทะเบียนเมนูตรงซอร์ส (เมนูใหม่ต้องเข้าทะเบียน → ค่าเริ่ม OFF + NEW)
let regOk = true; try { execSync('node tools/exec-menu-registry.mjs --check', { cwd: R.pathname, stdio: 'pipe' }); } catch (e) { regOk = false; }
ok(regOk, 'ทะเบียนเมนู (data/executive-menu-registry.json + registry.ts) ตรงกับเมนูจริงในซอร์ส');
const reg = JSON.parse(F('data/executive-menu-registry.json')).items, by = new Map(reg.map(x => [x.key, x]));
ok(reg.length > 60 && ['cms.hr.positions', 'cms.fin.tax.vat', 'cms.req.inbox', 'cms.acct.pnlm', 'cms.sched.backoffice'].every(k => by.has(k)), 'ครอบคลุมเมนูหลัก · เมนูย่อย · เมนูซ้อน (Finance หมวด → หน้า) · เมนูที่ต่อเพิ่มตอนรัน');
ok(reg.every(x => !x.parent || by.has(x.parent)), 'ทุกเมนูย่อยมีเมนูแม่ในทะเบียน');
ok(['cms.users', 'cms.admin', 'cms.set', 'cms.set.perms', 'cms.req.flow', 'cms.fin.setup.users', 'cms.fin.setup.settings', 'owner.it'].every(k => by.get(k) && by.get(k).protected), 'พื้นที่ระบบ (IT · ตั้งค่า · ผู้ใช้ · สิทธิ์ · Approval Flow) = protected');
ok(reg.filter(x => x.parent === 'cms.set').every(x => x.protected), 'ลูกของพื้นที่ protected ถูกป้องกันด้วย');
ok(by.get('cms.req.inbox').critical.includes('fin') && by.get('cms.req.inbox').critical.includes('hr') && by.get('cms.fin.expflow').critical.includes('fin') && by.get('cms.pay').critical.includes('hr'), 'เมนูที่ Controller ใช้ทำขั้นอนุมัติ = critical (ปิดไม่ได้)');
ok(reg.filter(x => x.critical.length).every(x => !x.parent || by.get(x.parent).critical.some(g => x.critical.includes(g))), 'เมนู critical: เมนูแม่ก็ critical สำหรับฝ่ายเดียวกัน (แม่ปิด = งานอนุมัติค้าง)');

// 2) finance-api: ทุก action ผูกเมนู
const idx = F('supabase/functions/finance-api/index.ts'), map = F('supabase/functions/finance-api/exec-map.ts');
const block = name => { const i = idx.indexOf('const ' + name + ': Record'); return idx.slice(i, idx.indexOf('};', i)); };
const keys = [...(block('READ') + block('WRITE')).matchAll(/"([a-z][\w.-]*)":\s*[A-Za-z]/g)].map(m => m[1]).concat([...(block('READ') + block('WRITE')).matchAll(/[{,]\s*([a-z]+):\s*[A-Z]/g)].map(m => m[1]));
const missing = [...new Set(keys)].filter(k => !new RegExp('(^|[\\s{,])"?' + k.replace(/[.-]/g, '\\$&') + '"?:').test(map));
ok(keys.length > 80 && !missing.length, 'finance-api: ทุก action อ่าน/เขียนผูกเมนูใน exec-map.ts (' + keys.length + ')', missing);
const mapped = [...map.matchAll(/"(cms\.[\w.-]*[\w-])"/g)].map(m => m[1]).concat([...map.matchAll(/F\(([^)]*)\)/g)].flatMap(m => [...m[1].matchAll(/"([^"]*)"/g)].map(x => x[1] === '' ? 'cms.fin' : 'cms.fin.' + x[1])));
const unknown = [...new Set(mapped)].filter(k => !by.has(k));
ok(!unknown.length, 'exec-map.ts อ้างเฉพาะเมนูที่อยู่ในทะเบียน', unknown);
ok(/await gate\(action\);/.test(idx) && /await gate\(uploadAction\);/.test(idx) && /user\.cmsRole === "verifier"/.test(idx) && /e instanceof ExecDenied/.test(idx), 'finance-api ตรวจชั้นที่ 2 ทุก GET/POST/อัปโหลด เฉพาะ Controller');
const gate = F('supabase/functions/_shared/exec-gate.ts');
ok(/keys\.length > 0 && keys\.some/.test(gate) && /startsWith\("u:"\)/.test(gate) && /exec_group_of/.test(gate), 'exec-gate: fail-closed เมื่อ action ไม่ผูกเมนู · ไม่ใช่ Controller ผ่าน · ฝ่ายคำนวณที่เซิร์ฟเวอร์');
ok(/seeded/.test(gate), 'exec-gate: ยังไม่ซิงก์ทะเบียน = ยังไม่บังคับ (ไม่ล็อกใครออกตอน deploy)');

// 3) staff-request-api / hr-*
const sr = F('supabase/functions/staff-request-api/index.ts');
ok(/a\.role === "verifier"\) \{ const k = execKeys\(act/.test(sr) && /default: return \[\];/.test(sr) && /case "decide": return REQ\("inbox", "type"\)/.test(sr), 'staff-request-api ตรวจชั้นที่ 2 · คำสั่งใหม่ fail-closed');
for (const f of ['hr-position-api', 'hr-documents', 'hr-forms']) ok(/await execCheck\(/.test(F('supabase/functions/' + f + '/index.ts')), f + ' ตรวจชั้นที่ 2');

// 4) ฐานข้อมูล
const mig = F('supabase/migrations/20261217140000_executive_access.sql');
ok(/private\.exec_menu_grants/.test(mig) && /private\.exec_menu_audit/.test(mig) && /revoke all on private\.exec_menu_registry/.test(mig), 'ตาราง grants + audit แยกจากสิทธิ์พนักงาน · ปิดสิทธิ์ anon/authenticated');
ok(/if not found or reg\.protected then return false/.test(mig) && /k := reg\.parent/.test(mig), 'exec_allowed: protected = ปิดเสมอ · แม่ปิด = ลูกปิด');
ok(/on conflict \(grp, key\) do nothing/.test(mig) && /'seeded'/.test(mig), 'ค่าเริ่มครั้งแรก = ตามสิทธิ์ตำแหน่งเดิม (ไม่มีใครเสียสิทธิ์ตอนเปิดใช้) · หลังจากนั้นเมนูใหม่ไม่มีแถว = ปิด');
ok(/unnest\(r\.critical\)/.test(mig), 'เมนู critical เปิดไว้เสมอ');
ok(/'EXEC_ACCESS'/.test(mig) && /exec-access-props/.test(mig), 'ส่งสิทธิ์ที่ตัดแล้วให้หลังร้าน (props EXEC_ACCESS · ทุกนาที)');

// 5) API ของ Owner
const api = F('supabase/functions/exec-access-api/index.ts');
ok(/a\.role !== "owner"\) throw new HttpError\(403/.test(api), 'exec-access-api: ดู/แก้ = Owner เท่านั้น');
ok(/it\.protected && en/.test(api) && /!en && it\.critical\.includes\(grp\)/.test(api), 'บันทึก: เปิดพื้นที่ป้องกันไม่ได้ · ปิดเมนูจำเป็นต่อการอนุมัติไม่ได้');
ok(/exec_menu_audit/.test(api), 'ทุกการเปลี่ยนบันทึก audit (ใคร · เมื่อไร · ค่าเดิม/ใหม่ · เวอร์ชันทะเบียน)');

// 6) หน้าเว็บ
const fe = F('js/exec-access.js');
ok(/o\.perm = \[DENY\]/.test(fe) && /App\.render = function/.test(fe) && /denied\(/.test(fe), 'หน้าเว็บ: ซ่อนเมนู/เมนูย่อยที่ปิด + เปิดตรงด้วย URL ขึ้น "ยังไม่เปิดให้ตำแหน่งของคุณ"');
ok(/S\.me\.role === 'verifier'/.test(fe), 'หน้าเว็บ: จำกัดเฉพาะ Controller');
ok(/window\.EXEC_ACCESS\.route\('#fin\/' \+ key\)/.test(F('js/finance-embed.js')) && /W\.EXEC_ACCESS\.route\('#fin\/' \+ key\)/.test(F('modules/finance/js/fin-core.js')), 'Finance: เมนู + หน้าเปิดตรง ตรวจ Executive Access');
ok(/window\.EXEC_ACCESS\.route\('#req\/'/.test(F('js/staff-request.js')), 'Staff Request: เมนู + หน้าเปิดตรง ตรวจ Executive Access');
ok(/js\/exec-access\.js\?v=/.test(F('index.html')), 'index.html โหลด exec-access.js');
const own = F('js/owner.js');
ok(/\['exec', 'Executive Access'/.test(own) && /OC_OWNER_ONLY = \[[^\]]*'exec'/.test(own) && /js\/owner-exec-access\.js\?v=/.test(F('owner.html')), 'Owner App › Setup › Executive Access (ชื่อเมนูภาษาอังกฤษ · Owner เท่านั้น)');
const oui = F('js/owner-exec-access.js');
ok(/NEW/.test(oui) && /Protected/.test(oui) && /จำเป็นต่อการอนุมัติ/.test(oui) && /ปิดตามเมนูแม่/.test(oui), 'หน้า Owner: ป้าย NEW · Protected · จำเป็นต่อการอนุมัติ · ปิดตามเมนูแม่');

console.log(`ผ่าน ${n - bad} / ${n}`);
process.exit(bad ? 1 : 0);
