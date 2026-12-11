-- Fixes from the schema review (docs agent, 11 Dec).

-- 1. Deleting an organiser's account keeps the organisation and its events (attendees keep their data);
--    an administrator can reassign the organisation later.
alter table public.organisers alter column owner_id drop not null;
alter table public.organisers drop constraint organisers_owner_id_fkey;
alter table public.organisers add constraint organisers_owner_id_fkey
  foreign key (owner_id) references public.profiles (id) on delete set null;

-- 2. Changing an approved organisation's identity sends it back to review, so the Verified label
--    cannot be carried over to a new name (R-21: no implied endorsement).
create function public.organiser_identity_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'approved' and not public.is_admin()
     and (new.name, new.kind, new.website) is distinct from (old.name, old.kind, old.website) then
    new.status := 'pending';
    new.review_note := null;
  end if;
  return new;
end $$;
create trigger organisers_identity_change before update on public.organisers
  for each row execute function public.organiser_identity_change();
revoke execute on function public.organiser_identity_change() from public, anon, authenticated;

-- 3. An event hidden after a report (rejected) is no longer visible to registrants; cancelled stays visible to them.
drop policy "events visible" on public.events;
create policy "events visible" on public.events for select
  using (
    status = 'approved'
    or organiser_id = (select public.my_organiser_id())
    or (select public.is_admin())
    or (status = 'cancelled' and public.is_registered(id))
  );

-- 4. Administrators work with aggregates, not other people's personal rows.
drop policy "own profile readable" on public.profiles;
create policy "own profile readable" on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy "own feedback select" on public.event_feedback;
create policy "own feedback select" on public.event_feedback for select to authenticated
  using (user_id = (select auth.uid()));

drop policy "registrations visible" on public.event_registrations;
create policy "registrations visible" on public.event_registrations for select to authenticated
  using (user_id = (select auth.uid()) or public.is_event_organiser(event_id));

drop policy "own memberships select" on public.community_memberships;
create policy "own memberships select" on public.community_memberships for select to authenticated
  using (user_id = (select auth.uid()));

-- 5. Seat counters stay consistent when an account is deleted (comment corrected).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  -- registered_count counts registered rows; remove this user's seats before the rows cascade away.
  update public.events e set registered_count = registered_count - 1
  from public.event_registrations r
  where r.event_id = e.id and r.user_id = v_uid and r.status = 'registered';
  delete from auth.users where id = v_uid;
end $$;

-- 6. Proxy for the brief's "time to find reliable information": median minutes from sign-up to the first
--    completed checklist task. Added to the impact dashboard.
create or replace function public.platform_metrics() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'users_onboarded', (select count(*) from public.profiles where situation is not null and stage is not null),
    'users_with_progress', (select count(distinct user_id) from public.user_checklist_tasks),
    'tasks_completed', (select count(*) from public.user_checklist_tasks),
    'median_minutes_to_first_task', (
      select round((percentile_cont(0.5) within group (order by extract(epoch from first_done - p.created_at) / 60))::numeric, 1)
      from (select user_id, min(done_at) first_done from public.user_checklist_tasks group by user_id) f
      join public.profiles p on p.id = f.user_id
      where first_done >= p.created_at),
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
