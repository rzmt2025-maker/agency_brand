-- TAARAA OS - Supabase Postgres schema
-- Run once in Supabase Dashboard -> SQL Editor (safe to re-run).

create table if not exists public.app_documents (
    path        text primary key,                 -- e.g. 'records/app_state.json'
    data        jsonb       not null default '{}'::jsonb,
    version     bigint      not null default 1,   -- bumps on every update
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now()
);

comment on table public.app_documents is
    'TAARAA OS JSON documents (workspace, campaigns, pipelines, board workflow, proofs, events...).';

create index if not exists app_documents_updated_at_idx
    on public.app_documents (updated_at desc);

-- Keep updated_at / version correct on every write.
create or replace function public.app_documents_touch()
returns trigger
language plpgsql
as $$
begin
    new.updated_at := now();
    if tg_op = 'UPDATE' then
        new.created_at := old.created_at;
        new.version := old.version + 1;
    end if;
    return new;
end;
$$;

drop trigger if exists app_documents_touch on public.app_documents;
create trigger app_documents_touch
    before insert or update on public.app_documents
    for each row execute function public.app_documents_touch();

-- Security: Row Level Security ON with no policies means the public
-- (publishable / anon) key cannot read or write anything. Only the Flask
-- servers, which use the secret key, can access this table.
alter table public.app_documents enable row level security;
revoke all on public.app_documents from anon, authenticated;
grant all on public.app_documents to service_role;

-- ---------------------------------------------------------------------------
-- Live Relational Views over public.app_documents (Zero Write Drift!)
-- Gives clean tabular inspection in Supabase Table Editor across all 4 modules:
--   1. taaraa_agencies_v       (Permanent Agency ID + Agency Stakeholder ID)
--   2. taaraa_stakeholders_v   (Permanent Stakeholder ID + Linked Agency ID)
--   3. taaraa_campaigns_v      (Campaign ID + Agency ID + Linked Stakeholders + QR)
--   4. taaraa_qr_activations_v (QR scans + Identity Match + Captured Image URL)
-- ---------------------------------------------------------------------------

create or replace view public.taaraa_agencies_v as
select
    coalesce(elem->>'agencyId', elem->>'code', '')                   as agency_id,
    coalesce(elem->>'agencyStakeholderId', elem->>'stakeholderId', '') as agency_stakeholder_id,
    coalesce(elem->'agency'->>'name', elem->>'label', '')            as agency_name,
    coalesce(elem->>'email', elem->'agency'->>'email', '')           as email,
    coalesce(elem->'agency'->>'business', '')                        as business_type,
    coalesce(elem->'agency'->>'mobile', '')                          as mobile,
    coalesce(elem->'agency'->>'gst', '')                             as gst,
    coalesce(elem->'agency'->>'address', '')                         as address,
    elem->>'createdAt'                                               as created_at
from public.app_documents d,
     lateral jsonb_array_elements(case when jsonb_typeof(d.data) = 'array' then d.data else '[]'::jsonb end) as elem
where d.path = 'records/agency_accounts.json';

create or replace view public.taaraa_stakeholders_v as
select
    coalesce(elem->>'stakeholderId', elem->>'nizamId', '')           as stakeholder_id,
    coalesce(elem->>'role', '')                                      as role,
    coalesce(elem->>'businessName', elem->>'label', '')              as business_name,
    coalesce(elem->>'email', '')                                     as email,
    coalesce(elem->>'agencyId', elem->>'agencyCode', '')             as agency_id,
    coalesce(elem->>'agencyName', '')                                as agency_name,
    coalesce(elem->>'mobile', '')                                    as mobile,
    coalesce(elem->>'pincode', '')                                   as pincode,
    elem->>'createdAt'                                               as created_at
from public.app_documents d,
     lateral jsonb_array_elements(case when jsonb_typeof(d.data) = 'array' then d.data else '[]'::jsonb end) as elem
where d.path = 'records/stakeholder_users.json';

create or replace view public.taaraa_campaigns_v as
select
    kv.key                                                           as campaign_id,
    coalesce(kv.value->>'jobCode', '')                               as job_code,
    coalesce(kv.value->>'name', '')                                  as campaign_name,
    coalesce(kv.value->>'brand', '')                                 as brand_name,
    coalesce(kv.value->>'status', '')                                as status,
    coalesce(kv.value->>'agencyId', '')                              as agency_id,
    coalesce(kv.value->>'agencyName', '')                            as agency_name,
    coalesce(kv.value->>'agencyStakeholderId', '')                   as agency_stakeholder_id,
    coalesce(kv.value->'qrBinding'->>'qrId', '')                     as qr_id,
    coalesce(kv.value->'qrBinding'->>'deviceId', '')                 as qr_device_id,
    coalesce((kv.value->'qrBinding'->>'verified')::boolean, false)   as qr_verified,
    coalesce(kv.value->'identityMatch'->>'status', '')               as match_status,
    kv.value->'stakeholderIds'                                       as stakeholder_ids,
    kv.value->>'updatedAt'                                           as updated_at
from public.app_documents d,
     lateral jsonb_each(coalesce(d.data->'campaigns', '{}'::jsonb)) as kv(key, value)
where d.path = 'records/identity_registry.json';

create or replace view public.taaraa_qr_activations_v as
select
    coalesce(elem->>'request_id', '')                                as request_id,
    coalesce(elem->>'device_id', '')                                 as device_id,
    coalesce(elem->>'qrId', '')                                      as qr_id,
    coalesce(elem->>'campaignId', '')                                as campaign_id,
    coalesce(elem->>'agencyId', '')                                  as agency_id,
    coalesce(elem->>'stakeholderId', '')                             as stakeholder_id,
    coalesce(elem->>'matchStatus', '')                               as match_status,
    coalesce(elem->>'status', '')                                    as status,
    coalesce(elem->>'capturedImageUrl', '')                          as captured_image_url,
    coalesce(elem->>'timestamp', elem->>'createdAt', '')             as scanned_at
from public.app_documents d,
     lateral jsonb_array_elements(case when jsonb_typeof(d.data) = 'array' then d.data else '[]'::jsonb end) as elem
where d.path = 'records/qr_activation_logs.json';

revoke all on public.taaraa_agencies_v, public.taaraa_stakeholders_v, public.taaraa_campaigns_v, public.taaraa_qr_activations_v from anon, authenticated;
grant select on public.taaraa_agencies_v, public.taaraa_stakeholders_v, public.taaraa_campaigns_v, public.taaraa_qr_activations_v to service_role;

-- Make PostgREST see the new table & views immediately.
notify pgrst, 'reload schema';
