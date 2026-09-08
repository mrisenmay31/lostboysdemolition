-- Estimate builder redesign, Session 18, 2026-09-08 — Task S1 (Lane S,
-- Wave 0) pgTAP suite for 20260903120000_estimate_redesign_schema.sql.
--
-- Fixture estimate_number range: 960001-960004 (task-S1-brief.md "9600xx"),
-- far outside both the live range (~1400s) and the estimate_number_seq
-- default, so no collision with real or seeded rows is possible.
-- Fixture draft rows have no fixed id — captured via the house
-- `create temporary table t_x as select * from public.<fn>(...)` pattern
-- (manual_ledger_rpcs_test.sql, calendar_inbound_sync_test.sql precedent)
-- so later statements can reference `(select id from t_x)`.
--
-- House style throughout (estimate_commercial_lifecycle_test.sql,
-- manual_ledger_rpcs_test.sql): every multi-overload assertion carries a
-- description argument; ACL/RLS/posture assertions follow the same shapes
-- proven in those suites.
--
-- pgTAP lives on branches / production single-transaction dry-runs only,
-- per docs/runbooks/profitability-schema-validation.md §3.
--
-- plan(87) arithmetic, section by section:
--   10  new-column schema           (client_business_name, requested_start_date,
--                                     customer_price, is_custom — has_column/
--                                     col_type_is/col_default_is)
--   16  estimate_drafts schema      (has_table, 9x has_column, col_type_is +
--                                     col_default_is on current_step, RLS
--                                     enabled, policies_are empty, table_privs_are
--                                     anon/authenticated empty)
--   20  create_estimate_with_items_v2 behavioral (2 fixtures incl. the
--                                     customer_price CHECK-violation throw,
--                                     zero-lines lives_ok, mismatch throws_like)
--    3  estimates immutability      (client_business_name throws, requested_
--                                     start_date throws, status lives_ok)
--   26  drafts RPC behavioral       (upsert new/update/step-guards,
--                                     discard + idempotency, promote,
--                                     the 3 discard<->promote interlocks)
--   12  EXECUTE posture             (4 functions x 3 roles)
--  ---
--   87  total

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = extensions, public, pg_temp;
select plan(87);

-- ============================================================
-- 1-10: new-column schema.
-- ============================================================
select has_column('public', 'estimates', 'client_business_name', 'estimates.client_business_name exists');
select col_type_is('public', 'estimates', 'client_business_name', 'text', 'estimates.client_business_name is typed text');
select has_column('public', 'estimates', 'requested_start_date', 'estimates.requested_start_date exists');
select col_type_is('public', 'estimates', 'requested_start_date', 'date', 'estimates.requested_start_date is typed date');
select has_column('public', 'estimate_line_items', 'customer_price', 'estimate_line_items.customer_price exists');
select col_type_is('public', 'estimate_line_items', 'customer_price', 'numeric(12,2)', 'estimate_line_items.customer_price is typed numeric(12,2)');
select col_default_is('public', 'estimate_line_items', 'customer_price', '0', 'estimate_line_items.customer_price defaults to 0');
select has_column('public', 'estimate_line_items', 'is_custom', 'estimate_line_items.is_custom exists');
select col_type_is('public', 'estimate_line_items', 'is_custom', 'boolean', 'estimate_line_items.is_custom is typed boolean');
select col_default_is('public', 'estimate_line_items', 'is_custom', 'false', 'estimate_line_items.is_custom defaults to false');

