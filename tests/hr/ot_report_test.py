# Payroll › OT Report: แท็บย่อย · ตัวเลขตรงกับหน้าเงินเดือน · จัดตามแผนก · ข้อเตือน 36 ชม./สัปดาห์ + อัตราต่ำกว่า 1.5 เท่า
# · เปิดรายการรายครั้ง · Excel (4 แผ่น + สูตร SUM) · PDF ทางการ (เอกสารลับ + ช่องลงนาม) · ไม่มีสิทธิ์ payroll = ไม่เห็น
import json, os, tempfile, urllib.request
from playwright.sync_api import sync_playwright
import openpyxl
SUPA='https://ytxbnqosenolojifeikf.supabase.co/functions/v1/'
R=[]; ERR=[]
def ok(n,c,x=''): R.append(bool(c)); print(('✓ ' if c else '✗ ')+n, '' if c else x)
D1,D2='11111111-0000-0000-0000-000000000001','11111111-0000-0000-0000-000000000002'
POS={'ok':True,'departments':[{'id':D1,'name':'Store Operations'},{'id':D2,'name':'HR'}],'sync':[],'permissions':[],
     'positions':[{'id':'aaaaaaaa-0000-0000-0000-000000000001','position_code':'MANAGER','name_th':'ผู้จัดการร้าน','status':'active','department_id':D1},
                  {'id':'aaaaaaaa-0000-0000-0000-000000000002','position_code':'BARISTA','name_th':'บาริสต้า','status':'active','department_id':D1}]}
# E2 (บาริสต้า): จ.–ส. สัปดาห์เดียวกัน วันละ 390 นาที = 39 ชม. (เกิน 36) · E1 (ผู้จัดการ รายเดือน 20,000): 2 ชม. อนุมัติลดเหลือ 1 ชม. · E3: รออนุมัติ
SEED_OT = """(()=>{const m=S.month, d=n=>m+'-'+String(n).padStart(2,'0');
 const first=new Date(m+'-01T00:00:00'); let mon=1+((8-first.getDay())%7); if(mon>21) mon-=7;
 const L=[]; for(let i=0;i<6;i++) L.push({id:'o'+i,empId:'E2',branch:'B0001',date:d(mon+i),startTime:'17:00',endTime:'23:30',minutes:390,otOk:'',reason:'ปิดร้านดึก',status:'อนุมัติ',decidedBy:'สมชาย'});
 L.push({id:'o9',empId:'E1',branch:'B0001',date:d(3),startTime:'18:00',endTime:'20:00',minutes:120,otOk:60,reason:'ตรวจนับสต็อก',status:'อนุมัติ',decidedBy:'Owner',decideNote:'อนุมัติ 1 ชม.'});
 L.push({id:'o10',empId:'E3',branch:'B0001',date:d(2),startTime:'18:00',endTime:'19:00',minutes:60,otOk:'',reason:'',status:'รออนุมัติ'});
 S.t.otreq=L; App.render();})()"""
