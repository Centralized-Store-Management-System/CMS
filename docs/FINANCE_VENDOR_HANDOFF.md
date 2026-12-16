# Finance Vendor Master — Handoff to Claude

Updated: 16 December 2026

## Reference

- Repository: `Centralized-Store-Management-System/CMS`
- Branch: `feature/finance-vendor-master-lookup`
- Pull request: #242 — https://github.com/Centralized-Store-Management-System/CMS/pull/242
- Supabase project: `ytxbnqosenolojifeikf`
- Applied migration: `20261216065415_finance_vendor_lookup_indexes`
- Migration file: `supabase/migrations/20261216065415_finance_vendor_lookup_indexes.sql`

## Important architecture decision

**Do not create a second Vendor table.** Production already has `finance.partners`, which is the current master data table for customer/vendor/combined partners. It already stores:

- `partner_type` — `vendor`, `customer`, `both`, etc.
- `display_name`, `legal_name`
- `tax_id`, `branch_number`
- `phone`, `email`
- `address` (JSONB)
- `default_wht_type`, `default_wht_rate`
- `is_active`

It is already connected to `finance.documents.partner_id` and `finance.payments.partner_id` by foreign keys. The current production table had zero records when inspected, so Vendor master data is ready to be populated.

## Foundation completed in this PR

1. Added indexes for digit-normalized tax ID and phone lookups in Production. The indexes were verified in `pg_indexes`.
2. Updated `finance-api?action=partners` search to match display/legal name, normalized tax ID, and normalized phone prefix. Formatting characters are ignored for numeric lookup.
3. Renamed the existing Finance submenu item to **ฐานข้อมูล Vendor** while retaining the existing `#fin/partners` route.
4. Made the Vendor directory open with `partner_type=vendor` selected by default (the query also includes `both` records).
5. Made new records default to partner type `vendor`.
6. Updated the cache-busting versions for the Finance embed/admin module.

This is a foundation only. No Finance API deployment was done and no merge was performed.

## Claude — continue from here

Complete the user-facing vendor lookup/autofill across these workflows without duplicating master data:

1. Expense / bill / withdrawal request: search vendor by tax ID or phone, select the matching record, then populate name, legal name, tax ID, branch number, phone, email, address, and default WHT settings where appropriate.
2. Payment and disbursement forms: carry the selected `partner_id` and vendor details from the linked document; for standalone transactions, allow vendor lookup.
3. Income / receipt forms: support customer lookup using the same partner master table (customer or both).
4. Expense receipt / VAT invoice entry: allow lookup by tax ID or phone and prefill vendor details. Keep document-specific invoice number/date/branch fields editable and do not overwrite user-entered invoice facts.
5. Keep existing links to `finance.documents.partner_id` and `finance.payments.partner_id`; use `partner_id` as the stable relationship, not copied vendor names as the only identity.
6. Preserve manual override when no master record exists. Offer create-new Vendor from the form when no result is found.
7. If multiple matches are returned (especially by phone), present choices; do not silently select the first result.
8. Enforce company scoping and existing Finance permissions on every API action. Do not expose `finance.partners` directly to anon/authenticated clients.
9. Check duplicate tax ID + branch before saving. Do not impose a unique phone constraint; phone numbers may be shared.
10. Add tests for lookup normalization (formatted/unformatted tax ID and phone), company isolation, multiple matches, and autofill while preserving invoice-specific values.

## Files changed in the branch

- `supabase/migrations/20261216065415_finance_vendor_lookup_indexes.sql`
- `supabase/functions/finance-api/admin.ts`
- `modules/finance/js/fin-pages-admin.js`
- `modules/finance/js/fin-core.js`
- `modules/finance/finance.html`
- `js/finance-embed.js`
- `index.html`

## Guardrails

- Do not merge this PR without the owner's approval.
- Do not deploy `finance-api` until the lookup/autofill tests pass.
- Do not build a separate `finance.vendors` table unless the owner explicitly changes the data-model decision.

## Claude — 16 ธ.ค. 2569 (ทำต่อแล้ว)
- **เคลียร์ (ตารางใบเสร็จ)**: พิมพ์ชื่อ / เลขภาษี / เบอร์โทร → เลือกร้านจากฐานข้อมูล Vendor → เติมชื่อ เลขภาษี สาขา **ที่อยู่** ให้เอง (ที่อยู่ล็อก แก้ที่ฐานข้อมูล Vendor) · หลายรายการ = ให้เลือกเอง · กรอกเอง = ช่องที่อยู่ (เต็มรูปต้องมี) → `findVendor` เก็บลงฐานข้อมูล Vendor ให้ครั้งต่อไปดึงได้ · ไม่ทับเลขที่/วันที่ใบกำกับ
- **ใบกำกับใบเดียว** (เอกสารมีหัก ณ ที่จ่าย): กรอกเลขภาษี 13 หลัก → ดึงสาขา + ที่อยู่ (ชื่อเติมเฉพาะเมื่อยังว่าง)
- **Dashboard Vendor** (`#fin/vendor-dash` · `finance-api?action=vendor-insights` · `vendor-insights.ts`): มูลค่าสูงสุด · รายการเยอะสุด · การ์ดสินค้า/รายการที่ซื้อเยอะสุดต่อผู้ขาย · นับเฉพาะปิดงานแล้ว · ยอดก่อน VAT · Owner / ผู้อนุมัติ / บัญชี / Controller
- ยังไม่ทำ (ข้อ 2–3 เดิม): ค้นหา Vendor ในฟอร์มรับ–จ่ายเงิน และลูกค้าในฟอร์มรายรับ