-- ============================================================
-- 11-26: estimate_drafts schema.
-- ============================================================
select has_table('public', 'estimate_drafts', 'estimate_drafts table exists');
select has_column('public', 'estimate_drafts', 'id', 'estimate_drafts.id exists');
select has_column('public', 'estimate_drafts', 'created_by_name', 'estimate_drafts.created_by_name exists');
select has_column('public', 'estimate_drafts', 'job_name', 'estimate_drafts.job_name exists');
select has_column('public', 'estimate_drafts', 'current_step', 'estimate_drafts.current_step exists');
select has_column('public', 'estimate_drafts', 'payload', 'estimate_drafts.payload exists');
select has_column('public', 'estimate_drafts', 'promoted_estimate_id', 'estimate_drafts.promoted_estimate_id exists');
select has_column('public', 'estimate_drafts', 'discarded_at', 'estimate_drafts.discarded_at exists');
select has_column('public', 'estimate_drafts', 'created_at', 'estimate_drafts.created_at exists');
select has_column('public', 'estimate_drafts', 'updated_at', 'estimate_drafts.updated_at exists');
select col_type_is('public', 'estimate_drafts', 'current_step', 'integer', 'estimate_drafts.current_step is typed integer');
select col_default_is('public', 'estimate_drafts', 'current_step', '1', 'estimate_drafts.current_step defaults to 1');
select ok(
  (select c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = 'estimate_drafts'),
  'RLS is enabled on estimate_drafts'
);
select policies_are('public', 'estimate_drafts', array[]::name[], 'estimate_drafts has zero RLS policies (service_role bypasses RLS)');
select table_privs_are('public', 'estimate_drafts', 'anon', array[]::name[], 'anon has no table privileges on estimate_drafts');
select table_privs_are('public', 'estimate_drafts', 'authenticated', array[]::name[], 'authenticated has no table privileges on estimate_drafts');

-- ============================================================
-- 27-46: create_estimate_with_items_v2 behavioral coverage.
--
-- Fixture 960001 ("lump-only"): 2 customer lines summing to total_bid
-- (800.00) with quoted_price left null, financial details carry the
-- "Other job costs" lump entirely in other_direct_cost (spec §4 "lump ->
-- other_direct_cost"). Also carries the two new estimate columns, so this
-- one fixture doubles as the immutability-test subject in the next
-- section.
-- ============================================================
create temporary table t_estimate1 as
select * from public.create_estimate_with_items_v2(
  jsonb_build_object(
    'estimate_number', 960001, 'version', 1, 'status', 'sent',
    'client_name', 'Riverside Contracting', 'client_type', 'Contractor',
    'client_business_name', 'Riverside Contracting LLC',
    'requested_start_date', '2026-10-01',
    'job_address', '900 Canyon Rd', 'city', 'Provo',
    'labor_method', 'total_hours', 'total_job_hours', 8, 'dump_count', 1,
    'markup_pct', 25, 'labor_rate', 26, 'overhead_rate', 23, 'dump_rate', 300,
    'cc_fee_rate', 0.035, 'labor_cost', 200, 'dump_fees', 95, 'total_direct', 295,
    'overhead', 180, 'profit', 325, 'cc_fee', 0, 'total_bid', 800.00,
    'true_margin_pct', 40.6, 'created_by_name', 'Test Fixture'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'Garage Demo', 'description', '', 'labor_hours', 5, 'dump_count', 0.5, 'materials_cost', 20, 'sort_order', 1, 'customer_price', 500.00, 'is_custom', false),
    jsonb_build_object('name', 'Extra Haul-Away', 'description', '', 'labor_hours', 3, 'dump_count', 0.5, 'materials_cost', 0, 'sort_order', 2, 'customer_price', 300.00, 'is_custom', true)
  ),
  jsonb_build_object(
    'productive_hours', 8, 'operational_labor_cost', 200, 'materials_cost', 0,
    'rentals_cost', 0, 'expected_dump_cost', 65, 'subcontractors_cost', 0,
    'other_direct_cost', 200, 'allocated_overhead', 180, 'expected_processing_cost', 28,
    'markup_amount', 127, 'customer_price', 800.00,
    'planned_economic_profit', 127.00, 'planned_profit_pct', 15.88
  )
);
select is((select count(*) from t_estimate1)::int, 1, 'v2 RPC accepts customer lines summing to total_bid when quoted_price is null (lump-only financial details)');
select is((select client_business_name from t_estimate1), 'Riverside Contracting LLC', 'v2 RPC stores client_business_name');
select is((select requested_start_date from t_estimate1)::text, '2026-10-01', 'v2 RPC stores requested_start_date');
select is((select customer_price from public.estimate_line_items where estimate_id = (select id from t_estimate1) and name = 'Garage Demo'), 500.00::numeric(12,2), 'line item customer_price is read back exactly (non-custom line)');
select is((select is_custom from public.estimate_line_items where estimate_id = (select id from t_estimate1) and name = 'Garage Demo'), false, 'a Scope-Library-sourced line has is_custom = false');
select is((select customer_price from public.estimate_line_items where estimate_id = (select id from t_estimate1) and name = 'Extra Haul-Away'), 300.00::numeric(12,2), 'line item customer_price is read back exactly (custom line)');
select is((select is_custom from public.estimate_line_items where estimate_id = (select id from t_estimate1) and name = 'Extra Haul-Away'), true, 'a hand-typed line has is_custom = true');
select is((select other_direct_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate1)), 200.00::numeric(12,2), 'lump "Other job costs" is stored entirely in other_direct_cost');
select is((select materials_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate1)), 0.00::numeric(12,2), 'lump fixture leaves materials_cost at 0');
select is((select rentals_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate1)), 0.00::numeric(12,2), 'lump fixture leaves rentals_cost at 0');
select is((select subcontractors_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate1)), 0.00::numeric(12,2), 'lump fixture leaves subcontractors_cost at 0');