def ctx(p, tok, dl=None):
    b=p.chromium.launch(); c=b.new_context(viewport={'width':1366,'height':900}, service_workers='block', accept_downloads=True)
    # ข้อมูลตัวอย่างอิงเดือน ธ.ค. 2569 (วันที่ 3 = พฤหัสบดี) → ตรึงนาฬิกาเบราว์เซอร์ ไม่ให้ล้มเมื่อขึ้นเดือน/ปีใหม่ (ล้ม 1 ม.ค. 2570)
    c.clock.set_fixed_time('2026-12-20T05:00:00Z')
    c.route(SUPA+'backoffice**', lambda r: r.fulfill(response=r.fetch(url=r.request.url.replace(SUPA+'backoffice','http://127.0.0.1:8798/functions/v1/backoffice'))))
    c.route(SUPA+'*-api**',lambda r:r.fulfill(status=403,body='{"ok":false}',headers={'access-control-allow-origin':'*'}))
    c.route(SUPA+'hr-position-api**',lambda r:r.fulfill(status=200,body=json.dumps(POS),headers={'access-control-allow-origin':'*','content-type':'application/json'}))
    c.route('**/fonts.g*/**',lambda r:r.abort())
    # ExcelJS: ในเครื่องที่ออกเน็ตไม่ได้ ใช้ไฟล์ในเครื่อง (EXCELJS_LOCAL) · บน GitHub Actions โหลดจาก cdnjs ตามปกติ
    loc=os.environ.get('EXCELJS_LOCAL')
    if loc and os.path.exists(loc): c.route('**/exceljs.min.js',lambda r:r.fulfill(path=loc,headers={'content-type':'application/javascript'}))
    pg=c.new_page(); pg.on('pageerror',lambda e:ERR.append(str(e)[:200]))
    pg.goto('http://localhost:8767/css/app.css'); pg.evaluate(f"localStorage.clear();sessionStorage.setItem('amz.tok','{tok}')")
    return b,c,pg
