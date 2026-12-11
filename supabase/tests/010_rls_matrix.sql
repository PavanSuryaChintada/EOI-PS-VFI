-- RLS matrix (02_TESTING_REQUIREMENTS §2): every public table x select/insert/update/delete x six actors.
-- Each cell is a dry run (pg_temp.can) against one fixture row; "allow" = succeeds and touches the row.
-- expect = six Y/N flags in actor order: anon, user_own, user_other, organiser, admin, super_admin.

select pg_temp.base_world();

-- ---------- Fixtures (as owner). ua is the "own" user; ub the "other"; org runs o1 and its event e1. ----------
insert into public.municipalities (id, name) values ('zz_test_town', 'Zz town');
insert into public.info_areas (id, sort, title, summary) values
  ('zz_test_area', 900, '{"en": "x"}', '{"en": "x"}'), ('zz_test_empty', 901, '{"en": "x"}', '{"en": "x"}');
insert into public.info_sources (id, title, publisher, url, kind, last_checked) values
  (pg_temp.new_fx('s1'), 'zz', 'zz', 'https://zz-test.invalid/s1', 'official', current_date),
  (pg_temp.new_fx('s2'), 'zz', 'zz', 'https://zz-test.invalid/s2', 'official', current_date);
insert into public.info_items (id, area_id, slug, title, summary) values
  (pg_temp.new_fx('i1'), 'zz_test_area', 'zz-test-i1', '{"en": "x"}', '{"en": "x"}'),
  (pg_temp.new_fx('i2'), 'zz_test_area', 'zz-test-i2', '{"en": "x"}', '{"en": "x"}');
insert into public.info_item_sources (info_item_id, source_id) values (pg_temp.fx('i1'), pg_temp.fx('s1'));
insert into public.checklist_tasks (id, slug, area_id, title, summary) values
  (pg_temp.new_fx('t1'), 'zz-test-t1', 'zz_test_area', '{"en": "x"}', '{"en": "x"}'),
  (pg_temp.new_fx('t2'), 'zz-test-t2', 'zz_test_area', '{"en": "x"}', '{"en": "x"}');
insert into public.checklist_rules (id, task_id) values (pg_temp.new_fx('r1'), pg_temp.fx('t1'));
insert into public.user_checklist_tasks (user_id, task_id) values (pg_temp.fx('ua'), pg_temp.fx('t1'));
insert into public.saved_items (user_id, info_item_id) values (pg_temp.fx('ua'), pg_temp.fx('i1'));

select pg_temp.register('ua', 'e1');
select pg_temp.mk_event('e_past');
select pg_temp.register('ua', 'e_past');
select pg_temp.end_event('e_past');
insert into public.event_feedback (event_id, user_id, rating) values (pg_temp.fx('e1'), pg_temp.fx('ua'), 5);
insert into public.event_resources (id, event_id, title, url)
  values (pg_temp.new_fx('res1'), pg_temp.fx('e1'), 'zz', 'https://zz-test.invalid/r');
insert into public.event_updates (id, event_id, body) values (pg_temp.new_fx('upd1'), pg_temp.fx('e1'), 'zz');
insert into public.event_questions (id, event_id, author_id, body)
  values (pg_temp.new_fx('q1'), pg_temp.fx('e1'), pg_temp.fx('ua'), 'zz');
insert into public.event_polls (id, event_id, question) values
  (pg_temp.new_fx('p1'), pg_temp.fx('e1'), 'zz'), (pg_temp.new_fx('p2'), pg_temp.fx('e1'), 'zz');
insert into public.event_poll_options (id, poll_id, label) values
  (pg_temp.new_fx('p1o1'), pg_temp.fx('p1'), 'a'), (pg_temp.new_fx('p1o2'), pg_temp.fx('p1'), 'b'),
  (pg_temp.new_fx('p2o1'), pg_temp.fx('p2'), 'a');
