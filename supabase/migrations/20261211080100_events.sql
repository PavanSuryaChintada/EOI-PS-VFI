-- Module B: organisers, events, registrations, feedback, live features, notifications.

create type public.event_category as enum (
  'welcome', 'culture', 'embassy_community', 'university', 'career',
  'innovation', 'family_sports', 'volunteering', 'language_cafe'
);
create type public.event_format as enum ('on_site', 'online', 'hybrid');
create type public.event_status as enum ('draft', 'pending', 'approved', 'rejected', 'cancelled');
create type public.approval_status as enum ('pending', 'approved', 'rejected');
create type public.organiser_kind as enum ('university', 'employer', 'community', 'embassy', 'municipality', 'other');
create type public.registration_status as enum ('registered', 'cancelled');
create type public.notification_kind as enum ('reminder', 'event_update', 'event_cancelled', 'review_result');
create type public.resource_kind as enum ('resource', 'presentation', 'recording', 'certificate');

-- ---------- Organisers ----------
create table public.organisers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  kind public.organiser_kind not null,
  website text check (website is null or website ~ '^https?://'),
  description text check (char_length(description) <= 1000),
  status public.approval_status not null default 'pending',
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.organisers enable row level security;
create index organisers_status_idx on public.organisers (status);
create trigger organisers_touch before update on public.organisers for each row execute function public.touch_updated_at();
create trigger organisers_status_audit after update of status on public.organisers
  for each row when (old.status is distinct from new.status) execute function public.audit_change();

-- Applicants choose name/kind/website/description; status changes only through review_organiser().
revoke insert, update on public.organisers from anon, authenticated;
grant insert (owner_id, name, kind, website, description) on public.organisers to authenticated;
grant update (name, kind, website, description) on public.organisers to authenticated;

-- Approved organisation owned by the caller (null if none).
create function public.my_organiser_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.organisers where owner_id = (select auth.uid()) and status = 'approved'
$$;

-- ---------- Events ----------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null references public.organisers (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 140),
  summary text not null check (char_length(summary) between 1 and 300),
  description text not null default '' check (char_length(description) <= 5000),
  -- Ordered agenda rows [{"time": "17:30", "title": "Welcome"}]; read and written whole with the event.
  agenda jsonb not null default '[]' check (jsonb_typeof(agenda) = 'array'),
  category public.event_category not null,
  format public.event_format not null,
  municipality_id text references public.municipalities (id),
  venue text check (char_length(venue) <= 200),
  address text check (char_length(address) <= 300),
  online_url text check (online_url is null or online_url ~ '^https://'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity int not null check (capacity between 1 and 100000),
  -- Denormalised seat counter: lets guests see seats left without reading other people's registrations.
  -- Written only by register_for_event() / cancel_registration() under a row lock.
  registered_count int not null default 0 check (registered_count >= 0 and registered_count <= capacity),
  languages text[] not null default '{en}' check (cardinality(languages) >= 1),
  audience public.situation_kind[] not null default '{}',
  step_free boolean not null default false,
  accessibility_notes text check (char_length(accessibility_notes) <= 1000),
  preparation text check (char_length(preparation) <= 2000),
  price_note text check (char_length(price_note) <= 200),
  external_ticket_url text check (external_ticket_url is null or external_ticket_url ~ '^https://'),
  networking_enabled boolean not null default true,
  status public.event_status not null default 'draft',
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (format = 'online' or municipality_id is not null)
);
alter table public.events enable row level security;
create index events_organiser_idx on public.events (organiser_id);
create index events_listing_idx on public.events (status, starts_at);
create index events_municipality_idx on public.events (municipality_id, starts_at);
create index events_category_idx on public.events (category);
create index events_reviewed_by_idx on public.events (reviewed_by);
create index events_created_by_idx on public.events (created_by);
create index events_languages_idx on public.events using gin (languages);
create trigger events_touch before update on public.events for each row execute function public.touch_updated_at();
create trigger events_status_audit after update of status on public.events
  for each row when (old.status is distinct from new.status) execute function public.audit_change();

-- Organisers write content and draft/pending status only; review fields and the seat counter are server-owned.
revoke insert, update on public.events from anon, authenticated;
grant insert (organiser_id, title, summary, description, agenda, category, format, municipality_id, venue, address,
  online_url, starts_at, ends_at, capacity, languages, audience, step_free, accessibility_notes, preparation,
  price_note, external_ticket_url, networking_enabled, status) on public.events to authenticated;
