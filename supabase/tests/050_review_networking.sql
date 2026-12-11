-- TC-10 organiser submission, TC-11 admin approval + audit, organiser applications and identity changes,
-- TC-12 mutual-consent attendee list.

select pg_temp.base_world();
select pg_temp.mk_user('ue');
select pg_temp.mk_user('uf');

-- Registers a user, then sets their profile and registration networking consent through the real paths.
create function pg_temp.join_networking(p_user text, p_event text, p_profile boolean, p_reg boolean) returns void
language plpgsql as $$
begin
  perform pg_temp.register(p_user, p_event);
  perform pg_temp.act_as(p_user);
  update public.profiles set networking_opt_in = p_profile where id = pg_temp.fx(p_user);
  perform public.set_event_networking(pg_temp.fx(p_event), p_reg);
  perform pg_temp.act_owner();
end $$;

select plan(38);

-- ---------- TC-10 organiser submission ----------
select pg_temp.act_as('org');
select lives_ok($$with ins as (
    insert into public.events (organiser_id, title, summary, category, format, municipality_id, starts_at, ends_at, capacity, status)
    values (pg_temp.fx('o1'), 'zz-test submitted', 'x', 'welcome', 'on_site', 'vasteras',
            now() + interval '10 days', now() + interval '10 days 2 hours', 20, 'pending') returning id)
  insert into pg_temp.fixtures select 'sub', id from ins$$, 'TC-10 organiser submits an event for review');
select is((select status::text from public.events where id = pg_temp.fx('sub')), 'pending', 'TC-10 the submitted event is pending');
select pg_temp.act_anon();
select ok(not pg_temp.can('select 1 from public.events where id = {sub}'), 'TC-10 pending event is invisible to anonymous');
select pg_temp.act_as('ub');
select ok(not pg_temp.can('select 1 from public.events where id = {sub}'), 'TC-10 pending event is invisible to other users');
select pg_temp.act_as('org2');
select ok(not pg_temp.can('select 1 from public.events where id = {sub}'), 'TC-10 pending event is invisible to other organisers');
select pg_temp.act_as('adm');
select ok(pg_temp.can('select 1 from public.events where id = {sub}'), 'TC-10 administrator sees the pending event in the queue');

-- ---------- TC-11 admin approval ----------
select pg_temp.act_as('ub');
select throws_ok(pg_temp.bind('select public.review_event({sub}, true, null)'), 'P0001', 'forbidden', 'TC-11 a user calling review_event gets forbidden');
select pg_temp.act_as('org');
select throws_ok(pg_temp.bind('select public.review_event({sub}, true, null)'), 'P0001', 'forbidden', 'TC-11 the organiser cannot approve their own event');
select pg_temp.act_as('adm');
select lives_ok(pg_temp.bind($$select public.review_event({sub}, true, 'Looks good')$$), 'TC-11 administrator approves');
select throws_ok(pg_temp.bind('select public.review_event({sub}, true, null)'), 'P0001', 'not_pending', 'TC-11 a second review raises not_pending');
select pg_temp.act_anon();
select ok(pg_temp.can('select 1 from public.events where id = {sub}'), 'TC-11 the approved event is visible to anonymous');
select pg_temp.act_as('sup');
select ok(exists (select 1 from public.audit_log where target_table = 'events' and target_id = pg_temp.fx('sub')::text
                  and actor_id = pg_temp.fx('adm') and details -> 'status' ->> 'from' = 'pending'
                  and details -> 'status' ->> 'to' = 'approved'),
  'TC-11 audit_log row records pending -> approved by the administrator');
select pg_temp.act_as('org');
select ok(exists (select 1 from public.notifications where event_id = pg_temp.fx('sub') and kind = 'review_result' and body = 'approved'),
  'TC-11 the organiser is notified of the decision');
select lives_ok(pg_temp.bind($$update public.events set title = 'zz-test edited', status = 'pending' where id = {sub}$$),
  'organiser edits the approved event (back to pending)');
select pg_temp.act_anon();
select ok(not pg_temp.can('select 1 from public.events where id = {sub}'), 'an edited event is hidden until re-approved');
select pg_temp.act_as('adm');
select lives_ok(pg_temp.bind($$select public.review_event({sub}, false, 'Missing venue')$$), 'administrator rejects');
select pg_temp.act_as('org');
select is((select status::text from public.events where id = pg_temp.fx('sub')), 'rejected', 'the rejected event shows as rejected to its organiser');
select pg_temp.act_anon();
select ok(not pg_temp.can('select 1 from public.events where id = {sub}'), 'a rejected event is invisible to anonymous');