insert into public.event_poll_votes (poll_id, user_id, option_id) values (pg_temp.fx('p1'), pg_temp.fx('ua'), pg_temp.fx('p1o1'));
insert into public.notifications (id, user_id, kind, title) values (pg_temp.new_fx('n1'), pg_temp.fx('ua'), 'reminder', 'zz');
insert into public.communities (id, slug, name, description) values
  (pg_temp.new_fx('c1'), 'zz-test-c1', 'zz c1', 'x'), (pg_temp.new_fx('c2'), 'zz-test-c2', 'zz c2', 'x');
insert into public.community_memberships (community_id, user_id) values (pg_temp.fx('c1'), pg_temp.fx('ua'));
insert into public.community_posts (id, community_id, author_id, body)
  values (pg_temp.new_fx('cp1'), pg_temp.fx('c1'), pg_temp.fx('ua'), 'zz');
insert into public.reports (id, reporter_id, target_type, target_id, reason)
  values (pg_temp.new_fx('rep1'), pg_temp.fx('ua'), 'community_post', pg_temp.fx('cp1'), 'zz');
insert into public.role_invitations (id, email, role, invited_by)
  values (pg_temp.new_fx('inv1'), 'zz-test-invitee@example.com', 'organiser', pg_temp.fx('sup'));

