-- Core: enums, settings, audit, profiles, information base, checklist.
-- RLS is enabled in the same migration that creates each table (R-06).

-- ---------- Enums ----------
create type public.app_role as enum ('user', 'organiser', 'admin', 'super_admin');
create type public.situation_kind as enum ('student', 'researcher', 'professional', 'job_seeker', 'partner', 'family', 'other');
create type public.arrival_stage as enum ('pre_arrival', 'recently_arrived', 'settled');
create type public.source_kind as enum ('official', 'community');

-- ---------- Shared trigger: updated_at ----------
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------- Settings ----------
create table public.app_settings (
  key text primary key check (key ~ '^[a-z_]+$'),
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
create trigger app_settings_touch before update on public.app_settings for each row execute function public.touch_updated_at();

insert into public.app_settings (key, value) values
  ('stale_after_days', '90'),
  ('reminder_lead_hours', '24');

create function public.setting_int(p_key text) returns int
language sql stable security definer set search_path = '' as $$
  select (value #>> '{}')::int from public.app_settings where key = p_key
$$;

-- ---------- Municipalities ----------
create table public.municipalities (
  id text primary key check (id ~ '^[a-z0-9_]+$'),
  name text not null
);
alter table public.municipalities enable row level security;

-- ---------- Profiles (no personnummer, passport or immigration fields: R-11) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  role public.app_role not null default 'user',
  situation public.situation_kind,
  stage public.arrival_stage,
  municipality_id text references public.municipalities (id),
  language text not null default 'en' check (language in ('en', 'sv', 'hi')),
  networking_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create index profiles_municipality_idx on public.profiles (municipality_id);
create index profiles_role_idx on public.profiles (role);
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Users may edit their own preferences but never their role (column privileges, TC role escalation).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (display_name, situation, stage, municipality_id, language, networking_opt_in) on public.profiles to authenticated;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, language)
  values (
    new.id,
    nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''),
    case when new.raw_user_meta_data ->> 'language' in ('en', 'sv', 'hi')
         then new.raw_user_meta_data ->> 'language' else 'en' end
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Role helpers (security definer: read the caller's own role without RLS recursion) ----------
create function public.my_role() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select public.my_role()) in ('admin', 'super_admin'), false)
$$;

create function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select public.my_role()) = 'super_admin', false)
$$;

-- ---------- Audit log ----------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_table text not null,
  target_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.audit_log enable row level security;
create index audit_log_created_idx on public.audit_log (created_at desc);
create index audit_log_actor_idx on public.audit_log (actor_id);

-- Generic audit trigger: records who changed what. UPDATE rows store only the changed columns.
create function public.audit_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_changes jsonb := '{}';
  k text;
begin
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_new) loop
      if k <> 'updated_at' and (v_old -> k) is distinct from (v_new -> k) then
        v_changes := v_changes || jsonb_build_object(k, jsonb_build_object('from', v_old -> k, 'to', v_new -> k));
      end if;
    end loop;
    if v_changes = '{}' then return new; end if;
  end if;
  insert into public.audit_log (actor_id, action, target_table, target_id, details)
  values (
    (select auth.uid()),
    lower(tg_op),
    tg_table_name,
    coalesce(v_new ->> 'id', v_old ->> 'id', v_new ->> 'key', v_old ->> 'key'),
    case tg_op when 'UPDATE' then v_changes
               when 'INSERT' then jsonb_build_object('new', v_new)
               else jsonb_build_object('old', v_old) end
  );
  return coalesce(new, old);
end $$;

create trigger app_settings_audit after insert or update or delete on public.app_settings
  for each row execute function public.audit_change();
create trigger profiles_role_audit after update of role on public.profiles
  for each row when (old.role is distinct from new.role) execute function public.audit_change();

-- ---------- Information base ----------
create table public.info_areas (
  id text primary key check (id ~ '^[a-z_]+$'),
  sort smallint not null,
  title jsonb not null check (title ? 'en'),
  summary jsonb not null check (summary ? 'en')
);
alter table public.info_areas enable row level security;

create table public.info_sources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  publisher text not null,
  url text not null unique check (url ~ '^https://'),
  kind public.source_kind not null,
  last_checked date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.info_sources enable row level security;
create index info_sources_last_checked_idx on public.info_sources (last_checked);
create trigger info_sources_touch before update on public.info_sources for each row execute function public.touch_updated_at();
create trigger info_sources_audit after insert or update or delete on public.info_sources
  for each row execute function public.audit_change();

