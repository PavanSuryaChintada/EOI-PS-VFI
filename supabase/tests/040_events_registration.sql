-- TC-07 capacity, TC-08 reminder, TC-09 feedback, self check-in, live polls.
-- (The concurrent double-booking race is in scripts/db-concurrency-test.mjs.)

select pg_temp.base_world();
select pg_temp.mk_event('cap', 'approved', '7 days', 2);
select pg_temp.mk_event('pend', 'pending');
select pg_temp.mk_event('started', 'approved', '-1 hour');
select pg_temp.mk_event('far');
select pg_temp.mk_event('soon', 'approved', '2 hours');
select pg_temp.mk_event('fb', 'approved', '1 day');
select pg_temp.mk_event('live', 'approved', '1 hour');
select pg_temp.mk_event('poll');

-- The caller's reminder for an event (as the current role, so RLS applies).
create function pg_temp.reminder_due(p_event text) returns timestamptz language sql as $$
  select due_at from public.notifications where event_id = pg_temp.fx(p_event) and kind = 'reminder'
$$;

select plan(41);

-- ---------- TC-07 capacity ----------
select pg_temp.act_as('ua');
select lives_ok(pg_temp.bind('select public.register_for_event({cap})'), 'TC-07 first seat');
select pg_temp.act_as('ub');
select lives_ok(pg_temp.bind('select public.register_for_event({cap})'), 'TC-07 last seat succeeds');
select pg_temp.act_as('uc');
select throws_ok(pg_temp.bind('select public.register_for_event({cap})'), 'P0001', 'event_full', 'TC-07 next attempt raises event_full');
select pg_temp.act_owner();
select is(pg_temp.seats('cap'), array[2, 2], 'TC-07 registered_count = capacity = registered rows');

select pg_temp.act_as('ua');
select is((public.register_for_event(pg_temp.fx('cap'))).status::text, 'registered', 'TC-07 re-registering returns the existing registration');
select pg_temp.act_owner();
select is(pg_temp.seats('cap'), array[2, 2], 'TC-07 re-registering is idempotent (no second seat)');

select pg_temp.act_as('ua');
select lives_ok(pg_temp.bind('select public.cancel_registration({cap})'), 'TC-07 cancel');
select lives_ok(pg_temp.bind('select public.cancel_registration({cap})'), 'TC-07 cancelling twice is a no-op');
select pg_temp.act_owner();
select is(pg_temp.seats('cap'), array[1, 1], 'TC-07 cancelling frees exactly one seat');

select pg_temp.act_as('uc');
select lives_ok(pg_temp.bind('select public.register_for_event({cap})'), 'TC-07 the freed seat can be taken');
select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind('select public.register_for_event({cap})'), 'P0001', 'event_full', 'TC-07 re-registering after cancel needs a free seat');
select pg_temp.act_owner();
select is(pg_temp.seats('cap'), array[2, 2], 'TC-07 registered_count never exceeds capacity');

select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind('select public.register_for_event({pend})'), 'P0001', 'event_not_open', 'cannot register for a pending event');
select throws_ok(pg_temp.bind('select public.register_for_event({started})'), 'P0001', 'event_started', 'cannot register once the event has started');
select pg_temp.act_anon();
select throws_ok(pg_temp.bind('select public.register_for_event({far})'), '42501', null, 'anonymous cannot call register_for_event');
select pg_temp.act_owner();

-- ---------- TC-08 reminder ----------
select pg_temp.register('ua', 'far');
select pg_temp.register('ua', 'soon');
select pg_temp.act_as('ua');
select is(pg_temp.reminder_due('far'), (select starts_at - interval '24 hours' from public.events where id = pg_temp.fx('far')),
  'TC-08 registering creates a reminder due 24 h (reminder_lead_hours) before the start');
select is(pg_temp.reminder_due('soon'), now(), 'TC-08 when the lead time is already past, the reminder is due now');
select lives_ok(pg_temp.bind('select public.register_for_event({far})'), 'TC-08 re-register');
select is((select count(*)::int from public.notifications where event_id = pg_temp.fx('far') and kind = 'reminder'), 1,
  'TC-08 re-registering does not duplicate the reminder');
select lives_ok(pg_temp.bind('select public.cancel_registration({far})'), 'TC-08 cancel');
select is(pg_temp.reminder_due('far'), null, 'TC-08 cancelling removes the reminder');
select pg_temp.act_owner();
update public.app_settings set value = '48' where key = 'reminder_lead_hours';
select pg_temp.register('ub', 'far');
select pg_temp.act_as('ub');
select is(pg_temp.reminder_due('far'), (select starts_at - interval '48 hours' from public.events where id = pg_temp.fx('far')),
  'TC-08 the lead time comes from app_settings.reminder_lead_hours');
select pg_temp.act_owner();

-- ---------- TC-09 feedback ----------
select pg_temp.register('ua', 'fb');
select pg_temp.register('ub', 'fb');
select pg_temp.act_as('ub');
select public.cancel_registration(pg_temp.fx('fb'));
select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind($$insert into public.event_feedback (event_id, user_id, rating) values ({fb}, {ua}, 4)$$),
  '42501', null, 'TC-09 feedback is blocked before the event ends');
