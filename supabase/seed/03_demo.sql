-- Demo scenario. Synthetic people, fictional organisations and venues. Times are relative to now()
-- (Europe/Stockholm) so the past, live and upcoming events are right whenever the seed runs (D-17).

-- ---------- Reset user-generated data ----------
delete from public.reports;
delete from public.community_posts;
delete from public.community_memberships;
delete from public.communities;
delete from public.notifications;
delete from public.events;          -- cascades registrations, feedback, resources, updates, Q&A, polls, codes
delete from public.organisers;
delete from public.user_checklist_tasks;
delete from public.saved_items;
delete from public.role_invitations;

create temporary table demo_users on commit drop as
  select email, id from auth.users where email like '%@example.com';

create function pg_temp.uid(p_email text) returns uuid language sql stable as $$
  select id from demo_users where email = p_email
$$;
-- Local Stockholm time d days from today at clock time t.
create function pg_temp.local_at(d int, t time) returns timestamptz language sql stable as $$
  select (date_trunc('day', now() at time zone 'Europe/Stockholm') + make_interval(days => d) + t) at time zone 'Europe/Stockholm'
$$;

-- ---------- Profiles and roles ----------
update public.profiles set role = 'user', situation = null, stage = null, municipality_id = null,
  networking_opt_in = false, language = 'en'
where id in (select id from demo_users);

update public.profiles set situation = 'family', stage = 'recently_arrived', municipality_id = 'vasteras'
where id = pg_temp.uid('newcomer@example.com');
update public.profiles set situation = 'student', stage = 'pre_arrival', municipality_id = 'vasteras', networking_opt_in = true
where id = pg_temp.uid('newcomer2@example.com');
update public.profiles set role = 'organiser', situation = 'professional', stage = 'settled', municipality_id = 'vasteras'
where id in (pg_temp.uid('organiser@example.com'), pg_temp.uid('organiser2@example.com'));
update public.profiles set situation = 'family', stage = 'settled', municipality_id = 'vasteras'
where id = pg_temp.uid('applicant@example.com');
update public.profiles set role = 'content_admin' where id = pg_temp.uid('content@example.com');
update public.profiles set role = 'admin' where id = pg_temp.uid('admin@example.com');
update public.profiles set role = 'super_admin' where id = pg_temp.uid('superadmin@example.com');

-- ---------- Checklist progress (owner-only rows; used in the RLS demo) ----------
insert into public.user_checklist_tasks (user_id, task_id, done_at)
select pg_temp.uid('newcomer@example.com'), t.id, now() - interval '2 days'
from public.checklist_for('family', 'recently_arrived', 'vasteras') t limit 2;

insert into public.user_checklist_tasks (user_id, task_id, done_at)
select pg_temp.uid('newcomer2@example.com'), t.id, now() - interval '5 days'
from public.checklist_for('student', 'pre_arrival', 'vasteras') t limit 3;

-- ---------- Organisers ----------
insert into public.organisers (id, owner_id, name, kind, description, status, reviewed_at) values
  ('0a000000-0000-4000-8000-000000000001', pg_temp.uid('organiser@example.com'),
   'Västerås Newcomer Network (demo)', 'community',
   'A fictional volunteer network used in this prototype. It runs welcome evenings, language cafés and family activities.',
   'approved', now() - interval '30 days'),
  ('0a000000-0000-4000-8000-000000000002', pg_temp.uid('organiser2@example.com'),
   'Demo University International Office', 'university',
   'A fictional university office used in this prototype. It runs student meetups and career events.',
   'approved', now() - interval '30 days'),
  ('0a000000-0000-4000-8000-000000000003', pg_temp.uid('applicant@example.com'),
   'Västerås International Families Club (demo)', 'community',
   'A fictional parents'' club that wants to publish family activities.',
   'pending', null);

-- ---------- Events ----------
insert into public.events (id, organiser_id, title, summary, description, agenda, category, format, municipality_id,
  venue, address, online_url, starts_at, ends_at, capacity, languages, audience, step_free, accessibility_notes,
  preparation, price_note, networking_enabled, status, reviewed_at) values
