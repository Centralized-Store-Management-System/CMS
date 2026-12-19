// INSIGHT-360 (19 ธ.ค. 2569): อ่าน RSS · กันซ้ำ (ลิงก์ + หัวข่าวคล้ายกัน) · จัดหมวดสำรอง · รูปปกสุ่มรายวัน · ผล AI · หน้าเว็บ Owner เท่านั้น
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const tmp = join(mkdtempSync(join(tmpdir(), 'ins-')), 'logic.mjs');
writeFileSync(tmp, readFileSync('supabase/functions/insight-api/logic.js', 'utf8'));
const L = await import(tmp);
let ok = 0, bad = 0;
const t = (n, c, x) => { if (c) { ok++; console.log('✓', n); } else { bad++; console.log('✗', n, x ?? ''); } };

const bing = `<rss><channel><item><title>คาเฟ่ อเมซอน เปิดตัว &quot;เมนูใหม่&quot; หน้าหนาว</title>
<link>http://www.bing.com/news/apiclick.aspx?ref=FexRss&amp;aid=&amp;tid=1&amp;url=https%3a%2f%2fwww.example.co.th%2fnews%2f1%3futm_source%3dbing&amp;c=1</link>
<description>เริ่มขายสัปดาห์หน้า &lt;b&gt;ทุกสาขา&lt;/b&gt;</description><pubDate>Fri, 19 Dec 2026 01:00:00 GMT</pubDate>
<News:Source>ข่าวไทย</News:Source><News:Image>https://img.example.com/a.jpg</News:Image></item>
<item><title>ไม่มีลิงก์</title><link>javascript:alert(1)</link></item></channel></rss>`;
const b = L.parseRss(bing, 'bing');
t('อ่าน RSS ของ Bing: ลิงก์จริงจาก url=', b.length === 1 && b[0].url.startsWith('https://www.example.co.th/news/1'), b[0] && b[0].url);
t('ถอดรหัส &quot; และตัดแท็กใน description', b[0].title.includes('"เมนูใหม่"') && b[0].snippet === 'เริ่มขายสัปดาห์หน้า ทุกสาขา', b[0].snippet);
t('รูปข่าว + แหล่งข่าว + เวลา', b[0].image === 'https://img.example.com/a.jpg' && b[0].source === 'ข่าวไทย' && b[0].published === '2026-12-19T01:00:00.000Z');
t('ลิงก์ที่ไม่ใช่ http(s) ถูกทิ้ง', !b.some(x => x.url.startsWith('javascript')));
const g = L.parseRss('<item><title>Starbucks ขึ้นราคา - ไทยรัฐ</title><link>https://news.google.com/rss/articles/abc</link><source url="https://thairath.co.th">ไทยรัฐ</source><pubDate>Fri, 19 Dec 2026 02:00:00 GMT</pubDate></item>', 'google');
t('Google News: ตัดชื่อสำนักข่าวท้ายหัวข่าว', g[0].title === 'Starbucks ขึ้นราคา' && g[0].source === 'ไทยรัฐ', g[0] && g[0].title);

t('ลิงก์มาตรฐาน: ตัด utm / www / # / ท้าย /', L.normUrl('http://WWW.Example.co.th/news/1/?utm_source=x&b=2#top') === 'https://example.co.th/news/1?b=2', L.normUrl('http://WWW.Example.co.th/news/1/?utm_source=x&b=2#top'));
t('ลิงก์เดียวกันจาก 2 แหล่ง = ค่าเดียวกัน', L.normUrl('https://example.co.th/a?fbclid=1') === L.normUrl('https://www.example.co.th/a'));
const a1 = L.normTitle('คาเฟ่ อเมซอน เปิดตัวเมนูใหม่หน้าหนาว 2 เมนู'), a2 = L.normTitle('"คาเฟ่ อเมซอน" เปิดตัวเมนูใหม่ หน้าหนาว 2 เมนู!'), a3 = L.normTitle('สตาร์บัคส์ปรับราคาเครื่องดื่ม');
t('หัวข่าวเรื่องเดียวกัน (ต่างวรรค/เครื่องหมาย) = เหมือน', L.similarity(a1, a2) >= L.SIMILAR, L.similarity(a1, a2));
t('หัวข่าวคนละเรื่อง = ไม่เหมือน', L.similarity(a1, a3) < 0.3, L.similarity(a1, a3));
t('findCluster คืนข่าวเดิม / null', L.findCluster(a2, [{ id: 7, title_norm: a3 }, { id: 9, title_norm: a1 }]) === 9 && L.findCluster(a3, [{ id: 9, title_norm: a1 }]) === null);
const now = Date.parse('2026-12-19T12:00:00Z');
t('ข่าวเก่ากว่า 3 วันไม่เอา · ไม่มีวันที่ = เอา', L.tooOld('2026-12-15T00:00:00Z', now) && !L.tooOld('2026-12-18T00:00:00Z', now) && !L.tooOld(null, now));

