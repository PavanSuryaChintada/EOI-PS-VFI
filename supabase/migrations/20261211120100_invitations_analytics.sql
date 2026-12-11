-- Content admin permissions, role invitations by email, and dashboard analytics (D-32, D-33, D-34).

-- ---------- Content editors ----------
create function public.is_content_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select public.my_role()) in ('content_admin', 'admin', 'super_admin'), false)
$$;

-- The information base and checklist rules move from "admin" to "content editor" (content admins + admins).
do $$
declare t text;
begin
  foreach t in array array['info_areas', 'info_sources', 'info_items', 'info_item_sources', 'checklist_tasks', 'checklist_rules'] loop
    execute format('drop policy if exists %I on public.%I', case t
      when 'info_areas' then 'areas admin write'
      when 'info_sources' then 'sources admin write'
      when 'info_items' then 'items admin write'
      when 'info_item_sources' then 'item sources admin write'
      when 'checklist_tasks' then 'tasks admin write'
      else 'rules admin write' end, t);
    execute format('create policy "content editors write" on public.%I for all to authenticated
      using ((select public.is_content_editor())) with check ((select public.is_content_editor()))', t);
  end loop;
end $$;

drop policy "published items readable" on public.info_items;
create policy "published items readable" on public.info_items for select
  using (published or (select public.is_content_editor()));

-- ---------- Role invitations by email ----------
create table public.role_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  role public.app_role not null check (role <> 'user'),
  note text check (char_length(note) <= 500),
  -- The token travels only in the invitation link; accepting needs the token AND the matching signed-in email.
  token uuid not null default gen_random_uuid(),
  invited_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days',
  accepted_at timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  revoked_at timestamptz
);
alter table public.role_invitations enable row level security;
create unique index role_invitations_open_email_idx on public.role_invitations (lower(email))
  where accepted_at is null and revoked_at is null;
create index role_invitations_invited_by_idx on public.role_invitations (invited_by);
create index role_invitations_accepted_by_idx on public.role_invitations (accepted_by);
create index role_invitations_created_idx on public.role_invitations (created_at desc);
create unique index role_invitations_token_idx on public.role_invitations (token);
create trigger role_invitations_audit after insert or update on public.role_invitations
  for each row execute function public.audit_change();
revoke insert, update, delete on public.role_invitations from anon, authenticated;

create policy "admins read invitations" on public.role_invitations for select to authenticated
  using ((select public.is_admin()));

-- Super admins may invite to any role; administrators may invite organisers and content administrators.
create function public.invite_role(p_email text, p_role public.app_role, p_note text default null)
returns public.role_invitations
language plpgsql security definer set search_path = '' as $$
declare v public.role_invitations;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_role = 'user' then raise exception 'invalid_role'; end if;
  if not public.is_super_admin() and p_role not in ('organiser', 'content_admin') then raise exception 'forbidden'; end if;
  if exists (select 1 from public.role_invitations where lower(email) = lower(trim(p_email))
             and accepted_at is null and revoked_at is null and expires_at > now()) then
    raise exception 'already_invited';
  end if;
  -- An expired open invitation would block the unique index; close it first.
  update public.role_invitations set revoked_at = now()
  where lower(email) = lower(trim(p_email)) and accepted_at is null and revoked_at is null;
  insert into public.role_invitations (email, role, note)
  values (lower(trim(p_email)), p_role, nullif(trim(p_note), ''))
  returning * into v;
  return v;
end $$;

