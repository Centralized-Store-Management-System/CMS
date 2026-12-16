// ชื่อใน Finance ตามชื่อล่าสุดของ CMS (16 ธ.ค. 2569) · deno run --allow-read tests/finance/name_sync_test.ts
import { cmsName, syncDisplayName } from "../../supabase/functions/finance-api/name-sync.ts";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
let calls = 0, bad = false;
const sql = ((..._a: unknown[]) => { calls++; if (bad) throw new Error("db"); return Promise.resolve([]); }) as never;
ok("ตัดช่องว่าง · ยาวไม่เกิน 120", cmsName({ name: "  Authority_Pae  " }) === "Authority_Pae" && cmsName({ name: "x".repeat(200) }).length === 120);
ok("ชื่อเดิม = ไม่เขียนฐานข้อมูล", (await syncDisplayName(sql, "owner", "Authority_Pae", { name: "Authority_Pae" })) === "Authority_Pae" && calls === 0);
ok("CMS ไม่มีชื่อ = คงชื่อเดิม", (await syncDisplayName(sql, "owner", "Owner", { name: "" })) === "Owner" && calls === 0);
ok("ชื่อเปลี่ยน = อัปเดต + ใช้ชื่อใหม่", (await syncDisplayName(sql, "owner", "Owner", { name: "Authority_Pae" })) === "Authority_Pae" && calls === 1);
bad = true;
ok("ฐานข้อมูลพลาด = ยังเข้า Finance ได้ (ชื่อเดิม)", (await syncDisplayName(sql, "owner", "Owner", { name: "New" })) === "Owner");
const auth = await Deno.readTextFile(new URL("../../supabase/functions/finance-api/auth.ts", import.meta.url));
ok("authenticate เรียกทุกครั้ง", /row\.display_name = await syncDisplayName\(sql as never, actorRef, row\.display_name, me\)/.test(auth));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
