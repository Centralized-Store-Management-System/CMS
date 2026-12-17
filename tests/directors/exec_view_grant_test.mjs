// Executive Access: เมนูดูอย่างเดียว (Accounting › P&L) ต้องขึ้นตามที่ Owner เปิด (17 ธ.ค. 2569)
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('✓', m); } else { fail++; console.log('✗', m); } };
const src = readFileSync(new URL('../../js/exec-access.js', import.meta.url), 'utf8');

async function run(keys, perms) {
  const MODS = [
    { key: 'acct', perm: ['sales', 'pnl'], subs: [{ key: 'sales', perm: ['sales'] }, { key: 'pnlm', perm: ['pnl'] }] },
    { key: 'dash', perm: ['dash'] },
  ];
  const S = { token: 't', me: { role: 'verifier', uid: 'u1', perms: perms.slice() } };
  const routes = [['cms.acct', '#acct'], ['cms.acct.sales', '#acct/sales'], ['cms.acct.pnlm', '#acct/pnlm'], ['cms.dash', '#dash']];
  const ctx = {
    S, MODS, console, location: { hash: '' }, document: { getElementById: () => null },
    window: { AMZ_API: 'https://x.supabase.co/functions/v1/backoffice', addEventListener() {} },
    fetch: async () => ({ json: async () => ({ ok: true, data: { grp: 'fin', keys, routes } }) }),
    App: { shellReady: false, render() {} },
  };
  ctx.window.addEventListener = () => {}; ctx.addEventListener = () => {};
  vm.createContext(ctx);
  vm.runInContext(src.replace(/window\.addEventListener/g, 'addEventListener'), ctx);
  ctx.App.render();
  await new Promise(r => setTimeout(r, 10));
  return ctx;
}

let c = await run(['cms.acct', 'cms.acct.pnlm', 'cms.dash'], ['payroll']);
ok(c.S.me.perms.includes('pnl'), 'เปิด Monthly P&L → หน้าเว็บมีสิทธิ์ดู pnl (เมนู Accounting ขึ้น)');
ok(!c.S.me.perms.includes('sales') && !c.S.me.perms.includes('dash'), 'ไม่เติม sales / dash (หน้าที่เซิร์ฟเวอร์ยังไม่ให้ Controller)');
c.S.me.perms = ['payroll']; c.App.render();
ok(c.S.me.perms.includes('pnl'), 'Refresh โหลด S.me ใหม่ → เติมสิทธิ์ดูกลับก่อนวาดเมนู');

c = await run(['cms.dash'], ['payroll']);
ok(!c.S.me.perms.includes('pnl'), 'Owner ปิด Accounting → ไม่มี pnl (เมนูไม่ขึ้น)');

c = await run(['cms.acct', 'cms.acct.pnlm'], ['payroll']);
c.S.me = { role: 'staff', perms: ['payroll'] }; c.App.render();
ok(!c.S.me.perms.includes('pnl'), 'ไม่ใช่ Controller → ไม่เติมอะไร');

console.log(`ผ่าน ${pass} / ${pass + fail}`);
process.exit(fail ? 1 : 0);