create function public.revoke_invitation(p_invitation uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.role_invitations set revoked_at = now()
  where id = p_invitation and accepted_at is null and revoked_at is null;
  if not found then raise exception 'not_open'; end if;
end $$;

-- Public, minimal preview for the invitation landing page: role and expiry only, never the email list.
create function public.invitation_preview(p_token uuid)
returns table (role public.app_role, email_hint text, expires_at timestamptz, open boolean)
language sql stable security definer set search_path = '' as $$
  select i.role,
         left(i.email, 2) || '…@' || split_part(i.email, '@', 2),
         i.expires_at,
         i.accepted_at is null and i.revoked_at is null and i.expires_at > now()
  from public.role_invitations i where i.token = p_token
$$;

create function public.accept_invitation(p_token uuid) returns public.app_role
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_email text;
  v public.role_invitations;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select lower(email) into v_email from auth.users where id = v_uid;
  select * into v from public.role_invitations where token = p_token for update;
  if not found or v.revoked_at is not null then raise exception 'invitation_invalid'; end if;
  if v.accepted_at is not null then raise exception 'invitation_used'; end if;
  if v.expires_at <= now() then raise exception 'invitation_expired'; end if;
  if v.email <> v_email then raise exception 'invitation_wrong_email'; end if;
  update public.profiles set role = v.role where id = v_uid;
  update public.role_invitations set accepted_at = now(), accepted_by = v_uid where id = v.id;
  return v.role;
end $$;

-- ---------- Dashboard analytics (aggregates only) ----------
-- Weekly activity, audience mix, topic progress, event categories, feedback and the engagement funnel.
create function public.admin_analytics(p_weeks int default 12) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_from date := (date_trunc('week', now()) - make_interval(weeks => least(greatest(p_weeks, 1), 52) - 1))::date;
  v jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'weekly', (
      select jsonb_agg(jsonb_build_object(
        'week', w.wk,
        'signups', (select count(*) from public.profiles p where date_trunc('week', p.created_at)::date = w.wk),
        'tasks_done', (select count(*) from public.user_checklist_tasks t where date_trunc('week', t.done_at)::date = w.wk),
        'registrations', (select count(*) from public.event_registrations r where date_trunc('week', r.created_at)::date = w.wk),
        'checkins', (select count(*) from public.event_registrations r
                     where r.checked_in_at is not null and date_trunc('week', r.checked_in_at)::date = w.wk)
      ) order by w.wk)
      from (select generate_series(v_from, date_trunc('week', now())::date, interval '1 week')::date as wk) w),
    'by_situation', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c) order by c desc), '[]')
                     from (select coalesce(situation::text, 'unknown') k, count(*) c from public.profiles group by 1) x),
    'by_stage', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c) order by c desc), '[]')
                 from (select coalesce(stage::text, 'unknown') k, count(*) c from public.profiles group by 1) x),
    'by_language', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c) order by c desc), '[]')
                    from (select language k, count(*) c from public.profiles group by 1) x),
    'tasks_by_area', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c) order by c desc), '[]')
                      from (select t.area_id k, count(*) c from public.user_checklist_tasks u
                            join public.checklist_tasks t on t.id = u.task_id group by 1) x),
    'events_by_category', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'events', e, 'registrations', r) order by r desc), '[]')
                           from (select category::text k, count(*) e, sum(registered_count) r
                                 from public.events where status = 'approved' group by 1) x),
    'rating_distribution', (select jsonb_agg(jsonb_build_object('rating', g, 'count',
                              (select count(*) from public.event_feedback f where f.rating = g)) order by g)
                            from generate_series(1, 5) g),
    'funnel', jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'onboarded', (select count(*) from public.profiles where situation is not null and stage is not null),
      'with_progress', (select count(distinct user_id) from public.user_checklist_tasks),
      'registered', (select count(distinct user_id) from public.event_registrations where status = 'registered'),
      'attended', (select count(distinct user_id) from public.event_registrations where checked_in_at is not null),
      'gave_feedback', (select count(distinct user_id) from public.event_feedback)),
    'top_saved', (select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'area_id', area_id, 'title', title, 'count', c) order by c desc), '[]')
                  from (select i.slug, i.area_id, i.title, count(*) c from public.saved_items s
                        join public.info_items i on i.id = s.info_item_id group by 1, 2, 3 order by 4 desc limit 5) x),
    'top_events', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'registered', registered_count,
                                                             'capacity', capacity, 'starts_at', starts_at) order by registered_count desc), '[]')
                   from (select id, title, registered_count, capacity, starts_at from public.events
                         where status = 'approved' order by registered_count desc limit 5) x)
  ) into v;
  return v;
