-- Controller CMS permissions are department-scoped (owner-confirmed 16 Dec 2026).
-- Finance and HR workflows share payroll duties; the finance application permissions
-- remain controlled by their separate application_key='finance' rows.
-- DIR_FIN keeps only its CMS verifier identity and payroll workflow access.
-- DIR_HR keeps its CMS verifier identity plus HR, payroll, time/leave and scheduling.
-- CMS system/account management, approval-flow administration, IT, deletion, store
-- operations and order/catalog permissions remain Owner-only or with their existing roles.
-- The policy is applied only to active CMS templates for the two Controller positions.

with controller_cms_allowlist(position_code, allowed_codes) as (
  values
    ('DIR_FIN', array['role:verifier', 'payroll']::text[]),
    ('DIR_HR', array['role:verifier', 'hr', 'payroll', 'approve_time', 'time', 'schedule_view', 'schedule_edit']::text[])
)
update public.it_position_permissions c
   set permission_codes = array(
         select t.permission_code
           from unnest(c.permission_codes) with ordinality as t(permission_code, ord)
          where t.permission_code = any(scope.allowed_codes)
          order by t.ord
       ),
       version = coalesce(c.version, 0) + 1,
       updated_at = now()
  from public.hr_positions p
  join controller_cms_allowlist scope
    on scope.position_code = p.position_code
 where p.id = c.position_id
   and c.application_key = 'cms'
   and c.status = 'active'
   and c.permission_codes is distinct from array(
         select t.permission_code
           from unnest(c.permission_codes) with ordinality as t(permission_code, ord)
          where t.permission_code = any(scope.allowed_codes)
          order by t.ord
       );

-- private.iam_templates is derived from it_position_permissions; do not update the view.