-- The customer_price >= 0 CHECK fires on a direct insert against the
-- fixture above (INSERT is unrestricted by the line-item immutability
-- trigger, which only guards UPDATE/DELETE — estimate_commercial_
-- lifecycle_test.sql precedent).
select throws_like(
  $sql$
    insert into public.estimate_line_items (estimate_id, name, customer_price)
    values ((select id from t_estimate1), 'Negative Price Probe', -5.00)
  $sql$,
  '%estimate_line_items_customer_price_check%',
  'a negative customer_price violates the CHECK constraint'
);

-- ============================================================
-- Fixture 960002 ("breakdown"): 2 customer lines summing to quoted_price
-- (900.00, distinct from total_bid 1000.00 — the quote_override_reason_
-- required CHECK from 20260814215000_phase_b2_rpcs_fixups.sql fires, so a
-- reason is supplied). Financial details carry the "Other job costs"
-- breakdown across all four categories (spec §4 "breakdown -> the four
-- categories").
-- ============================================================
create temporary table t_estimate2 as
select * from public.create_estimate_with_items_v2(
  jsonb_build_object(
    'estimate_number', 960002, 'version', 1, 'status', 'sent',
    'client_name', 'Canyon Holdings', 'client_type', 'Contractor',
    'client_business_name', 'Canyon Holdings LLC',
    'requested_start_date', '2026-10-15',
    'job_address', '450 Aspen Way', 'city', 'Orem',
    'labor_method', 'total_hours', 'total_job_hours', 10, 'dump_count', 1.5,
    'markup_pct', 25, 'labor_rate', 26, 'overhead_rate', 23, 'dump_rate', 300,
    'cc_fee_rate', 0.035, 'labor_cost', 260, 'dump_fees', 450, 'total_direct', 710,
    'overhead', 230, 'profit', 60, 'cc_fee', 0, 'total_bid', 1000.00,
    'true_margin_pct', 6, 'quoted_price', 900.00,
    'quote_override_reason', 'fixture: repeat-customer discount',
    'created_by_name', 'Test Fixture'
  ),
  jsonb_build_array(
    jsonb_build_object('name', 'Shed Teardown', 'description', '', 'labor_hours', 6, 'dump_count', 1, 'materials_cost', 30, 'sort_order', 1, 'customer_price', 600.00, 'is_custom', false),
    jsonb_build_object('name', 'Fence Removal', 'description', '', 'labor_hours', 4, 'dump_count', 0.5, 'materials_cost', 20, 'sort_order', 2, 'customer_price', 300.00, 'is_custom', false)
  ),
  jsonb_build_object(
    'productive_hours', 10, 'operational_labor_cost', 260, 'materials_cost', 50,
    'rentals_cost', 40, 'expected_dump_cost', 97.5, 'subcontractors_cost', 30,
    'other_direct_cost', 80, 'allocated_overhead', 230, 'expected_processing_cost', 31.5,
    'markup_amount', 51, 'customer_price', 900.00,
    'planned_economic_profit', 51.00, 'planned_profit_pct', 5.67
  )
);
select is((select count(*) from t_estimate2)::int, 1, 'v2 RPC accepts customer lines summing to quoted_price when set, with a required override reason (breakdown financial details)');
select is((select materials_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate2)), 50.00::numeric(12,2), 'breakdown fixture stores materials_cost as passed');
select is((select rentals_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate2)), 40.00::numeric(12,2), 'breakdown fixture stores rentals_cost as passed');
select is((select subcontractors_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate2)), 30.00::numeric(12,2), 'breakdown fixture stores subcontractors_cost as passed');
select is((select other_direct_cost from public.estimate_financial_details where estimate_id = (select id from t_estimate2)), 80.00::numeric(12,2), 'breakdown fixture stores other_direct_cost as passed');

