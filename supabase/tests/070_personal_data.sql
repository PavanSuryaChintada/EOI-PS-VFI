-- TC-16 personal data: export_my_data() returns only the caller's rows; delete_my_account() removes the auth user,
-- cascades personal rows, frees seats, and keeps an organiser's organisation (owner set null).

select pg_temp.base_world();
insert into public.info_areas (id, sort, title, summary) values ('zz_test_area', 900, '{"en": "x"}', '{"en": "x"}');
insert into public.info_items (id, area_id, slug, title, summary)
  values (pg_temp.new_fx('i1'), 'zz_test_area', 'zz-test-i1', '{"en": "x"}', '{"en": "x"}');
insert into public.checklist_tasks (id, slug, area_id, title, summary)
  values (pg_temp.new_fx('t1'), 'zz-test-t1', 'zz_test_area', '{"en": "x"}', '{"en": "x"}');
insert into public.user_checklist_tasks (user_id, task_id) values (pg_temp.fx('ua'), pg_temp.fx('t1')), (pg_temp.fx('ub'), pg_temp.fx('t1'));
insert into public.saved_items (user_id, info_item_id) values (pg_temp.fx('ua'), pg_temp.fx('i1')), (pg_temp.fx('ub'), pg_temp.fx('i1'));
insert into public.communities (id, slug, name, description) values (pg_temp.new_fx('c1'), 'zz-test-c1', 'zz c1', 'x');
insert into public.community_memberships (community_id, user_id) values (pg_temp.fx('c1'), pg_temp.fx('ua')), (pg_temp.fx('c1'), pg_temp.fx('ub'));
insert into public.community_posts (community_id, author_id, body) values
  (pg_temp.fx('c1'), pg_temp.fx('ua'), 'zz a'), (pg_temp.fx('c1'), pg_temp.fx('ub'), 'zz b');
select pg_temp.register(u, 'e1') from unnest(array['ua', 'ub', 'uc']) u;
select pg_temp.act_as('uc');
select public.cancel_registration(pg_temp.fx('e1'));
select pg_temp.act_owner();
select pg_temp.mk_event('e_past');
select pg_temp.register(u, 'e_past') from unnest(array['ua', 'ub']) u;
select pg_temp.end_event('e_past');
insert into public.event_feedback (event_id, user_id, rating) values (pg_temp.fx('e_past'), pg_temp.fx('ua'), 5), (pg_temp.fx('e_past'), pg_temp.fx('ub'), 3);
insert into public.event_questions (event_id, author_id, body) values (pg_temp.fx('e1'), pg_temp.fx('ua'), 'zz q a'), (pg_temp.fx('e1'), pg_temp.fx('ub'), 'zz q b');
insert into public.event_polls (id, event_id, question) values (pg_temp.new_fx('p'), pg_temp.fx('e1'), 'zz');
insert into public.event_poll_options (id, poll_id, label) values (pg_temp.new_fx('o'), pg_temp.fx('p'), 'a');
insert into public.event_poll_votes (poll_id, user_id, option_id) values
  (pg_temp.fx('p'), pg_temp.fx('ua'), pg_temp.fx('o')), (pg_temp.fx('p'), pg_temp.fx('ub'), pg_temp.fx('o'));
insert into public.reports (id, reporter_id, target_type, target_id, reason)
  values (pg_temp.new_fx('rep'), pg_temp.fx('ua'), 'community_post', gen_random_uuid(), 'zz');

-- Rows belonging to a user across every personal table (as owner).
create function pg_temp.personal_rows(p_user text) returns int[] language sql as $$
  select array[
    (select count(*)::int from public.profiles where id = pg_temp.fx(p_user)),
    (select count(*)::int from public.user_checklist_tasks where user_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.saved_items where user_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.event_registrations where user_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.event_feedback where user_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.notifications where user_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.community_memberships where user_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.community_posts where author_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.event_questions where author_id = pg_temp.fx(p_user)),
    (select count(*)::int from public.event_poll_votes where user_id = pg_temp.fx(p_user))]
$$;

select plan(17);

-- ---------- Export ----------
select pg_temp.act_as('ua');
select set_config('zz.export', public.export_my_data()::text, true);
select is(current_setting('zz.export')::jsonb -> 'profile' ->> 'id', pg_temp.fx('ua')::text, 'TC-16 export contains the caller''s profile');
select ok(current_setting('zz.export')::jsonb -> 'account' ->> 'email' like 'zz-test-ua-%', 'TC-16 export contains the caller''s account email');
select is(array(select jsonb_array_length(current_setting('zz.export')::jsonb -> k)
                from unnest(array['checklist_done', 'saved_items', 'registrations', 'feedback', 'questions',
                                  'poll_votes', 'group_memberships', 'posts', 'reports']) k),
          array[1, 1, 2, 1, 1, 1, 1, 1, 1],
  'TC-16 export lists each of the caller''s personal rows');
select ok(jsonb_array_length(current_setting('zz.export')::jsonb -> 'notifications') > 0, 'TC-16 export includes the caller''s notifications');
select ok(not jsonb_path_exists(current_setting('zz.export')::jsonb,
            '$.** ? (@.user_id != $u || @.author_id != $u || @.reporter_id != $u)', jsonb_build_object('u', pg_temp.fx('ua'))),
  'TC-16 every exported row belongs to the caller (no other user''s rows)');
select pg_temp.act_anon();
select throws_ok('select public.export_my_data()', '42501', null, 'TC-16 anonymous cannot call export_my_data');
select throws_ok('select public.delete_my_account()', '42501', null, 'TC-16 anonymous cannot call delete_my_account');
select pg_temp.act_owner();

-- ---------- Delete ----------
select is(pg_temp.seats('e1'), array[2, 2], 'before deletion: two seats taken (ua, ub; uc cancelled)');
select pg_temp.act_as('uc');
select lives_ok('select public.delete_my_account()', 'a user with only a cancelled registration deletes their account');
select pg_temp.act_owner();
select is(pg_temp.seats('e1'), array[2, 2], 'TC-16 a cancelled registration does not free a second seat on deletion');
select pg_temp.act_as('ua');
select lives_ok('select public.delete_my_account()', 'TC-16 user A deletes their account');
select pg_temp.act_owner();
select ok(not exists (select 1 from auth.users where id = pg_temp.fx('ua')), 'TC-16 the auth user is removed');
select is(pg_temp.personal_rows('ua'), array[0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'TC-16 profile, checklist, saved items, registrations, feedback, notifications, memberships, posts, questions, votes are gone');
select is(pg_temp.seats('e1'), array[1, 1], 'TC-16 registered_count is decremented for the freed seat');
select is((select reporter_id from public.reports where id = pg_temp.fx('rep')), null, 'TC-16 reports filed by the user stay, without the reporter');
select is((pg_temp.personal_rows('ub'))[1:5], array[1, 1, 1, 2, 1], 'TC-16 user B''s rows are untouched');

select pg_temp.act_as('org');
select public.delete_my_account();
select pg_temp.act_anon();
select ok(pg_temp.can('select 1 from public.organisers where id = {o1} and owner_id is null')
          and pg_temp.can('select 1 from public.events where id = {e1}'),
  'TC-16 deleting an organiser keeps the organisation (owner set null) and its events');
select pg_temp.act_owner();

select * from finish();
