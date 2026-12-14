-- ตรวจความถูกต้องทางบัญชีอัตโนมัติ (14 ธ.ค. 2569 · เจ้าของร้าน: Accounting Validation)
-- private.finance_findings() ต่อท้ายตัวกวาดใน iam_auto_cycle → Owner › IT Monitor
-- คำนวณใหม่อย่างมากชั่วโมงละครั้ง (เก็บผลใน private.fin_check_state) — รอบซิงก์ทุกนาทีไม่หนักขึ้น
-- อ่านอย่างเดียว ไม่แก้ข้อมูลบัญชี · ข้อที่พบต้องให้คนแก้ผ่าน Finance (ใบปรับปรุง / ยกเลิกแล้วออกใหม่)

create table if not exists private.fin_check_state (id int primary key default 1 check (id = 1), findings jsonb not null default '[]'::jsonb, at timestamptz);
insert into private.fin_check_state (id) values (1) on conflict do nothing;
revoke all on private.fin_check_state from public, anon, authenticated;

create or replace function private.finance_findings_compute() returns jsonb
language sql stable set search_path = '' as $$
  with je as (
    select j.id, j.journal_number, j.total_debit, j.total_credit, round(sum(l.debit), 2) d, round(sum(l.credit), 2) c
    from finance.journal_entries j join finance.journal_lines l on l.journal_entry_id = j.id
    where j.status in ('posted', 'reversed') group by 1
  ), doc as (
    select d.id, d.document_number, d.status, d.document_type, d.subtotal, d.vat_total, d.wht_total, d.grand_total,
      round(sum(l.line_total), 2) ls, round(sum(coalesce(l.vat_amount, 0)), 2) lv, round(sum(coalesce(l.wht_amount, 0)), 2) lw
    from finance.documents d join finance.document_lines l on l.document_id = d.id where d.status <> 'voided' group by 1
  ), hdr as (
    select a.account_code, a.account_name, round(sum(l.debit - l.credit), 2) bal, count(distinct j.id) n
    from finance.journal_lines l join finance.journal_entries j on j.id = l.journal_entry_id and j.status in ('posted', 'reversed')
    join finance.chart_of_accounts a on a.id = l.account_id and a.allow_post = false and a.account_type = 'expense'
    group by 1, 2 having round(sum(l.debit - l.credit), 2) <> 0
  )
  select coalesce(jsonb_agg(f), '[]'::jsonb) from (
    select jsonb_build_object('level', 'danger', 'code', 'FIN_JE_UNBALANCED', 'title', 'สมุดรายวันไม่สมดุล (เดบิต ≠ เครดิต)',
      'detail', count(*) || ' รายการ: ' || string_agg(journal_number || ' D' || d || ' C' || c, ', '), 'action', 'แจ้งผู้ดูแลระบบ — ห้ามแก้ข้อมูลเอง') f
    from je where d <> c or d <> total_debit or c <> total_credit having count(*) > 0
    union all
    select jsonb_build_object('level', 'danger', 'code', 'FIN_TB_UNBALANCED', 'title', 'งบทดลองไม่สมดุล',
      'detail', 'เดบิต − เครดิต = ' || round(sum(d) - sum(c), 2), 'action', 'แจ้งผู้ดูแลระบบ') f
    from je having round(sum(d) - sum(c), 2) <> 0
    union all
    select jsonb_build_object('level', 'danger', 'code', 'FIN_DOC_TOTALS', 'title', 'ยอดรวมเอกสารไม่ตรงกับรายการย่อย',
      'detail', count(*) || ' ใบ: ' || string_agg(document_number, ', '), 'action', 'แจ้งผู้ดูแลระบบ') f
    from doc where subtotal <> ls or vat_total <> lv or wht_total <> lw or grand_total <> round(subtotal + vat_total - wht_total, 2) having count(*) > 0
    union all
    select jsonb_build_object('level', 'danger', 'code', 'FIN_DOC_JOURNAL', 'title', 'เอกสารลงบัญชีแล้วแต่สมุดรายวันหาย / ซ้ำ',
      'detail', count(*) || ' ใบ: ' || string_agg(document_number, ', '), 'action', 'แจ้งผู้ดูแลระบบ') f
    from doc where status = 'posted' and (select count(*) from finance.journal_entries j where j.source_document_id = doc.id and j.source_payment_id is null and j.status = 'posted') <> 1
    having count(*) > 0
    union all
    select jsonb_build_object('level', 'danger', 'code', 'FIN_VOID_POSTED', 'title', 'เอกสารที่ยกเลิกแล้วยังมีสมุดรายวันลงบัญชีอยู่',
      'detail', count(*) || ' ใบ: ' || string_agg(d.document_number, ', '), 'action', 'กลับรายการสมุดรายวันของเอกสารนั้นใน Finance') f
    from finance.documents d where d.status = 'voided' and exists (select 1 from finance.journal_entries j where j.source_document_id = d.id and j.status = 'posted')
    having count(*) > 0
    union all
    select jsonb_build_object('level', 'danger', 'code', 'FIN_OVERPAID', 'title', 'จ่ายเงินเกินยอดเอกสาร',
      'detail', count(*) || ' ใบ: ' || string_agg(document_number, ', '), 'action', 'ตรวจรายการจ่ายเงินใน Finance') f
    from (select d.document_number, d.grand_total, (select coalesce(sum(p.amount), 0) from finance.payments p where p.document_id = d.id and p.status in ('pending', 'approved', 'paid')) paid
      from finance.documents d where d.status <> 'voided') x where paid > grand_total + 0.01 having count(*) > 0
    union all
    select jsonb_build_object('level', 'warning', 'code', 'FIN_HEADER_POSTED', 'title', 'มียอดค่าใช้จ่ายค้างอยู่ที่หัวข้อหมวด (ไม่ใช่รหัสย่อย)',
      'detail', string_agg(account_code || ' ' || account_name || ' ' || to_char(bal, 'FM999,999,990.00') || ' บาท (' || n || ' รายการ)', ', '),
      'action', 'Finance › สมุดรายวัน: ทำใบปรับปรุง เครดิตหัวหมวด / เดบิตรหัสย่อยที่ถูกต้อง') f
    from hdr having count(*) > 0
    union all
    -- ไม่ตรวจ "บรรทัดไม่มีรหัส/5900" ที่นี่ — Monthly P&L มีรายการ "ไม่ระบุหมวด" ให้ Finance จัดประเภทอยู่แล้ว (ไม่ทำซ้ำ)
    select jsonb_build_object('level', 'warning', 'code', 'FIN_WHT_NO_CERT', 'title', 'หัก ณ ที่จ่ายแล้วแต่ยังไม่มีหนังสือรับรอง 50 ทวิ',
      'detail', count(*) || ' ใบ: ' || string_agg(d.document_number || ' (' || d.wht_total || ')', ', '),
      'action', 'เปิดคำขอใน Finance › ค่าใช้จ่าย แล้วกด "สร้างหนังสือหัก ณ ที่จ่าย" ให้ผู้รับเงิน') f
    from finance.documents d where d.status <> 'voided' and d.wht_total > 0
      and not exists (select 1 from finance.wht_certificates c where c.document_id = d.id and c.status = 'active') having count(*) > 0
    union all
    select jsonb_build_object('level', 'warning', 'code', 'FIN_WHT_CERT_DIFF', 'title', 'ภาษีในหนังสือ 50 ทวิ ไม่เท่ายอดหักในเอกสาร',
      'detail', count(*) || ' ใบ: ' || string_agg(c.cert_number || ' ' || c.total_tax || ' / ' || d.wht_total, ', '),
      'action', 'ตรวจว่าเคลียร์ยอดจริงต่างจากที่ขอหรือไม่ · ถ้าผิดให้แก้หนังสือ (Finance › 50 ทวิ › แก้ไข)') f
    from finance.wht_certificates c join finance.documents d on d.id = c.document_id
    where c.status = 'active' and abs(c.total_tax - d.wht_total) > 0.01 having count(*) > 0
    union all
    select jsonb_build_object('level', 'warning', 'code', 'FIN_PAYROLL_UNCHECKED', 'title', 'เงินเดือนลงบัญชีโดยไม่ผ่าน Finance ตรวจ',
      'detail', count(*) || ' รายการ: ' || string_agg(journal_number, ', '), 'action', 'ตรวจย้อนหลังที่ Finance › เอกสารประกอบเงินเดือน') f
    from finance.journal_entries where source_type = 'payroll' and status = 'posted' and checked_by is null and posted_at >= '2026-12-13T17:00:00Z'
    having count(*) > 0
  ) x
