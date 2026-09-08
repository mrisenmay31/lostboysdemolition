-- Estimate builder redesign, Session 18, 2026-09-08 — Task S1 (Lane S,
-- Wave 0) schema migration.
--
-- Implements the schema half of the "Locked interfaces" section of
-- docs/superpowers/plans/2026-09-02-estimate-builder-redesign.md and
-- spec §4 "Data and rules"
-- (docs/superpowers/specs/2026-09-02-estimate-builder-redesign-design.md):
-- customer-priced line items, two new immutable estimate columns for the
-- redesigned Job/Client steps, and the server-side drafts table + RPCs
-- that back "Save as draft" on every step of the four-step wizard.
--
-- Four pieces, in dependency order:
--   1. Two new nullable columns on `estimates`: client_business_name,
--      requested_start_date.
--   2. Two new columns on `estimate_line_items`: customer_price (the
--      per-line price the customer sees — spec §3 "Line items become
--      customer lines") and is_custom (true for a line the estimator
--      typed in free-hand, false for one pulled from the Scope Library).
--   3. `enforce_estimate_immutability()` CREATE OR REPLACE, extending the
--      watched-column blacklist (20260814230000_phase_b2_path_b_flag.sql
--      precedent) with the two new estimate columns. `create_estimate_
--      with_items_v2()` CREATE OR REPLACE
--      (20260819160000_create_estimate_economic_details.sql precedent),
--      adding the two estimate columns, the two line-item columns, and a
--      NEW guard: when at least one line item is inserted, the sum of
--      customer_price across those lines must match
--      coalesce(quoted_price, total_bid) to the cent (0.01 tolerance) —
--      spec §3 "line sum = quoted price". Zero line items never triggers
--      the guard (a Path B / no-lines estimate has nothing to sum).
--   4. `estimate_drafts` table + 3 service-role-only RPCs
--      (upsert_estimate_draft, discard_estimate_draft,
--      mark_estimate_draft_promoted) backing "Save as draft" (spec §3
--      "Drafts"). Drafts are team-shared — any picker name may update any
--      draft (controller ruling, task-S1-brief.md) — so there is no
--      actor-ownership check on update, only a non-blank actor-name guard
--      (attribution only, matching the picker-name convention used
--      throughout the no-login estimate tool).
--
-- Existing rows are unaffected: the two new estimate columns default to
-- NULL, customer_price defaults to 0, is_custom defaults to false — none
-- of the 21 live estimates (as of 2026-09-02) change value or behavior.
--
-- Raise texts in this file are a cross-lane API matched by substring in
-- the web lane's classifiers (brief-common.md "Global constraints") — do
-- not reword any of them without updating the TypeScript side in the same
-- change. The `create_estimate_with_items_v2` line-sum message is fixed
-- verbatim by task-S1-brief.md:
--   'create_estimate_with_items_v2: line prices (%) must sum to the quoted price (%)'

-- ============================================================
-- 1. estimates: two new nullable columns.
-- ============================================================
alter table public.estimates
  add column client_business_name text,
  add column requested_start_date date;

-- ============================================================
-- 2. estimate_line_items: customer_price + is_custom.
-- ============================================================
alter table public.estimate_line_items
  add column customer_price numeric(12,2) not null default 0 check (customer_price >= 0),
  add column is_custom boolean not null default false;