grant update (title, summary, description, agenda, category, format, municipality_id, venue, address,
  online_url, starts_at, ends_at, capacity, languages, audience, step_free, accessibility_notes, preparation,
  price_note, external_ticket_url, networking_enabled, status) on public.events to authenticated;

create function public.is_event_organiser(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e join public.organisers o on o.id = e.organiser_id
    where e.id = p_event and o.owner_id = (select auth.uid())
  )
$$;

-- Check-in codes are separate so the public event row never exposes them.
create table public.event_checkin_codes (
  event_id uuid primary key references public.events (id) on delete cascade,
  code text not null default upper(substr(md5(gen_random_uuid()::text), 1, 6))
);
alter table public.event_checkin_codes enable row level security;

create function public.create_checkin_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.event_checkin_codes (event_id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger events_checkin_code after insert on public.events for each row execute function public.create_checkin_code();

-- ---------- Registrations ----------
create table public.event_registrations (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  status public.registration_status not null default 'registered',
  networking_opt_in boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.event_registrations enable row level security;
create index event_registrations_user_idx on public.event_registrations (user_id, status);
create trigger event_registrations_touch before update on public.event_registrations for each row execute function public.touch_updated_at();
revoke insert, update, delete on public.event_registrations from anon, authenticated;

create function public.is_registered(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.event_registrations
    where event_id = p_event and user_id = (select auth.uid()) and status = 'registered'
  )
$$;

-- ---------- Feedback (one per user per event, after the event, registrants only) ----------
create table public.event_feedback (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text check (char_length(comment) <= 2000),
  consent_anonymous_use boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table public.event_feedback enable row level security;
create index event_feedback_user_idx on public.event_feedback (user_id);

create function public.can_give_feedback(p_event uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_registered(p_event)
     and exists (select 1 from public.events where id = p_event and ends_at < now())
$$;

-- ---------- Resources and programme updates ----------
create table public.event_resources (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  kind public.resource_kind not null default 'resource',
  title text not null check (char_length(title) between 1 and 200),
  url text not null check (url ~ '^https://'),
  -- Recordings and photos are shown only when the organiser confirms participants consented (brief §06).
  consent_confirmed boolean not null default false,
  created_at timestamptz not null default now(),
  check (kind <> 'recording' or consent_confirmed)
);
alter table public.event_resources enable row level security;
create index event_resources_event_idx on public.event_resources (event_id);

create table public.event_updates (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
alter table public.event_updates enable row level security;
create index event_updates_event_idx on public.event_updates (event_id, created_at desc);

-- ---------- Q&A and polls (during the event) ----------
create table public.event_questions (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  -- Copied from the author's display name at insert: profiles are private to their owner.
  author_name text,
  body text not null check (char_length(body) between 1 and 1000),
  answer text check (char_length(answer) <= 2000),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.event_questions enable row level security;
create index event_questions_event_idx on public.event_questions (event_id, created_at);
create index event_questions_author_idx on public.event_questions (author_id);
revoke insert, update on public.event_questions from anon, authenticated;
grant insert (event_id, author_id, body) on public.event_questions to authenticated;

create table public.event_polls (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 300),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.event_polls enable row level security;
create index event_polls_event_idx on public.event_polls (event_id);

create table public.event_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.event_polls (id) on delete cascade,
  label text not null check (char_length(label) between 1 and 200),
  sort smallint not null default 0
);
alter table public.event_poll_options enable row level security;
create index event_poll_options_poll_idx on public.event_poll_options (poll_id, sort);

create table public.event_poll_votes (
  poll_id uuid not null references public.event_polls (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  option_id uuid not null references public.event_poll_options (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);
alter table public.event_poll_votes enable row level security;
create index event_poll_votes_user_idx on public.event_poll_votes (user_id);
create index event_poll_votes_option_idx on public.event_poll_votes (option_id);

create function public.poll_event(p_poll uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select event_id from public.event_polls where id = p_poll
$$;

-- ---------- Notifications (in-app) ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  event_id uuid references public.events (id) on delete cascade,
  title text not null,
  body text,
  due_at timestamptz not null default now(),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.notifications enable row level security;
create index notifications_user_idx on public.notifications (user_id, due_at desc);
create index notifications_event_idx on public.notifications (event_id);
revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Programme updates notify everyone registered.
create function public.notify_event_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, kind, event_id, title, body)
  select r.user_id, 'event_update', new.event_id, e.title, new.body
  from public.event_registrations r join public.events e on e.id = r.event_id
  where r.event_id = new.event_id and r.status = 'registered';
  return new;
end $$;
create trigger event_updates_notify after insert on public.event_updates for each row execute function public.notify_event_update();

create function public.set_question_author() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.author_name := (select display_name from public.profiles where id = new.author_id);
  return new;
end $$;
create trigger event_questions_author before insert on public.event_questions for each row execute function public.set_question_author();

-- ---------- Policies ----------
create policy "organisers visible" on public.organisers for select
  using (status = 'approved' or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "organiser apply" on public.organisers for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'pending');
create policy "organiser edit own" on public.organisers for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "organiser admin delete" on public.organisers for delete to authenticated
  using ((select public.is_admin()));

create policy "events visible" on public.events for select
  using (
    status = 'approved'
    or organiser_id = (select public.my_organiser_id())
    or (select public.is_admin())
    or public.is_registered(id)
  );
create policy "organiser creates events" on public.events for insert to authenticated
  with check (organiser_id = (select public.my_organiser_id()) and status in ('draft', 'pending'));
-- Editing an approved event sends it back to review: the new row must be draft or pending.
create policy "organiser edits own events" on public.events for update to authenticated
  using (organiser_id = (select public.my_organiser_id()) and status <> 'cancelled')
  with check (organiser_id = (select public.my_organiser_id()) and status in ('draft', 'pending'));
create policy "event delete" on public.events for delete to authenticated
  using ((organiser_id = (select public.my_organiser_id()) and status in ('draft', 'rejected')) or (select public.is_admin()));

create policy "checkin code organiser" on public.event_checkin_codes for select to authenticated
  using (public.is_event_organiser(event_id) or (select public.is_admin()));

create policy "registrations visible" on public.event_registrations for select to authenticated
  using (user_id = (select auth.uid()) or public.is_event_organiser(event_id) or (select public.is_admin()));

create policy "own feedback select" on public.event_feedback for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "feedback after event" on public.event_feedback for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_give_feedback(event_id));

-- Resources and updates are visible wherever the event itself is visible.
create policy "resources visible" on public.event_resources for select
  using (exists (select 1 from public.events e where e.id = event_id));
create policy "resources organiser write" on public.event_resources for all to authenticated
  using (public.is_event_organiser(event_id) or (select public.is_admin()))
  with check (public.is_event_organiser(event_id) or (select public.is_admin()));

create policy "updates visible" on public.event_updates for select
  using (exists (select 1 from public.events e where e.id = event_id));
create policy "updates organiser write" on public.event_updates for insert to authenticated
  with check (public.is_event_organiser(event_id) or (select public.is_admin()));
create policy "updates organiser delete" on public.event_updates for delete to authenticated
  using (public.is_event_organiser(event_id) or (select public.is_admin()));

create policy "questions visible to participants" on public.event_questions for select to authenticated
  using (
    (public.is_registered(event_id) and (not hidden or author_id = (select auth.uid())))
    or public.is_event_organiser(event_id)
    or (select public.is_admin())
  );
create policy "registrants ask" on public.event_questions for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_registered(event_id));
create policy "own question delete" on public.event_questions for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));

create policy "polls visible to participants" on public.event_polls for select to authenticated
  using (public.is_registered(event_id) or public.is_event_organiser(event_id) or (select public.is_admin()));
create policy "polls organiser write" on public.event_polls for all to authenticated
  using (public.is_event_organiser(event_id) or (select public.is_admin()))
  with check (public.is_event_organiser(event_id) or (select public.is_admin()));

create policy "poll options visible" on public.event_poll_options for select to authenticated
  using (exists (select 1 from public.event_polls p where p.id = poll_id));
create policy "poll options organiser write" on public.event_poll_options for all to authenticated
  using (public.is_event_organiser(public.poll_event(poll_id)) or (select public.is_admin()))
  with check (public.is_event_organiser(public.poll_event(poll_id)) or (select public.is_admin()));

create policy "own votes select" on public.event_poll_votes for select to authenticated
  using (user_id = (select auth.uid()));
create policy "registrants vote once" on public.event_poll_votes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.is_registered(public.poll_event(poll_id))
    and exists (select 1 from public.event_polls p where p.id = poll_id and p.open)
    and exists (select 1 from public.event_poll_options o where o.id = option_id and o.poll_id = event_poll_votes.poll_id)
  );

create policy "own notifications select" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own notifications mark read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own notifications delete" on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------- Functions: registration lifecycle ----------
-- Errors are raised with stable snake_case messages the client maps to translated text.
create function public.register_for_event(p_event uuid) returns public.event_registrations
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_event public.events;
  v_reg public.event_registrations;
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  select * into v_event from public.events where id = p_event for update;
  if not found or v_event.status <> 'approved' then raise exception 'event_not_open'; end if;
  if v_event.starts_at <= now() then raise exception 'event_started'; end if;

  select * into v_reg from public.event_registrations where event_id = p_event and user_id = v_uid;
  if found and v_reg.status = 'registered' then return v_reg; end if;
  if v_event.registered_count >= v_event.capacity then raise exception 'event_full'; end if;

  insert into public.event_registrations (event_id, user_id, status)
  values (p_event, v_uid, 'registered')
  on conflict (event_id, user_id) do update set status = 'registered', checked_in_at = null
  returning * into v_reg;

  update public.events set registered_count = registered_count + 1 where id = p_event;

  delete from public.notifications where user_id = v_uid and event_id = p_event and kind = 'reminder';
  insert into public.notifications (user_id, kind, event_id, title, due_at)
  values (v_uid, 'reminder', p_event, v_event.title,
          greatest(now(), v_event.starts_at - make_interval(hours => coalesce(public.setting_int('reminder_lead_hours'), 24))));
  return v_reg;
end $$;

create function public.cancel_registration(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'not_signed_in'; end if;
  perform 1 from public.events where id = p_event for update;
  update public.event_registrations set status = 'cancelled', networking_opt_in = false
  where event_id = p_event and user_id = v_uid and status = 'registered';
  if found then
    update public.events set registered_count = registered_count - 1 where id = p_event;
    delete from public.notifications where user_id = v_uid and event_id = p_event and kind = 'reminder';
  end if;
end $$;

create function public.set_event_networking(p_event uuid, p_opt_in boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.event_registrations set networking_opt_in = p_opt_in
  where event_id = p_event and user_id = (select auth.uid()) and status = 'registered';
  if not found then raise exception 'not_registered'; end if;
end $$;

-- Self check-in with the code shown at the venue, from 2 hours before start until the end.
create function public.check_in(p_event uuid, p_code text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_at timestamptz;
begin
  if not public.is_registered(p_event) then raise exception 'not_registered'; end if;
  if not exists (select 1 from public.events where id = p_event
                 and now() between starts_at - interval '2 hours' and ends_at) then
    raise exception 'checkin_closed';
  end if;
  if not exists (select 1 from public.event_checkin_codes where event_id = p_event and code = upper(trim(p_code))) then
    raise exception 'wrong_code';
  end if;
  update public.event_registrations set checked_in_at = coalesce(checked_in_at, now())
  where event_id = p_event and user_id = (select auth.uid())
  returning checked_in_at into v_at;
  return v_at;
end $$;

-- Mutual consent: the caller sees only attendees who opted in, and only after opting in themselves.
create function public.event_attendees(p_event uuid)
returns table (display_name text, situation public.situation_kind)
language sql stable security definer set search_path = '' as $$
  select p.display_name, p.situation
  from public.event_registrations r
  join public.profiles p on p.id = r.user_id
  join public.events e on e.id = r.event_id
  where r.event_id = p_event
    and e.networking_enabled
    and r.status = 'registered' and r.networking_opt_in and p.networking_opt_in
    and r.user_id <> (select auth.uid())
    and exists (
      select 1 from public.event_registrations me join public.profiles mp on mp.id = me.user_id
      where me.event_id = p_event and me.user_id = (select auth.uid())
        and me.status = 'registered' and me.networking_opt_in and mp.networking_opt_in
    )
  order by p.display_name
$$;

create function public.event_registrants(p_event uuid)
returns table (user_id uuid, display_name text, status public.registration_status,
               registered_at timestamptz, checked_in_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.is_event_organiser(p_event) or public.is_admin()) then raise exception 'forbidden'; end if;
  return query
    select r.user_id, p.display_name, r.status, r.created_at, r.checked_in_at
    from public.event_registrations r join public.profiles p on p.id = r.user_id
    where r.event_id = p_event
    order by r.created_at;
end $$;

create function public.organiser_mark_checked_in(p_event uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_event_organiser(p_event) or public.is_admin()) then raise exception 'forbidden'; end if;
  update public.event_registrations set checked_in_at = coalesce(checked_in_at, now())
  where event_id = p_event and user_id = p_user and status = 'registered';
  if not found then raise exception 'not_registered'; end if;
end $$;

create function public.cancel_event(p_event uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_event_organiser(p_event) or public.is_admin()) then raise exception 'forbidden'; end if;
  update public.events set status = 'cancelled' where id = p_event and status <> 'cancelled';
  if found then
    delete from public.notifications where event_id = p_event and kind = 'reminder';
    insert into public.notifications (user_id, kind, event_id, title)
    select r.user_id, 'event_cancelled', p_event, e.title
    from public.event_registrations r join public.events e on e.id = r.event_id
    where r.event_id = p_event and r.status = 'registered';
  end if;
end $$;

-- Aggregate only: counts, average and consented comments; never who said what.
create function public.event_feedback_summary(p_event uuid)
returns table (responses bigint, avg_rating numeric, comments text[])
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.is_event_organiser(p_event) or public.is_admin()) then raise exception 'forbidden'; end if;
  return query
    select count(*), round(avg(f.rating), 2),
           coalesce(array_agg(f.comment) filter (where f.consent_anonymous_use and f.comment is not null and f.comment <> ''), '{}')
    from public.event_feedback f where f.event_id = p_event;
end $$;

create function public.organiser_stats()
returns table (event_id uuid, title text, starts_at timestamptz, status public.event_status,
               capacity int, registered int, checked_in bigint, feedback_count bigint, avg_rating numeric)
language sql stable security definer set search_path = '' as $$
  select e.id, e.title, e.starts_at, e.status, e.capacity, e.registered_count,
         (select count(*) from public.event_registrations r where r.event_id = e.id and r.checked_in_at is not null),
         (select count(*) from public.event_feedback f where f.event_id = e.id),
         (select round(avg(f.rating), 2) from public.event_feedback f where f.event_id = e.id)
  from public.events e
  where e.organiser_id = (select public.my_organiser_id())
  order by e.starts_at desc
$$;

create function public.answer_question(p_question uuid, p_answer text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_event uuid;
begin
  select event_id into v_event from public.event_questions where id = p_question;
  if v_event is null then raise exception 'not_found'; end if;
  if not (public.is_event_organiser(v_event) or public.is_admin()) then raise exception 'forbidden'; end if;
  update public.event_questions set answer = nullif(trim(p_answer), '') where id = p_question;
end $$;

create function public.poll_results(p_poll uuid)
returns table (option_id uuid, label text, votes bigint)
language plpgsql stable security definer set search_path = '' as $$
declare v_event uuid := public.poll_event(p_poll);
begin
  if v_event is null then raise exception 'not_found'; end if;
  if not (public.is_registered(v_event) or public.is_event_organiser(v_event) or public.is_admin()) then
    raise exception 'forbidden';
  end if;
  return query
    select o.id, o.label, count(v.user_id)
    from public.event_poll_options o left join public.event_poll_votes v on v.option_id = o.id
    where o.poll_id = p_poll
    group by o.id, o.label, o.sort
    order by o.sort;
end $$;

-- Rule-based recommendations (no AI): upcoming approved events in the user's municipality or online,
-- for their situation, not already registered. Welcome sessions first.
create function public.recommended_events(p_situation public.situation_kind, p_municipality text, p_limit int default 3)
returns setof public.events
language sql stable set search_path = '' as $$
  select e.*
  from public.events e
  where e.status = 'approved'
    and e.starts_at > now()
    and (e.municipality_id = p_municipality or e.format <> 'on_site')
    and (cardinality(e.audience) = 0 or p_situation = any (e.audience))
    and not public.is_registered(e.id)
  order by (e.category = 'welcome') desc, e.starts_at
  limit least(greatest(p_limit, 1), 20)
$$;

-- ---------- Functions: review ----------
create function public.review_event(p_event uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_title text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.events
  set status = case when p_approve then 'approved'::public.event_status else 'rejected'::public.event_status end,
      review_note = nullif(trim(p_note), ''), reviewed_by = (select auth.uid()), reviewed_at = now()
  where id = p_event and status = 'pending'
  returning title into v_title;
  if not found then raise exception 'not_pending'; end if;
  select o.owner_id into v_owner from public.events e join public.organisers o on o.id = e.organiser_id where e.id = p_event;
  insert into public.notifications (user_id, kind, event_id, title, body)
  values (v_owner, 'review_result', p_event, v_title, case when p_approve then 'approved' else 'rejected' end);
end $$;

create function public.review_organiser(p_organiser uuid, p_approve boolean, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid; v_name text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  update public.organisers
  set status = case when p_approve then 'approved'::public.approval_status else 'rejected'::public.approval_status end,
      review_note = nullif(trim(p_note), ''), reviewed_at = now()
  where id = p_organiser and status = 'pending'
  returning owner_id, name into v_owner, v_name;
  if not found then raise exception 'not_pending'; end if;
  if p_approve then
    update public.profiles set role = 'organiser' where id = v_owner and role = 'user';
  end if;
  insert into public.notifications (user_id, kind, title, body)
  values (v_owner, 'review_result', v_name, case when p_approve then 'approved' else 'rejected' end);
end $$;
