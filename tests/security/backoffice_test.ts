// backoffice security.ts — deno run --allow-env --quiet tests/security/backoffice_test.ts
import { lineSigOk, parseSecrets, ipHash, loginFailed } from "../../supabase/functions/backoffice/security.ts";
import { createHmac } from "node:crypto";
let fail = 0, total = 0; const ok = (n: string, c: boolean) => { total++; console.log((c ? "✓ " : "✗ ") + n); if (!c) fail++; };
const body = '{"destination":"U1","events":[{"type":"message"}]}', sec = "abc123secret", sig = createHmac("sha256", sec).update(body).digest("base64");
ok("ลายเซ็นถูก → ผ่าน", lineSigOk(body, sig, [sec]));
ok("หลาย OA: ตรงกับ OA ใดก็ผ่าน", lineSigOk(body, sig, parseSecrets(" other , " + sec)));
ok("ข้อความถูกแก้ → ไม่ผ่าน", !lineSigOk(body.replace("message", "postback"), sig, [sec]));
ok("ไม่มีลายเซ็น → ไม่ผ่าน", !lineSigOk(body, "", [sec]));
ok("secret ผิด → ไม่ผ่าน", !lineSigOk(body, sig, ["wrong"]));
ok("ไม่มี secret → ไม่ผ่าน (index.ts จะไม่เรียกตอนยังไม่ตั้ง)", !lineSigOk(body, sig, []));
ok("parseSecrets ว่าง = []", parseSecrets(undefined).length === 0 && parseSecrets(" , ").length === 0);
ok("ipHash ไม่มี IP จริงในผล + คงที่", ipHash("1.2.3.4, 5.6.7.8", "s") === ipHash("1.2.3.4", "s") && !ipHash("1.2.3.4", "s").includes("1.2.3.4") && ipHash("1.2.3.4", "s") !== ipHash("1.2.3.5", "s"));
ok("loginFailed: JSONP/JSON ok:false", loginFailed('cb12({"ok":false,"error":"x"})') && loginFailed('{"ok":false}') && loginFailed(' { "ok" : false }'));
ok("loginFailed: สำเร็จ / ok:false ซ้อนข้างใน ไม่นับ", !loginFailed('cb({"ok":true,"d":{"ok":false}})') && !loginFailed('{"ok":true}'));
console.log(`ผ่าน ${total - fail} / ${total}`);
if (fail) Deno.exit(1);
