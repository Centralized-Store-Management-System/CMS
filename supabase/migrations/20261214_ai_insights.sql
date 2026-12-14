-- ผลวิเคราะห์ค่าใช้จ่ายด้วย AI (Accounting › Cost Insights · 14 ธ.ค. 2569) — เก็บไว้ดูย้อนหลัง · ใช้ผ่าน finance-api เท่านั้น
create table if not exists finance.ai_insights (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references finance.companies(id),
  created_by text not null,
  created_at timestamptz not null default now(),
  months int not null,
  question text,
  answer text not null,
  model text,
  data_points int
);
create index if not exists ai_insights_company_idx on finance.ai_insights (company_id, created_at desc);
alter table finance.ai_insights enable row level security;
revoke all on finance.ai_insights from public, anon, authenticated;
