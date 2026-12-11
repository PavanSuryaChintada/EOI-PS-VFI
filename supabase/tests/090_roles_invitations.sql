-- D-32 content admin, D-33 invitations by email, D-34 analytics access.
select pg_temp.base_world();
select pg_temp.mk_user('ce', 'content_admin');
select pg_temp.mk_user('inv', 'user');
select pg_temp.mk_user('other', 'user');
select pg_temp.mk_event('ep', 'pending');
insert into public.info_areas (id, sort, title, summary) values ('zz_test_area_nine', 909, '{"en": "x"}', '{"en": "x"}');
insert into public.info_sources (id, title, publisher, url, kind, last_checked)
  values (pg_temp.new_fx('s9'), 'zz', 'zz', 'https://zz-test.invalid/s9', 'official', current_date - 10);

create temp table emails as select pg_temp.fx('inv') as id, lower(email) as email from auth.users where id = pg_temp.fx('inv');
grant select on emails to public;

select plan(24);

-- ---------- Content admin ----------
select pg_temp.act_as('ce');
select ok(pg_temp.can($$update public.info_sources set last_checked = current_date where id = {s9}$$), 'content admin can mark a source checked');
select ok(pg_temp.can($$insert into public.info_items (area_id, slug, title, summary) values ('zz_test_area_nine', 'zz-test-ce', '{"en":"x"}', '{"en":"x"}')$$), 'content admin can add a guide');
select throws_ok($$select public.review_event(pg_temp.fx('ep'), true, null)$$, 'P0001', 'forbidden', 'content admin cannot approve events');
select throws_ok($$select public.platform_metrics()$$, 'P0001', 'forbidden', 'content admin cannot read platform metrics');
select throws_ok($$select public.admin_analytics(12)$$, 'P0001', 'forbidden', 'content admin cannot read admin analytics');
select lives_ok($$select public.content_metrics()$$, 'content admin reads content metrics');
select is((select count(*)::int from public.role_invitations), 0, 'content admin cannot read invitations');

-- ---------- Analytics access ----------
select pg_temp.act_as('ua');
select throws_ok($$select public.content_metrics()$$, 'P0001', 'forbidden', 'a member cannot read content metrics');
select pg_temp.act_as('adm');
select ok((select public.admin_analytics(4) ? 'funnel'), 'admin reads analytics with a funnel');
select is(jsonb_array_length(public.admin_analytics(4) -> 'weekly'), 4, 'analytics returns one row per requested week');
select throws_ok($$select public.system_overview(14)$$, 'P0001', 'forbidden', 'admin cannot read the governance overview');
select pg_temp.act_as('sup');
select is(jsonb_array_length(public.system_overview(7) -> 'audit_daily'), 7, 'super admin reads seven days of audit activity');

-- ---------- Invitations ----------
select pg_temp.act_as('adm');
select throws_ok($$select public.invite_role('zz-x@example.com', 'super_admin', null)$$, 'P0001', 'forbidden', 'admin cannot invite a super admin');
select lives_ok($$select public.invite_role((select email from emails), 'content_admin', 'zz')$$, 'admin invites a content admin');
select throws_ok($$select public.invite_role((select upper(email) from emails), 'organiser', null)$$, 'P0001', 'already_invited', 'a second open invitation for the same address is refused');
select pg_temp.act_as('ua');
select throws_ok($$select public.invite_role('zz-y@example.com', 'organiser', null)$$, 'P0001', 'forbidden', 'a member cannot invite');

select pg_temp.act_owner();
create temp table tok as select token from public.role_invitations where email = (select email from emails);
grant select on tok to public;

select pg_temp.act_anon();
select is((select open from public.invitation_preview((select token from tok))), true, 'anyone with the link sees that the invitation is open');
select isnt((select email_hint from public.invitation_preview((select token from tok))), (select email from emails), 'the preview never shows the full address');

select pg_temp.act_as('other');
select throws_ok($$select public.accept_invitation((select token from tok))$$, 'P0001', 'invitation_wrong_email', 'another account cannot accept it');
select pg_temp.act_as('inv');
select is(public.accept_invitation((select token from tok)), 'content_admin'::public.app_role, 'the invited person accepts');
select throws_ok($$select public.accept_invitation((select token from tok))$$, 'P0001', 'invitation_used', 'an invitation works once');

select pg_temp.act_owner();
select is((select role from public.profiles where id = pg_temp.fx('inv')), 'content_admin'::public.app_role, 'the role is granted');
select ok(exists (select 1 from public.audit_log where target_table = 'profiles' and target_id = pg_temp.fx('inv')::text),
          'the role change is in the audit log');

-- Expired invitations cannot be accepted.
update public.role_invitations set accepted_at = null, accepted_by = null, expires_at = now() - interval '1 minute'
where token = (select token from tok);
select pg_temp.act_as('inv');
select throws_ok($$select public.accept_invitation((select token from tok))$$, 'P0001', 'invitation_expired', 'an expired invitation is refused');

select * from finish();
