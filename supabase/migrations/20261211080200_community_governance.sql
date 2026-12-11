-- Communities, moderation, governance (super admin), personal data export and deletion, grant hardening.

create type public.report_target as enum ('event', 'event_question', 'community_post', 'info_item');
create type public.report_status as enum ('open', 'actioned', 'dismissed');

-- ---------- Communities ----------
create table public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 120),
  description text not null check (char_length(description) <= 1000),
  kind public.source_kind not null default 'community',
  municipality_id text references public.municipalities (id),
  situations public.situation_kind[] not null default '{}',
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.communities enable row level security;
create index communities_municipality_idx on public.communities (municipality_id);
create trigger communities_touch before update on public.communities for each row execute function public.touch_updated_at();
create trigger communities_audit after insert or update or delete on public.communities
  for each row execute function public.audit_change();

create table public.community_memberships (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (community_id, user_id)
);
alter table public.community_memberships enable row level security;
create index community_memberships_user_idx on public.community_memberships (user_id);

create function public.is_member(p_community uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.community_memberships
                 where community_id = p_community and user_id = (select auth.uid()))
$$;

create table public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  -- Copied from the author's display name at insert: profiles are private to their owner.
  author_name text,
  body text not null check (char_length(body) between 1 and 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.community_posts enable row level security;
create index community_posts_community_idx on public.community_posts (community_id, created_at desc);
create index community_posts_author_idx on public.community_posts (author_id);
revoke insert, update on public.community_posts from anon, authenticated;
grant insert (community_id, author_id, body) on public.community_posts to authenticated;

create function public.set_post_author() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.author_name := (select display_name from public.profiles where id = new.author_id);
  return new;
end $$;
create trigger community_posts_author before insert on public.community_posts for each row execute function public.set_post_author();

-- Member counts without exposing who the members are.
create function public.community_member_counts()
returns table (community_id uuid, members bigint)
language sql stable security definer set search_path = '' as $$
  select c.id, count(m.user_id)
  from public.communities c left join public.community_memberships m on m.community_id = c.id
  where not c.hidden
  group by c.id
$$;

-- ---------- Reports (moderation) ----------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null default auth.uid(),
  target_type public.report_target not null,
  target_id uuid not null,
  reason text not null check (char_length(reason) between 1 and 1000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create index reports_status_idx on public.reports (status, created_at desc);
create index reports_reporter_idx on public.reports (reporter_id);
create index reports_target_idx on public.reports (target_type, target_id);
create index reports_resolved_by_idx on public.reports (resolved_by);
create trigger reports_status_audit after update of status on public.reports
  for each row when (old.status is distinct from new.status) execute function public.audit_change();
revoke insert, update on public.reports from anon, authenticated;
grant insert (target_type, target_id, reason) on public.reports to authenticated;

-- ---------- Policies ----------
create policy "communities visible" on public.communities for select
  using (not hidden or (select public.is_admin()));
create policy "communities admin write" on public.communities for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "own memberships select" on public.community_memberships for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "join group" on public.community_memberships for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.communities c where c.id = community_id and not c.hidden));
create policy "leave group" on public.community_memberships for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "posts visible to members" on public.community_posts for select to authenticated
  using (
    (public.is_member(community_id) and (not hidden or author_id = (select auth.uid())))
    or (select public.is_admin())
  );
create policy "members post" on public.community_posts for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_member(community_id));
create policy "own post delete" on public.community_posts for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));

create policy "report content" on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy "own or admin reports" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- Moderation ----------
create function public.resolve_report(p_report uuid, p_action text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_report public.reports;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_action not in ('hide', 'dismiss') then raise exception 'invalid_action'; end if;
  select * into v_report from public.reports where id = p_report and status = 'open' for update;
  if not found then raise exception 'not_open'; end if;

  if p_action = 'hide' then
    case v_report.target_type
      when 'community_post' then update public.community_posts set hidden = true where id = v_report.target_id;
      when 'event_question' then update public.event_questions set hidden = true where id = v_report.target_id;
      when 'info_item' then update public.info_items set published = false where id = v_report.target_id;
      when 'event' then
        update public.events set status = 'rejected', review_note = 'Hidden after a report',
               reviewed_by = (select auth.uid()), reviewed_at = now()
        where id = v_report.target_id and status in ('approved', 'pending');
    end case;
  end if;

  update public.reports
  set status = case when p_action = 'hide' then 'actioned'::public.report_status else 'dismissed'::public.report_status end,
      resolved_by = (select auth.uid()), resolved_at = now()
  where id = p_report;
end $$;

-- ---------- Impact dashboard (brief §12 success measures), aggregates only ----------
create function public.platform_metrics() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'users_onboarded', (select count(*) from public.profiles where situation is not null and stage is not null),
    'users_with_progress', (select count(distinct user_id) from public.user_checklist_tasks),
    'tasks_completed', (select count(*) from public.user_checklist_tasks),
    'saved_items', (select count(*) from public.saved_items),
    'registrations', (select count(*) from public.event_registrations where status = 'registered'),
    'checked_in', (select count(*) from public.event_registrations where checked_in_at is not null),
    'past_registrations', (select count(*) from public.event_registrations r join public.events e on e.id = r.event_id
                           where r.status = 'registered' and e.ends_at < now()),
    'past_checked_in', (select count(*) from public.event_registrations r join public.events e on e.id = r.event_id
                        where r.checked_in_at is not null and e.ends_at < now()),
    'repeat_attendees', (select count(*) from (select user_id from public.event_registrations where status = 'registered'
                                               group by user_id having count(*) >= 2) x),
    'feedback_count', (select count(*) from public.event_feedback),
    'avg_rating', (select round(avg(rating), 2) from public.event_feedback),
    'group_members', (select count(*) from public.community_memberships),
    'events_approved_upcoming', (select count(*) from public.events where status = 'approved' and starts_at > now()),
    'events_pending', (select count(*) from public.events where status = 'pending'),
    'organisers_pending', (select count(*) from public.organisers where status = 'pending'),
    'reports_open', (select count(*) from public.reports where status = 'open'),
    'sources_stale', (select count(*) from public.info_sources
                      where last_checked < current_date - coalesce(public.setting_int('stale_after_days'), 90)),
    'sources_total', (select count(*) from public.info_sources)
  ) into v;
  return v;