select pg_temp.act_owner();
select pg_temp.end_event('fb');
select pg_temp.act_as('ua');
select lives_ok(pg_temp.bind($$insert into public.event_feedback (event_id, user_id, rating, comment, consent_anonymous_use)
  values ({fb}, {ua}, 4, 'zz great', true)$$), 'TC-09 a registrant can give feedback after the event');
select throws_ok(pg_temp.bind($$insert into public.event_feedback (event_id, user_id, rating) values ({fb}, {ua}, 1)$$),
  '23505', null, 'TC-09 duplicate feedback is blocked (one per user per event)');
select pg_temp.act_as('uc');
select throws_ok(pg_temp.bind($$insert into public.event_feedback (event_id, user_id, rating) values ({fb}, {uc}, 3)$$),
  '42501', null, 'TC-09 a non-registrant cannot give feedback');
select pg_temp.act_as('ub');
select throws_ok(pg_temp.bind($$insert into public.event_feedback (event_id, user_id, rating) values ({fb}, {ub}, 3)$$),
  '42501', null, 'TC-09 a cancelled registration cannot give feedback');
select pg_temp.act_as('org');
select results_eq(pg_temp.bind('select responses, avg_rating, comments from public.event_feedback_summary({fb})'),
  $$values (1::bigint, 4.00::numeric, array['zz great'])$$, 'TC-09 organiser sees the aggregate summary with consented comments');
select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind('select * from public.event_feedback_summary({fb})'), 'P0001', 'forbidden',
  'TC-09 a participant cannot read the feedback summary');
select pg_temp.act_owner();

-- ---------- Self check-in ----------
select pg_temp.register('ua', 'live');
select set_config('zz.code', (select code from public.event_checkin_codes where event_id = pg_temp.fx('live')), true);
select pg_temp.act_as('ua');
select throws_ok(pg_temp.bind($$select public.check_in({live}, 'WRONG1')$$), 'P0001', 'wrong_code', 'check_in with a wrong code raises wrong_code');
select lives_ok(format('select public.check_in(%L, %L)', pg_temp.fx('live'), ' ' || lower(current_setting('zz.code')) || ' '),
  'check_in with the right code inside the window works (case and spaces ignored)');
select ok((select checked_in_at is not null from public.event_registrations where event_id = pg_temp.fx('live')),
  'check-in is recorded on the registration');
select pg_temp.act_as('uc');
select throws_ok(format('select public.check_in(%L, %L)', pg_temp.fx('live'), current_setting('zz.code')), 'P0001', 'not_registered',
  'check_in without a registration raises not_registered');
select pg_temp.act_as('ub');
select throws_ok(pg_temp.bind($$select public.check_in({cap}, 'AAAAAA')$$), 'P0001', 'checkin_closed',
  'check_in days before the event raises checkin_closed');
select pg_temp.act_owner();

-- ---------- Polls ----------
select pg_temp.register('ua', 'poll');
insert into public.event_polls (id, event_id, question, open) values
  (pg_temp.new_fx('pl'), pg_temp.fx('poll'), 'zz open', true),
  (pg_temp.new_fx('pl2'), pg_temp.fx('poll'), 'zz open 2', true),
  (pg_temp.new_fx('pl_closed'), pg_temp.fx('poll'), 'zz closed', false);
insert into public.event_poll_options (id, poll_id, label, sort) values
  (pg_temp.new_fx('a'), pg_temp.fx('pl'), 'a', 1), (pg_temp.new_fx('b'), pg_temp.fx('pl'), 'b', 2),
  (pg_temp.new_fx('d'), pg_temp.fx('pl2'), 'd', 1), (pg_temp.new_fx('c'), pg_temp.fx('pl_closed'), 'c', 1);
select pg_temp.act_as('ua');
select lives_ok(pg_temp.bind('insert into public.event_poll_votes (poll_id, user_id, option_id) values ({pl}, {ua}, {a})'),
  'poll: a registrant can vote');
select throws_ok(pg_temp.bind('insert into public.event_poll_votes (poll_id, user_id, option_id) values ({pl}, {ua}, {b})'),
  '23505', null, 'poll: a second vote in the same poll is blocked');
select throws_ok(pg_temp.bind('insert into public.event_poll_votes (poll_id, user_id, option_id) values ({pl_closed}, {ua}, {c})'),
  '42501', null, 'poll: cannot vote in a closed poll');
select throws_ok(pg_temp.bind('insert into public.event_poll_votes (poll_id, user_id, option_id) values ({pl2}, {ua}, {a})'),
  '42501', null, 'poll: the option must belong to the poll');
select results_eq(pg_temp.bind('select label, votes from public.poll_results({pl})'),
  $$values ('a', 1::bigint), ('b', 0::bigint)$$, 'poll_results counts votes per option');
select pg_temp.act_as('ub');
select throws_ok(pg_temp.bind('insert into public.event_poll_votes (poll_id, user_id, option_id) values ({pl}, {ub}, {a})'),
  '42501', null, 'poll: only registrants can vote');
select throws_ok(pg_temp.bind('select * from public.poll_results({pl})'), 'P0001', 'forbidden', 'poll_results is forbidden to non-participants');
select pg_temp.act_owner();

select * from finish();