end $$;

-- Information base health for content editors.
create function public.content_metrics() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_stale int := coalesce(public.setting_int('stale_after_days'), 90); v jsonb;
begin
  if not public.is_content_editor() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'stale_after_days', v_stale,
    'sources_total', (select count(*) from public.info_sources),
    'sources_stale', (select count(*) from public.info_sources where last_checked < current_date - v_stale),
    'freshness', jsonb_build_array(
      jsonb_build_object('key', '0-30', 'count', (select count(*) from public.info_sources where current_date - last_checked <= 30)),
      jsonb_build_object('key', '31-60', 'count', (select count(*) from public.info_sources where current_date - last_checked between 31 and 60)),
      jsonb_build_object('key', '61-90', 'count', (select count(*) from public.info_sources where current_date - last_checked between 61 and 90)),
      jsonb_build_object('key', '90+', 'count', (select count(*) from public.info_sources where current_date - last_checked > 90))),
    'items_by_area', (select coalesce(jsonb_agg(jsonb_build_object('key', a.id, 'published', p, 'unpublished', u) order by a.sort), '[]')
                      from (select a.id, a.sort,
                                   (select count(*) from public.info_items i where i.area_id = a.id and i.published) p,
                                   (select count(*) from public.info_items i where i.area_id = a.id and not i.published) u
                            from public.info_areas a) a),
    'items_by_kind', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c)), '[]')
                      from (select kind::text k, count(*) c from public.info_items group by 1) x),
    'tasks_total', (select count(*) from public.checklist_tasks),
    'rules_total', (select count(*) from public.checklist_rules),
    'reports_open_info', (select count(*) from public.reports where status = 'open' and target_type = 'info_item'),
    'saves_total', (select count(*) from public.saved_items)
  ) into v;
  return v;
end $$;

-- Platform governance for super admins: roles, invitations, moderation, audit activity.
create function public.system_overview(p_days int default 14) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_from date := current_date - (least(greatest(p_days, 1), 90) - 1); v jsonb;
begin
  if not public.is_super_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'roles', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c) order by c desc), '[]')
              from (select role::text k, count(*) c from public.profiles group by 1) x),
    'invitations', jsonb_build_object(
      'open', (select count(*) from public.role_invitations where accepted_at is null and revoked_at is null and expires_at > now()),
      'accepted', (select count(*) from public.role_invitations where accepted_at is not null),
      'expired', (select count(*) from public.role_invitations where accepted_at is null and revoked_at is null and expires_at <= now()),
      'revoked', (select count(*) from public.role_invitations where revoked_at is not null)),
    'reports', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c)), '[]')
                from (select status::text k, count(*) c from public.reports group by 1) x),
    'organisers', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c)), '[]')
                   from (select status::text k, count(*) c from public.organisers group by 1) x),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c)), '[]')
               from (select status::text k, count(*) c from public.events group by 1) x),
    'audit_daily', (select jsonb_agg(jsonb_build_object('day', d::date, 'count',
                      (select count(*) from public.audit_log a where a.created_at::date = d::date)) order by d)
                    from generate_series(v_from, current_date, interval '1 day') g(d)),
    'audit_by_table', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'count', c) order by c desc), '[]')
                       from (select target_table k, count(*) c from public.audit_log
                             where created_at >= v_from group by 1) x)
  ) into v;
  return v;
end $$;

-- ---------- Grants ----------
do $$
declare f text;
begin
  foreach f in array array[
    'invite_role(text, public.app_role, text)', 'revoke_invitation(uuid)', 'accept_invitation(uuid)',
    'admin_analytics(integer)', 'content_metrics()', 'system_overview(integer)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
-- invitation_preview stays public: the landing page shows the role before sign-in, without revealing the address.