end $$;

-- ---------- Super admin ----------
create function public.set_user_role(p_user uuid, p_role public.app_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_super_admin() then raise exception 'forbidden'; end if;
  if p_user = (select auth.uid()) then raise exception 'cannot_change_own_role'; end if;
  update public.profiles set role = p_role where id = p_user;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.list_users(p_search text default null)
returns table (id uuid, email text, display_name text, role public.app_role,
               created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_super_admin() then raise exception 'forbidden'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.role, p.created_at, u.last_sign_in_at
    from public.profiles p join auth.users u on u.id = p.id
    where p_search is null or p_search = ''
       or u.email ilike '%' || p_search || '%' or p.display_name ilike '%' || p_search || '%'
    order by p.created_at desc
    limit 200;
end $$;

-- ---------- Personal data: export and delete (GDPR, TC-16) ----------
create function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  return jsonb_build_object(
    'exported_at', now(),
    'account', (select jsonb_build_object('email', u.email, 'created_at', u.created_at) from auth.users u where u.id = v_uid),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = v_uid),
    'checklist_done', coalesce((select jsonb_agg(to_jsonb(t)) from public.user_checklist_tasks t where t.user_id = v_uid), '[]'),
    'saved_items', coalesce((select jsonb_agg(to_jsonb(s)) from public.saved_items s where s.user_id = v_uid), '[]'),
    'registrations', coalesce((select jsonb_agg(to_jsonb(r)) from public.event_registrations r where r.user_id = v_uid), '[]'),
    'feedback', coalesce((select jsonb_agg(to_jsonb(f)) from public.event_feedback f where f.user_id = v_uid), '[]'),
    'questions', coalesce((select jsonb_agg(to_jsonb(q)) from public.event_questions q where q.author_id = v_uid), '[]'),
    'poll_votes', coalesce((select jsonb_agg(to_jsonb(v)) from public.event_poll_votes v where v.user_id = v_uid), '[]'),
    'group_memberships', coalesce((select jsonb_agg(to_jsonb(m)) from public.community_memberships m where m.user_id = v_uid), '[]'),
    'posts', coalesce((select jsonb_agg(to_jsonb(cp)) from public.community_posts cp where cp.author_id = v_uid), '[]'),
    'notifications', coalesce((select jsonb_agg(to_jsonb(n)) from public.notifications n where n.user_id = v_uid), '[]'),
    'reports', coalesce((select jsonb_agg(to_jsonb(rp)) from public.reports rp where rp.reporter_id = v_uid), '[]'),
    'organiser', (select to_jsonb(o) from public.organisers o where o.owner_id = v_uid)
  );
end $$;

-- Deleting the auth user cascades to the profile and every personal row (see docs/DATA_MINIMISATION.md).
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  -- Free the seats this user held in upcoming events before the rows disappear.
  update public.events e set registered_count = registered_count - 1
  from public.event_registrations r
  where r.event_id = e.id and r.user_id = v_uid and r.status = 'registered';
  delete from auth.users where id = v_uid;
end $$;

-- ---------- Grant hardening ----------
-- Anonymous visitors never write. TRUNCATE/REFERENCES/TRIGGER bypass or sidestep RLS, so nobody but the owner gets them.
revoke insert, update, delete on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- Functions that need a signed-in caller are not callable anonymously.
do $$
declare f text;
begin
  foreach f in array array[
    'register_for_event(uuid)', 'cancel_registration(uuid)', 'set_event_networking(uuid, boolean)',
    'check_in(uuid, text)', 'event_attendees(uuid)', 'event_registrants(uuid)',
    'organiser_mark_checked_in(uuid, uuid)', 'cancel_event(uuid)', 'event_feedback_summary(uuid)',
    'organiser_stats()', 'answer_question(uuid, text)', 'poll_results(uuid)',
    'review_event(uuid, boolean, text)', 'review_organiser(uuid, boolean, text)',
    'resolve_report(uuid, text)', 'platform_metrics()', 'set_user_role(uuid, public.app_role)',
    'list_users(text)', 'export_my_data()', 'delete_my_account()'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Trigger functions are never called directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.audit_change() from public, anon, authenticated;
revoke execute on function public.notify_event_update() from public, anon, authenticated;
revoke execute on function public.create_checkin_code() from public, anon, authenticated;
revoke execute on function public.set_question_author() from public, anon, authenticated;
revoke execute on function public.set_post_author() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
