// ตัวตรวจหน้าตา (ใช้ใน Playwright): หา "ตัวหนังสืออ่านไม่ออก" (สีตัวอักษรกลืนกับพื้น) และ "ตัวหนังสือล้นกรอบ"
// คืนค่า [{kind, sel, text, ratio|over}] — ไม่แก้หน้าเว็บ อ่านอย่างเดียว
(() => {
  const parse = c => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  // พื้นจริงใต้ element: ไล่ขึ้นไปจนเจอพื้นทึบ · ถ้าเจอรูปพื้นหลัง/gradient ก่อน = ตัดสินไม่ได้ (ข้าม)
  const bgOf = el => {
    const layers = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      const c = parse(cs.backgroundColor);
      if (c && c.a > 0) { layers.push(c); if (c.a >= .99) break; }
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) base = mix(layers[i], base);
    return base;
  };
  const visible = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < .35) return false; } return true; };
  const selOf = el => { const p = []; for (let e = el, i = 0; e && e.nodeType === 1 && i < 4; e = e.parentElement, i++) p.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return p.join(' > '); };
  const out = [], seen = new Set();
  const root = document.querySelector('.modal:not([hidden])') || document.body;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.nodeValue.trim(); if (!t || t.length < 1) continue;
    const el = n.parentElement; if (!el || seen.has(el) || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE)$/.test(el.tagName)) continue;
    seen.add(el); if (!visible(el)) continue;
    if (el.closest('input:disabled,button:disabled,[aria-disabled="true"],.vh,.sr-only')) continue;
    const cs = getComputedStyle(el), fg = parse(cs.color); if (!fg || fg.a < .4) continue;
    if (cs.webkitTextFillColor && parse(cs.webkitTextFillColor)?.a === 0) continue;   // ตัวหนังสือแบบ gradient
    const bg = bgOf(el);
    if (bg) { const r = ratio(mix(fg, bg), bg); const big = parseFloat(cs.fontSize) >= 18 || (parseFloat(cs.fontSize) >= 14 && +cs.fontWeight >= 700); if (r < (big ? 2.6 : 3)) out.push({ kind: 'contrast', sel: selOf(el), text: t.slice(0, 40), ratio: +r.toFixed(2), fg: cs.color }); }
    // ล้นกรอบ: ข้อความกว้างกว่ากล่องที่มีเส้นขอบ/พื้น (ปุ่ม ชิป ตัวเลือก แท็บ)
    const box = el.closest('button,.btn,label,.chip,.tchip,.status,.tabs a,.seg button,.days label,.pill,.tab');
    if (box && root.contains(box)) {
      const bc = getComputedStyle(box), b = box.getBoundingClientRect();
      if (bc.whiteSpace !== 'normal' || bc.overflow !== 'visible' || parseFloat(bc.borderTopWidth) > 0 || (parse(bc.backgroundColor)?.a || 0) > 0) {
        const rg = document.createRange(); rg.selectNodeContents(n); const tr = rg.getBoundingClientRect();
        const over = Math.max(b.left - tr.left, tr.right - b.right);
        const edged = parseFloat(bc.borderLeftWidth) > 0 || (parse(bc.backgroundColor)?.a || 0) > .05;
        // ล้นกรอบ (>2px) หรือ ชิดขอบจนตัวหนังสือแตะเส้น (<2px) ในกล่องที่มีเส้นขอบ/พื้น
        if (tr.width > 0 && (over > 2 || (edged && over > -2 && box.tagName !== 'A'))) out.push({ kind: over > 2 ? 'overflow' : 'cramped', sel: selOf(box), text: t.slice(0, 40), over: Math.round(over) });
      }
    }
  }
  return out;
})()
