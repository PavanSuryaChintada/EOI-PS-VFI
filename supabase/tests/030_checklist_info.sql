-- TC-01 checklist rule engine (fixture rules, plus the real content seed when loaded) and TC-05 stale sources.

select pg_temp.base_world();
insert into public.municipalities (id, name) values ('zz_test_town', 'Zz town');
insert into public.info_areas (id, sort, title, summary) values
  ('children_school', 60, '{"en": "x"}', '{"en": "x"}'),
  ('community_embassy', 110, '{"en": "x"}', '{"en": "x"}'),
  ('zz_test_area', 900, '{"en": "x"}', '{"en": "x"}')
on conflict (id) do nothing;
insert into public.info_sources (id, title, publisher, url, kind, last_checked)
  values (pg_temp.new_fx('s1'), 'zz', 'zz', 'https://zz-test.invalid/s1', 'official', current_date);
insert into public.checklist_tasks (id, slug, area_id, title, summary, source_id) values
  (pg_temp.new_fx('school'), 'zz-test-school', 'children_school', '{"en": "x"}', '{"en": "x"}', pg_temp.fx('s1')),
  (pg_temp.new_fx('embassy'), 'zz-test-embassy', 'community_embassy', '{"en": "x"}', '{"en": "x"}', pg_temp.fx('s1')),
  (pg_temp.new_fx('student'), 'zz-test-student', 'zz_test_area', '{"en": "x"}', '{"en": "x"}', null),
  (pg_temp.new_fx('town'), 'zz-test-town', 'zz_test_area', '{"en": "x"}', '{"en": "x"}', null),
  (pg_temp.new_fx('settled'), 'zz-test-settled', 'zz_test_area', '{"en": "x"}', '{"en": "x"}', null);
insert into public.checklist_rules (task_id, situation, stage, municipality_id) values
  (pg_temp.fx('school'), 'family', null, null),
  (pg_temp.fx('school'), null, 'recently_arrived', 'vasteras'),   -- a second matching rule must not duplicate the task
  (pg_temp.fx('embassy'), null, null, null),
  (pg_temp.fx('student'), 'student', null, null),
  (pg_temp.fx('town'), 'family', 'recently_arrived', 'zz_test_town'),
  (pg_temp.fx('settled'), 'family', 'settled', null);

select plan(10);

-- Guests onboard before signing in, so the rule engine runs as anonymous.
select pg_temp.act_anon();
select ok(exists (select 1 from public.checklist_for('family', 'recently_arrived', 'vasteras')
                  where slug = 'zz-test-school' and area_id = 'children_school'),
  'TC-01 family / recently_arrived / vasteras gets the children_school task');
select ok(exists (select 1 from public.checklist_for('family', 'recently_arrived', 'vasteras')
                  where slug = 'zz-test-embassy' and area_id = 'community_embassy'),
  'TC-01 family / recently_arrived / vasteras gets the community_embassy task');
select results_eq(
  $$select slug from public.checklist_for('family', 'recently_arrived', 'vasteras') where slug like 'zz-test-%' order by slug$$,
  array['zz-test-embassy', 'zz-test-school'],
  'TC-01 rule engine: situation, stage and municipality must all match; each task listed once');
select results_eq(
  $$select slug from public.checklist_for('student', 'pre_arrival', 'vasteras') where slug like 'zz-test-%' order by slug$$,
  array['zz-test-embassy', 'zz-test-student'],
  'TC-01 rule engine: a student gets the student and everyone tasks, not the family ones');

-- Real content (supabase/seed/02_content.sql): skipped when the content seed is not loaded.
select case when not exists (select 1 from public.checklist_tasks where slug not like 'zz-test-%')
  then skip('content seed (02_content.sql) not loaded', 3)
  else collect_tap(
    ok(exists (select 1 from public.checklist_for('family', 'recently_arrived', 'vasteras')
               where slug not like 'zz-test-%' and area_id = 'children_school'),
       'TC-01 (seed) real content: family / recently_arrived / vasteras has a children_school task'),
    ok(exists (select 1 from public.checklist_for('family', 'recently_arrived', 'vasteras')
               where slug not like 'zz-test-%' and area_id = 'community_embassy'),
       'TC-01 (seed) real content: family / recently_arrived / vasteras has a community_embassy task'),
    ok(not exists (select 1 from public.checklist_for('family', 'recently_arrived', 'vasteras') t
                   where t.slug not like 'zz-test-%' and t.source_id is null
                     and not exists (select 1 from public.info_item_sources s where s.info_item_id = t.info_item_id)),
       'TC-01 (seed) every real task for the persona links to a source'))
  end;
select pg_temp.act_owner();

-- TC-05: baseline the admin metric, add sources around the 90-day threshold, compare.
select pg_temp.act_as('adm');
select set_config('zz.before', public.platform_metrics()::text, true);
select pg_temp.act_owner();
insert into public.info_sources (title, publisher, url, kind, last_checked) values
  ('zz', 'zz', 'https://zz-test.invalid/old', 'official', current_date - 91),
  ('zz', 'zz', 'https://zz-test.invalid/edge', 'official', current_date - 90),
  ('zz', 'zz', 'https://zz-test.invalid/fresh', 'official', current_date);

create function pg_temp.metric_delta(p_key text) returns int language sql as $$
  select (public.platform_metrics() ->> p_key)::int - (current_setting('zz.before')::jsonb ->> p_key)::int
$$;

select pg_temp.act_as('adm');
select is(pg_temp.metric_delta('sources_stale'), 1,
  'TC-05 a source last checked 91 days ago counts in sources_stale; 90 days ago and today do not');
select is(pg_temp.metric_delta('sources_total'), 3, 'TC-05 sources_total counts all three new sources');
select pg_temp.act_owner();
update public.app_settings set value = '100000' where key = 'stale_after_days';
select pg_temp.act_as('adm');
select is((public.platform_metrics() ->> 'sources_stale')::int, 0,
  'TC-05 the threshold comes from app_settings.stale_after_days');
select pg_temp.act_owner();

select * from finish();
