-- PROPOSAL ONLY — NOT AN APPLIED SUPABASE MIGRATION.
-- Target: existing project oliyosohbvroweyywzhf.
-- Review the security notes and test matrix before any production execution.
-- This file is intentionally stored under docs/, not supabase/migrations/.

begin;

-- A contact may belong to more than one business direction.
create table if not exists public.contact_direction_assignments (
  contact_id uuid not null references public.contacts(id) on delete cascade,
  direction_id uuid not null references public.directions(id) on delete cascade,
  assigned_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  constraint contact_direction_assignments_pkey primary key (contact_id, direction_id)
);

create index if not exists contact_direction_assignments_direction_idx
  on public.contact_direction_assignments (direction_id, contact_id);

alter table public.contact_direction_assignments enable row level security;

revoke all on table public.contact_direction_assignments from anon, authenticated;
grant select, insert, delete on table public.contact_direction_assignments to authenticated;

-- Backfill direction relationships already explicit in existing business records.
-- This preserves access through leads, opportunities and activities.
insert into public.contact_direction_assignments (contact_id, direction_id, assigned_by)
select distinct linked.contact_id, linked.direction_id, null
from (
  select contact_id, direction_id
  from public.leads
  where contact_id is not null
  union
  select contact_id, direction_id
  from public.opportunities
  where contact_id is not null
  union
  select contact_id, direction_id
  from public.activities
  where contact_id is not null
  union
  select contact_id, direction_id
  from public.touchpoints
  where contact_id is not null
) as linked
on conflict (contact_id, direction_id) do nothing;

-- Owner access is retained; direction access is granted only through explicit assignment.
create or replace function private.has_contact_access(p_contact_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.is_admin()
    or exists (
      select 1
      from public.contacts c
      where c.id = p_contact_id
        and c.created_by = (select auth.uid())
    )
    or exists (
      select 1
      from public.contact_direction_assignments a
      where a.contact_id = p_contact_id
        and private.has_direction_access(a.direction_id)
    );
$function$;

create or replace function private.can_edit_contact(p_contact_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select private.is_admin()
    or exists (
      select 1
      from public.contacts c
      where c.id = p_contact_id
        and c.created_by = (select auth.uid())
    )
    or exists (
      select 1
      from public.contact_direction_assignments a
      where a.contact_id = p_contact_id
        and private.can_edit_direction(a.direction_id)
    );
$function$;

revoke all on function private.has_contact_access(uuid) from public, anon;
revoke all on function private.can_edit_contact(uuid) from public, anon;
grant execute on function private.has_contact_access(uuid) to authenticated;
grant execute on function private.can_edit_contact(uuid) to authenticated;

-- A contact's creator is its owner. Only an administrator may transfer ownership.
create or replace function private.prevent_contact_owner_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.created_by is distinct from old.created_by
     and not private.is_admin() then
    raise exception 'Only an administrator may change contact ownership'
      using errcode = '42501';
  end if;
  return new;
end;
$function$;

revoke all on function private.prevent_contact_owner_change() from public, anon, authenticated;

drop trigger if exists contacts_prevent_owner_change on public.contacts;
create trigger contacts_prevent_owner_change
before update of created_by on public.contacts
for each row
execute function private.prevent_contact_owner_change();

-- Direction membership controls visibility of assignment metadata.
drop policy if exists contact_direction_assignments_select on public.contact_direction_assignments;
create policy contact_direction_assignments_select
on public.contact_direction_assignments
for select
to authenticated
using (
  private.is_admin()
  or private.has_direction_access(direction_id)
);

drop policy if exists contact_direction_assignments_insert on public.contact_direction_assignments;
create policy contact_direction_assignments_insert
on public.contact_direction_assignments
for insert
to authenticated
with check (
  private.is_admin()
  or (
    private.can_edit_direction(direction_id)
    and private.can_edit_contact(contact_id)
    and assigned_by = (select auth.uid())
  )
);

drop policy if exists contact_direction_assignments_delete on public.contact_direction_assignments;
create policy contact_direction_assignments_delete
on public.contact_direction_assignments
for delete
to authenticated
using (
  private.is_admin()
  or (
    private.can_edit_direction(direction_id)
    and private.can_edit_contact(contact_id)
  )
);

-- Replace broad contact read access with owner/admin/assigned-direction access.
drop policy if exists contacts_read_authenticated on public.contacts;
drop policy if exists contacts_select_hybrid on public.contacts;
create policy contacts_select_hybrid
on public.contacts
for select
to authenticated
using (private.has_contact_access(id));

-- Restrict contact creation to a trusted admin or a signed-in staff member
-- creating a row owned by themselves.
drop policy if exists contacts_insert_staff on public.contacts;
create policy contacts_insert_hybrid
on public.contacts
for insert
to authenticated
with check (
  private.is_admin()
  or (
    created_by = (select auth.uid())
    and private.can_edit_any_direction()
  )
);

-- A contact owner or an editor of one of its assigned directions may edit it.
-- The trigger above prevents non-admin ownership transfer.
drop policy if exists contacts_update_staff on public.contacts;
create policy contacts_update_hybrid
on public.contacts
for update
to authenticated
using (private.can_edit_contact(id))
with check (private.can_edit_contact(id));

-- Keep existing admin-only contact deletion policy unchanged.

-- Shared company directory: keep row visibility shared but remove internal notes
-- and creator IDs from ordinary authenticated table reads.
revoke select on table public.accounts from anon, authenticated;
grant select (
  id, name, website, industry, company_size, country, city, status, created_at, updated_at
) on table public.accounts to authenticated;

-- Contact rows are still protected by RLS; notes and creator IDs are not
-- granted to browser clients. Email and phone remain available only for rows
-- that pass private.has_contact_access().
revoke select on table public.contacts from anon, authenticated;
grant select (
  id, account_id, full_name, email, phone, job_title, created_at, updated_at
) on table public.contacts to authenticated;

commit;

-- After deployment, verify grants, policies, helper function ownership/EXECUTE
-- grants, and Supabase security advisor output. Do not run in Production
-- until the full test matrix has passed with separate test identities.