$$;
revoke all on function private.finance_findings_compute() from public, anon, authenticated;

-- ใช้ผลที่เก็บไว้ ถ้าเก่ากว่า 1 ชั่วโมงค่อยคำนวณใหม่ · ผิดพลาดไม่ทำให้รอบซิงก์ล้ม
create or replace function private.finance_findings() returns jsonb
language plpgsql set search_path = '' as $$
declare s record; r jsonb;
begin
  select findings, at into s from private.fin_check_state where id = 1;
  if s.at is not null and s.at > now() - interval '1 hour' then return s.findings; end if;
  begin
    r := private.finance_findings_compute();
  exception when others then
    r := jsonb_build_array(jsonb_build_object('level', 'warning', 'code', 'FIN_CHECK_ERROR', 'title', 'ตรวจความถูกต้องทางบัญชีไม่สำเร็จ', 'detail', left(sqlerrm, 300), 'action', 'แจ้งผู้ดูแลระบบ'));
  end;
  update private.fin_check_state set findings = r, at = now() where id = 1;
  return r;
end $$;
revoke all on function private.finance_findings() from public, anon, authenticated;

-- ต่อท้ายตัวกวาด (แบบเดียวกับ security_findings)
do $$
declare d text;
begin
  d := pg_get_functiondef('private.iam_auto_cycle'::regproc);
  if position('finance_findings' in d) > 0 then return; end if;
  d := replace(d, '|| private.security_findings()', '|| private.security_findings() || private.finance_findings()');
  if position('finance_findings' in d) = 0 then raise exception 'iam_auto_cycle: แทรกไม่สำเร็จ'; end if;
  execute d;
end $$;