create table public.info_items (
  id uuid primary key default gen_random_uuid(),
  area_id text not null references public.info_areas (id),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title jsonb not null check (title ? 'en'),
  summary jsonb not null check (summary ? 'en'),
  -- Localized step lists: {"en": ["..."], "sv": [...], "hi": [...]}
  steps jsonb not null default '{"en": []}' check (jsonb_typeof(steps -> 'en') = 'array'),
  kind public.source_kind not null default 'official',
  municipality_id text references public.municipalities (id),
  published boolean not null default true,
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.info_items enable row level security;
create index info_items_area_idx on public.info_items (area_id, sort);
create index info_items_municipality_idx on public.info_items (municipality_id);
create trigger info_items_touch before update on public.info_items for each row execute function public.touch_updated_at();
create trigger info_items_audit after insert or update or delete on public.info_items
  for each row execute function public.audit_change();

create table public.info_item_sources (
  info_item_id uuid not null references public.info_items (id) on delete cascade,
  source_id uuid not null references public.info_sources (id) on delete restrict,
  sort smallint not null default 0,
  primary key (info_item_id, source_id)
);
alter table public.info_item_sources enable row level security;
create index info_item_sources_source_idx on public.info_item_sources (source_id);

-- ---------- Checklist ----------
create table public.checklist_tasks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  area_id text not null references public.info_areas (id),
  title jsonb not null check (title ? 'en'),
  summary jsonb not null check (summary ? 'en'),
  info_item_id uuid references public.info_items (id) on delete set null,
  source_id uuid references public.info_sources (id) on delete set null,
  sort smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.checklist_tasks enable row level security;
create index checklist_tasks_area_idx on public.checklist_tasks (area_id, sort);
create index checklist_tasks_info_item_idx on public.checklist_tasks (info_item_id);
create index checklist_tasks_source_idx on public.checklist_tasks (source_id);
create trigger checklist_tasks_touch before update on public.checklist_tasks for each row execute function public.touch_updated_at();
create trigger checklist_tasks_audit after insert or update or delete on public.checklist_tasks
  for each row execute function public.audit_change();

-- A task applies when any of its rules matches; a null column in a rule means "any".
create table public.checklist_rules (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.checklist_tasks (id) on delete cascade,
  situation public.situation_kind,
  stage public.arrival_stage,
  municipality_id text references public.municipalities (id)
);
alter table public.checklist_rules enable row level security;
create index checklist_rules_task_idx on public.checklist_rules (task_id);
create index checklist_rules_municipality_idx on public.checklist_rules (municipality_id);

create table public.user_checklist_tasks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  task_id uuid not null references public.checklist_tasks (id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (user_id, task_id)
);
alter table public.user_checklist_tasks enable row level security;
create index user_checklist_tasks_task_idx on public.user_checklist_tasks (task_id);

create table public.saved_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  info_item_id uuid not null references public.info_items (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, info_item_id)
);
alter table public.saved_items enable row level security;
create index saved_items_item_idx on public.saved_items (info_item_id);

create function public.checklist_for(p_situation public.situation_kind, p_stage public.arrival_stage, p_municipality text)
returns setof public.checklist_tasks
language sql stable set search_path = '' as $$
  select t.*
  from public.checklist_tasks t
  join public.info_areas a on a.id = t.area_id
  where exists (
    select 1 from public.checklist_rules r
    where r.task_id = t.id
      and (r.situation is null or r.situation = p_situation)
      and (r.stage is null or r.stage = p_stage)
      and (r.municipality_id is null or r.municipality_id = p_municipality)
  )
  order by a.sort, t.sort
$$;

-- ---------- Policies ----------
-- Public reference data: readable by everyone, writable by administrators.
create policy "settings readable" on public.app_settings for select using (true);
create policy "settings super admin update" on public.app_settings for update to authenticated
  using ((select public.is_super_admin())) with check ((select public.is_super_admin()));

create policy "municipalities readable" on public.municipalities for select using (true);
create policy "municipalities admin write" on public.municipalities for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "own profile readable" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy "own profile updatable" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "audit super admin read" on public.audit_log for select to authenticated
  using ((select public.is_super_admin()));

create policy "areas readable" on public.info_areas for select using (true);
create policy "areas admin write" on public.info_areas for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "sources readable" on public.info_sources for select using (true);
create policy "sources admin write" on public.info_sources for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "published items readable" on public.info_items for select
  using (published or (select public.is_admin()));
create policy "items admin write" on public.info_items for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "item sources readable" on public.info_item_sources for select using (true);
create policy "item sources admin write" on public.info_item_sources for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "tasks readable" on public.checklist_tasks for select using (true);
create policy "tasks admin write" on public.checklist_tasks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "rules readable" on public.checklist_rules for select using (true);
create policy "rules admin write" on public.checklist_rules for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Personal progress: owner only. Administrators see aggregates via platform_metrics(), never rows.
create policy "own progress select" on public.user_checklist_tasks for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own progress insert" on public.user_checklist_tasks for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "own progress delete" on public.user_checklist_tasks for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "own saved select" on public.saved_items for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own saved insert" on public.saved_items for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "own saved delete" on public.saved_items for delete to authenticated
  using (user_id = (select auth.uid()));
