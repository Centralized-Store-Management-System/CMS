// ไฟล์แคชของ Python (__pycache__ / .pyc) ต้องไม่อยู่ใน git (26 ธ.ค. 2569 · Claude · รอบประจำวัน)
// เหตุ: เดิมเก็บ tests/_guard/__pycache__ ไว้ใน git → รันชุดทดสอบแล้วไฟล์เปลี่ยนเอง เสี่ยง commit ติดไปกับงานอื่น
// รัน: node tests/repo/no_pyc_test.mjs
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
let ok = 0, bad = 0;
const t = (n, c, x = '') => { c ? ok++ : bad++; console.log((c ? '✓ ' : '✗ ') + n, c ? '' : x); };
const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
const pyc = files.filter(f => /(^|\/)__pycache__\/|\.pyc$/.test(f));
t('ไม่มีไฟล์ __pycache__ / .pyc ใน git', pyc.length === 0, pyc.join(', '));
let gi = '';
try { gi = readFileSync('.gitignore', 'utf8'); } catch (_) {}
t('.gitignore กัน __pycache__/ และ *.pyc', /^__pycache__\/$/m.test(gi) && /^\*\.pyc$/m.test(gi));
console.log(`ผ่าน ${ok} / ${ok + bad}`);
process.exit(bad ? 1 : 0);
