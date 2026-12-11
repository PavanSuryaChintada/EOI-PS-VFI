-- Named RLS guarantees from 02 §2 beyond single matrix cells: whole-table cross-tenant leakage, role escalation,
-- organiser self-approval, server-owned columns, admin aggregates-only, audit log, hidden/unpublished/cancelled rows.

select pg_temp.base_world();
insert into public.info_areas (id, sort, title, summary) values ('zz_test_area', 900, '{"en": "x"}', '{"en": "x"}');
insert into public.info_items (id, area_id, slug, title, summary, published) values
  (pg_temp.new_fx('i1'), 'zz_test_area', 'zz-test-i1', '{"en": "x"}', '{"en": "x"}', true),
  (pg_temp.new_fx('i_draft'), 'zz_test_area', 'zz-test-draft', '{"en": "x"}', '{"en": "x"}', false);
insert into public.checklist_tasks (id, slug, area_id, title, summary)
  values (pg_temp.new_fx('t1'), 'zz-test-t1', 'zz_test_area', '{"en": "x"}', '{"en": "x"}');
insert into public.user_checklist_tasks (user_id, task_id) values (pg_temp.fx('ua'), pg_temp.fx('t1'));
insert into public.saved_items (user_id, info_item_id) values (pg_temp.fx('ua'), pg_temp.fx('i1'));
insert into public.communities (id, slug, name, description, hidden)
  values (pg_temp.new_fx('c_hidden'), 'zz-test-hidden', 'zz hidden', 'x', true);
select pg_temp.register('ua', 'e1');                     -- registration + reminder notification
select pg_temp.mk_event('e_past');
select pg_temp.register('ua', 'e_past');
select pg_temp.end_event('e_past');
insert into public.event_feedback (event_id, user_id, rating) values (pg_temp.fx('e_past'), pg_temp.fx('ua'), 4);
select pg_temp.mk_event('e_pend', 'pending');

-- A sees their own rows; B and an administrator see none of them, scanning the whole table.
create function pg_temp.leakage() returns setof text language plpgsql as $$
declare t text; col text; own int; other int; admin int;
begin
  foreach t in array array['profiles', 'user_checklist_tasks', 'event_registrations', 'event_feedback',
                           'saved_items', 'notifications'] loop
    col := case t when 'profiles' then 'id' else 'user_id' end;
    perform pg_temp.act_as('ua');
    execute format('select count(*) from public.%I where %I = $1', t, col) into own using pg_temp.fx('ua');
    perform pg_temp.act_as('ub');
    execute format('select count(*) from public.%I where %I = $1', t, col) into other using pg_temp.fx('ua');
    perform pg_temp.act_as('adm');
    execute format('select count(*) from public.%I where %I = $1', t, col) into admin using pg_temp.fx('ua');
    perform pg_temp.act_owner();
    return next ok(own > 0 and other = 0 and admin = 0,
      format('user B and an administrator cannot read user A''s %s (A sees %s, B sees %s, admin sees %s)', t, own, other, admin));
  end loop;
end $$;

-- Rows in audit_log visible to each actor (the fixture role changes in base_world wrote audit rows).
create function pg_temp.audit_rows(p_actor text) returns int language plpgsql as $$
declare n int;
begin
  if p_actor = 'anon' then perform pg_temp.act_anon(); else perform pg_temp.act_as(p_actor); end if;
  select count(*) into n from public.audit_log;
  perform pg_temp.act_owner();
  return n;
end $$;

select plan(28);

select * from pg_temp.leakage();

-- Role escalation: column privileges reject the attempt with an error (not a silent no-op).
select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind($$update public.profiles set role = 'super_admin' where id = {ua}$$), '42501', null,
  'a user cannot update their own role');
select pg_temp.act_as('adm');
select throws_ok(pg_temp.bind($$update public.profiles set role = 'super_admin' where id = {adm}$$), '42501', null,
  'an administrator cannot update their own role directly');