t('จัดหมวดสำรอง: โปร', L.guessCategory('สตาร์บัคส์ ซื้อ 1 แถม 1') === 'promo');
t('จัดหมวดสำรอง: เมนูใหม่ Café Amazon', L.guessCategory('คาเฟ่ อเมซอน เปิดตัวเมนูใหม่') === 'product');
t('จัดหมวดสำรอง: คู่แข่ง', L.guessCategory('อินทนิล ขยายสาขา') === 'competitor');
t('จัดหมวดสำรอง: Café Amazon ทั่วไป', L.guessCategory('Cafe Amazon ร่วมมือชุมชน') === 'amazon');
t('จัดหมวดสำรอง: ไม่ตรงอะไร = หมวดของคำค้น', L.guessCategory('ราคาเมล็ดกาแฟโลกสูงขึ้น', 'other') === 'other');

const items = [{ id: 1, image_url: 'https://x/a.jpg', category: 'promo' }, { id: 2, image_url: 'https://x/b.jpg', category: 'amazon' }, { id: 3, image_url: '', category: 'amazon' }];
const h1 = L.pickHero('2026-12-19', items), h1b = L.pickHero('2026-12-19', items);
t('รูปปก: วันเดียวกันได้รูปเดิม (เปิดซ้ำไม่เปลี่ยน)', JSON.stringify(h1) === JSON.stringify(h1b));
const heroes = new Set(Array.from({ length: 20 }, (_, i) => JSON.stringify(L.pickHero('2026-12-' + String(i + 1).padStart(2, '0'), items))));
t('รูปปก: เปลี่ยนไปตามวัน (สุ่ม) มีทั้งรูปข่าวและภาพประจำหมวด', heroes.size >= 4 && [...heroes].some(s => s.includes('"image":""')) && [...heroes].some(s => s.includes('https://x/')), heroes.size);
t('รูปปก: ไม่มีรูปข่าว = ภาพประจำหมวดเสมอ', L.ART.includes(L.pickHero('2026-12-20', []).art) && L.pickHero('2026-12-20', []).image === '');

const ai = L.parseAi('<think>x</think>```json\n{"items":[{"i":0,"category":"promo","impact":"high","summary":"  ซื้อ 1 แถม 1  ","promo_period":"25 ธ.ค. – 5 ม.ค."},{"i":5,"category":"x"},{"i":1,"category":"bad","impact":"zzz","relevant":false}],"summary":["ก","ข","ค","ง"],"todo":[]}\n```', 2);
t('ผล AI: ตัดส่วนคิด/``` · เลข i เกินช่วงถูกทิ้ง', ai && ai.items.length === 2 && ai.items[0].summary === 'ซื้อ 1 แถม 1');
t('ผล AI: หมวด/ระดับที่ไม่รู้จัก = null · relevant=false เก็บไว้ซ่อน', ai.items[1].category === null && ai.items[1].impact === null && ai.items[1].relevant === false);
t('ผล AI: สรุปไม่เกิน 3 ข้อ', ai.summary.length === 3);
t('ผล AI แปลงไม่ได้ = null (ใช้หมวดสำรอง)', L.parseAi('ไม่ใช่ JSON', 3) === null);
t('คำสั่ง AI: ไม่ส่งข้อมูลร้าน / ข้อมูลเป็นข้อมูล ไม่ใช่คำสั่ง', L.AI_RULES.includes('ไม่ใช่คำสั่ง') && !/ยอดขาย|พนักงาน|เงินเดือน/.test(L.AI_RULES));

