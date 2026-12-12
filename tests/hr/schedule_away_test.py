# ไปช่วยสาขาอื่น: ทุกหน้าจอ + พิมพ์ + Excel ต้องเห็น (เจ้าของร้านเจอ 12 ธ.ค. 2569: ย้ายสาขาแล้วตารางไม่มีเครื่องหมาย)
# ข้อมูลชุดเดียว: แถวตารางงานที่สาขา ≠ สาขาประจำ → สาขาต้นทาง "→สาขา" · สาขาปลายทาง "มาช่วยจากสาขาอื่น"
# ฝั่งฐานข้อมูล (ย้ายสาขาแล้วตารางย้ายตาม) ทดสอบด้วย supabase/migrations/20261212_transfer_moves_schedule.sql + tests/hr/transfer_schedule_test.mjs
exec(open(__file__.replace('schedule_away_test.py', 'ui_test.py')).read().split("urllib.request.urlopen('http://127.0.0.1:8798/reset')")[0])
urllib.request.urlopen('http://127.0.0.1:8798/reset')
SETUP = """(()=>{const m=S.month||today().slice(0,7), d=m+'-11';
  if(!S.t.branches.some(b=>b.code==='B0002')) S.t.branches.push({id:'b2',code:'B0002',name:'สาขาเกาะ',active:true,status:'เปิด'});
  const e=S.t.employees.find(x=>x.id==='E2'); e.branch='B0001';
  S.t.schedule=S.t.schedule.filter(r=>!(r.empId==='E2'&&r.date===d));
  S.t.schedule.push({id:d+'_E2',date:d,empId:'E2',branch:'B0002',shift:'M'});
  S.rev=(S.rev||0)+1; return {m,d,name:shortName(e)};})()"""
with sync_playwright() as p:
    b = p.chromium.launch()
    c, pg = ctx(p, b, 'tok_owner', path='css/app.css')
    c.route(SUPA + 'hr-position-api**', lambda r: r.fulfill(status=200, headers={'content-type': 'application/json', 'access-control-allow-origin': '*'}, body='{"ok":true,"positions":[],"departments":[]}'))
    pg.goto(BASE + 'index.html#sched'); pg.wait_for_timeout(3500)
    info = pg.evaluate(SETUP)
    # 1) Roster สาขาต้นทาง
    pg.evaluate("S.branch='B0001'; App.render()"); pg.wait_for_timeout(1200)
    cell = pg.evaluate("""(d=>{const td=[...document.querySelectorAll('#view td')].find(t=>(t.getAttribute('title')||t.dataset.tip||'').includes('11')&&t.closest('tr')&&/Don|E2/.test(t.closest('tr').innerText)&&t.className.includes('away'));return td?{cls:td.className,txt:td.innerText}:null})()""")
    away = pg.evaluate("[...document.querySelectorAll('#view .away')].map(x=>x.innerText.replace(/\\s+/g,' ')).slice(0,5)")
    ok('Roster สาขาต้นทาง: ช่องวันไปช่วยมีเครื่องหมาย →B0002', any('→B0002' in a for a in away), away)
    # 2) Roster สาขาปลายทาง
    pg.evaluate("S.branch='B0002'; App.render()"); pg.wait_for_timeout(1200)
    txt = pg.inner_text('#view')
    ok('Roster สาขาปลายทาง: มีแถวคนมาช่วย "จากสาขา…"', ('จาก' + pg.evaluate("branchName('B0001')")) in txt and info['name'] in txt, txt[:400])
    # 3) พิมพ์ / PDF + Excel ใช้ spBuild ชุดเดียวกัน
    src = pg.evaluate(f"""(()=>{{const R=spBuild('B0001','{info['m']}'), rows=R.groups.flatMap(g=>g.rows), r=rows.find(x=>x.nick==='{info['name']}'||x.first.includes('{info['name']}')||true&&x.cells[10]&&x.cells[10].k==='away');
       return r?r.cells[10]:null}})()""")
    ok('พิมพ์/Excel สาขาต้นทาง: วันที่ 11 = "→B0002" (ช่องสีเทา)', src and src['k'] == 'away' and src['t'] == '→B0002', src)
    dst = pg.evaluate(f"""(()=>{{const R=spBuild('B0002','{info['m']}'), g=R.groups.find(x=>x.name==='มาช่วยจากสาขาอื่น');
       return g?{{n:g.rows.length,pos:g.rows[0].pos,c:g.rows[0].cells[10]}}:null}})()""")
    ok('พิมพ์/Excel สาขาปลายทาง: กลุ่ม "มาช่วยจากสาขาอื่น" วันที่ 11 = รหัสกะ (M)', dst and dst['n'] >= 1 and dst['c']['t'] == 'M' and dst['pos'].startswith('จาก'), dst)
    with c.expect_page() as pi: pg.evaluate(f"spPrint([spBuild('B0001','{info['m']}'), spBuild('B0002','{info['m']}')])")
    w = pi.value; w.wait_for_timeout(1200); doc = w.inner_text('body'); w.close()
    ok('หน้าพิมพ์ (PDF): มี →B0002 และ "มาช่วยจากสาขาอื่น"', '→B0002' in doc and 'มาช่วยจากสาขาอื่น' in doc, doc[:300])
    c.close(); b.close()
ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
if not all(R): raise SystemExit(1)