create temp table matrix (tbl text, op text, sql text, expect text);
grant select on matrix to public;
insert into matrix values
  ('app_settings', 'select', $$select 1 from public.app_settings where key = 'stale_after_days'$$, 'YYYYYY'),
  ('app_settings', 'insert', $$insert into public.app_settings (key, value) values ('zz_test_key', '1')$$, 'NNNNNN'),
  ('app_settings', 'update', $$update public.app_settings set value = value where key = 'stale_after_days'$$, 'NNNNNY'),
  ('app_settings', 'delete', $$delete from public.app_settings where key = 'stale_after_days'$$, 'NNNNNN'),

  ('audit_log', 'select', $$select 1 from public.audit_log where target_table = 'info_sources' and target_id = {s1}::text$$, 'NNNNNY'),
  ('audit_log', 'insert', $$insert into public.audit_log (action, target_table) values ('zz', 'zz')$$, 'NNNNNN'),
  ('audit_log', 'update', $$update public.audit_log set action = action where target_id = {s1}::text$$, 'NNNNNN'),
  ('audit_log', 'delete', $$delete from public.audit_log where target_id = {s1}::text$$, 'NNNNNN'),

  ('checklist_rules', 'select', $$select 1 from public.checklist_rules where id = {r1}$$, 'YYYYYY'),
  ('checklist_rules', 'insert', $$insert into public.checklist_rules (task_id) values ({t2})$$, 'NNNNYY'),
  ('checklist_rules', 'update', $$update public.checklist_rules set stage = stage where id = {r1}$$, 'NNNNYY'),
  ('checklist_rules', 'delete', $$delete from public.checklist_rules where id = {r1}$$, 'NNNNYY'),

  ('checklist_tasks', 'select', $$select 1 from public.checklist_tasks where id = {t1}$$, 'YYYYYY'),
  ('checklist_tasks', 'insert', $$insert into public.checklist_tasks (slug, area_id, title, summary) values ('zz-test-new', 'zz_test_area', '{"en": "x"}', '{"en": "x"}')$$, 'NNNNYY'),
  ('checklist_tasks', 'update', $$update public.checklist_tasks set sort = sort where id = {t1}$$, 'NNNNYY'),
  ('checklist_tasks', 'delete', $$delete from public.checklist_tasks where id = {t1}$$, 'NNNNYY'),

  ('communities', 'select', $$select 1 from public.communities where id = {c1}$$, 'YYYYYY'),
  ('communities', 'insert', $$insert into public.communities (slug, name, description) values ('zz-test-new', 'zz new', 'x')$$, 'NNNNYY'),
  ('communities', 'update', $$update public.communities set name = name where id = {c1}$$, 'NNNNYY'),
  ('communities', 'delete', $$delete from public.communities where id = {c1}$$, 'NNNNYY'),

  ('community_memberships', 'select', $$select 1 from public.community_memberships where community_id = {c1} and user_id = {ua}$$, 'NYNNNN'),
  ('community_memberships', 'insert', $$insert into public.community_memberships (community_id, user_id) values ({c2}, {ua})$$, 'NYNNNN'),
  ('community_memberships', 'update', $$update public.community_memberships set created_at = created_at where community_id = {c1} and user_id = {ua}$$, 'NNNNNN'),
  ('community_memberships', 'delete', $$delete from public.community_memberships where community_id = {c1} and user_id = {ua}$$, 'NYNNNN'),

  ('community_posts', 'select', $$select 1 from public.community_posts where id = {cp1}$$, 'NYNNYY'),
  ('community_posts', 'insert', $$insert into public.community_posts (community_id, author_id, body) values ({c1}, {ua}, 'x')$$, 'NYNNNN'),
  ('community_posts', 'update', $$update public.community_posts set body = body where id = {cp1}$$, 'NNNNNN'),
  ('community_posts', 'delete', $$delete from public.community_posts where id = {cp1}$$, 'NYNNYY'),

  ('event_checkin_codes', 'select', $$select 1 from public.event_checkin_codes where event_id = {e1}$$, 'NNNYYY'),
  ('event_checkin_codes', 'insert', $$insert into public.event_checkin_codes (event_id, code) values ({e1}, 'ZZZZZZ')$$, 'NNNNNN'),
  ('event_checkin_codes', 'update', $$update public.event_checkin_codes set code = code where event_id = {e1}$$, 'NNNNNN'),
  ('event_checkin_codes', 'delete', $$delete from public.event_checkin_codes where event_id = {e1}$$, 'NNNNNN'),

  ('event_feedback', 'select', $$select 1 from public.event_feedback where event_id = {e1} and user_id = {ua}$$, 'NYNNNN'),
  ('event_feedback', 'insert', $$insert into public.event_feedback (event_id, user_id, rating) values ({e_past}, {ua}, 5)$$, 'NYNNNN'),
  ('event_feedback', 'update', $$update public.event_feedback set rating = rating where event_id = {e1} and user_id = {ua}$$, 'NNNNNN'),
  ('event_feedback', 'delete', $$delete from public.event_feedback where event_id = {e1} and user_id = {ua}$$, 'NNNNNN'),

  ('event_poll_options', 'select', $$select 1 from public.event_poll_options where id = {p1o1}$$, 'NYNYYY'),
  ('event_poll_options', 'insert', $$insert into public.event_poll_options (poll_id, label) values ({p1}, 'x')$$, 'NNNYYY'),
  ('event_poll_options', 'update', $$update public.event_poll_options set label = label where id = {p1o1}$$, 'NNNYYY'),
  ('event_poll_options', 'delete', $$delete from public.event_poll_options where id = {p1o2}$$, 'NNNYYY'),

  ('event_poll_votes', 'select', $$select 1 from public.event_poll_votes where poll_id = {p1} and user_id = {ua}$$, 'NYNNNN'),
  ('event_poll_votes', 'insert', $$insert into public.event_poll_votes (poll_id, user_id, option_id) values ({p2}, {ua}, {p2o1})$$, 'NYNNNN'),
  ('event_poll_votes', 'update', $$update public.event_poll_votes set option_id = option_id where poll_id = {p1} and user_id = {ua}$$, 'NNNNNN'),
  ('event_poll_votes', 'delete', $$delete from public.event_poll_votes where poll_id = {p1} and user_id = {ua}$$, 'NNNNNN'),

  ('event_polls', 'select', $$select 1 from public.event_polls where id = {p1}$$, 'NYNYYY'),
  ('event_polls', 'insert', $$insert into public.event_polls (event_id, question) values ({e1}, 'x')$$, 'NNNYYY'),
  ('event_polls', 'update', $$update public.event_polls set question = question where id = {p1}$$, 'NNNYYY'),
  ('event_polls', 'delete', $$delete from public.event_polls where id = {p1}$$, 'NNNYYY'),

  ('event_questions', 'select', $$select 1 from public.event_questions where id = {q1}$$, 'NYNYYY'),
  ('event_questions', 'insert', $$insert into public.event_questions (event_id, author_id, body) values ({e1}, {ua}, 'x')$$, 'NYNNNN'),
  ('event_questions', 'update', $$update public.event_questions set body = body where id = {q1}$$, 'NNNNNN'),
  ('event_questions', 'delete', $$delete from public.event_questions where id = {q1}$$, 'NYNNYY'),

  ('event_registrations', 'select', $$select 1 from public.event_registrations where event_id = {e1} and user_id = {ua}$$, 'NYNYNN'),
  ('event_registrations', 'insert', $$insert into public.event_registrations (event_id, user_id) values ({e1}, {ub})$$, 'NNNNNN'),
  ('event_registrations', 'update', $$update public.event_registrations set networking_opt_in = networking_opt_in where event_id = {e1} and user_id = {ua}$$, 'NNNNNN'),
  ('event_registrations', 'delete', $$delete from public.event_registrations where event_id = {e1} and user_id = {ua}$$, 'NNNNNN'),

  ('event_resources', 'select', $$select 1 from public.event_resources where id = {res1}$$, 'YYYYYY'),
  ('event_resources', 'insert', $$insert into public.event_resources (event_id, title, url) values ({e1}, 'x', 'https://zz-test.invalid/x')$$, 'NNNYYY'),
  ('event_resources', 'update', $$update public.event_resources set title = title where id = {res1}$$, 'NNNYYY'),
  ('event_resources', 'delete', $$delete from public.event_resources where id = {res1}$$, 'NNNYYY'),

  ('event_updates', 'select', $$select 1 from public.event_updates where id = {upd1}$$, 'YYYYYY'),
  ('event_updates', 'insert', $$insert into public.event_updates (event_id, body) values ({e1}, 'x')$$, 'NNNYYY'),
  ('event_updates', 'update', $$update public.event_updates set body = body where id = {upd1}$$, 'NNNNNN'),
  ('event_updates', 'delete', $$delete from public.event_updates where id = {upd1}$$, 'NNNYYY'),

  ('events', 'select', $$select 1 from public.events where id = {e1}$$, 'YYYYYY'),
  ('events', 'insert', $$insert into public.events (organiser_id, title, summary, category, format, municipality_id, starts_at, ends_at, capacity, status) values ({o1}, 'zz new', 'x', 'welcome', 'on_site', 'vasteras', now() + interval '8 days', now() + interval '8 days 2 hours', 5, 'pending')$$, 'NNNYNN'),
  ('events', 'update', $$update public.events set title = title, status = 'pending' where id = {e1}$$, 'NNNYNN'),
  ('events', 'delete', $$delete from public.events where id = {e1}$$, 'NNNNYY'),

  ('info_areas', 'select', $$select 1 from public.info_areas where id = 'zz_test_area'$$, 'YYYYYY'),
  ('info_areas', 'insert', $$insert into public.info_areas (id, sort, title, summary) values ('zz_test_new', 99, '{"en": "x"}', '{"en": "x"}')$$, 'NNNNYY'),
  ('info_areas', 'update', $$update public.info_areas set sort = sort where id = 'zz_test_empty'$$, 'NNNNYY'),
  ('info_areas', 'delete', $$delete from public.info_areas where id = 'zz_test_empty'$$, 'NNNNYY'),

  ('info_item_sources', 'select', $$select 1 from public.info_item_sources where info_item_id = {i1} and source_id = {s1}$$, 'YYYYYY'),
  ('info_item_sources', 'insert', $$insert into public.info_item_sources (info_item_id, source_id) values ({i2}, {s1})$$, 'NNNNYY'),
  ('info_item_sources', 'update', $$update public.info_item_sources set sort = sort where info_item_id = {i1} and source_id = {s1}$$, 'NNNNYY'),
  ('info_item_sources', 'delete', $$delete from public.info_item_sources where info_item_id = {i1} and source_id = {s1}$$, 'NNNNYY'),

  ('info_items', 'select', $$select 1 from public.info_items where id = {i1}$$, 'YYYYYY'),
  ('info_items', 'insert', $$insert into public.info_items (area_id, slug, title, summary) values ('zz_test_area', 'zz-test-new', '{"en": "x"}', '{"en": "x"}')$$, 'NNNNYY'),
  ('info_items', 'update', $$update public.info_items set sort = sort where id = {i1}$$, 'NNNNYY'),
  ('info_items', 'delete', $$delete from public.info_items where id = {i1}$$, 'NNNNYY'),

  ('info_sources', 'select', $$select 1 from public.info_sources where id = {s1}$$, 'YYYYYY'),
  ('info_sources', 'insert', $$insert into public.info_sources (title, publisher, url, kind, last_checked) values ('x', 'x', 'https://zz-test.invalid/new', 'official', current_date)$$, 'NNNNYY'),
  ('info_sources', 'update', $$update public.info_sources set title = title where id = {s1}$$, 'NNNNYY'),
  ('info_sources', 'delete', $$delete from public.info_sources where id = {s2}$$, 'NNNNYY'),

  ('municipalities', 'select', $$select 1 from public.municipalities where id = 'zz_test_town'$$, 'YYYYYY'),
  ('municipalities', 'insert', $$insert into public.municipalities (id, name) values ('zz_test_new', 'x')$$, 'NNNNYY'),
  ('municipalities', 'update', $$update public.municipalities set name = name where id = 'zz_test_town'$$, 'NNNNYY'),
  ('municipalities', 'delete', $$delete from public.municipalities where id = 'zz_test_town'$$, 'NNNNYY'),

  ('notifications', 'select', $$select 1 from public.notifications where id = {n1}$$, 'NYNNNN'),
  ('notifications', 'insert', $$insert into public.notifications (user_id, kind, title) values ({ua}, 'reminder', 'x')$$, 'NNNNNN'),
  ('notifications', 'update', $$update public.notifications set read_at = now() where id = {n1}$$, 'NYNNNN'),
  ('notifications', 'delete', $$delete from public.notifications where id = {n1}$$, 'NYNNNN'),

  ('organisers', 'select', $$select 1 from public.organisers where id = {o1}$$, 'YYYYYY'),
  ('organisers', 'insert', $$insert into public.organisers (owner_id, name, kind) values ({ua}, 'zz new org', 'community')$$, 'NYNNNN'),
  ('organisers', 'update', $$update public.organisers set description = description where id = {o1}$$, 'NNNYNN'),
  ('organisers', 'delete', $$delete from public.organisers where id = {o1}$$, 'NNNNYY'),

  ('profiles', 'select', $$select 1 from public.profiles where id = {ua}$$, 'NYNNNN'),
  ('profiles', 'insert', $$insert into public.profiles (id) values ({ua})$$, 'NNNNNN'),
  ('profiles', 'update', $$update public.profiles set display_name = display_name where id = {ua}$$, 'NYNNNN'),
  ('profiles', 'delete', $$delete from public.profiles where id = {ua}$$, 'NNNNNN'),

  ('reports', 'select', $$select 1 from public.reports where id = {rep1}$$, 'NYNNYY'),
  ('reports', 'insert', $$insert into public.reports (target_type, target_id, reason) values ('community_post', {cp1}, 'x')$$, 'NYYYYY'),
  ('reports', 'update', $$update public.reports set reason = reason where id = {rep1}$$, 'NNNNNN'),
  ('reports', 'delete', $$delete from public.reports where id = {rep1}$$, 'NNNNNN'),

  -- Invitations are written only through invite_role / revoke_invitation / accept_invitation.
  ('role_invitations', 'select', $$select 1 from public.role_invitations where id = {inv1}$$, 'NNNNYY'),
  ('role_invitations', 'insert', $$insert into public.role_invitations (email, role) values ('zz-test-2@example.com', 'organiser')$$, 'NNNNNN'),
  ('role_invitations', 'update', $$update public.role_invitations set note = note where id = {inv1}$$, 'NNNNNN'),
  ('role_invitations', 'delete', $$delete from public.role_invitations where id = {inv1}$$, 'NNNNNN'),

  ('saved_items', 'select', $$select 1 from public.saved_items where user_id = {ua} and info_item_id = {i1}$$, 'NYNNNN'),
  ('saved_items', 'insert', $$insert into public.saved_items (user_id, info_item_id) values ({ua}, {i2})$$, 'NYNNNN'),
  ('saved_items', 'update', $$update public.saved_items set created_at = created_at where user_id = {ua} and info_item_id = {i1}$$, 'NNNNNN'),
  ('saved_items', 'delete', $$delete from public.saved_items where user_id = {ua} and info_item_id = {i1}$$, 'NYNNNN'),

  ('user_checklist_tasks', 'select', $$select 1 from public.user_checklist_tasks where user_id = {ua} and task_id = {t1}$$, 'NYNNNN'),
  ('user_checklist_tasks', 'insert', $$insert into public.user_checklist_tasks (user_id, task_id) values ({ua}, {t2})$$, 'NYNNNN'),
  ('user_checklist_tasks', 'update', $$update public.user_checklist_tasks set done_at = done_at where user_id = {ua} and task_id = {t1}$$, 'NNNNNN'),
  ('user_checklist_tasks', 'delete', $$delete from public.user_checklist_tasks where user_id = {ua} and task_id = {t1}$$, 'NYNNNN');

