-- Merchant onboarding and isolation. Apply only to a dedicated Karimganj project.
begin;

create schema if not exists bazar_private;
revoke all on schema bazar_private from public, anon, authenticated;
-- Needed to evaluate the RLS predicate; do not expose this schema through the Data API.
grant usage on schema bazar_private to authenticated;

create table bazar_private.market_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default true,
  granted_at timestamptz not null default now()
);
create table bazar_private.seller_review_audit (
  id bigint generated always as identity primary key,
  application_id uuid not null,
  reviewer_id uuid not null,
  decision text not null check (decision in ('approved','rejected')),
  occurred_at timestamptz not null default now()
);
revoke all on bazar_private.market_admins, bazar_private.seller_review_audit from public, anon, authenticated;
alter table bazar_private.market_admins enable row level security;
alter table bazar_private.seller_review_audit enable row level security;

create table public.market_seller_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references auth.users(id),
  shop_name text not null check (char_length(shop_name) between 2 and 120),
  locality text not null check (char_length(locality) between 2 and 160),
  contact_phone text not null check (contact_phone ~ '^\+8801[3-9][0-9]{8}$'),
  state text not null default 'pending' check (state in ('pending','approved','rejected')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text check (char_length(review_note) <= 500),
  created_at timestamptz not null default now(),
  constraint application_review_integrity check (
    (state = 'pending' and reviewed_by is null and reviewed_at is null)
    or (state <> 'pending' and reviewed_by is not null and reviewed_at is not null)
  )
);
create unique index market_single_pending_application on public.market_seller_applications(applicant_id) where state = 'pending';
create index market_seller_applications_owner_idx on public.market_seller_applications(applicant_id, created_at desc);
create index market_seller_application_queue_idx on public.market_seller_applications(state, created_at);

create table public.market_shops (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.market_seller_applications(id),
  owner_id uuid not null references auth.users(id),
  name text not null,
  locality text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index market_shops_owner_idx on public.market_shops(owner_id);

create function bazar_private.is_market_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(auth.jwt()->>'aal', '') = 'aal2' and exists (
    select 1 from bazar_private.market_admins m where m.user_id = (select auth.uid()) and m.active
  );
$$;
revoke all on function bazar_private.is_market_admin() from public, anon, authenticated;
grant execute on function bazar_private.is_market_admin() to authenticated;

alter table public.market_seller_applications enable row level security;
alter table public.market_shops enable row level security;
revoke all on public.market_seller_applications, public.market_shops from public, anon, authenticated;
grant select on public.market_seller_applications, public.market_shops to authenticated;
create policy market_apps_read_own_or_admin on public.market_seller_applications for select to authenticated
using (applicant_id = (select auth.uid()) or (select bazar_private.is_market_admin()));
create policy market_shops_read_own_or_admin on public.market_shops for select to authenticated
using (owner_id = (select auth.uid()) or (select bazar_private.is_market_admin()));

create function public.submit_market_seller_application(p_name text, p_locality text, p_phone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare applicant uuid := auth.uid(); created uuid;
begin
  if applicant is null then raise exception using errcode = '42501', message = 'Sign in first'; end if;
  insert into public.market_seller_applications(applicant_id, shop_name, locality, contact_phone)
  values (applicant, btrim(p_name), btrim(p_locality), btrim(p_phone))
  returning id into created;
  return created;
end;
$$;

create function public.review_market_seller_application(p_application uuid, p_decision text, p_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare reviewer uuid := auth.uid(); app public.market_seller_applications%rowtype; shop uuid;
begin
  if reviewer is null or not bazar_private.is_market_admin() then
    raise exception using errcode = '42501', message = 'Administrator with MFA required';
  end if;
  if p_decision is null or p_decision not in ('approved','rejected') then
    raise exception using errcode = '22023', message = 'Unsupported decision';
  end if;
  select * into app from public.market_seller_applications where id = p_application for update;
  if not found or app.state <> 'pending' then
    raise exception using errcode = '22023', message = 'No pending application';
  end if;
  if app.applicant_id = reviewer then
    raise exception using errcode = '42501', message = 'Cannot review an application you own';
  end if;
  update public.market_seller_applications set state = p_decision, reviewed_by = reviewer,
    reviewed_at = now(), review_note = nullif(btrim(p_note), '') where id = app.id;
  if p_decision = 'approved' then
    insert into public.market_shops(application_id, owner_id, name, locality)
    values (app.id, app.applicant_id, app.shop_name, app.locality) returning id into shop;
  end if;
  insert into bazar_private.seller_review_audit(application_id, reviewer_id, decision)
  values (app.id, reviewer, p_decision);
  return shop;
end;
$$;

revoke all on function public.submit_market_seller_application(text,text,text) from public, anon, authenticated;
revoke all on function public.review_market_seller_application(uuid,text,text) from public, anon, authenticated;
grant execute on function public.submit_market_seller_application(text,text,text) to authenticated;
grant execute on function public.review_market_seller_application(uuid,text,text) to authenticated;

commit;