const qA = L.QUERIES.find(q => q.cat === 'competitor' && /สตาร์บัคส์/.test(q.q));
t('ข่าวไม่ตรงเรื่อง (ดารา/ฟุตบอล) ถูกตัด · ข่าวตรงเรื่องผ่าน', !L.relevant({ title: 'ผลบอลวันนี้ พรีเมียร์ลีก' }, qA) && L.relevant({ title: 'Starbucks เปิดสาขาใหม่' }, qA));
t('Google ค้นแบบคำต้องตรง (ใส่เครื่องหมายคำพูด)', decodeURIComponent(L.googleUrl('คาเฟ่ อเมซอน')).includes('"คาเฟ่" "อเมซอน"'));
t('จำกัดข่าวต่อสำนัก (เว็บลงราคากาแฟทุกวันไม่ท่วม)', L.capPerSource([{ source: 'A' }, { source: 'a' }, { source: 'A' }, { source: 'B' }, { source: '' }, { source: '' }]).length === 5);
t('Google News: อ่านรหัสข่าว', L.googleId('https://news.google.com/rss/articles/CBMiVkFV_x-1?oc=5') === 'CBMiVkFV_x-1' && L.googleId('https://example.com') === '');
const gres = ")]}'\n\n" + JSON.stringify([["wrb.fr", "Fbv4je", JSON.stringify(["garturlres", "https://www.prachachat.net/a/1", 1]), null, null, null, "generic"]]);
t('Google News: อ่านลิงก์จริงจากคำตอบ · อ่านไม่ได้ = ว่าง', L.googleDecodeParse(gres) === 'https://www.prachachat.net/a/1' && L.googleDecodeParse('oops') === '');
t('Google News: คำขอมีรหัส/ts/sg', /garturlreq.*ID1.*,123,.*SG/.test(decodeURIComponent(L.googleDecodeBody('ID1', '123', 'SG'))));
const ai2 = L.parseAi('{"items":[{"i":0,"category":"competitor"},{"i":1,"category":"competitor","same_as":0},{"i":2,"same_as":5}]}', 3);
t('AI รวมข่าวเหตุการณ์เดียวกันที่หัวข่าวต่างกัน (same_as ชี้ข่าวก่อนหน้าเท่านั้น)', ai2.items[1].same_as === 0 && ai2.items[2].same_as === null && ai2.items[0].same_as === null);
t('ผล AI: ตัดคำอังกฤษ (mid impact) ออก · คำสั่งให้เขียนไทยล้วน', L.parseAi('{"items":[],"summary":["Café Amazon เปิดเมนูใหม่ (mid impact)."]}', 0).summary[0] === 'Café Amazon เปิดเมนูใหม่.' && L.AI_RULES.includes('ภาษาไทยล้วน'));
const hT = [L.normTitle('ผลบอลพรีเมียร์ลีกคืนนี้ แมนยู ชนะ')];
t('เรียนรู้: หัวข่าวคล้ายที่เคยกด "ไม่เกี่ยว" = ซ่อนเอง', L.learnHide({ norm: L.normTitle('ผลบอลพรีเมียร์ลีก คืนนี้ แมนยูชนะขาด'), source: 'A' }, hT, new Set()) === 'title');
t('เรียนรู้: สำนักที่ถูกซ่อนบ่อย = ซ่อน · ข่าวอื่นไม่โดน', L.learnHide({ norm: 'x', source: ' Spam.com ' }, [], new Set(['spam.com'])) === 'source' && L.learnHide({ norm: L.normTitle('คาเฟ่ อเมซอน เปิดสาขาใหม่'), source: 'B' }, hT, new Set(['spam.com'])) === '');
const wk = L.parseWeekly('```json\n{"headline":"ราคาเมล็ดกาแฟขึ้น (high impact)","trends":["ก","ข","ค","ง","จ"],"competitors":[],"todo":["1","2","3","4"]}\n```');
t('สรุปสัปดาห์: อ่าน JSON · ตัดคำอังกฤษ · จำกัดจำนวนข้อ', wk && wk.headline === 'ราคาเมล็ดกาแฟขึ้น' && wk.trends.length === 4 && wk.todo.length === 3 && wk.promos.length === 0);
t('สรุปสัปดาห์: ผลเสีย = null', L.parseWeekly('ขอโทษ') === null && L.parseWeekly('{}') === null);
t('สรุปสัปดาห์: วันจันทร์ของสัปดาห์', L.weekStart('2026-12-19') === '2026-12-14' && L.weekStart('2026-12-14') === '2026-12-14' && L.weekStart('2026-12-20') === '2026-12-14');
t('แจ้งเตือน: ไม่มีหัวข่าว/ชื่อคนบนหน้าจอล็อก', L.alertText(2).body.includes('2 ข่าว') && !/http/.test(L.alertText(2).body));
const NEWS_HTML = '<html><script id="__NEXT_DATA__" type="application/json">' + JSON.stringify({ props: { pageProps: {
  cloudfrontEndpoint: 'https://www.cafe-amazon.com/static',
  newsCategories: [{ title: 'โปรโมชัน', article_category_id: 28 }, { title: 'ข่าวสาร', article_category_id: 30 }],
  newsAllList: [{ slug: 'Iced-Premium-Matcha', title: 'ใหม่! พรีเมียมมัทฉะ', categoryId: 0, image: '/images/a.png', content: '<p>มัทฉะ <b>แท้</b></p>', published_at: '2025-11-09T17:00:00.000Z' },
    { slug: 'LEED&TREES', title: 'อาคารสีเขียว', categoryId: 30, image: 'https://cdn.x/b.jpg', content: '' }],
  newsList: [{ slug: 'LEED&TREES', title: 'ซ้ำ', categoryId: 30 }, { slug: 'Iced-Premium-Matcha', title: 'ใหม่! พรีเมียมมัทฉะ', categoryId: 28 }],
  productMenu: [{ category_name: 'เครื่องดื่ม', sub_categories: [{ category_name: 'กาแฟ', products: [{ product_id: 255, name: 'เอสเปรสโซ', name_secondary: 'Espresso', option: 'ร้อน', image: '/images/e.jpg' }, { name: 'ไม่มีรหัส' }] }] }],
  cafeAtHomeList: [{ slug: 'Capsule-Indonesia', title: 'Coffee Capsule Indonesia', image: '/images/c.png', content: '<p>สูตร</p>' }] } } }) + '</script></html>';
