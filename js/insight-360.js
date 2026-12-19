/* INSIGHT-360 — ข่าวประจำวันเป็นการ์ด (19 ธ.ค. 2569 · เจ้าของร้านอนุมัติแบบในแชต)
 * เมนูหลังร้าน (Owner เท่านั้น) กลุ่ม "INSIGHT-360" ต่อจาก Order System · ข้อมูลจาก Edge Function insight-api (x-cms-session)
 * หมวด: Café Amazon → โปรโมชั่น → สินค้า/เมนูใหม่ → คู่แข่ง → อื่นๆ · ข่าวเดิมไม่ขึ้นซ้ำ (กันซ้ำที่เซิร์ฟเวอร์)
 * รูปปกประจำวันสุ่มเปลี่ยนทุกวัน (รูปข่าว/ภาพประจำหมวด · เลือกที่เซิร์ฟเวอร์) · รูปข่าวเปิดจากเว็บข่าวตรง เสียก็ใช้ภาพประจำหมวด
 * ข้อความทุกช่องมาจากเว็บข่าวภายนอก → ผ่าน esc() ทุกครั้ง · ลิงก์รับเฉพาะ https */
'use strict';
(function () {
  if (typeof defMod !== 'function' || typeof GROUPS === 'undefined') return;
  const API = String(window.AMZ_API || '').replace(/\/backoffice\/?$/, '/insight-api');   // ที่อยู่เดียวกับหลังร้าน (js/config.js)
  const isOwner = () => !!S.me && S.me.role === 'owner';
  const CAT = [
    ['amazon', 'คาเฟ่ อเมซอน', 'coffee'], ['promo', 'โปรโมชั่น', 'tag'], ['product', 'สินค้า/เมนูใหม่', 'spark'],
    ['competitor', 'คู่แข่ง', 'store'], ['other', 'อื่นๆ', 'dots'],
  ];
  const IMPACT = { high: 'กระทบร้านเรา: สูง', mid: 'กระทบร้านเรา: กลาง' };
  const ICO = {
    coffee: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3v3M11 3v3"/>',
    tag: '<path d="M4 12.5V4.5a1 1 0 0 1 1-1h8l7.5 7.5-9 9z"/><circle cx="8.5" cy="8" r="1.5"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    store: '<path d="M4 10h16M5 10l1.5-5h11L19 10M6 10v9h12v-9M10 19v-5h4v5"/>',
    dots: '<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>',
  };
  if (typeof IC === 'object') IC.insight = '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5M8.5 11h5M11 8.5v5"/>';
  const ic = k => `<svg viewBox="0 0 24 24" class="ins-i" aria-hidden="true">${ICO[k] || ''}</svg>`;

  /* ภาพประจำหมวด (ใช้แทนรูปข่าว / รูปปก) — 8 แบบ ชื่อตรงกับ ART ใน insight-api/logic.js */
  const ART = {
    cup: ['#085041', '<path d="M150 30h52l-6 50a6 6 0 0 1-6 5h-28a6 6 0 0 1-6-5z" fill="#FAEEDA"/><path d="M200 42a13 13 0 0 1 0 26" fill="none" stroke="#FAEEDA" stroke-width="6"/><rect x="156" y="50" width="40" height="16" fill="#BA7517"/><path d="M166 24q-5-8 0-14M178 24q-5-8 0-14M190 24q-5-8 0-14" fill="none" stroke="#9FE1CB" stroke-width="3" stroke-linecap="round"/>'],
    beans: ['#4A1B0C', '<g fill="#BA7517"><ellipse cx="130" cy="50" rx="20" ry="28" transform="rotate(-25 130 50)"/><ellipse cx="180" cy="44" rx="20" ry="28" transform="rotate(20 180 44)"/><ellipse cx="228" cy="54" rx="20" ry="28" transform="rotate(-10 228 54)"/></g><g stroke="#4A1B0C" stroke-width="3" fill="none"><path d="M124 30q12 20 12 40" transform="rotate(-25 130 50)"/><path d="M174 24q12 20 12 40" transform="rotate(20 180 44)"/><path d="M222 34q12 20 12 40" transform="rotate(-10 228 54)"/></g>'],
    leaf: ['#173404', '<g fill="#639922"><path d="M120 70q30-60 80-40q-20 50-80 40z"/><path d="M200 80q20-50 70-40q-15 45-70 40z"/></g><g fill="none" stroke="#C0DD97" stroke-width="2"><path d="M120 70q40-20 80-40"/><path d="M200 80q35-20 70-40"/></g>'],
    store: ['#0C447C', '<rect x="126" y="40" width="100" height="46" fill="#E6F1FB"/><path d="M118 42l10-24h96l10 24z" fill="#378ADD"/><rect x="164" y="56" width="24" height="30" fill="#185FA5"/><rect x="134" y="52" width="22" height="16" fill="#85B7EB"/><rect x="196" y="52" width="22" height="16" fill="#85B7EB"/>'],
    tag: ['#633806', '<path d="M140 22h60l24 28-24 28h-60z" fill="#EF9F27"/><circle cx="210" cy="50" r="6" fill="#633806"/><text x="168" y="58" text-anchor="middle" font-size="22" fill="#412402" font-family="sans-serif">SALE</text>'],
    sun: ['#712B13', '<circle cx="176" cy="54" r="26" fill="#EF9F27"/><g stroke="#FAC775" stroke-width="4" stroke-linecap="round"><path d="M176 14v10M176 84v10M136 54h10M206 54h10M148 26l7 7M197 75l7 7M148 82l7-7M197 33l7-7"/></g>'],
    latte: ['#26215C', '<ellipse cx="176" cy="54" rx="44" ry="30" fill="#CECBF6"/><ellipse cx="176" cy="54" rx="34" ry="22" fill="#BA7517"/><path d="M176 40q-14 8 0 26q14-18 0-26z" fill="#FAEEDA"/>'],
    cart: ['#04342C', '<path d="M126 28h14l10 40h50l10-30h-64" fill="none" stroke="#5DCAA5" stroke-width="6" stroke-linejoin="round"/><circle cx="156" cy="80" r="6" fill="#9FE1CB"/><circle cx="194" cy="80" r="6" fill="#9FE1CB"/>'],
  };
  const CAT_ART = { amazon: 'cup', promo: 'tag', product: 'latte', competitor: 'store', other: 'beans' };
  const art = (k, cls) => { const a = ART[k] || ART.cup; return `<svg class="${cls}" viewBox="0 0 352 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="352" height="96" fill="${a[0]}"/><circle cx="310" cy="10" r="46" fill="#fff" opacity=".07"/><circle cx="30" cy="92" r="40" fill="#fff" opacity=".07"/>${a[1]}</svg>`; };
  const okUrl = u => typeof u === 'string' && /^https:\/\//i.test(u) ? u : '';
  const img = (u, fallback, cls) => okUrl(u)
    ? `<span class="${cls} ins-ph">${art(fallback, 'ins-art')}<img src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"></span>`
    : `<span class="${cls} ins-ph">${art(fallback, 'ins-art')}</span>`;

  const I = { day: '', data: null, q: '', found: null, busy: false, err: '', set: null };
  const bkk = (d = new Date()) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 10);
  const thDay = d => { try { return new Date(d + 'T00:00:00+07:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return d; } };
  const hhmm = t => { try { return new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }); } catch (_) { return ''; } };
  async function call(qs, body) {
    const r = await fetch(API + '?' + new URLSearchParams(qs), { method: body ? 'POST' : 'GET', headers: { 'x-cms-session': S.token || '', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'โหลดข่าวไม่สำเร็จ');
    return j.data;
  }
  const paint = () => { const el = document.getElementById('ins-root'); if (el) el.innerHTML = body(); };
  async function load(day) {
    I.day = day || I.day || bkk(); I.busy = true; I.err = ''; paint();
    try { I.data = await call({ action: 'day', day: I.day }); } catch (e) { I.err = e.message; I.data = null; }
    I.busy = false; paint();
  }

  function card(it, big) {
    const cat = it.category || 'other', n = (it.sources || []).length;
    const tags = `${big ? '' : '<span class="ins-tg new">ใหม่</span>'}${IMPACT[it.impact] ? `<span class="ins-tg ${it.impact}">${IMPACT[it.impact]}</span>` : ''}`;
    const meta = `${esc(it.source || '')}${n > 1 ? ` · ${n} แหล่งข่าว` : ''}${it.published_at ? ' · ' + hhmm(it.published_at) : ''}`;
    const link = okUrl(it.url) ? `<a class="ins-go" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">อ่านข่าว ↗</a>` : '';
    return `<article class="ins-card"><div class="ins-row">${img(it.image_url, CAT_ART[cat], 'ins-th')}
      <div class="ins-bd"><div class="ins-tgs">${tags}</div><h4>${esc(it.title)}</h4>${it.summary ? `<p>${esc(it.summary)}</p>` : ''}${it.promo_period ? `<p class="ins-per">ช่วงโปร: ${esc(it.promo_period)}</p>` : ''}
      <div class="ins-mt"><span>${meta}</span><span class="ins-acts">${link}<button type="button" class="ins-hide" data-a="insHide:${Number(it.id)}" title="ซ่อนข่าวนี้ (ไม่เกี่ยว)">ไม่เกี่ยว</button></span></div></div></div></article>`;
  }
  function big(it) {
    const cat = it.category || 'other', n = (it.sources || []).length;
    return `<article class="ins-bc">${img(it.image_url, CAT_ART[cat], 'ins-bimg')}<div class="ins-bd"><div class="ins-tgs"><span class="ins-tg new">ใหม่</span>${IMPACT[it.impact] ? `<span class="ins-tg ${it.impact}">${IMPACT[it.impact]}</span>` : ''}</div>
      <h4>${esc(it.title)}</h4>${it.summary ? `<p>${esc(it.summary)}</p>` : ''}${it.promo_period ? `<p class="ins-per">ช่วงโปร: ${esc(it.promo_period)}</p>` : ''}
      <div class="ins-mt"><span>${esc(it.source || '')}${n > 1 ? ` · ${n} แหล่งข่าว` : ''}${it.published_at ? ' · ' + hhmm(it.published_at) : ''}</span><span class="ins-acts">${okUrl(it.url) ? `<a class="ins-go" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">อ่านข่าว ↗</a>` : ''}<button type="button" class="ins-hide" data-a="insHide:${Number(it.id)}" title="ซ่อนข่าวนี้ (ไม่เกี่ยว)">ไม่เกี่ยว</button></span></div></div></article>`;
  }
  /* เติมช่องว่าง (19 ธ.ค. 2569 · เจ้าของร้าน): มีข่าว 7 วันก่อน = สลับมาใส่ (ป้าย "ข่าวก่อนหน้า") · ไม่มี = การ์ดภาพ
   * สุ่มแบบคงที่ตามวัน → เปิดซ้ำได้ชุดเดิม วันใหม่ได้ชุดใหม่ · ข่าวเดียวกันไม่ขึ้นซ้ำในหน้าเดียว */
  const seedOf = t => { let h = 2166136261; for (const c of String(t)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const cols = () => window.innerWidth >= 1700 ? 3 : window.innerWidth >= 900 ? 2 : 1;
  const FILL_NOTE = ['รอบดึงข่าวถัดไป 06:00 และ 18:00', 'ค้นข่าวเก่าได้ที่ช่องค้นหาด้านบน', 'กด "ไม่เกี่ยว" เพื่อซ่อนข่าวที่ไม่ต้องการ', 'ข่าวซ้ำจากหลายสำนักรวมเป็นการ์ดเดียว'];
  function takeRecent(pool, used, k, n) {
    const same = pool.filter(i => !used.has(i.id) && (i.category || 'other') === k), rest = pool.filter(i => !used.has(i.id) && (i.category || 'other') !== k);
    const rot = l => { if (!l.length) return l; const o = seedOf(I.day + k) % l.length; return l.slice(o).concat(l.slice(0, o)); };
    const out = rot(same).concat(k === 'amazon' || k === 'product' ? rot(rest) : []).slice(0, n);
    out.forEach(i => used.add(i.id)); return out;
  }
  function artCard(k, i, small) {
    const keys = Object.keys(ART), a = keys[(seedOf(I.day + k) + i) % keys.length];
    const note = FILL_NOTE[(seedOf(I.day + k) + i) % FILL_NOTE.length];
    return small ? `<div class="ins-fill-s">${art(a, 'ins-fill-art')}<span>${esc(note)}</span></div>`
      : `<article class="ins-bc ins-fill">${img('', a, 'ins-bimg')}<div class="ins-bd"><p class="ins-sub">${k === 'amazon' || k === 'product' ? 'ยังไม่มีข่าวใหม่เพิ่ม' : 'ยังไม่มีข่าว'}</p><p>${esc(note)}</p></div></article>`;
  }
  function oldCard(it, small) {
    const tag = `<span class="ins-tg old">ข่าวก่อนหน้า · ${esc(thShort(it.day))}</span>`;
    return small ? mini(it).replace('<div class="ins-bd">', '<div class="ins-bd">' + tag) : big(it).replace('<span class="ins-tg new">ใหม่</span>', tag).replace('class="ins-bc"', 'class="ins-bc ins-old"');
  }
  const thShort = d => { try { return new Date(d + 'T00:00:00+07:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }); } catch (_) { return d || ''; } };
  function mini(it) {
    const cat = it.category || 'other';
    return `<article class="ins-mini">${img(it.image_url, CAT_ART[cat], 'ins-mth')}<div class="ins-bd">${IMPACT[it.impact] ? `<span class="ins-tg ${it.impact}">${IMPACT[it.impact]}</span>` : ''}
      <h4>${okUrl(it.url) ? `<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${esc(it.title)}</a>` : esc(it.title)}</h4>
      ${it.promo_period ? `<p class="ins-per">ช่วงโปร: ${esc(it.promo_period)}</p>` : ''}<div class="ins-mt"><span>${esc(it.source || '')}${it.published_at ? ' · ' + hhmm(it.published_at) : ''}</span><button type="button" class="ins-hide" data-a="insHide:${Number(it.id)}" title="ซ่อนข่าวนี้ (ไม่เกี่ยว)">ไม่เกี่ยว</button></div></div></article>`;
  }
  function promoCard(it) {
    return `<article class="ins-pc">${img(it.image_url, 'tag', 'ins-pimg')}<div class="ins-pbd"><h4>${esc(it.title)}</h4><p class="ins-per">${esc(it.promo_period || it.source || '')}</p>
      ${okUrl(it.url) ? `<a class="ins-go" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">อ่าน ↗</a>` : ''}</div></article>`;
  }
  function hero(d) {
    const runs = d.runs || [], last = runs[runs.length - 1] || {};
    const h = last.hero || {}, items = d.items || [];
    const lead = items.find(i => i.id === h.item_id) || items.find(i => i.impact === 'high') || items[0];
    const sum = runs.flatMap(r => (r.digest && r.digest.summary) || []).slice(-3), todo = runs.flatMap(r => (r.digest && r.digest.todo) || []).slice(-3);
    if (!lead && !sum.length) return '';
    return `<section class="ins-hero">${img(h.image, h.art || 'cup', 'ins-himg')}<div class="ins-hbd">
      <div class="ins-tgs"><span class="ins-tg sum">สรุปวันนี้</span>${lead && IMPACT[lead.impact] ? `<span class="ins-tg ${lead.impact}">${IMPACT[lead.impact]}</span>` : ''}</div>
      ${sum.length ? `<ul class="ins-sum">${sum.map(s => `<li>${esc(s)}</li>`).join('')}</ul>` : `<h3>${esc(lead.title)}</h3>`}
      ${todo.length ? `<p class="ins-todo"><b>ควรทำ:</b> ${todo.map(esc).join(' · ')}</p>` : ''}</div></section>`;
  }
  function body() {
    const hdr = `<div class="ins-top"><div><div class="ins-date">${esc(thDay(I.day))}</div><div class="ins-sub">${I.data ? runLine(I.data) : ''}</div></div>
      <div class="ins-nav"><button type="button" data-a="insDay:-1" aria-label="วันก่อน">‹</button>${I.day !== bkk() ? '<button type="button" data-a="insDay:0">วันนี้</button>' : ''}<button type="button" data-a="insDay:1" aria-label="วันถัดไป"${I.day >= bkk() ? ' disabled' : ''}>›</button></div></div>
      <form class="ins-search" data-ins-search><input type="search" name="q" placeholder="ค้นข่าวเก่า เช่น โปรโมชั่น, Starbucks" value="${esc(I.q)}" aria-label="ค้นข่าวเก่า"><button type="submit">ค้นหา</button>${I.found ? '<button type="button" data-a="insClear">ล้าง</button>' : ''}</form>`;
    if (I.found) return hdr + `<p class="ins-sub">ผลค้นหา "${esc(I.q)}" ${I.found.length} ข่าว</p>` + (I.found.map(i => card(i)).join('') || '<p class="ins-empty">ไม่พบข่าว</p>');
    if (I.busy && !I.data) return hdr + '<p class="ins-empty">กำลังโหลดข่าว…</p>';
    if (I.err) return hdr + `<p class="note bad">${esc(I.err)}</p>`;
    const d = I.data || { runs: [], items: [] };
    if (!d.runs.length) return hdr + `<p class="ins-empty">ยังไม่มีรอบดึงข่าวของวันนี้ (ระบบดึงเอง 06:00 และ 18:00)</p>${I.day === bkk() ? '<p style="text-align:center"><button type="button" class="btn" data-a="insRun">ดึงข่าวตอนนี้</button></p>' : ''}`;
    const items = d.items || [];
    const of = k => items.filter(i => (i.category || 'other') === k);
    const head = (k, label, icn, n) => `<h3 class="ins-h ins-${k}">${ic(icn)}${esc(label)} <span>${n}</span></h3>`;
    const MAIN = CAT.filter(c => c[0] === 'amazon' || c[0] === 'product'), SIDE = CAT.filter(c => c[0] !== 'amazon' && c[0] !== 'product');
    const used = new Set(items.map(i => i.id)), pool = d.recent || [];
    const main = MAIN.map(([k, label, icn]) => {
      const l = of(k), c = cols(), gap = l.length ? (c - l.length % c) % c : c;
      const fill = takeRecent(pool, used, k, gap);
      const cards = l.map(big).concat(fill.map(x => oldCard(x)));
      for (let i = cards.length; i < (l.length ? l.length + gap : c); i++) cards.push(artCard(k, i));
      return head(k, label, icn, l.length) + `<div class="ins-big">${cards.join('')}</div>`;
    }).join('');
    const side = SIDE.map(([k, label, icn]) => {
      const l = of(k), fill = l.length ? [] : takeRecent(pool, used, k, 2);
      const body = l.length ? l.map(mini).join('') : fill.length ? fill.map(x => oldCard(x, true)).join('') : artCard(k, 0, true);
      return `<section class="ins-box">${head(k, label, icn, l.length)}${body}</section>`;
    }).join('');
    const skipped = d.runs.reduce((a, r) => a + (r.skipped || 0), 0);
    return hdr + `<div class="ins-cols"><div class="ins-main">${hero(d)}${weeklyCard(d.weekly)}${main}</div><aside class="ins-side">${side}${promoCal(d.promos)}</aside></div>` +
      `<p class="ins-foot">ข่าวที่เคยแสดงแล้ว / ซ้ำกัน ${skipped.toLocaleString('th-TH')} ข่าว ถูกข้ามไป ไม่แสดงซ้ำ</p>`;
  }
  /* Settings › Google API Key (Gemini ค้น Google ช่วยหาข่าว) — กุญแจส่งไปเซิร์ฟเวอร์ครั้งเดียว ไม่แสดงกลับ */
  function settingsBody() {
    const st = I.set;
    if (!st) return '<p class="ins-empty">กำลังโหลด…</p>';
    const when = t => { try { return new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Bangkok' }); } catch (_) { return ''; } };
    const last = st.last == null ? '' : typeof st.last === 'number' ? `รอบดึงข่าวล่าสุด: ได้ข่าวจาก Gemini ${st.last} ข่าว` : `รอบดึงข่าวล่าสุดมีปัญหา: ${esc(st.last)}`;
    return `<section class="ins-set"><div class="ins-st ${st.gemini ? 'on' : 'off'}">${ic('spark')}<div><b>${st.gemini ? 'เชื่อม Google Gemini แล้ว' : 'ยังไม่ได้เชื่อม Google Gemini'}</b>
        <p>${st.gemini ? `รุ่น ${esc(st.model || '')}${st.last_ok_at ? ' · ทดสอบผ่านเมื่อ ' + esc(when(st.last_ok_at)) : ''}` : 'ใส่กุญแจด้านล่าง แล้ว Gemini จะค้น Google หาข่าวเพิ่มให้ทุกรอบ (06:00 และ 18:00)'}</p>${last ? `<p>${last}</p>` : ''}</div></div>
      ${st.last_error ? `<p class="note bad">ทดสอบกุญแจครั้งล่าสุดไม่ผ่าน: ${esc(st.last_error)}</p>` : ''}
      <form class="ins-keyf" data-ins-gem><label>Google API Key (Gemini)</label><div><input type="password" name="k" autocomplete="off" placeholder="${st.gemini ? 'วางกุญแจใหม่เพื่อเปลี่ยน' : 'วางกุญแจที่คัดลอกมา'}"><button type="submit" class="btn primary">ทดสอบและบันทึก</button>${st.gemini ? '<button type="button" class="btn" data-a="insGemOff">เลิกเชื่อม</button>' : ''}</div>
        <p class="ins-sub">กุญแจเก็บที่เซิร์ฟเวอร์ ไม่แสดงบนหน้าจออีก · ระบบทดสอบกับ Google ก่อนบันทึก</p></form>
      <ol class="ins-how"><li>เปิด aistudio.google.com แล้วเข้าด้วยบัญชี Google</li><li>กด Get API key › Create API key</li><li>คัดลอกกุญแจ แล้ววางในช่องด้านบน กด "ทดสอบและบันทึก"</li></ol></section>`;
  }
  const settingsView = () => { setTimeout(async () => { try { I.set = await call({ action: 'settings' }); } catch (e) { I.set = null; toast(e.message); } const el = document.getElementById('ins-set-root'); if (el) el.innerHTML = settingsBody(); }, 0); return `<div id="ins-set-root" class="ins">${settingsBody()}</div>`; };
  const repaintSet = () => { const el = document.getElementById('ins-set-root'); if (el) el.innerHTML = settingsBody(); else paint(); };
  /* สรุปประจำสัปดาห์ (แนวโน้ม + วิเคราะห์ธุรกิจ · ทุกวันจันทร์ 06:33) */
  function weeklyCard(w) {
    if (!w || !w.data) return `<section class="ins-wk ins-wk-empty"><b>${ic('spark')} สรุปประจำสัปดาห์</b><span>ยังไม่มีสรุปของสัปดาห์นี้ (ระบบสรุปเองทุกวันจันทร์ 06:30)</span><button type="button" class="btn" data-a="insWeek">สรุปตอนนี้</button></section>`;
    const d = w.data, L2 = (t, l) => l && l.length ? `<div><h5>${esc(t)}</h5><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    return `<section class="ins-wk"><div class="ins-wk-h"><b>${ic('spark')} สรุปประจำสัปดาห์</b><span>สัปดาห์ของ ${esc(thShort(w.week_start))} · จาก ${Number(w.items) || 0} ข่าว</span></div>
      ${d.headline ? `<p class="ins-wk-hl">${esc(d.headline)}</p>` : ''}<div class="ins-wk-g">${L2('แนวโน้มตลาด', d.trends)}${L2('คู่แข่ง', d.competitors)}${L2('โปรที่น่าจับตา', d.promos)}${L2('สัปดาห์หน้าควรทำ', d.todo)}</div></section>`;
  }
  /* ปฏิทินโปร 30 วัน */
  function promoCal(list) {
    if (!list || !list.length) return '';
    return `<section class="ins-box"><h3 class="ins-h ins-promo">${ic('tag')}ปฏิทินโปร 30 วัน <span>${list.length}</span></h3><ul class="ins-cal">${list.map(p => `<li><span class="ins-cal-d">${esc(thShort(p.day))}</span><div>${okUrl(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.title)}</a>` : esc(p.title)}${p.promo_period ? `<small>ช่วงโปร: ${esc(p.promo_period)}</small>` : ''}</div></li>`).join('')}</ul></section>`;
  }
  function runLine(d) {
    const r = d.runs || []; if (!r.length) return '';
    const n = r.reduce((a, x) => a + (x.new_count || 0), 0), last = r[r.length - 1];
    return `รอบล่าสุด ${hhmm(last.finished_at || last.started_at)} · ข่าวใหม่ ${n} ข่าว${last.error ? ' · รอบล่าสุดมีปัญหา' : ''}`;
  }
  const view = () => { setTimeout(() => (I.data && I.data.day === I.day ? paint() : load(I.day || bkk())), 0); return '<div id="ins-root" class="ins"><p class="ins-empty">กำลังโหลดข่าว…</p></div>'; };

  defMod({ key: 'insight', mod: 'stock', label: 'INSIGHT-360', icon: 'insight', desc: 'ข่าวร้าน · สินค้า · โปรโมชั่น · คู่แข่ง', perm: ['insight360'], noBranch: true, view, summary: () => 'ข่าวประจำวัน',
    subs: [{ key: 'news', label: 'ข่าววันนี้', view }, { key: 'settings', label: 'Settings · Google API Key', view: settingsView }] });
  const at = GROUPS.findIndex(g => g[0] === 'Order System');
  GROUPS.splice(at >= 0 ? at + 1 : GROUPS.length, 0, ['INSIGHT-360', ['insight']]);
  NAV_ORDER.splice(0, NAV_ORDER.length, ...GROUPS.flatMap(g => g[1]));
  Object.assign(ACT, {
    insDay: a => { const n = Number(a); if (!n) return load(bkk()); const d = new Date(I.day + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); const s = d.toISOString().slice(0, 10); if (s <= bkk()) { I.found = null; load(s); } },
    insHide: async a => { try { await call({ action: 'hide' }, { action: 'hide', id: Number(a) }); if (I.data) I.data.items = I.data.items.filter(i => i.id !== Number(a)); if (I.found) I.found = I.found.filter(i => i.id !== Number(a)); paint(); toast('ซ่อนแล้ว · ระบบจะจำ และซ่อนข่าวแบบนี้ให้เองในรอบต่อไป'); } catch (e) { toast(e.message); } },
    insWeek: async (a, b) => { try { if (b) { b.disabled = true; b.textContent = 'กำลังสรุป… (ประมาณ 1 นาที)'; } const r = await call({ action: 'weekly' }, { action: 'weekly' }); if (!r.ok) toast('ยังสรุปไม่ได้ — ' + (r.note || 'ข่าวสัปดาห์นี้ยังน้อย')); I.data = null; load(I.day); } catch (e) { toast(e.message); if (b) { b.disabled = false; b.textContent = 'สรุปตอนนี้'; } } },
    insGemOff: async () => { if (!confirm('เลิกเชื่อม Gemini? (ข่าวจากแหล่งอื่นยังมาเหมือนเดิม)')) return; try { await call({ action: 'gemini' }, { action: 'gemini', clear: true }); I.set = await call({ action: 'settings' }); repaintSet(); } catch (e) { toast(e.message); } },
    insClear: () => { I.found = null; I.q = ''; paint(); },
    insRun: async () => { try { toast('กำลังดึงข่าว อาจใช้เวลา 1–2 นาที'); await call({ action: 'run' }, { action: 'run' }); load(bkk()); } catch (e) { toast(e.message); } },
  });
  document.addEventListener('submit', async e => {
    const g = e.target.closest && e.target.closest('[data-ins-gem]');
    if (g) {
      e.preventDefault(); const k = g.k.value.trim(); if (!k) return toast('ใส่กุญแจก่อน');
      const btn = g.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'กำลังทดสอบกับ Google…';
      try { await call({ action: 'gemini' }, { action: 'gemini', key: k }); g.k.value = ''; toast('เชื่อม Gemini แล้ว · รอบดึงข่าวถัดไปจะมีข่าวจาก Gemini'); }
      catch (x) { toast(x.message); }
      try { I.set = await call({ action: 'settings' }); } catch (_) { /* */ } repaintSet();
      return;
    }
    const f = e.target.closest && e.target.closest('[data-ins-search]'); if (!f) return;
    e.preventDefault(); I.q = f.q.value.trim(); if (!I.q) return;
    try { I.found = (await call({ action: 'search', q: I.q })).items; paint(); } catch (x) { toast(x.message); }
  });
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (document.getElementById('ins-root') && I.data) paint(); }, 250); });
  window.INSIGHT360 = { isOwner, art, ART };
})();