-- ============================================================
-- 3a. enforce_estimate_immutability() — CREATE OR REPLACE.
--
-- Byte-identical to the 20260814230000_phase_b2_path_b_flag.sql body
-- (which itself carried forward every prior watched column) with exactly
-- two additions to the watched-column OR-chain: client_business_name and
-- requested_start_date. Mutable set is UNCHANGED: status, quoted_price,
-- quote_override_reason, job_number remain the only columns the mutation
-- RPCs may touch after insert. search_path stays pinned to plain `public`
-- (not `public, pg_temp`) — matching the live function's actual
-- configuration; the 2026-08-17 hardening pass
-- (20260817130000_security_revoke_legacy_definers.sql) touched this
-- function's ACL only, not its search_path, so `public` alone is the
-- correct value to carry forward here. CREATE OR REPLACE does not reset
-- an existing function's ACL (grants/revokes persist across a replace),
-- so the 2026-08-17 REVOKE on this function needs no restatement.
-- ============================================================
create or replace function public.enforce_estimate_immutability() returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id                    is distinct from old.id
    or new.estimate_number     is distinct from old.estimate_number
    or new.version             is distinct from old.version
    or new.supersedes_estimate_id is distinct from old.supersedes_estimate_id
    or new.job_name            is distinct from old.job_name
    or new.client_name         is distinct from old.client_name
    or new.client_type         is distinct from old.client_type
    or new.client_email        is distinct from old.client_email
    or new.client_phone        is distinct from old.client_phone
    or new.job_address         is distinct from old.job_address
    or new.city                is distinct from old.city
    or new.job_type            is distinct from old.job_type
    or new.estimate_date       is distinct from old.estimate_date
    or new.job_details         is distinct from old.job_details
    or new.labor_method        is distinct from old.labor_method
    or new.total_job_hours     is distinct from old.total_job_hours
    or new.days_at_job         is distinct from old.days_at_job
    or new.num_employees       is distinct from old.num_employees
    or new.dump_count          is distinct from old.dump_count
    or new.job_specific_costs  is distinct from old.job_specific_costs
    or new.markup_pct          is distinct from old.markup_pct
    or new.labor_rate          is distinct from old.labor_rate
    or new.overhead_rate       is distinct from old.overhead_rate
    or new.dump_rate           is distinct from old.dump_rate
    or new.cc_fee_rate         is distinct from old.cc_fee_rate
    or new.labor_cost          is distinct from old.labor_cost
    or new.dump_fees           is distinct from old.dump_fees
    or new.total_direct        is distinct from old.total_direct
    or new.overhead            is distinct from old.overhead
    or new.profit               is distinct from old.profit
    or new.cc_fee               is distinct from old.cc_fee
    or new.total_bid            is distinct from old.total_bid
    or new.true_margin_pct      is distinct from old.true_margin_pct
    or new.source                is distinct from old.source
    or new.airtable_estimate_id  is distinct from old.airtable_estimate_id
    or new.created_at            is distinct from old.created_at
    or new.created_by            is distinct from old.created_by
    or new.created_by_name       is distinct from old.created_by_name
    or new.is_path_b              is distinct from old.is_path_b
    or new.client_business_name   is distinct from old.client_business_name
    or new.requested_start_date   is distinct from old.requested_start_date
  then
    raise exception 'estimates are immutable — write a new version row instead (estimate %)', old.estimate_number;
  end if;
  return new;
end $$;

-- ============================================================
-- 3b. create_estimate_with_items_v2(jsonb, jsonb, jsonb) — CREATE OR
-- REPLACE. Same signature/return/posture as
-- 20260819160000_create_estimate_economic_details.sql. Additions:
--   - client_business_name / requested_start_date on the estimates insert,
--     same nullif(x,'')::type pattern the rest of the function already
--     uses for optional scalar inputs.
--   - customer_price / is_custom on the estimate_line_items insert, same
--     coalesce(nullif(x,''),default) pattern the function already uses
--     for the other per-item numeric/boolean fields.
--   - a line-sum guard, placed AFTER the line-item loop and BEFORE the
--     estimate_financial_details insert (i.e. before ANY side effect that
--     is harder to reason about than "the row we just inserted stays
--     uncommitted" — matching the file's existing convention of ordering
--     guards as early as the data they need allows): when v_line_count > 0,
--     the sum of customer_price across the just-inserted lines must be
--     within 0.01 of coalesce(v_estimate.quoted_price, v_estimate.total_bid).
--     Zero line items (v_line_count = 0) never raises — a Path B estimate
--     with no itemized lines has nothing to reconcile against.
-- ============================================================
create or replace function public.create_estimate_with_items_v2(
  p_estimate jsonb,
  p_line_items jsonb,
  p_financial_details jsonb
) returns public.estimates
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_estimate public.estimates;
  v_supersedes uuid;
  v_item jsonb;
  v_line_count int := 0;
  v_line_price_sum numeric(14,2) := 0;
  v_expected_price numeric(14,2);