const pp = L.nextData(NEWS_HTML);
const on = L.officialNews(pp);
t('เว็บทางการ: อ่านข้อมูลในหน้า (__NEXT_DATA__) · ข่าวซ้ำในหลายรายการนับครั้งเดียว', pp && on.length === 2, on.length);
t('เว็บทางการ: หมวดจริงจาก newsList (newsAllList ให้ 0) · โปรโมชัน = promo · ลิงก์ /news-update/slug (เข้ารหัส &)', on[0].category === 'promo' && on[0].kind === 'promo' && on[1].url === 'https://www.cafe-amazon.com/news-update/LEED%26TREES');
t('เว็บทางการ: รูปใต้ /static · รูปเต็มลิงก์ใช้ตามเดิม · ตัดแท็ก', on[0].image === 'https://www.cafe-amazon.com/static/images/a.png' && on[1].image === 'https://cdn.x/b.jpg' && on[0].snippet === 'มัทฉะ แท้');
const op = L.officialProducts(pp), oh = L.officialHome(pp);
t('เว็บทางการ: ผลิตภัณฑ์ทุกหมวดย่อย (ไม่มีรหัสทิ้ง) · Café at Home', op.length === 1 && op[0].ext === 'product:255' && op[0].title === 'เอสเปรสโซ (Espresso)' && op[0].snippet.includes('กาแฟ') && oh.length === 1 && oh[0].url.endsWith('/cafe-at-home/Capsule-Indonesia'));
t('เว็บทางการ: หน้าไม่มีข้อมูล/เสีย = ว่าง ไม่ล้ม', L.nextData('<html></html>') === null && L.officialNews(null).length === 0 && L.officialProducts(null).length === 0);
t('เว็บทางการ: อ่านครบ 3 แท็บ', L.OFFICIAL_PAGES.join() === '/news-update,/products,/cafe-at-home');
const fn = readFileSync('supabase/functions/insight-api/index.ts', 'utf8');
t('ฟังก์ชัน: ดูข่าว/ซ่อน/สั่งดึง ต้องเป็น Owner', /await owner\(req\);[\s\S]*action === "day"/.test(fn) && fn.includes('d.role !== "owner"'));
t('ฟังก์ชัน: รอบอัตโนมัติตรวจกุญแจจากฐานข้อมูล', fn.includes('private.insight_cron') && fn.includes('cron !== k.key'));
t('ฟังก์ชัน: ข่าวที่เคยเห็นแล้วไม่บันทึกซ้ำ (url_hash + on conflict)', fn.includes('url_hash = any(') && fn.includes('on conflict (url_hash) do nothing'));
t('ฟังก์ชัน: ส่งข่าว 7 วันก่อนไว้เติมช่องว่าง (ไม่นับเป็นข่าวใหม่)', fn.includes('r.day < $1::date and r.day >= $1::date - 7') && fn.includes('recent, weekly'));
t('ฟังก์ชัน: ปุ่มไม่เกี่ยว = hidden_by owner · แจ้งเตือนผ่าน cms_notify (พลาดไม่ล้มรอบ)', fn.includes("hidden_by = 'owner' where id") && fn.includes("private.cms_notify('owner'") && fn.includes('notes.alert = "แจ้งเตือนไม่สำเร็จ"'));
t('ฟังก์ชัน: กดดึงเองได้ไม่เกิน 1 ครั้ง / 10 นาที', fn.includes("interval '10 minutes'"));
const mig = readFileSync('supabase/migrations/20261219_insight360.sql', 'utf8');
const migP = readFileSync('supabase/migrations/20261219_insight360_plus.sql', 'utf8');
t('สรุปสัปดาห์: ตาราง + ตั้งเวลาวันจันทร์ 06:33', migP.includes('create table if not exists insight.weekly') && migP.includes("'33 23 * * 0'"));
t('ฐานข้อมูล: schema insight ปิดสิทธิ์คนนอก · url_hash unique', /revoke all on schema insight from public, anon, authenticated/.test(mig) && /url_hash text not null unique/.test(mig));
t('ฐานข้อมูล: ดึงข่าว 06:03 / 18:03 เวลาไทย', mig.includes("'3 23 * * *'") && mig.includes("'3 11 * * *'"));