create function pg_temp.run_matrix() returns setof text language plpgsql as $$
declare
  actors text[] := array['anon', 'user_own', 'user_other', 'organiser', 'admin', 'super_admin'];
  users text[] := array[null, 'ua', 'ub', 'org', 'adm', 'sup'];
  m record;
  i int;
  allowed boolean;
  expected boolean;
begin
  for m in select * from pg_temp.matrix order by tbl, array_position(array['select', 'insert', 'update', 'delete'], op) loop
    for i in 1..6 loop
      if users[i] is null then perform pg_temp.act_anon(); else perform pg_temp.act_as(users[i]); end if;
      allowed := pg_temp.can(m.sql);
      perform pg_temp.act_owner();
      expected := substr(m.expect, i, 1) = 'Y';
      return next ok(allowed = expected, format('rls | %s | %s | %s | %s', m.tbl, actors[i], m.op,
                                                case when expected then 'allow' else 'deny' end));
    end loop;
  end loop;
end $$;

-- Anonymous visitors cannot write any public table (looped over the live catalogue, so new tables are covered).
create function pg_temp.anon_cannot_write() returns setof text language plpgsql as $$
declare t text; c text;
begin
  for t in select table_name from information_schema.tables
           where table_schema = 'public' and table_type = 'BASE TABLE' order by 1 loop
    select column_name into c from information_schema.columns
    where table_schema = 'public' and table_name = t and is_identity = 'NO' order by ordinal_position limit 1;
    perform pg_temp.act_anon();
    return next throws_ok(format('insert into public.%I default values', t), '42501', null,
                          format('anon cannot insert into %s', t));
    return next throws_ok(format('update public.%I set %I = %I', t, c, c), '42501', null,
                          format('anon cannot update %s', t));
    return next throws_ok(format('delete from public.%I', t), '42501', null,
                          format('anon cannot delete from %s', t));
    perform pg_temp.act_owner();
  end loop;
end $$;

select plan(
  (select count(*)::int * 6 from pg_temp.matrix) + 1 +
  (select count(*)::int * 3 from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE')
);

-- R-06: no table without a test. Fails if a public table is missing from the matrix.
select is(
  (select array_agg(table_name::text order by table_name) from information_schema.tables
   where table_schema = 'public' and table_type = 'BASE TABLE'
     and (table_name::text, 4) not in (select tbl, count(*)::int from pg_temp.matrix group by tbl)),
  null,
  'every public table has select/insert/update/delete rows in the RLS matrix'
);

select * from pg_temp.run_matrix();
select * from pg_temp.anon_cannot_write();
select * from finish();