-- Upcoming welcome session: the one the demo registers for.
('0e000000-0000-4000-8000-000000000001', '0a000000-0000-4000-8000-000000000001',
 'Welcome to Västerås: newcomer orientation',
 'Your first weeks in Västerås explained: registration, healthcare, schools and where to find help.',
 'A relaxed evening for people who have recently moved to Västerås. Volunteers walk through the first practical steps and point you to the official pages. You can ask questions in English or Swedish. This session gives general guidance only and does not replace official advice.',
 '[{"time":"17:30","title":"Welcome and introductions"},{"time":"17:45","title":"First weeks: population registration, healthcare and schools"},{"time":"18:30","title":"Meet local associations and groups"},{"time":"19:00","title":"Questions and fika"}]',
 'welcome', 'on_site', 'vasteras', 'Newcomer Hub (demo venue)', 'Västerås city centre (fictional address)', null,
 pg_temp.local_at(3, '17:30'), pg_temp.local_at(3, '19:30'), 40, '{en,sv}', '{}', true,
 'Step-free entrance. Hearing loop on request. A quiet room is available.',
 'Bring your questions. You do not need to bring any documents.', 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000002', '0a000000-0000-4000-8000-000000000001',
 'Family welcome afternoon: preschool and school in Västerås',
 'How preschool and school places work, explained for parents who are new to Sweden.',
 'For parents and carers. We explain how to find the municipality''s preschool and school pages, what school choice means and where to ask questions. Children are welcome; there is a play corner.',
 '[{"time":"14:00","title":"Welcome"},{"time":"14:15","title":"Preschool and school: where to start"},{"time":"15:00","title":"Questions in small groups"},{"time":"15:45","title":"Meet other families"}]',
 'welcome', 'on_site', 'vasteras', 'Family Room (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(6, '14:00'), pg_temp.local_at(6, '16:00'), 25, '{en,hi}', '{family,partner}', true,
 'Step-free entrance and baby changing room.', 'Write down your questions about preschool and school.', 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000003', '0a000000-0000-4000-8000-000000000001',
 'Swedish language café for beginners',
 'Practise everyday Swedish over coffee with volunteers. All levels welcome.',
 'Small tables, simple topics and patient volunteers. Speak as much or as little as you like.',
 '[{"time":"18:00","title":"Coffee and small-group conversation"},{"time":"19:00","title":"Useful phrases for the week"}]',
 'language_cafe', 'on_site', 'vasteras', 'Café corner (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(2, '18:00'), pg_temp.local_at(2, '19:30'), 20, '{sv,en}', '{}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000004', '0a000000-0000-4000-8000-000000000001',
 'Winter traditions in Sweden: an evening for newcomers',
 'Learn about Swedish winter traditions and share your own over music and food.',
 'An informal cultural evening. Residents and newcomers share winter traditions from Sweden, India and elsewhere.',
 '[{"time":"18:00","title":"Welcome"},{"time":"18:20","title":"Winter traditions in Sweden"},{"time":"19:00","title":"Traditions from around the world"},{"time":"19:45","title":"Music and food"}]',
 'culture', 'on_site', 'vasteras', 'Community Hall (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(4, '18:00'), pg_temp.local_at(4, '20:30'), 80, '{en,sv}', '{}', true,
 'Step-free entrance. Seating available.', null, 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000005', '0a000000-0000-4000-8000-000000000002',
 'Career evening: CVs and job search in Sweden',
 'How Swedish CVs and job applications usually look, and where to search for jobs.',
 'Short talks followed by CV feedback in small groups. Join on site or online.',
 '[{"time":"17:00","title":"Job search in Sweden: where to look"},{"time":"17:30","title":"What a Swedish CV usually looks like"},{"time":"18:00","title":"CV feedback in small groups"}]',
 'career', 'hybrid', 'vasteras', 'Lecture room 2 (demo venue)', 'Västerås (fictional address)', 'https://example.com/demo-stream',
 pg_temp.local_at(10, '17:00'), pg_temp.local_at(10, '19:00'), 60, '{en}', '{professional,job_seeker,partner,student,researcher}', true,
 'Step-free entrance. Live captions online.', 'Bring your CV on paper or on your phone.', 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000006', '0a000000-0000-4000-8000-000000000001',
 'Online: everyday banking and digital ID questions',
 'An online question session about opening a bank account and digital identification.',
 'Volunteers explain where to find official and bank information about accounts and digital ID. We do not give financial advice.',
 '[{"time":"12:00","title":"Where to find reliable information"},{"time":"12:20","title":"Your questions"}]',
 'welcome', 'online', null, null, null, 'https://example.com/demo-meeting',
 pg_temp.local_at(5, '12:00'), pg_temp.local_at(5, '13:00'), 100, '{en,hi}', '{}', false,
 'Online with live captions.', null, 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000007', '0a000000-0000-4000-8000-000000000002',
 'International student meetup',
 'Meet other international students and researchers in Västerås.',
 'Games, fika and tips from students who arrived last year.',
 '[{"time":"16:00","title":"Welcome and games"},{"time":"17:00","title":"Tips from last year''s students"}]',
 'university', 'on_site', 'vasteras', 'Student lounge (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(12, '16:00'), pg_temp.local_at(12, '18:00'), 50, '{en}', '{student,researcher}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000008', '0a000000-0000-4000-8000-000000000002',
 'Community innovation workshop',
 'A one-day workshop to design small digital tools for your community.',
 'Work in mixed teams of newcomers and residents. No coding experience needed.',
 '[{"time":"09:00","title":"Introduction and team building"},{"time":"10:00","title":"Design session"},{"time":"14:30","title":"Short presentations"}]',
 'innovation', 'hybrid', 'vasteras', 'Workshop space (demo venue)', 'Västerås (fictional address)', 'https://example.com/demo-workshop',
 pg_temp.local_at(20, '09:00'), pg_temp.local_at(20, '16:00'), 30, '{en,sv}', '{}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000009', '0a000000-0000-4000-8000-000000000001',
 'Volunteer at the winter clothes swap',
 'Help sort and hand out winter clothes for families who are new to Sweden.',
 'A practical way to meet people and help others. Tasks for every ability.',
 '[{"time":"10:00","title":"Sorting"},{"time":"12:00","title":"Swap opens"}]',
 'volunteering', 'on_site', 'vasteras', 'Community Hall (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(8, '10:00'), pg_temp.local_at(8, '14:00'), 15, '{en,sv}', '{}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '10 days'),
