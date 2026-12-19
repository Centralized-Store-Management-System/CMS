// การ์ด LINE แสดงชื่อเจ้าของร้านแทนคำว่า "Owner" (19 ธ.ค. 2569 · supabase/functions/backoffice/owner-name-line.ts)
import { readFileSync } from 'node:fs';
// Node 20 (CI) โหลด .ts ไม่ได้ → คัดลอกเป็น .mjs (ไฟล์เขียนเป็น JavaScript ล้วน)
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const tmp = join(mkdtempSync(join(tmpdir(), 'onl-')), 'owner-name-line.mjs');
writeFileSync(tmp, readFileSync('supabase/functions/backoffice/owner-name-line.ts', 'utf8'));
const { ownerNameLine, relabel, cleanName } = await import(tmp);
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('✓', n); } else { bad++; console.log('✗', n, x ?? ''); } };
const card = { to: 'U1', messages: [{ type: 'flex', altText: 'สถานะคำขอ · รอ Owner อนุมัติ', contents: { type: 'bubble', body: { type: 'box', contents: [
  { type: 'box', layout: 'horizontal', contents: [{ type: 'text', text: 'รอพิจารณาโดย' }, { type: 'text', text: 'Owner', weight: 'bold' }] },
  { type: 'text', text: 'เข้าใช้ Owner Portal' }, { type: 'text', text: 'สถานะ' }] } } }] };
const URL_PUSH = 'https://api.line.me/v2/bot/message/push';
let now = 0, reads = 0, prof = JSON.stringify({ name: 'คุณเอ', email: 'x@y.z' });
const wrap = ownerNameLine(async () => { reads++; return prof; }, () => now);
const opts = { method: 'post', payload: JSON.stringify(card) };
const out = JSON.parse((await wrap(URL_PUSH, opts)).payload);
const row = out.messages[0].contents.body.contents;
t('ช่อง "รอพิจารณาโดย" เป็นชื่อเจ้าของร้าน', row[0].contents[1].text === 'คุณเอ', row[0].contents[1].text);
t('ข้อความแจ้งเตือน (altText) "รอ Owner" เป็นชื่อ', out.messages[0].altText === 'สถานะคำขอ · รอ คุณเอ อนุมัติ', out.messages[0].altText);
t('ไม่แตะคำอื่น เช่น "Owner Portal"', row[1].text === 'เข้าใช้ Owner Portal');
t('ไม่ใส่ข้อมูลอื่นของบัญชี (อีเมล)', !JSON.stringify(out).includes('x@y.z'));
t('ข้อความต้นฉบับไม่ถูกแก้ทับ', JSON.parse(opts.payload).messages[0].contents.body.contents[0].contents[1].text === 'Owner');
prof = JSON.stringify({ name: 'คุณบี' });
t('จำชื่อ 60 วิ (ไม่อ่านฐานข้อมูลทุกข้อความ)', JSON.parse((await wrap(URL_PUSH, opts)).payload).messages[0].contents.body.contents[0].contents[1].text === 'คุณเอ' && reads === 1);
now = 61_000;
t('เปลี่ยนชื่อในหลังร้าน → การ์ดใบถัดไปเปลี่ยนตาม', JSON.parse((await wrap(URL_PUSH, opts)).payload).messages[0].contents.body.contents[0].contents[1].text === 'คุณบี');
t('ไม่ใช่ LINE ส่งข้อความ = ไม่แตะ', (await wrap('https://example.com/x', opts)) === opts);
t('payload ไม่ใช่ JSON = ส่งของเดิม', (await wrap(URL_PUSH, { payload: 'Owner{' })).payload === 'Owner{');
const w2 = ownerNameLine(async () => JSON.stringify({ name: 'Owner' }));
t('ยังไม่ตั้งชื่อ (ชื่อ = Owner / ว่าง) = คงคำว่า Owner', (await w2(URL_PUSH, opts)) === opts && cleanName('{}') === '');
const w3 = ownerNameLine(async () => { throw new Error('db'); });
t('อ่านชื่อไม่ได้ = ส่งของเดิม ไม่ล้ม', (await w3(URL_PUSH, opts)) === opts);
t('ตัดอักขระแปลก/ยาวเกิน', cleanName(JSON.stringify({ name: '<b>' + 'ก'.repeat(60) })).length === 40);
t('relabel ไม่เปลี่ยนคำในภาษาอังกฤษต่อท้าย (Owners)', relabel({ text: 'รอ Owners' }, 'ก') === 0);
const idx = readFileSync('supabase/functions/backoffice/index.ts', 'utf8');
t('backoffice ห่อ fetch ของ store ด้วยตัวนี้', /store\.fetch = async \(url: string, opts: any\) => rawFetch\(url, await relabelOwner\(url, opts\)\)/.test(idx) && idx.includes("k = 'OWNER_PROFILE'"));
console.log(`ผ่าน ${ok} / ${ok + bad}`);
process.exit(bad ? 1 : 0);
