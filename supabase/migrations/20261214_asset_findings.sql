-- ข้อตรวจสินทรัพย์ถาวร → IT Monitor (ต่อท้าย private.finance_findings · คำนวณชั่วโมงละครั้ง · อ่านอย่างเดียว · 14 ธ.ค. 2569)
--  FA_GL_COST_DIFF      ยอดบัญชี 1500 ≠ ราคาทุนในทะเบียน (สินทรัพย์ที่ซื้อและยังไม่ตัดจำหน่าย) — ทะเบียนกับบัญชีต้องตรงกัน
--  FA_EXPENSE_CANDIDATE ซื้อของ ≥ เกณฑ์แต่ลงเป็นค่าใช้จ่าย 5603 (อุปกรณ์ชิ้นเล็ก) และยังไม่ขึ้นทะเบียน
--  FA_DISPOSAL_STALE    แจ้งตัดจำหน่ายค้างตรวจ/อนุมัติเกิน 7 วัน
--  FA_REPLACE_PENDING   อนุมัติตัดจำหน่ายแล้ว ต้องซื้อทดแทน แต่ยังไม่ขึ้นทะเบียนของทดแทนเกิน 30 วัน
create or replace function private.asset_findings() returns jsonb
language sql stable set search_path = '' as $$
  with gl as (
    select j.company_id, round(sum(l.debit - l.credit), 2) bal
    from finance.journal_lines l join finance.journal_entries j on j.id = l.journal_entry_id and j.status in ('posted', 'reversed')
    join finance.chart_of_accounts a on a.id = l.account_id and a.account_code = '1500' group by 1
  ), reg as (
    select company_id, round(sum(cost), 2) cost, count(*) n from finance.fixed_assets where source = 'purchase' and status <> 'disposed' group by 1
  ), th as (select company_id, cap_threshold from finance.asset_settings)
  select coalesce(jsonb_agg(f), '[]'::jsonb) from (
    select jsonb_build_object('level', 'warning', 'code', 'FA_GL_COST_DIFF', 'title', 'ยอดบัญชีสินทรัพย์ (1500) ไม่ตรงกับทะเบียนสินทรัพย์',
      'detail', 'บัญชี 1500 = ' || to_char(coalesce(g.bal, 0), 'FM999,999,990.00') || ' · ทะเบียน = ' || to_char(coalesce(r.cost, 0), 'FM999,999,990.00') || ' บาท (' || coalesce(r.n, 0) || ' รายการ)'
        || coalesce(' · ใบปรับปรุงขึ้นทะเบียนรออนุมัติ ' || (select count(*) from finance.journal_entries x where x.company_id = c.id and x.source_key like 'fa-cap:%' and x.status = 'pending_review') || ' รายการ', ''),
      'action', 'อนุมัติใบปรับปรุง fa-cap ที่ Finance › อนุมัติ · หรือขึ้นทะเบียนสินทรัพย์ที่ลงบัญชี 1500 แล้วแต่ยังไม่อยู่ในทะเบียน') f
    from finance.companies c left join gl g on g.company_id = c.id left join reg r on r.company_id = c.id
    where abs(coalesce(g.bal, 0) - coalesce(r.cost, 0)) > 1
    union all
    select jsonb_build_object('level', 'warning', 'code', 'FA_EXPENSE_CANDIDATE', 'title', 'ซื้อของราคาถึงเกณฑ์สินทรัพย์ แต่ลงเป็นค่าใช้จ่าย (5603)',
      'detail', count(*) || ' รายการ: ' || string_agg(d.document_number || ' ' || to_char(l.line_total, 'FM999,999,990.00'), ', '),
      'action', 'Finance › สินทรัพย์ถาวร › ขึ้นทะเบียน แล้วเลือกเอกสารซื้อนั้น (ระบบสร้างใบปรับปรุงย้ายเป็นสินทรัพย์ให้)') f
    from finance.documents d join finance.document_lines l on l.document_id = d.id join th on th.company_id = d.company_id
    where d.status in ('approved', 'posted') and l.account_code = '5603' and l.line_total >= th.cap_threshold and d.document_date >= current_date - 365
      and not exists (select 1 from finance.fixed_assets a where a.source_document_id = d.id) having count(*) > 0
    union all
    select jsonb_build_object('level', 'warning', 'code', 'FA_DISPOSAL_STALE', 'title', 'แจ้งตัดจำหน่ายสินทรัพย์ค้างเกิน 7 วัน',
      'detail', count(*) || ' รายการ: ' || string_agg(a.asset_code || case when x.status = 'reported' then ' (รอ Finance ตรวจ)' else ' (รอ Owner อนุมัติ)' end, ', '),
      'action', 'Finance › สินทรัพย์ถาวร › รอดำเนินการ') f
    from finance.asset_disposals x join finance.fixed_assets a on a.id = x.asset_id
    where x.status in ('reported', 'checked') and x.reported_at < now() - interval '7 days' having count(*) > 0
    union all
    select jsonb_build_object('level', 'warning', 'code', 'FA_REPLACE_PENDING', 'title', 'อนุมัติตัดจำหน่ายแล้ว ต้องซื้อทดแทน แต่ยังไม่ขึ้นทะเบียนของทดแทนเกิน 30 วัน',
      'detail', count(*) || ' รายการ: ' || string_agg(a.asset_code || ' ' || a.name, ', '),
      'action', 'ซื้อแล้ว: Finance › สินทรัพย์ถาวร › รอดำเนินการ › ขึ้นทะเบียนของทดแทน · ไม่ซื้อแล้ว: แจ้ง Finance') f
    from finance.asset_disposals x join finance.fixed_assets a on a.id = x.asset_id
    where x.status = 'approved' and x.replace_needed and x.replacement_asset_id is null and x.approved_at < now() - interval '30 days' having count(*) > 0
  ) z
$$;
revoke all on function private.asset_findings() from public, anon, authenticated;

create or replace function private.finance_findings() returns jsonb
language plpgsql set search_path = '' as $$
declare s record; r jsonb;
begin
  select findings, at into s from private.fin_check_state where id = 1;
  if s.at is not null and s.at > now() - interval '1 hour' then return s.findings; end if;
  begin
    r := private.finance_findings_compute() || private.asset_findings();
  exception when others then
    r := jsonb_build_array(jsonb_build_object('level', 'warning', 'code', 'FIN_CHECK_ERROR', 'title', 'ตรวจความถูกต้องทางบัญชีไม่สำเร็จ', 'detail', left(sqlerrm, 300), 'action', 'แจ้งผู้ดูแลระบบ'));
  end;
  update private.fin_check_state set findings = r, at = now() where id = 1;
  return r;
end $$;
revoke all on function private.finance_findings() from public, anon, authenticated;
update private.fin_check_state set at = null where id = 1;   -- คำนวณใหม่รอบถัดไป