const js = readFileSync('js/insight-360.js', 'utf8');
t('หน้าเว็บ: เมนูใช้สิทธิ์ที่ไม่มีใครมี (Owner เท่านั้น)', js.includes("perm: ['insight360']"));
t('หน้าเว็บ: ข้อความจากเว็บข่าวผ่าน esc ทุกช่อง', ['it.title', 'it.summary', 'it.source', 'it.promo_period', 'it.url'].every(k => js.includes('esc(' + k)) && !/\$\{it\.(title|summary|source)\}/.test(js));
t('หน้าเว็บ: ลิงก์/รูปรับเฉพาะ https · เปิดแท็บใหม่แบบ noopener', js.includes("/^https:\\/\\//i") && js.includes('rel="noopener noreferrer"') && js.includes('referrerpolicy="no-referrer"'));
t('หน้าเว็บ: รูปเสีย = ภาพประจำหมวด', js.includes('onerror="this.remove()"') && js.includes("art(fallback, 'ins-art')"));
t('ฟังก์ชัน: รอบแรกเก็บของเดิม ไม่นับเป็นข่าวใหม่ · ไม่มี Gemini แล้ว', fn.includes('before > 0') && !/gemini/i.test(fn.replace(/เลิกใช้ Gemini/, '')));
t('หน้าเว็บ: ไม่มีเมนูตั้งค่ากุญแจ · มีกล่องเว็บไซต์ทางการ', !js.includes('Google API Key') && js.includes('officialBox(d.official)'));
t('หน้าเว็บ: ภาพประจำหมวดตรงกับเซิร์ฟเวอร์', L.ART.every(k => new RegExp('\\b' + k + ': \\[').test(js)));
const css = readFileSync('css/insight-360.css', 'utf8');
t('รูปปกเล็กลง (มือถือ 96px) · จอคอม 2 คอลัมน์', /\.ins-himg\{height:96px\}/.test(css) && /grid-template-columns:minmax\(0,1\.85fr\) minmax\(300px,1fr\)/.test(css));
const html = readFileSync('index.html', 'utf8');
t('index.html โหลด js + css (มีเลขเวอร์ชัน)', /js\/insight-360\.js\?v=/.test(html) && /css\/insight-360\.css\?v=/.test(html));
t('ไม่ใช้ชื่อ Café Amazon บนชื่อเมนู', /label: 'INSIGHT-360'/.test(js));
console.log(`ผ่าน ${ok} / ${ok + bad}`);
if (bad) process.exit(1);