-- Zero line items never raises the line-sum guard (v_line_count = 0 short-
-- circuits it entirely) — a Path B / no-lines estimate has nothing to sum.
select lives_ok(
  $sql$
    select create_estimate_with_items_v2(
      jsonb_build_object(
        'estimate_number', 960003, 'version', 1, 'status', 'draft',
        'client_name', 'No Lines LLC', 'client_type', 'Contractor',
        'labor_method', 'total_hours', 'total_job_hours', 4,
        'markup_pct', 25, 'labor_rate', 26, 'overhead_rate', 23, 'dump_rate', 300,
        'cc_fee_rate', 0.035, 'labor_cost', 104, 'dump_fees', 0, 'total_direct', 104,
        'overhead', 92, 'profit', 49, 'cc_fee', 0, 'total_bid', 500.00,
        'true_margin_pct', 9.8, 'created_by_name', 'Test Fixture'
      ),
      '[]'::jsonb,
      jsonb_build_object(
        'productive_hours', 4, 'operational_labor_cost', 104,
        'allocated_overhead', 92, 'markup_amount', 49,
        'customer_price', 500.00, 'planned_economic_profit', 49.00, 'planned_profit_pct', 9.8
      )
    )
  $sql$,
  'v2 RPC never raises the line-sum guard when zero line items are supplied'
);
select is((select count(*) from public.estimate_line_items where estimate_id = (select id from public.estimates where estimate_number = 960003)), 0::bigint, 'the zero-lines fixture really has zero line item rows');

-- A line-price sum that misses the quoted price by more than the 0.01
-- tolerance raises the locked cross-lane message (task-S1-brief.md) and
-- rolls back the whole call, including the estimate insert itself.
select throws_like(
  $sql$
    select create_estimate_with_items_v2(
      jsonb_build_object(
        'estimate_number', 960004, 'version', 1, 'status', 'draft',
        'client_name', 'Mismatch Fixture', 'client_type', 'Contractor',
        'labor_method', 'total_hours', 'total_job_hours', 8,
        'markup_pct', 25, 'labor_rate', 26, 'overhead_rate', 23, 'dump_rate', 300,
        'cc_fee_rate', 0.035, 'labor_cost', 200, 'dump_fees', 95, 'total_direct', 295,
        'overhead', 180, 'profit', 325, 'cc_fee', 0, 'total_bid', 1000.00,
        'true_margin_pct', 40.6, 'created_by_name', 'Test Fixture'
      ),
      jsonb_build_array(
        jsonb_build_object('name', 'Line A', 'customer_price', 400.00, 'is_custom', false),
        jsonb_build_object('name', 'Line B', 'customer_price', 500.00, 'is_custom', false)
      ),
      jsonb_build_object(
        'productive_hours', 8, 'operational_labor_cost', 200,
        'allocated_overhead', 180, 'markup_amount', 325,
        'customer_price', 1000.00, 'planned_economic_profit', 325.00, 'planned_profit_pct', 32.5
      )
    )
  $sql$,
  '%must sum to the quoted price%',
  'v2 RPC rejects customer lines that miss the quoted price by more than 0.01'
);

-- ============================================================
-- 47-49: estimates immutability — client_business_name and
-- requested_start_date join the watched-column blacklist; the mutable
-- set (status/quoted_price/quote_override_reason/job_number) is
-- unchanged.
-- ============================================================
select throws_like(
  $sql$update public.estimates set client_business_name = 'Changed Name LLC' where id = (select id from t_estimate1)$sql$,
  '%estimates are immutable%',
  'updating client_business_name on an inserted estimate is rejected'
);
select throws_like(
  $sql$update public.estimates set requested_start_date = '2026-11-01' where id = (select id from t_estimate1)$sql$,
  '%estimates are immutable%',
  'updating requested_start_date on an inserted estimate is rejected'
);
select lives_ok(
  $sql$update public.estimates set status = 'accepted' where id = (select id from t_estimate1)$sql$,
  'updating status on an inserted estimate still succeeds (mutable set unchanged)'
);

-- ============================================================
-- 50-75: estimate_drafts RPC behavioral coverage.
-- ============================================================

