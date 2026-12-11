-- TC-13 report -> admin hides; super admin role management; admin-only functions; organiser-only tools.

select pg_temp.base_world();
insert into public.communities (id, slug, name, description) values (pg_temp.new_fx('c1'), 'zz-test-c1', 'zz c1', 'x');
insert into public.community_memberships (community_id, user_id) values (pg_temp.fx('c1'), pg_temp.fx('ua')), (pg_temp.fx('c1'), pg_temp.fx('ub'));
insert into public.community_posts (id, community_id, author_id, body) values
  (pg_temp.new_fx('post'), pg_temp.fx('c1'), pg_temp.fx('ub'), 'zz offensive'),
  (pg_temp.new_fx('post2'), pg_temp.fx('c1'), pg_temp.fx('ub'), 'zz fine');
select pg_temp.register('ua', 'e1');
select pg_temp.register('ub', 'e1');
insert into public.event_questions (id, event_id, author_id, body)
  values (pg_temp.new_fx('q'), pg_temp.fx('e1'), pg_temp.fx('ub'), 'zz rude question');
insert into public.info_areas (id, sort, title, summary) values ('zz_test_area', 900, '{"en": "x"}', '{"en": "x"}');
insert into public.info_items (id, area_id, slug, title, summary)
  values (pg_temp.new_fx('item'), 'zz_test_area', 'zz-test-item', '{"en": "x"}', '{"en": "x"}');
select pg_temp.mk_event('ev_bad');

-- A user files a report through the real insert path; the report id is stored under p_key.
create function pg_temp.report(p_user text, p_key text, p_type public.report_target, p_target text) returns void
language plpgsql as $$
begin
  perform pg_temp.act_as(p_user);
  with ins as (insert into public.reports (target_type, target_id, reason)
               values (p_type, pg_temp.fx(p_target), 'zz reason') returning id)
  insert into pg_temp.fixtures select p_key, id from ins;
  perform pg_temp.act_owner();
end $$;

select plan(40);

-- ---------- TC-13 moderation ----------
select lives_ok($$select pg_temp.report('ua', 'rep_post', 'community_post', 'post')$$, 'TC-13 a member reports a post');
select pg_temp.act_as('adm');
select ok(pg_temp.can($$select 1 from public.reports where id = {rep_post} and status = 'open'$$), 'TC-13 the report is an open moderation item for administrators');
select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind($$select public.resolve_report({rep_post}, 'hide')$$), 'P0001', 'forbidden', 'TC-13 a user cannot resolve a report');
select pg_temp.act_as('org');
select throws_ok(pg_temp.bind($$select public.resolve_report({rep_post}, 'hide')$$), 'P0001', 'forbidden', 'TC-13 an organiser cannot resolve a report');
select pg_temp.act_as('adm');
select throws_ok(pg_temp.bind($$select public.resolve_report({rep_post}, 'delete')$$), 'P0001', 'invalid_action', 'TC-13 unknown actions are rejected');
select lives_ok(pg_temp.bind($$select public.resolve_report({rep_post}, 'hide')$$), 'TC-13 administrator hides the post');
select ok((select hidden from public.community_posts where id = pg_temp.fx('post')), 'TC-13 the post is marked hidden');
select ok(pg_temp.can($$select 1 from public.reports where id = {rep_post} and status = 'actioned' and resolved_by = {adm}$$),
  'TC-13 the report is actioned and records the administrator');
select throws_ok(pg_temp.bind($$select public.resolve_report({rep_post}, 'hide')$$), 'P0001', 'not_open', 'TC-13 a resolved report cannot be resolved again');
select pg_temp.act_as('ua');
select ok(not pg_temp.can('select 1 from public.community_posts where id = {post}'), 'TC-13 the hidden post is invisible to other members');
select ok(pg_temp.can('select 1 from public.community_posts where id = {post2}'), 'TC-13 other posts stay visible');
select pg_temp.act_as('ub');
select ok(pg_temp.can('select 1 from public.community_posts where id = {post}'), 'TC-13 the author still sees their own hidden post');
select pg_temp.act_as('sup');
select ok(exists (select 1 from public.audit_log where target_table = 'reports' and target_id = pg_temp.fx('rep_post')::text
                  and details -> 'status' ->> 'to' = 'actioned'), 'TC-13 the resolution is in the audit log');
select pg_temp.act_owner();

select lives_ok($$select pg_temp.report('ua', 'rep_q', 'event_question', 'q')$$, 'TC-13 a participant reports a question');
select pg_temp.act_as('adm');
select lives_ok(pg_temp.bind($$select public.resolve_report({rep_q}, 'hide')$$), 'TC-13 administrator hides the question');
select pg_temp.act_as('ua');
select ok(not pg_temp.can('select 1 from public.event_questions where id = {q}'), 'TC-13 the hidden question is invisible to participants');
select pg_temp.act_as('org');
select ok(pg_temp.can('select 1 from public.event_questions where id = {q}'), 'TC-13 the event organiser still sees the hidden question');
select pg_temp.act_owner();

