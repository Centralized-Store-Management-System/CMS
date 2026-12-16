-- Vendor lookup foundation (uses existing finance.partners master table).
-- Search values are normalized to digits so tax IDs and phone numbers can be entered
-- with or without spaces, dashes, or a leading plus sign.
create index if not exists finance_partners_company_tax_id_digits_idx
  on finance.partners (
    company_id,
    (regexp_replace(coalesce(tax_id, ''), '[^0-9]', '', 'g')) text_pattern_ops
  )
  where tax_id is not null;

create index if not exists finance_partners_company_phone_digits_idx
  on finance.partners (
    company_id,
    (regexp_replace(coalesce(phone, ''), '[^0-9]', '', 'g')) text_pattern_ops
  )
  where phone is not null;
