// Controller ใช้แอปเดียวกับ Owner (15 ธ.ค. 2569): เข้า "จัดการร้าน" ได้ · ระบบ IT ไม่ได้ · Finance เห็นทุกหน้า
import { readFileSync } from 'node:fs';
const F = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const R = []; const ok = (n, c) => { R.push(!!c); console.log((c ? '✓ ' : '✗ ') + n); };
const ob = F('js/owner-back.js'), oj = F('js/owner.js'), idx = F('index.html'), own = F('owner.html');
ok('หลังร้าน (?from=owner): Controller ไม่ถูกเด้งออก', /const isDirector = \(\) => [^\n]*S\.me\.role === 'verifier'/.test(ob) && /S\.me\.role !== 'owner' && !isDirector\(\) && it !== true/.test(ob) && /!isOwner\(\) && !isDirector\(\) && it !== true\) return;/.test(ob));
ok('แอป Owner: Controller เข้าระบบแล้วไป "จัดการร้าน" (ไม่เข้าระบบ IT)', /r\.role === 'verifier' && !ocCan\(r\)\) \{[^}]*location\.href = 'index\.html\?from=owner'/.test(oj) && /const ocCan = me => !!me && \(me\.role === 'owner' \|\| \(me\.role === 'admin' && OC\.it === true\)\)/.test(oj));
ok('แอป Owner: Controller ที่เข้าระบบค้างไว้ เห็นหน้าแรกโดยไม่ขึ้นข้อความห้าม', /ocLanding\(me && me\.role === 'verifier' \? '' :/.test(oj));
ok('Finance: Controller (verifier) ไม่ถูกจำกัดหน้า ทั้งในหลังร้านและหน้า Finance', !/^\s*verifier: \[/m.test(F('js/finance-embed.js')) && !/^\s*verifier: \[/m.test(F('modules/finance/js/fin-core.js')) && !/role === 'verifier'\) && key === 'dashboard'/.test(F('modules/finance/js/fin-core.js')));
ok('เพิ่ม ?v= ไฟล์ที่แก้', /js\/owner-back\.js\?v=4\.6\.\d+"/.test(idx) && /js\/owner\.js\?v=5\.\d+\.\d+"/.test(own));
console.log(`ผ่าน ${R.filter(Boolean).length} / ${R.length}`);
if (!R.every(Boolean)) process.exit(1);