begin
  -- Reject a null/empty details object up front, before any write happens.
  if p_financial_details is null
    or jsonb_typeof(p_financial_details) is distinct from 'object'
    or p_financial_details = '{}'::jsonb
  then
    raise exception
      'create_estimate_with_items_v2: p_financial_details is required and must be a non-empty object';
  end if;

  v_supersedes := nullif(p_estimate->>'supersedes_estimate_id', '')::uuid;

  insert into public.estimates (
    estimate_number,
    version,
    supersedes_estimate_id,
    status,
    job_number,
    job_name,
    client_name,
    client_type,
    client_email,
    client_phone,
    client_business_name,
    requested_start_date,
    job_address,
    city,
    job_type,
    estimate_date,
    job_details,
    labor_method,
    total_job_hours,
    days_at_job,
    num_employees,
    dump_count,
    job_specific_costs,
    markup_pct,
    labor_rate,
    overhead_rate,
    dump_rate,
    cc_fee_rate,
    labor_cost,
    dump_fees,
    total_direct,
    overhead,
    profit,
    cc_fee,
    total_bid,
    true_margin_pct,
    quoted_price,
    quote_override_reason,
    source,
    airtable_estimate_id,
    created_by,
    created_by_name,
    is_path_b
  )
  values (
    -- writer contract: explicit estimate_number wins; otherwise nextval.
    -- coalesce short-circuits, so nextval only fires when actually needed.
    coalesce((nullif(p_estimate->>'estimate_number', ''))::int, nextval('estimate_number_seq')::int),
    coalesce((nullif(p_estimate->>'version', ''))::int, 1),
    v_supersedes,
    coalesce((nullif(p_estimate->>'status', ''))::estimate_status, 'draft'::estimate_status),
    nullif(p_estimate->>'job_number', ''),
    p_estimate->>'job_name',
    p_estimate->>'client_name',
    p_estimate->>'client_type',
    p_estimate->>'client_email',
    p_estimate->>'client_phone',
    nullif(p_estimate->>'client_business_name', ''),
    (nullif(p_estimate->>'requested_start_date', ''))::date,
    p_estimate->>'job_address',
    p_estimate->>'city',
    p_estimate->>'job_type',
    coalesce((nullif(p_estimate->>'estimate_date', ''))::date, current_date),
    p_estimate->>'job_details',
    p_estimate->>'labor_method',
    (nullif(p_estimate->>'total_job_hours', ''))::numeric,
    (nullif(p_estimate->>'days_at_job', ''))::numeric,
    (nullif(p_estimate->>'num_employees', ''))::numeric,
    coalesce((nullif(p_estimate->>'dump_count', ''))::numeric, 0),
    coalesce((nullif(p_estimate->>'job_specific_costs', ''))::numeric, 0),
    (nullif(p_estimate->>'markup_pct', ''))::numeric,
    (nullif(p_estimate->>'labor_rate', ''))::numeric,
    (nullif(p_estimate->>'overhead_rate', ''))::numeric,
    (nullif(p_estimate->>'dump_rate', ''))::numeric,
    (nullif(p_estimate->>'cc_fee_rate', ''))::numeric,
    (nullif(p_estimate->>'labor_cost', ''))::numeric,
    (nullif(p_estimate->>'dump_fees', ''))::numeric,
    (nullif(p_estimate->>'total_direct', ''))::numeric,
    (nullif(p_estimate->>'overhead', ''))::numeric,
    (nullif(p_estimate->>'profit', ''))::numeric,
    (nullif(p_estimate->>'cc_fee', ''))::numeric,
    (nullif(p_estimate->>'total_bid', ''))::numeric,
    (nullif(p_estimate->>'true_margin_pct', ''))::numeric,
    (nullif(p_estimate->>'quoted_price', ''))::numeric,
    nullif(p_estimate->>'quote_override_reason', ''),
    coalesce(p_estimate->>'source', 'app'),
    (nullif(p_estimate->>'airtable_estimate_id', ''))::int,
    nullif(p_estimate->>'created_by', '')::uuid,
    p_estimate->>'created_by_name',
    coalesce((nullif(p_estimate->>'is_path_b', ''))::boolean, false)
  )
  returning * into v_estimate;

  for v_item in select * from jsonb_array_elements(coalesce(p_line_items, '[]'::jsonb))
  loop
    insert into public.estimate_line_items (
      estimate_id,
      scope_library_id,
      name,
      description,
      labor_hours,
      dump_count,
      materials_cost,
      sort_order,
      customer_price,
      is_custom
    ) values (
      v_estimate.id,
      nullif(v_item->>'scope_library_id', '')::uuid,
      v_item->>'name',
      coalesce(v_item->>'description', ''),
      coalesce((nullif(v_item->>'labor_hours', ''))::numeric, 0),
      coalesce((nullif(v_item->>'dump_count', ''))::numeric, 0),
      coalesce((nullif(v_item->>'materials_cost', ''))::numeric, 0),
      coalesce((nullif(v_item->>'sort_order', ''))::int, 0),
      coalesce((nullif(v_item->>'customer_price', ''))::numeric, 0),
      coalesce((nullif(v_item->>'is_custom', ''))::boolean, false)
    );

    v_line_count := v_line_count + 1;
    v_line_price_sum := v_line_price_sum + coalesce((nullif(v_item->>'customer_price', ''))::numeric, 0);
  end loop;

  -- New guard (task S1): the customer-visible line prices must sum to the
  -- quoted price. Zero line items (v_line_count = 0) never raises — a
  -- Path B / no-lines estimate has nothing to reconcile against.
  if v_line_count > 0 then
    v_expected_price := coalesce(v_estimate.quoted_price, v_estimate.total_bid);
    if abs(v_line_price_sum - v_expected_price) > 0.01 then
      raise exception
        'create_estimate_with_items_v2: line prices (%) must sum to the quoted price (%)',
        v_line_price_sum, v_expected_price;
    end if;
  end if;

  -- The estimate_financial_details insert, unchanged from
  -- 20260819160000_create_estimate_economic_details.sql: exactly one row,
  -- 1:1 with this estimate version. Fields not supplied by the caller fall
  -- back to the same zero-default the table column itself carries;
  -- required fields (productive_hours, operational_labor_cost,
  -- allocated_overhead, markup_amount, customer_price,
  -- planned_economic_profit, planned_profit_pct) raise a NOT NULL
  -- violation if omitted, which is the intended behavior.
  insert into public.estimate_financial_details (
    estimate_id,
    formula_version,
    productive_hours,
    operational_labor_cost,
    materials_cost,
    rentals_cost,
    expected_dump_cost,
    subcontractors_cost,
    other_direct_cost,
    allocated_overhead,
    expected_processing_cost,
    risk_pricing_allowance,
    markup_amount,
    processing_pricing_allowance,
    discount_amount,
    customer_price,
    planned_economic_profit,
    planned_profit_pct
  ) values (
    v_estimate.id,
    coalesce(nullif(p_financial_details->>'formula_version', ''), 'economic-v1'),
    (nullif(p_financial_details->>'productive_hours', ''))::numeric,
    (nullif(p_financial_details->>'operational_labor_cost', ''))::numeric,
    coalesce((nullif(p_financial_details->>'materials_cost', ''))::numeric, 0),
    coalesce((nullif(p_financial_details->>'rentals_cost', ''))::numeric, 0),
    coalesce((nullif(p_financial_details->>'expected_dump_cost', ''))::numeric, 0),
    coalesce((nullif(p_financial_details->>'subcontractors_cost', ''))::numeric, 0),
    coalesce((nullif(p_financial_details->>'other_direct_cost', ''))::numeric, 0),
    (nullif(p_financial_details->>'allocated_overhead', ''))::numeric,
    coalesce((nullif(p_financial_details->>'expected_processing_cost', ''))::numeric, 0),
    coalesce((nullif(p_financial_details->>'risk_pricing_allowance', ''))::numeric, 0),
    (nullif(p_financial_details->>'markup_amount', ''))::numeric,
    coalesce((nullif(p_financial_details->>'processing_pricing_allowance', ''))::numeric, 0),
    coalesce((nullif(p_financial_details->>'discount_amount', ''))::numeric, 0),
    (nullif(p_financial_details->>'customer_price', ''))::numeric,
    (nullif(p_financial_details->>'planned_economic_profit', ''))::numeric,
    (nullif(p_financial_details->>'planned_profit_pct', ''))::numeric
  );

  if v_supersedes is not null then
    -- Identical to v1/v2-prior: actor for the auto-supersede flip comes
    -- from the estimate payload's own created_by/created_by_name, not a
    -- separate RPC parameter — this function, like v1, has none.
    perform set_config('app.actor_id', coalesce(nullif(p_estimate->>'created_by', ''), ''), true);
    perform set_config('app.actor_name', coalesce(nullif(p_estimate->>'created_by_name', ''), ''), true);

    update public.estimates
    set status = 'superseded'
    where id = v_supersedes
      and status <> 'superseded';
  end if;

  return v_estimate;
