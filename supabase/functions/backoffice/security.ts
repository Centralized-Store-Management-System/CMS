// backoffice — ตัวช่วยความปลอดภัยรอบ 1 (10 ธ.ค. 2569) · ไม่ import อะไรจากเน็ต (ทดสอบในเครื่องได้)
import { Buffer } from 'node:buffer';
import { createHmac, createHash, timingSafeEqual } from 'node:crypto';

/** ลายเซ็น LINE: base64(HMAC-SHA256(body, channelSecret)) — ถูกกับ OA ใดก็ได้ในรายการ */
export function lineSigOk(body: string, sig: string, secrets: string[]) {
  if (!sig || !secrets.length) return false;
  const got = Buffer.from(sig);
  return secrets.some(s => { const want = Buffer.from(createHmac('sha256', s).update(body).digest('base64')); return want.length === got.length && timingSafeEqual(want, got); });
}
export const parseSecrets = (v: string | undefined) => String(v || '').split(',').map(s => s.trim()).filter(Boolean);
/** เก็บแค่ hash ของเครือข่าย (ไม่เก็บ IP จริง) */
export const ipHash = (xff: string | null, salt: string) => createHash('sha256').update('bo|' + ((xff || '').split(',')[0].trim() || 'x') + '|' + salt).digest('hex').slice(0, 24);
/** คำตอบเข้าระบบที่ "ไม่สำเร็จ" (JSON หรือ JSONP) — ดูเฉพาะต้นข้อความ */
export const loginFailed = (content: string) => /^\s*(?:[A-Za-z_$][\w$]*\()?\s*\{\s*"ok"\s*:\s*false/.test(content);
export const LOGIN_BLOCK = 20;   // ผิดเกินนี้ใน 15 นาที (เครือข่ายเดียว) = บล็อกชั่วคราว