select pg_temp.act_owner();
select is((select role::text from public.profiles where id = pg_temp.fx('ua')), 'user', 'user A role unchanged');

-- Organiser cannot self-approve or touch server-owned columns.
select pg_temp.act_as('org');
select throws_ok(pg_temp.bind($$update public.events set status = 'approved' where id = {e_pend}$$), '42501', null,
  'organiser cannot set status approved on own event');
select throws_ok(pg_temp.bind($$insert into public.events (organiser_id, title, summary, category, format, municipality_id,
    starts_at, ends_at, capacity, status) values ({o1}, 'zz approved', 'x', 'welcome', 'on_site', 'vasteras',
    now() + interval '9 days', now() + interval '9 days 1 hour', 5, 'approved')$$), '42501', null,
  'organiser cannot create an event as approved');
select throws_ok(pg_temp.bind($$update public.events set registered_count = 0 where id = {e1}$$), '42501', null,
  'organiser cannot write the seat counter');
select throws_ok(pg_temp.bind($$update public.events set reviewed_by = {org} where id = {e1}$$), '42501', null,
  'organiser cannot write review fields');
select throws_ok(pg_temp.bind($$update public.organisers set status = 'approved' where id = {o1}$$), '42501', null,
  'organiser cannot write their organisation''s approval status');
select pg_temp.act_as('org2');
select ok(not pg_temp.can($$update public.events set title = title, status = 'pending' where id = {e1}$$),
  'an organiser cannot edit another organiser''s event');

-- Administrators work with aggregates, not other people's profile rows.
select pg_temp.act_as('adm');
select is((select count(*)::int from public.profiles where id <> pg_temp.fx('adm')), 0,
  'administrator cannot read other users'' profile rows');
select ok((public.platform_metrics() ->> 'users')::int >= 8, 'administrator gets the user count as an aggregate');
select pg_temp.act_owner();

-- audit_log: super admin only.
select is(pg_temp.audit_rows('anon'), 0, 'anonymous cannot read audit_log');
select is(pg_temp.audit_rows('ua'), 0, 'user cannot read audit_log');
select is(pg_temp.audit_rows('org'), 0, 'organiser cannot read audit_log');
select is(pg_temp.audit_rows('adm'), 0, 'administrator cannot read audit_log');
select ok(pg_temp.audit_rows('sup') > 0, 'super admin can read audit_log');

-- Unpublished items and hidden communities: administrators only.
select pg_temp.act_anon();
select ok(not pg_temp.can($$select 1 from public.info_items where id = {i_draft}$$), 'anonymous cannot see an unpublished info item');
select pg_temp.act_as('ua');
select ok(not pg_temp.can($$select 1 from public.communities where id = {c_hidden}$$), 'user cannot see a hidden community');
select pg_temp.act_as('adm');
select ok(pg_temp.can($$select 1 from public.info_items where id = {i_draft}$$)
          and pg_temp.can($$select 1 from public.communities where id = {c_hidden}$$),
  'administrator sees unpublished items and hidden communities');

-- A cancelled event stays visible to its registrants only; a rejected (hidden) one does not (review fix 3).
select pg_temp.act_owner();
update public.events set status = 'cancelled' where id = pg_temp.fx('e1');
select pg_temp.act_as('ua');
select ok(pg_temp.can($$select 1 from public.events where id = {e1}$$), 'registrant still sees a cancelled event');
select pg_temp.act_as('ub');
select ok(not pg_temp.can($$select 1 from public.events where id = {e1}$$), 'non-registrant cannot see a cancelled event');
select pg_temp.act_owner();
update public.events set status = 'rejected' where id = pg_temp.fx('e1');
select pg_temp.act_as('ua');
select ok(not pg_temp.can($$select 1 from public.events where id = {e1}$$), 'registrant cannot see an event rejected after a report');
select pg_temp.act_owner();

select * from finish();