-- upsert_estimate_draft: insert-new.
create temporary table t_draft1 as
select * from public.upsert_estimate_draft(
  null, jsonb_build_object('jobName', 'Riverside Teardown', 'clientName', 'J. Rivera'), 1, 'Jackson'
);
select is((select created_by_name from t_draft1), 'Jackson', 'upsert-new stores created_by_name from the actor');
select is((select job_name from t_draft1), 'Riverside Teardown', 'upsert-new derives job_name from payload.jobName');
select is((select current_step from t_draft1), 1, 'upsert-new stores current_step');
select ok((select discarded_at from t_draft1) is null, 'a new draft is not discarded');
select ok((select promoted_estimate_id from t_draft1) is null, 'a new draft is not promoted');

-- upsert_estimate_draft: update-existing, by a DIFFERENT actor (drafts are
-- team-shared — any picker name may update any draft).
create temporary table t_draft1_v2 as
select * from public.upsert_estimate_draft(
  (select id from t_draft1), jsonb_build_object('jobName', 'Riverside Teardown Updated', 'clientName', 'J. Rivera'), 2, 'Dane'
);
select is((select id from t_draft1_v2), (select id from t_draft1), 'upsert-existing updates in place (same draft id)');
select is((select job_name from t_draft1_v2), 'Riverside Teardown Updated', 'upsert-existing re-derives job_name from the new payload');
select is((select current_step from t_draft1_v2), 2, 'upsert-existing updates current_step');
select is((select created_by_name from t_draft1_v2), 'Jackson', 'upsert-existing keeps the original created_by_name even when a different actor updates it');

-- upsert_estimate_draft: guard rejections.
select throws_like(
  $sql$select public.upsert_estimate_draft(null, '{"jobName":"x"}'::jsonb, 0, 'Jackson')$sql$,
  '%p_step must be between 1 and 4%',
  'upsert_estimate_draft rejects step 0'
);
select throws_like(
  $sql$select public.upsert_estimate_draft(null, '{"jobName":"x"}'::jsonb, 5, 'Jackson')$sql$,
  '%p_step must be between 1 and 4%',
  'upsert_estimate_draft rejects step 5'
);
select throws_like(
  $sql$select public.upsert_estimate_draft(null, '{"jobName":"x"}'::jsonb, 1, '')$sql$,
  '%p_actor_name is required%',
  'upsert_estimate_draft rejects a blank actor name'
);
select throws_like(
  $sql$select public.upsert_estimate_draft(null, '"not-an-object"'::jsonb, 1, 'Jackson')$sql$,
  '%p_payload must be a non-null JSON object%',
  'upsert_estimate_draft rejects a non-object payload'
);

-- discard_estimate_draft: basic + idempotency.
select lives_ok(
  $sql$select public.discard_estimate_draft((select id from t_draft1), 'Jackson')$sql$,
  'discard_estimate_draft discards an active draft'
);
select ok(
  (select discarded_at from public.estimate_drafts where id = (select id from t_draft1)) is not null,
  'discard sets discarded_at'
);
create temporary table t_draft1_discarded_at as
select discarded_at from public.estimate_drafts where id = (select id from t_draft1);
select lives_ok(
  $sql$select public.discard_estimate_draft((select id from t_draft1), 'Jackson')$sql$,
  'discarding an already-discarded draft does not raise (idempotent)'
);
select is(
  (select discarded_at from public.estimate_drafts where id = (select id from t_draft1)),
  (select discarded_at from t_draft1_discarded_at),
  'idempotent re-discard does not change discarded_at'
);
select throws_like(
  $sql$select public.discard_estimate_draft(gen_random_uuid(), 'Jackson')$sql$,
  '%not found%',
  'discard_estimate_draft raises on an unknown draft id'
);

-- mark_estimate_draft_promoted: happy path, against a fresh draft
-- (t_draft2), pointed at the real estimate minted by fixture 960001.
create temporary table t_draft2 as
select * from public.upsert_estimate_draft(null, jsonb_build_object('jobName', 'Canyon Cleanup'), 3, 'Dane');
select lives_ok(
  $sql$select public.mark_estimate_draft_promoted((select id from t_draft2), (select id from t_estimate1))$sql$,
  'mark_estimate_draft_promoted sets promoted_estimate_id on an active draft'
);
select is(
  (select promoted_estimate_id from public.estimate_drafts where id = (select id from t_draft2)),
  (select id from t_estimate1),
  'promoted draft points at the estimate id passed in'
);