-- ---------- Organiser applications ----------
select pg_temp.act_as('ua');
select lives_ok($$with ins as (insert into public.organisers (owner_id, name, kind)
                  values (pg_temp.fx('ua'), 'zz-test applicant', 'community') returning id)
                insert into pg_temp.fixtures select 'app', id from ins$$, 'a user applies to become an organiser');
select throws_ok(pg_temp.bind('select public.review_organiser({app}, true, null)'), 'P0001', 'forbidden', 'a user cannot approve an application');
select pg_temp.act_as('ub');
select ok(not pg_temp.can('select 1 from public.organisers where id = {app}'), 'a pending application is invisible to other users');
select pg_temp.act_as('adm');
select lives_ok(pg_temp.bind('select public.review_organiser({app}, true, null)'), 'administrator approves the application');
select pg_temp.act_as('ua');
select is((select role::text from public.profiles where id = pg_temp.fx('ua')), 'organiser', 'review_organiser approve upgrades user -> organiser');
select pg_temp.act_as('ub');
select lives_ok($$with ins as (insert into public.organisers (owner_id, name, kind)
                  values (pg_temp.fx('ub'), 'zz-test applicant two', 'other') returning id)
                insert into pg_temp.fixtures select 'app2', id from ins$$, 'a second user applies');
select pg_temp.act_as('adm');
select lives_ok(pg_temp.bind($$select public.review_organiser({app2}, false, 'Not an organisation')$$), 'administrator rejects the second application');
select pg_temp.act_as('ub');
select is((select role::text from public.profiles where id = pg_temp.fx('ub')), 'user', 'a rejected applicant stays a user');

-- ---------- TC-12 mutual-consent attendee list ----------
select pg_temp.act_owner();
select pg_temp.mk_event('net');
select pg_temp.join_networking('ua', 'net', false, false);
select pg_temp.join_networking('ub', 'net', true, true);    -- consents on both: visible
select pg_temp.join_networking('uc', 'net', true, false);   -- profile only: hidden
select pg_temp.join_networking('ud', 'net', false, true);   -- registration only: hidden
select pg_temp.act_as('ua');
select is_empty(pg_temp.bind('select * from public.event_attendees({net})'), 'TC-12 a caller who has not opted in sees nobody');
update public.profiles set networking_opt_in = true where id = pg_temp.fx('ua');
select is_empty(pg_temp.bind('select * from public.event_attendees({net})'), 'TC-12 profile consent alone is not enough for the caller');
select public.set_event_networking(pg_temp.fx('net'), true);
select results_eq(pg_temp.bind('select display_name from public.event_attendees({net})'), array['zz-test ub'],
  'TC-12 the caller sees only attendees who opted in on both profile and registration');
select pg_temp.act_as('ub');
select results_eq(pg_temp.bind('select display_name from public.event_attendees({net})'), array['zz-test ua'], 'TC-12 consent is mutual');
select pg_temp.act_as('uf');
select is_empty(pg_temp.bind('select * from public.event_attendees({net})'), 'TC-12 a non-registrant sees nobody');
select pg_temp.act_as('ub');
select public.cancel_registration(pg_temp.fx('net'));
select pg_temp.act_as('ua');
select is_empty(pg_temp.bind('select * from public.event_attendees({net})'), 'TC-12 a cancelled attendee disappears from the list');
select pg_temp.act_owner();
select pg_temp.mk_event('nonet');
update public.events set networking_enabled = false where id = pg_temp.fx('nonet');
select pg_temp.join_networking('ua', 'nonet', true, true);
select pg_temp.join_networking('ue', 'nonet', true, true);
select pg_temp.act_as('ua');
select is_empty(pg_temp.bind('select * from public.event_attendees({nonet})'), 'TC-12 nobody is listed when the organiser disabled networking');
select pg_temp.act_anon();
select throws_ok(pg_temp.bind('select * from public.event_attendees({net})'), '42501', null, 'TC-12 anonymous cannot call event_attendees');

-- ---------- Organiser identity change (review fix 2) ----------
select pg_temp.act_as('org');
select lives_ok(pg_temp.bind($$update public.organisers set name = 'zz-test renamed' where id = {o1}$$), 'organiser renames an approved organisation');
select is((select status::text from public.organisers where id = pg_temp.fx('o1')), 'pending',
  'changing an approved organisation''s identity resets it to pending');
select pg_temp.act_as('org2');
select lives_ok(pg_temp.bind($$update public.organisers set description = 'zz-test new text' where id = {o2}$$), 'organiser edits only the description');
select is((select status::text from public.organisers where id = pg_temp.fx('o2')), 'approved', 'a description-only edit keeps the approval');
select pg_temp.act_owner();

select * from finish();