('0e000000-0000-4000-8000-000000000010', '0a000000-0000-4000-8000-000000000001',
 'Family skating afternoon',
 'Try ice skating together. Skates and helmets can be borrowed.',
 'Volunteers help beginners. Warm drinks afterwards.',
 '[{"time":"13:00","title":"Skating"},{"time":"14:30","title":"Warm drinks"}]',
 'family_sports', 'on_site', 'vasteras', 'Outdoor rink (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(14, '13:00'), pg_temp.local_at(14, '15:00'), 30, '{en,sv}', '{family}', false,
 'Outdoor ice. Limited step-free access.', 'Wear warm clothes and gloves.', 'Free', true, 'approved', now() - interval '10 days'),
-- Full event: shows the capacity state.
('0e000000-0000-4000-8000-000000000011', '0a000000-0000-4000-8000-000000000001',
 'Small-group fika for new parents',
 'A small, calm meeting for parents who have just arrived.',
 'Limited to a few people so everyone can talk.',
 '[{"time":"10:00","title":"Fika and conversation"}]',
 'family_sports', 'on_site', 'vasteras', 'Family Room (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(7, '10:00'), pg_temp.local_at(7, '11:30'), 2, '{en}', '{family,partner}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '10 days'),
-- Past event: the demo user gives feedback and gets a certificate and follow-up resources.
('0e000000-0000-4000-8000-000000000012', '0a000000-0000-4000-8000-000000000001',
 'Welcome evening for newcomers',
 'An evening to meet other newcomers and learn the first practical steps in Västerås.',
 'Thank you to everyone who came. Slides and useful links are under Resources.',
 '[{"time":"17:30","title":"Welcome"},{"time":"18:00","title":"First steps in Västerås"},{"time":"19:00","title":"Fika"}]',
 'welcome', 'on_site', 'vasteras', 'Newcomer Hub (demo venue)', 'Västerås city centre (fictional address)', null,
 pg_temp.local_at(-4, '17:30'), pg_temp.local_at(-4, '19:30'), 40, '{en,sv}', '{}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '20 days'),
-- Live now: check-in, programme updates, Q&A, poll, networking.
('0e000000-0000-4000-8000-000000000013', '0a000000-0000-4000-8000-000000000001',
 'Language café: live session',
 'Practise Swedish and English together. Happening now.',
 'Drop in, check in with the code at the door and join a table.',
 '[{"time":"Now","title":"Conversation tables"},{"time":"Later","title":"Vote on next week''s topic"}]',
 'language_cafe', 'on_site', 'vasteras', 'Café corner (demo venue)', 'Västerås (fictional address)', null,
 now() - interval '30 minutes', now() + interval '150 minutes', 30, '{sv,en}', '{}', true,
 'Step-free entrance.', null, 'Free', true, 'approved', now() - interval '10 days'),
-- Pending review: the administrator approves it in the demo.
('0e000000-0000-4000-8000-000000000014', '0a000000-0000-4000-8000-000000000001',
 'Community information evening: festivals and associations in Västerås',
 'Meet cultural associations and learn how to join community celebrations.',
 'Local associations present what they do and how newcomers can take part.',
 '[{"time":"18:00","title":"Associations present"},{"time":"19:00","title":"Questions and sign-ups"}]',
 'embassy_community', 'on_site', 'vasteras', 'Community Hall (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(18, '18:00'), pg_temp.local_at(18, '20:00'), 60, '{en,hi,sv}', '{}', true,
 'Step-free entrance.', null, 'Free', true, 'pending', null),
-- Draft: visible only to its organiser.
('0e000000-0000-4000-8000-000000000015', '0a000000-0000-4000-8000-000000000001',
 'Spring picnic (draft)',
 'A picnic in the park when the weather is warmer.',
 '', '[]', 'family_sports', 'on_site', 'vasteras', 'City park (demo venue)', 'Västerås (fictional address)', null,
 pg_temp.local_at(60, '12:00'), pg_temp.local_at(60, '15:00'), 100, '{en,sv}', '{}', true,
 null, null, 'Free', true, 'draft', null);

-- Known check-in code for the live demo event (shown in the organiser console).
update public.event_checkin_codes set code = 'LIVE26' where event_id = '0e000000-0000-4000-8000-000000000013';

-- ---------- Registrations ----------
insert into public.event_registrations (event_id, user_id, status, networking_opt_in, checked_in_at, created_at) values
  ('0e000000-0000-4000-8000-000000000012', pg_temp.uid('newcomer@example.com'), 'registered', false, pg_temp.local_at(-4, '17:35'), now() - interval '9 days'),
  ('0e000000-0000-4000-8000-000000000012', pg_temp.uid('newcomer2@example.com'), 'registered', true, pg_temp.local_at(-4, '17:40'), now() - interval '8 days'),
  ('0e000000-0000-4000-8000-000000000013', pg_temp.uid('newcomer@example.com'), 'registered', false, null, now() - interval '2 days'),
  ('0e000000-0000-4000-8000-000000000013', pg_temp.uid('newcomer2@example.com'), 'registered', true, now() - interval '20 minutes', now() - interval '3 days'),
  ('0e000000-0000-4000-8000-000000000011', pg_temp.uid('newcomer2@example.com'), 'registered', false, null, now() - interval '3 days'),
  ('0e000000-0000-4000-8000-000000000011', pg_temp.uid('applicant@example.com'), 'registered', false, null, now() - interval '3 days'),
  ('0e000000-0000-4000-8000-000000000003', pg_temp.uid('newcomer2@example.com'), 'registered', false, null, now() - interval '1 day');

update public.events e set registered_count =
  (select count(*) from public.event_registrations r where r.event_id = e.id and r.status = 'registered');

-- ---------- Feedback, resources, updates ----------
insert into public.event_feedback (event_id, user_id, rating, comment, consent_anonymous_use, created_at) values
  ('0e000000-0000-4000-8000-000000000012', pg_temp.uid('newcomer2@example.com'), 5,
   'Clear and friendly. The part about schools and registration helped a lot.', true, now() - interval '3 days');

insert into public.event_resources (event_id, kind, title, url) values
  ('0e000000-0000-4000-8000-000000000012', 'resource', 'Information Sweden: official information for newcomers', 'https://www.informationsverige.se/en/'),
  ('0e000000-0000-4000-8000-000000000012', 'presentation', 'Slides: first steps in Västerås (demo file)', 'https://example.com/demo-slides.pdf');

insert into public.event_updates (event_id, body, created_at) values
  ('0e000000-0000-4000-8000-000000000012', 'Thank you for coming. Slides and useful links are now under Resources.', now() - interval '3 days'),
  ('0e000000-0000-4000-8000-000000000013', 'We are at the tables by the window today. Ask a volunteer if you need help.', now() - interval '25 minutes');

-- The trigger above notified registrants; keep the demo inbox tidy and add the due reminder for the live session.
insert into public.notifications (user_id, kind, event_id, title, due_at) values
  (pg_temp.uid('newcomer@example.com'), 'reminder', '0e000000-0000-4000-8000-000000000013',
   'Language café: live session', now() - interval '1 day');

-- ---------- Live Q&A and poll ----------
insert into public.event_questions (event_id, author_id, body, answer, created_at) values
  ('0e000000-0000-4000-8000-000000000013', pg_temp.uid('newcomer2@example.com'),
   'Is there a beginners'' table today?', 'Yes. The table by the door is for beginners.', now() - interval '15 minutes');

insert into public.event_polls (id, event_id, question, open) values
  ('0f000000-0000-4000-8000-000000000001', '0e000000-0000-4000-8000-000000000013', 'Which topic should we practise next week?', true);
insert into public.event_poll_options (id, poll_id, label, sort) values
  ('0f100000-0000-4000-8000-000000000001', '0f000000-0000-4000-8000-000000000001', 'Housing and renting', 1),
  ('0f100000-0000-4000-8000-000000000002', '0f000000-0000-4000-8000-000000000001', 'Visiting the doctor', 2),
  ('0f100000-0000-4000-8000-000000000003', '0f000000-0000-4000-8000-000000000001', 'Job interviews', 3),
  ('0f100000-0000-4000-8000-000000000004', '0f000000-0000-4000-8000-000000000001', 'School and preschool', 4);
insert into public.event_poll_votes (poll_id, user_id, option_id) values
  ('0f000000-0000-4000-8000-000000000001', pg_temp.uid('newcomer2@example.com'), '0f100000-0000-4000-8000-000000000003');

-- ---------- Communities ----------
insert into public.communities (id, slug, name, description, kind, municipality_id, situations) values
  ('0c000000-0000-4000-8000-000000000001', 'vasteras-newcomers', 'Västerås newcomers',
   'Ask practical questions and share tips with other people who are new to Västerås.', 'community', 'vasteras', '{}'),
  ('0c000000-0000-4000-8000-000000000002', 'parents-new-to-vasteras', 'Parents new to Västerås',
   'For parents and carers: preschool, school, activities and support.', 'community', 'vasteras', '{family,partner}'),
  ('0c000000-0000-4000-8000-000000000003', 'international-students-vasteras', 'International students in Västerås',
   'Meet other international students and researchers.', 'community', 'vasteras', '{student,researcher}'),
  ('0c000000-0000-4000-8000-000000000004', 'swedish-practice', 'Swedish practice group',
   'Find language cafés and practise partners.', 'community', 'vasteras', '{}'),
  ('0c000000-0000-4000-8000-000000000005', 'indian-community-vasteras', 'Indian community in Västerås (demo group)',
   'Festivals, food and friendship. A fictional demo group.', 'community', 'vasteras', '{}'),
  ('0c000000-0000-4000-8000-000000000006', 'professionals-vasteras', 'Working professionals and job seekers',
   'Share job leads, CV tips and networking events.', 'community', 'vasteras', '{professional,job_seeker,partner}');

insert into public.community_memberships (community_id, user_id) values
  ('0c000000-0000-4000-8000-000000000001', pg_temp.uid('newcomer2@example.com')),
  ('0c000000-0000-4000-8000-000000000003', pg_temp.uid('newcomer2@example.com')),
  ('0c000000-0000-4000-8000-000000000005', pg_temp.uid('newcomer2@example.com')),
  ('0c000000-0000-4000-8000-000000000001', pg_temp.uid('organiser@example.com')),
  ('0c000000-0000-4000-8000-000000000002', pg_temp.uid('applicant@example.com')),
  ('0c000000-0000-4000-8000-000000000001', pg_temp.uid('applicant@example.com'));

insert into public.community_posts (id, community_id, author_id, body, created_at) values
  ('0d000000-0000-4000-8000-000000000001', '0c000000-0000-4000-8000-000000000001', pg_temp.uid('organiser@example.com'),
   'Welcome to the group. Our next orientation evening is listed under Events.', now() - interval '6 days'),
  ('0d000000-0000-4000-8000-000000000002', '0c000000-0000-4000-8000-000000000001', pg_temp.uid('newcomer2@example.com'),
   'Does anyone know a good place to practise Swedish at the weekend?', now() - interval '2 days'),
  ('0d000000-0000-4000-8000-000000000003', '0c000000-0000-4000-8000-000000000001', pg_temp.uid('applicant@example.com'),
   'Cheap apartment contracts available, pay a deposit by message and I send the keys.', now() - interval '1 day');

-- A reported rental-scam post waits in the moderation queue.
insert into public.reports (reporter_id, target_type, target_id, reason, created_at) values
  (pg_temp.uid('organiser@example.com'), 'community_post', '0d000000-0000-4000-8000-000000000003',
   'Looks like a rental scam: asks for a deposit before any viewing.', now() - interval '20 hours');

-- Start the demo with an empty audit log; every change from here on is recorded.
delete from public.audit_log;