-- Interlocks: upsert/discard/promote all respect discarded_at and
-- promoted_estimate_id in both directions.
select throws_like(
  $sql$select public.mark_estimate_draft_promoted((select id from t_draft2), (select id from t_estimate1))$sql$,
  '%already promoted%',
  'mark_estimate_draft_promoted raises when the draft is already promoted'
);
select throws_like(
  $sql$select public.discard_estimate_draft((select id from t_draft2), 'Jackson')$sql$,
  '%is promoted%',
  'discard_estimate_draft raises on a promoted draft'
);
select throws_like(
  $sql$select public.upsert_estimate_draft((select id from t_draft1), jsonb_build_object('jobName', 'x'), 2, 'Jackson')$sql$,
  '%is discarded%',
  'upsert_estimate_draft raises on a discarded draft'
);
select throws_like(
  $sql$select public.mark_estimate_draft_promoted((select id from t_draft1), (select id from t_estimate1))$sql$,
  '%is discarded%',
  'mark_estimate_draft_promoted raises on a discarded draft'
);

-- mark_estimate_draft_promoted: unknown-id guards, against a THIRD, still-
-- active draft (t_draft2 is already promoted, t_draft1 already discarded).
create temporary table t_draft3 as
select * from public.upsert_estimate_draft(null, jsonb_build_object('jobName', 'Third Draft'), 1, 'Matt');
select throws_like(
  $sql$select public.mark_estimate_draft_promoted((select id from t_draft3), gen_random_uuid())$sql$,
  '%not found%',
  'mark_estimate_draft_promoted raises on an unknown estimate id'
);
select throws_like(
  $sql$select public.mark_estimate_draft_promoted(gen_random_uuid(), (select id from t_estimate1))$sql$,
  '%not found%',
  'mark_estimate_draft_promoted raises on an unknown draft id'
);

-- ============================================================
-- 76-87: EXECUTE posture — the 3 new drafts RPCs + create_estimate_with_
-- items_v2, 3 roles each.
-- ============================================================
select function_privs_are('public', 'upsert_estimate_draft', array['uuid', 'jsonb', 'integer', 'text'], 'anon', array[]::text[], 'anon cannot EXECUTE upsert_estimate_draft');
select function_privs_are('public', 'upsert_estimate_draft', array['uuid', 'jsonb', 'integer', 'text'], 'authenticated', array[]::text[], 'authenticated cannot EXECUTE upsert_estimate_draft');
select function_privs_are('public', 'upsert_estimate_draft', array['uuid', 'jsonb', 'integer', 'text'], 'service_role', array['EXECUTE'], 'service_role can EXECUTE upsert_estimate_draft');
select function_privs_are('public', 'discard_estimate_draft', array['uuid', 'text'], 'anon', array[]::text[], 'anon cannot EXECUTE discard_estimate_draft');
select function_privs_are('public', 'discard_estimate_draft', array['uuid', 'text'], 'authenticated', array[]::text[], 'authenticated cannot EXECUTE discard_estimate_draft');
select function_privs_are('public', 'discard_estimate_draft', array['uuid', 'text'], 'service_role', array['EXECUTE'], 'service_role can EXECUTE discard_estimate_draft');
select function_privs_are('public', 'mark_estimate_draft_promoted', array['uuid', 'uuid'], 'anon', array[]::text[], 'anon cannot EXECUTE mark_estimate_draft_promoted');
select function_privs_are('public', 'mark_estimate_draft_promoted', array['uuid', 'uuid'], 'authenticated', array[]::text[], 'authenticated cannot EXECUTE mark_estimate_draft_promoted');
select function_privs_are('public', 'mark_estimate_draft_promoted', array['uuid', 'uuid'], 'service_role', array['EXECUTE'], 'service_role can EXECUTE mark_estimate_draft_promoted');
select function_privs_are('public', 'create_estimate_with_items_v2', array['jsonb', 'jsonb', 'jsonb'], 'anon', array[]::text[], 'anon cannot EXECUTE create_estimate_with_items_v2');
select function_privs_are('public', 'create_estimate_with_items_v2', array['jsonb', 'jsonb', 'jsonb'], 'authenticated', array[]::text[], 'authenticated cannot EXECUTE create_estimate_with_items_v2');
select function_privs_are('public', 'create_estimate_with_items_v2', array['jsonb', 'jsonb', 'jsonb'], 'service_role', array['EXECUTE'], 'service_role can EXECUTE create_estimate_with_items_v2');

select * from finish();
rollback;
