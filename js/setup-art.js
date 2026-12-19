/* setup-art.js — ภาพของหน้าตั้ง PIN ครั้งแรก (19 ธ.ค. 2569 · เจ้าของร้าน) · ใช้ร่วม 2 ที่:
 *   js/setup-hero.js (หน้าตั้ง PIN จริง) · js/owner-setup-screen.js (Owner App › Theme › Set PIN Screen · รูปตัวอย่าง)
 * รายชื่อแบบต้องตรงกับ supabase/functions/theme-api/setup-screen.js (KEYS) — ชุดทดสอบตรวจ · รูปวาดเอง ไม่ใช่โลโก้ของใคร
 * แต่ละแบบ: [ชื่อ, คำอธิบาย, พื้น, สีวงกลม, รูป (SVG viewBox 0 0 320 140)] */
window.SETUP_ART = {
  cup: ['Coffee Cup', 'ถ้วยกาแฟอุ่น + ใบไม้', '#085041', '#0F6E56', '<path d="M150 46h44l-5 42a5 5 0 0 1-5 4h-24a5 5 0 0 1-5-4z" fill="#FAEEDA"/><path d="M192 57a11 11 0 0 1 0 22" fill="none" stroke="#FAEEDA" stroke-width="4"/><rect x="156" y="62" width="32" height="13" fill="#BA7517"/><path d="M162 38q-4-7 0-13M172 38q-4-7 0-13M182 38q-4-7 0-13" fill="none" stroke="#9FE1CB" stroke-width="2.5" stroke-linecap="round"/><g fill="#5DCAA5"><path d="M40 40q16-16 32 0q-16 16-32 0z"/><path d="M260 100q14-14 28 0q-14 14-28 0z"/></g>'],
  beans: ['Coffee Beans', 'เมล็ดกาแฟคั่ว โทนน้ำตาล', '#4A1B0C', '#712B13', '<g fill="#BA7517"><ellipse cx="150" cy="62" rx="17" ry="24" transform="rotate(-25 150 62)"/><ellipse cx="192" cy="56" rx="17" ry="24" transform="rotate(18 192 56)"/><ellipse cx="232" cy="70" rx="17" ry="24" transform="rotate(-8 232 70)"/></g><g stroke="#4A1B0C" stroke-width="3" fill="none"><path d="M145 44q10 18 10 36" transform="rotate(-25 150 62)"/><path d="M187 38q10 18 10 36" transform="rotate(18 192 56)"/><path d="M227 52q10 18 10 36" transform="rotate(-8 232 70)"/></g>'],
  leaf: ['Fresh Leaf', 'ใบไม้สดชื่น โทนเขียวเข้ม', '#173404', '#27500A', '<g fill="#639922"><path d="M120 70q26-50 74-30q-18 44-74 30z"/><path d="M190 92q20-40 58-26q-14 36-58 26z"/></g><g fill="none" stroke="#C0DD97" stroke-width="1.8"><path d="M120 70q38-16 74-30"/><path d="M190 92q30-14 58-26"/></g>'],
  latte: ['Latte Art', 'ลาเต้อาร์ต โทนม่วง', '#26215C', '#3C3489', '<ellipse cx="190" cy="66" rx="50" ry="34" fill="#CECBF6"/><ellipse cx="190" cy="66" rx="38" ry="25" fill="#BA7517"/><path d="M190 50q-16 9 0 30q16-21 0-30z" fill="#FAEEDA"/>'],
};
/** ภาพ (ตามตัวอย่างที่เจ้าของร้านเลือก)
 *  shape 'tall' = กรอบสูง (คอม ภาพซ้าย): เฉพาะรูป (เห็นครบทุกชิ้น) — พื้น + วงกลมมุมกรอบวาดด้วย CSS (setupArtStyle)
 *  shape 'wide' = กรอบกว้าง (มือถือ ภาพบน): ภาพเต็มกรอบ ชิดขวา เว้นที่ให้ข้อความซ้าย · ไม่ระบุ = ภาพเต็มกรอบตามต้นฉบับ (รูปตัวอย่างใน Owner App) */
window.setupArtSvg = function (k, cls, shape) {
  const a = window.SETUP_ART[k] || window.SETUP_ART.cup;
  if (shape === 'tall') return `<svg class="${cls || 'shr-art'}" viewBox="34 16 262 98" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${a[4]}</svg>`;
  const vb = shape === 'wide' ? '-110 -6 430 152' : '0 0 320 140';
  const ar = shape === 'wide' ? 'xMaxYMid slice' : 'xMidYMid slice';
  return `<svg class="${cls || 'shr-art'}" viewBox="${vb}" preserveAspectRatio="${ar}" aria-hidden="true"><rect x="-400" y="-300" width="1120" height="740" fill="${a[2]}"/><circle cx="300" cy="10" r="70" fill="${a[3]}"/><circle cx="10" cy="140" r="52" fill="${a[3]}"/>${a[4]}</svg>`;
};
/** สีพื้น + สีวงกลมของกรอบ (ใช้กับ shape 'tall') */
window.setupArtStyle = function (k) { const a = window.SETUP_ART[k] || window.SETUP_ART.cup; return `background:${a[2]};--shr-c:${a[3]}`; };
/** เลือกแบบตามค่าที่ Owner ตั้ง: fixed = แบบเดียว · random = สุ่มทุกครั้ง · daily = วันละแบบ (วนตามรายการ · เวลาไทย) */
window.setupArtPick = function (cfg, now) {
  const keys = Object.keys(window.SETUP_ART), c = cfg || {};
  const pool = (Array.isArray(c.pool) ? c.pool : []).filter(k => keys.includes(k));
  const one = keys.includes(c.design) ? c.design : 'cup';
  if (c.mode === 'random' && pool.length) return pool[Math.floor(Math.random() * pool.length)];
  if (c.mode === 'daily' && pool.length) { const d = Math.floor(((now || Date.now()) + 7 * 3600e3) / 864e5); return pool[d % pool.length]; }
  return one;
};