urllib.request.urlopen('http://127.0.0.1:8798/reset')
with sync_playwright() as p:
    b,c,pg=ctx(p,'tok_owner')
    pg.goto('http://localhost:8767/index.html#hr/emp'); pg.wait_for_timeout(3500)   # โหลดตำแหน่ง (แผนก)
    pg.goto('http://localhost:8767/index.html#pay/ot'); pg.wait_for_timeout(1500); pg.evaluate(SEED_OT); pg.wait_for_timeout(800)
    tabs=pg.evaluate("[...document.querySelectorAll('#view nav.tabs a')].map(a=>a.textContent.trim())")
    ok('Payroll มีแท็บย่อย Payroll | OT Report | Manage OT', tabs==['Payroll','OT Report','Manage OT'], tabs)
    want=pg.evaluate("Math.round(calcPayroll(S.month).reduce((s,r)=>s+num(r.otMin),0)/60*100)/100")
    pay=pg.evaluate("Math.round(calcPayroll(S.month).reduce((s,r)=>s+num(r.otPay),0)*100)/100")
    k=pg.inner_text('.otr-k')
    ok('ชั่วโมง OT ตรงกับหน้าเงินเดือน (40 ชม.)', want==40 and '40 ชม.' in k, (want,k[:80]))
    ok('ค่า OT ตรงกับหน้าเงินเดือน', f'{pay:,.2f}' in k, (pay,k))
    ok('รออนุมัติ 1 เรื่อง', '1 เรื่อง' in k)
    dh=pg.evaluate("[...document.querySelectorAll('.otr-dh td')].map(t=>t.textContent)")
    ok('ตารางจัดกลุ่มตามแผนก', dh==['Store Operations'], dh)
    al=pg.inner_text('.otr-g')
    ok('ข้อเตือน: OT เกิน 36 ชม./สัปดาห์', 'เกิน 36 ชม./สัปดาห์' in al and 'หญิง' in al, al[:300])
    ok('ข้อเตือน: อัตรา OT ต่ำกว่า 1.5 เท่า (ผู้จัดการรายเดือน)', 'ต่ำกว่า 1.5 เท่า' in al and 'ชาย' in al)
    ok('ข้อเตือน: อนุมัติลดชั่วโมง', 'อนุมัติลดชั่วโมง 1 ครั้ง' in al)
    an=pg.inner_text('.otr-an')
    ok('วิเคราะห์: ช่วงพีค 2 ชม. จากข้อมูลจริง (17:00–19:00)', 'ช่วงพีค 17:00–19:00' in an, an[:300])
    ok('วิเคราะห์: วันที่มี OT มากสุด = พฤหัสบดี · เริ่มบ่อย 17:00', 'พฤหัสบดี 7.5 ชม.' in an and 'มักเริ่มเวลา 17:00' in an, an[:400])
    ok('วิเคราะห์: ตารางวัน × ชั่วโมง (พฤ 18:00 = 2 ชม.)', pg.evaluate("(()=>{const t=document.querySelector('.otr-heat'); const hs=[...t.querySelectorAll('thead th')].map(x=>x.textContent); const r=[...t.querySelectorAll('tbody tr')].find(x=>x.querySelector('th').textContent==='พฤ'); return r.children[hs.indexOf('18')].textContent})()")=='2')
    ok('นาฬิกา 24 ชม. + คาดการณ์ 8 สัปดาห์', pg.locator('.otr-clock path').count()>0 and pg.locator('.otr-fc li').count()>0)
    hh=pg.evaluate("[...document.querySelectorAll('.otr-col')].map(c=>Math.round(c.getBoundingClientRect().height))")
    ok('การ์ดสองฝั่งสูงเท่ากัน', len(hh)==2 and abs(hh[0]-hh[1])<=2, hh)
    pg.click('.otr-r[data-a="otOpen:E2"]'); pg.wait_for_timeout(400)
    ok('กดชื่อ → เห็นรายการรายครั้ง 6 ครั้ง', pg.locator('.otr-sub .otr-in tr').count()==7)
    ok('ปุ่ม Excel / PDF ขึ้น · ไม่มีปุ่มสลิปเงินเดือนในแท็บนี้', pg.locator('#rx-bar [data-rx="xlsx"]').count()==1 and pg.locator('#ps-bar').count()==0)
    with pg.expect_download() as d: pg.click('#rx-bar [data-rx="xlsx"]')
    path=os.path.join(tempfile.mkdtemp(),'ot.xlsx'); d.value.save_as(path)
    wb=openpyxl.load_workbook(path)
    ok('Excel: แผ่นปก + 4 แผ่นงาน', wb.sheetnames==['ข้อมูลรายงาน','สรุปตามแผนก','สรุปรายคน','รายการ OT','ข้อเตือน'], wb.sheetnames)
    ws=wb['สรุปรายคน']; last=ws.max_row
    ok('Excel: ยอดรวมเป็นสูตร SUM', str(ws.cell(last,9).value).startswith('=SUM('), ws.cell(last,9).value)
    with c.expect_page() as np: pg.click('#rx-bar [data-rx="pdf"]')
    doc=np.value; doc.wait_for_load_state(); t=doc.inner_text('body')
    ok('PDF: หัวเรื่อง + เอกสารลับ + ช่องลงนาม HR', 'รายงานการทำงานล่วงเวลา (OT)' in t and 'เอกสารลับ' in t and 'ผู้จัดทำ (HR)' in t, t[:200])
    doc.close()
    pg.select_option('[data-otf="status"]','รออนุมัติ'); pg.wait_for_timeout(400); pg.click('.otr-r[data-a="otOpen:E3"]'); pg.wait_for_timeout(300)
    ok('ตัวกรองสถานะ: รออนุมัติ → เห็นคำขอที่รอ', 'รออนุมัติ' in pg.inner_text('.otr-sub'))
    pg.goto('http://localhost:8767/index.html#pay'); pg.wait_for_timeout(1200)
    ok('แท็บ Payroll เดิมยังทำงาน (มีปุ่มสลิป)', pg.locator('#ps-bar').count()==1 or 'สลิป' in pg.inner_text('#view'))
    b.close()
    b,c,pg=ctx(p,'tok_staff'); pg.goto('http://localhost:8767/index.html#pay/ot'); pg.wait_for_timeout(3000)
    ok('ไม่มีสิทธิ์ payroll → ไม่เห็นเมนู Payroll / OT Report', pg.locator('#nav a[href="#pay"]').count()==0 and pg.locator('.otr').count()==0); b.close()
    ok('ไม่มี error', not ERR, ERR[:3])
print(f'ผ่าน {sum(R)} / {len(R)}')