select lives_ok($$select pg_temp.report('ua', 'rep_dismiss', 'community_post', 'post2')$$, 'a second report');
select pg_temp.act_as('adm');
select lives_ok(pg_temp.bind($$select public.resolve_report({rep_dismiss}, 'dismiss')$$), 'administrator dismisses it');
select ok(pg_temp.can($$select 1 from public.reports where id = {rep_dismiss} and status = 'dismissed'$$)
          and not (select hidden from public.community_posts where id = pg_temp.fx('post2')),
  'dismissing leaves the content visible');
select pg_temp.act_owner();

select pg_temp.report('ua', 'rep_item', 'info_item', 'item');
select pg_temp.report('ua', 'rep_event', 'event', 'ev_bad');
select pg_temp.act_as('adm');
select public.resolve_report(pg_temp.fx('rep_item'), 'hide');
select public.resolve_report(pg_temp.fx('rep_event'), 'hide');
select pg_temp.act_anon();
select ok(not pg_temp.can('select 1 from public.info_items where id = {item}'), 'hiding a reported info item unpublishes it');
select ok(not pg_temp.can('select 1 from public.events where id = {ev_bad}'), 'hiding a reported event removes it from public listings');
select pg_temp.act_owner();

-- ---------- Super admin: roles and users ----------
select pg_temp.act_as('adm');
select throws_ok(pg_temp.bind($$select public.set_user_role({ua}, 'organiser')$$), 'P0001', 'forbidden', 'set_user_role: an administrator gets forbidden');
select throws_ok('select * from public.list_users(null)', 'P0001', 'forbidden', 'list_users: an administrator gets forbidden');
select pg_temp.act_as('sup');
select throws_ok(pg_temp.bind($$select public.set_user_role({sup}, 'user')$$), 'P0001', 'cannot_change_own_role', 'set_user_role: super admin cannot change own role');
select throws_ok($$select public.set_user_role(gen_random_uuid(), 'user')$$, 'P0001', 'not_found', 'set_user_role: unknown user raises not_found');
select lives_ok(pg_temp.bind($$select public.set_user_role({uc}, 'admin')$$), 'set_user_role: super admin promotes a user');
select ok(exists (select 1 from public.audit_log where target_table = 'profiles' and target_id = pg_temp.fx('uc')::text
                  and actor_id = pg_temp.fx('sup') and details -> 'role' ->> 'to' = 'admin'), 'set_user_role: the change is audited with the actor');
select ok(exists (select 1 from public.list_users('zz-test-uc-') where id = pg_temp.fx('uc') and role = 'admin'), 'list_users: super admin finds the user and the new role');
select pg_temp.act_as('uc');
select is((select role::text from public.profiles where id = pg_temp.fx('uc')), 'admin', 'the promoted user has the admin role');
select throws_ok(pg_temp.bind($$select public.set_user_role({ud}, 'super_admin')$$), 'P0001', 'forbidden', 'set_user_role: a (new) admin still gets forbidden');

-- ---------- Admin-only metrics ----------
select pg_temp.act_as('ud');
select throws_ok('select public.platform_metrics()', 'P0001', 'forbidden', 'platform_metrics: a user gets forbidden');
select pg_temp.act_anon();
select throws_ok('select public.platform_metrics()', '42501', null, 'platform_metrics: anonymous cannot execute');

-- ---------- Organiser-only tools ----------
select pg_temp.act_as('org');
select results_eq(pg_temp.bind('select user_id from public.event_registrants({e1}) order by user_id'),
  pg_temp.bind('select id from pg_temp.fixtures where k in (''ua'', ''ub'') order by id'), 'event_registrants: the organiser sees the registrants');
select lives_ok(pg_temp.bind($$select public.answer_question({q}, 'zz answer')$$), 'answer_question: the organiser answers');
select pg_temp.act_as('org2');
select throws_ok(pg_temp.bind('select * from public.event_registrants({e1})'), 'P0001', 'forbidden', 'event_registrants: another organiser gets forbidden');
select throws_ok(pg_temp.bind('select public.cancel_event({e1})'), 'P0001', 'forbidden', 'cancel_event: another organiser gets forbidden');
select pg_temp.act_as('ub');
select throws_ok(pg_temp.bind($$select public.answer_question({q}, 'x')$$), 'P0001', 'forbidden', 'answer_question: a participant gets forbidden');
select pg_temp.act_as('org');
select lives_ok(pg_temp.bind('select public.cancel_event({e1})'), 'cancel_event: the organiser cancels');
select pg_temp.act_as('ua');
select ok(exists (select 1 from public.notifications where event_id = pg_temp.fx('e1') and kind = 'event_cancelled')
          and not exists (select 1 from public.notifications where event_id = pg_temp.fx('e1') and kind = 'reminder'),
  'cancel_event: registrants are notified and their reminder is removed');
select pg_temp.act_owner();

select * from finish();
