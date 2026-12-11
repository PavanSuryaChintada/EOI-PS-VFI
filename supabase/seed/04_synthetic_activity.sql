-- Synthetic activity for the analytics dashboards (D-34). 120 fictional users (zz-synth-*@example.com, no password,
-- cannot sign in) with 12 weeks of sign-ups, checklist progress, past events, attendance and feedback.
-- Deterministic: the random generator is seeded. Dashboards label these figures as synthetic demo activity.

select setseed(0.2026);

delete from auth.users where email like 'zz-synth-%@example.com';

-- Sign-ups grow over 12 weeks (more recent weeks have more people).
-- Token columns must be '' (not null): Supabase Auth cannot read null tokens when it lists users.
insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change, phone_change,
                        phone_change_token, email_change_token_current, reauthentication_token,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
select gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
       format('zz-synth-%s@example.com', n), '', now(), '', '', '', '', '', '', '', '',
       '{"provider":"email","providers":["email"]}',
       jsonb_build_object('display_name', format('Synthetic user %s', n)),
       now() - make_interval(days => floor(84 * (1 - sqrt(random())))::int, hours => floor(random() * 12)::int),
       now()
from generate_series(1, 120) n;

update public.profiles p set
  created_at = u.created_at,
  situation = (array['student','student','researcher','professional','professional','job_seeker','partner','family','family','other']::public.situation_kind[])[1 + floor(random() * 10)::int],
  stage = (array['pre_arrival','recently_arrived','recently_arrived','settled']::public.arrival_stage[])[1 + floor(random() * 4)::int],
  municipality_id = 'vasteras',
  language = (array['en','en','en','en','en','sv','sv','sv','hi','hi']::text[])[1 + floor(random() * 10)::int],
  networking_opt_in = random() < 0.4
from auth.users u
where u.id = p.id and u.email like 'zz-synth-%@example.com';

-- About one in ten never finishes onboarding.
update public.profiles set situation = null, stage = null
where id in (select id from auth.users where email like 'zz-synth-%@example.com' order by random() limit 12);

-- Checklist progress: each onboarded person completes part of their own checklist after signing up.
insert into public.user_checklist_tasks (user_id, task_id, done_at)
select p.id, t.id,
       least(now(), p.created_at + make_interval(hours => 1 + floor(random() * 24 * least(20, greatest(1, extract(day from now() - p.created_at))))::int))
from public.profiles p
join auth.users u on u.id = p.id and u.email like 'zz-synth-%@example.com'
cross join lateral public.checklist_for(p.situation, p.stage, p.municipality_id) t
where p.situation is not null and random() < 0.55;

-- Saved information items.
insert into public.saved_items (user_id, info_item_id, created_at)
select p.id, i.id, p.created_at + interval '2 days'
from public.profiles p
join auth.users u on u.id = p.id and u.email like 'zz-synth-%@example.com'
cross join lateral (select id from public.info_items where published order by random() limit 1 + floor(random() * 3)::int) i
where random() < 0.5
on conflict do nothing;

-- Past events every three weeks, so attendance shows a trend.
insert into public.events (id, organiser_id, title, summary, description, agenda, category, format, municipality_id,
  venue, address, starts_at, ends_at, capacity, languages, audience, step_free, status, reviewed_at)
select gen_random_uuid(), '0a000000-0000-4000-8000-000000000001',
       e.title, e.summary, 'A past session in the synthetic demo history.', '[]', e.category::public.event_category, 'on_site', 'vasteras',
       'Newcomer Hub (demo venue)', 'Västerås city centre (fictional address)',
       pg_temp.local_at(-e.days_ago, '17:30'), pg_temp.local_at(-e.days_ago, '19:30'), e.capacity, '{en,sv}', '{}', true,
       'approved', now() - make_interval(days => e.days_ago + 10)
from (values
  ('Welcome evening for newcomers (autumn)', 'Meet other newcomers and learn the first steps.', 'welcome', 77, 45),
  ('Swedish language café: autumn start', 'Practise everyday Swedish over coffee.', 'language_cafe', 63, 30),
  ('Career evening: your first job in Sweden', 'CV tips and where to look for work.', 'career', 49, 60),
  ('Family afternoon: schools explained', 'Preschool and school places for parents.', 'welcome', 35, 35),
  ('Culture evening: festivals of light', 'Swedish and Indian traditions of light.', 'culture', 21, 70),
  ('Swedish language café: December', 'Practise everyday Swedish over coffee.', 'language_cafe', 9, 30)
) e(title, summary, category, days_ago, capacity);

-- Registrations for synthetic people who had signed up before each event; capacity is respected.
insert into public.event_registrations (event_id, user_id, status, networking_opt_in, checked_in_at, created_at)
select x.event_id, x.user_id, 'registered', random() < 0.4,
       case when random() < 0.78 then x.starts_at + make_interval(mins => floor(random() * 25)::int) end,
       x.starts_at - make_interval(days => 1 + floor(random() * 12)::int)
from (
  select e.id event_id, e.starts_at, e.capacity, p.id user_id,
         row_number() over (partition by e.id order by random()) rn
  from public.events e
  join public.profiles p on p.created_at < e.starts_at - interval '1 day'
  join auth.users u on u.id = p.id and u.email like 'zz-synth-%@example.com'
  where e.status = 'approved' and e.ends_at < now() and e.description like 'A past session%'
    and random() < 0.55
) x
where x.rn <= x.capacity - 2;

-- Some synthetic people also register for upcoming events (keeps two seats free everywhere).
insert into public.event_registrations (event_id, user_id, status, created_at)
select x.event_id, x.user_id, 'registered', now() - make_interval(days => floor(random() * 26)::int, hours => floor(random() * 20)::int)
from (
  select e.id event_id, e.capacity, e.registered_count, p.id user_id,
         row_number() over (partition by e.id order by random()) rn
  from public.events e
  join auth.users u on u.email like 'zz-synth-%@example.com'
  join public.profiles p on p.id = u.id
  where e.status = 'approved' and e.starts_at > now() and e.capacity >= 15 and random() < 0.18
) x
where x.rn <= least(x.capacity - x.registered_count - 2, 25);

update public.events e set registered_count =
  (select count(*) from public.event_registrations r where r.event_id = e.id and r.status = 'registered');

-- Feedback from about half of the attendees, mostly positive.
insert into public.event_feedback (event_id, user_id, rating, comment, consent_anonymous_use, created_at)
select r.event_id, r.user_id,
       (array[3,4,4,4,5,5,5,5,5,2]::smallint[])[1 + floor(random() * 10)::int],
       (array[null, null, 'Clear and practical.', 'I met people from my neighbourhood.', 'More time for questions, please.', 'The volunteers were very helpful.'])[1 + floor(random() * 6)::int],
       random() < 0.7,
       e.ends_at + interval '1 day'
from public.event_registrations r
join public.events e on e.id = r.event_id
join auth.users u on u.id = r.user_id and u.email like 'zz-synth-%@example.com'
where r.checked_in_at is not null and random() < 0.5;

-- Group memberships.
insert into public.community_memberships (community_id, user_id, created_at)
select c.id, p.id, p.created_at + interval '3 days'
from public.profiles p
join auth.users u on u.id = p.id and u.email like 'zz-synth-%@example.com'
cross join lateral (select id from public.communities order by random() limit floor(random() * 3)::int) c
on conflict do nothing;

-- The demo started with an empty audit log; keep it that way after the synthetic inserts.
delete from public.audit_log;