end;
$$;

-- EXECUTE posture, re-stated after the replace (task-S1-brief.md: "ACLs
-- preserved ... re-state the posture block after the replace"). CREATE OR
-- REPLACE does not itself reset an existing ACL, so this is redundant with
-- what 20260819160000 already granted — restated here, in the explicit
-- revoke+grant form that is now the house standard
-- (20260826150000_manual_ledger_rpcs.sql), rather than the original
-- file's revoke-only form (which relied on service_role's implicit
-- default per-schema grant). Both forms are equivalent in effect; this
-- one is explicit.
revoke all on function public.create_estimate_with_items_v2(jsonb, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_estimate_with_items_v2(jsonb, jsonb, jsonb)
  to service_role;

-- ============================================================
-- 4. estimate_drafts — server-side "Save as draft" state, spec §3
-- "Drafts". One row per in-progress wizard session; RLS enabled, no
-- policies (house posture for service-role-only tables — service_role
-- bypasses RLS, anon/authenticated get nothing).
-- ============================================================
create table public.estimate_drafts (
  id uuid primary key default gen_random_uuid(),
  created_by_name text not null,
  job_name text,
  current_step integer not null default 1 check (current_step between 1 and 4),
  payload jsonb not null default '{}'::jsonb,
  promoted_estimate_id uuid references public.estimates(id),
  discarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.estimate_drafts enable row level security;

-- Table-level ACL: Supabase pre-grants `authenticated` (and, as GREEN-run
-- pgTAP caught here, `anon` too) full DML privileges on every freshly
-- created table by default (house pattern documented in
-- 20260819151000_profitability_core_schema.sql's header and applied on
-- every table it creates) — RLS-enabled-with-no-policies alone is not
-- enough to close that off, since `service_role` bypassing RLS is the only
-- thing standing between "no policies" and "no access" for the other two
-- roles. Revoke it explicitly rather than relying on RLS alone.
revoke all on table public.estimate_drafts from public, anon, authenticated;

-- ============================================================
-- upsert_estimate_draft — insert (p_id null) or update (p_id set) a
-- draft. Drafts are team-shared (controller ruling, task-S1-brief.md):
-- any picker name may update any draft, so there is no actor-ownership
-- check, only a non-blank actor-name guard for attribution.
-- job_name is derived from p_payload->>'jobName' on BOTH the insert and
-- the update path, so the drafts list can show a job name without
-- re-parsing the full payload.
-- ============================================================
create function public.upsert_estimate_draft(
  p_id uuid,
  p_payload jsonb,
  p_step integer,
  p_actor_name text
) returns public.estimate_drafts
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_actor_name text;
  v_job_name text;
  v_row public.estimate_drafts;
begin
  v_actor_name := nullif(btrim(coalesce(p_actor_name, '')), '');
  if v_actor_name is null then
    raise exception 'upsert_estimate_draft: p_actor_name is required';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'upsert_estimate_draft: p_payload must be a non-null JSON object';
  end if;

  if p_step is null or p_step < 1 or p_step > 4 then
    raise exception 'upsert_estimate_draft: p_step must be between 1 and 4';
  end if;

  v_job_name := nullif(p_payload->>'jobName', '');

  if p_id is null then
    insert into public.estimate_drafts (created_by_name, job_name, current_step, payload)
    values (v_actor_name, v_job_name, p_step, p_payload)
    returning * into v_row;
    return v_row;
  end if;

  select * into v_row from public.estimate_drafts where id = p_id for update;
  if not found then
    raise exception 'upsert_estimate_draft: draft % not found', p_id;
  end if;

  if v_row.discarded_at is not null then
    raise exception 'upsert_estimate_draft: draft % is discarded', p_id;
  end if;

  if v_row.promoted_estimate_id is not null then
    raise exception 'upsert_estimate_draft: draft % is promoted', p_id;
  end if;

  update public.estimate_drafts
  set payload = p_payload,
      current_step = p_step,
      job_name = v_job_name,
      updated_at = now()
  where id = p_id
  returning * into v_row;

  return v_row;
end;
$$;

-- ============================================================
-- discard_estimate_draft — soft delete. Idempotent: an already-discarded
-- draft is returned unchanged (no error, no timestamp bump) rather than
-- raising, so a double-tap on the discard button in a slow network is
-- harmless.
-- ============================================================
create function public.discard_estimate_draft(
  p_id uuid,
  p_actor_name text
) returns public.estimate_drafts
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_actor_name text;
  v_row public.estimate_drafts;
begin
  v_actor_name := nullif(btrim(coalesce(p_actor_name, '')), '');
  if v_actor_name is null then
    raise exception 'discard_estimate_draft: p_actor_name is required';
  end if;

  if p_id is null then
    raise exception 'discard_estimate_draft: p_id is required';
  end if;

  select * into v_row from public.estimate_drafts where id = p_id for update;
  if not found then
    raise exception 'discard_estimate_draft: draft % not found', p_id;
  end if;

  if v_row.promoted_estimate_id is not null then
    raise exception 'discard_estimate_draft: draft % is promoted', p_id;
  end if;

  if v_row.discarded_at is not null then
    return v_row; -- idempotent: already discarded, nothing to change
  end if;

  update public.estimate_drafts
  set discarded_at = now()
  where id = p_id
  returning * into v_row;

  return v_row;
end;
$$;

-- ============================================================
-- mark_estimate_draft_promoted — called after the real (immutable)
-- estimate has been created via create_estimate_with_items_v2, to record
-- which draft it came from. No actor parameter: this is a system-side
-- bookkeeping step immediately following a successful create, not a
-- user-attributable action in its own right.
-- ============================================================
create function public.mark_estimate_draft_promoted(
  p_id uuid,
  p_estimate_id uuid
) returns public.estimate_drafts
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_row public.estimate_drafts;
begin
  if p_id is null then
    raise exception 'mark_estimate_draft_promoted: p_id is required';
  end if;

  if p_estimate_id is null then
    raise exception 'mark_estimate_draft_promoted: p_estimate_id is required';
  end if;

  if not exists (select 1 from public.estimates where id = p_estimate_id) then
    raise exception 'mark_estimate_draft_promoted: estimate % not found', p_estimate_id;
  end if;

  select * into v_row from public.estimate_drafts where id = p_id for update;
  if not found then
    raise exception 'mark_estimate_draft_promoted: draft % not found', p_id;
  end if;

  if v_row.discarded_at is not null then
    raise exception 'mark_estimate_draft_promoted: draft % is discarded', p_id;
  end if;

  if v_row.promoted_estimate_id is not null then
    raise exception 'mark_estimate_draft_promoted: draft % is already promoted', p_id;
  end if;

  update public.estimate_drafts
  set promoted_estimate_id = p_estimate_id,
      updated_at = now()
  where id = p_id
  returning * into v_row;

  return v_row;
end;
$$;

-- ------------------------------------------------------------
-- EXECUTE posture — house standard (2026-08-17 hardening pass, restated
-- in the explicit revoke+grant form by 20260826150000_manual_ledger_rpcs.sql):
-- clients never call these; server actions reach them via service_role.
-- ------------------------------------------------------------
revoke all on function public.upsert_estimate_draft(uuid, jsonb, integer, text)
  from public, anon, authenticated;
grant execute on function public.upsert_estimate_draft(uuid, jsonb, integer, text)
  to service_role;

revoke all on function public.discard_estimate_draft(uuid, text)
  from public, anon, authenticated;
grant execute on function public.discard_estimate_draft(uuid, text)
  to service_role;

revoke all on function public.mark_estimate_draft_promoted(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.mark_estimate_draft_promoted(uuid, uuid)
  to service_role;
