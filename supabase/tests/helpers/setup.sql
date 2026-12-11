-- Shared test helpers. scripts/db-test.mjs runs this inside every test file's transaction (then rolls back),
-- so each file stays independent and nothing here persists.

-- Named fixture ids: pg_temp.fx('ua') -> uuid. Writable by every role so impersonated inserts can record ids.
create temp table fixtures (k text primary key, id uuid not null);
grant all on pg_temp.fixtures to public;

create function pg_temp.fx(p_key text) returns uuid language sql stable as $$
  select id from pg_temp.fixtures where k = p_key
$$;

-- New uuid registered under a name, for inserting fixture rows with a known id.
create function pg_temp.new_fx(p_key text) returns uuid language sql as $$
  insert into pg_temp.fixtures values (p_key, gen_random_uuid()) returning id
$$;

-- Replaces {key} placeholders with the quoted fixture uuid, so test SQL reads naturally.
create function pg_temp.bind(p_sql text) returns text language plpgsql stable as $$
declare f record;
begin
  for f in select k, id from pg_temp.fixtures loop
    p_sql := replace(p_sql, '{' || f.k || '}', quote_literal(f.id));
  end loop;
  return p_sql;
end $$;

-- ---------- Impersonation ----------
create function pg_temp.act_as(p_key text) returns void language plpgsql as $$
declare v uuid := pg_temp.fx(p_key);
begin
  if v is null then raise exception 'unknown fixture user %', p_key; end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated')::text, true);
  perform set_config('role', 'authenticated', true);
end $$;

create function pg_temp.act_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  perform set_config('role', 'anon', true);
end $$;

-- Back to the table owner (RLS bypassed) with no auth.uid().
create function pg_temp.act_owner() returns void language plpgsql as $$
begin
  reset role;
  perform set_config('request.jwt.claims', '', true);
end $$;

-- Dry run as the current role: true when the statement succeeds and touches at least one row.
-- Permission / RLS errors (42501) count as denied; any other error propagates (a broken test, not a denial).
-- The effect is always rolled back, so matrix cells do not depend on each other.
create function pg_temp.can(p_sql text) returns boolean language plpgsql as $$
declare n int;
begin
  execute pg_temp.bind(p_sql);
  get diagnostics n = row_count;
  raise exception using errcode = 'ZZ001', message = n::text;
exception
  when sqlstate 'ZZ001' then return sqlerrm::int > 0;
  when insufficient_privilege then return false;
end $$;

-- ---------- Fixture builders (run as owner) ----------
create function pg_temp.mk_user(p_key text, p_role public.app_role default 'user') returns uuid language plpgsql as $$
declare v uuid := pg_temp.new_fx(p_key);
begin
  insert into auth.users (id, email, aud, role, instance_id, raw_user_meta_data)
  values (v, 'zz-test-' || p_key || '-' || v || '@zz-test.invalid', 'authenticated', 'authenticated',
          '00000000-0000-0000-0000-000000000000', jsonb_build_object('display_name', 'zz-test ' || p_key));
  if p_role <> 'user' then update public.profiles set role = p_role where id = v; end if;
  return v;
end $$;

create function pg_temp.mk_event(p_key text, p_status public.event_status default 'approved',
                                 p_starts interval default '7 days', p_capacity int default 10,
                                 p_org text default 'o1') returns uuid language sql as $$
  insert into public.events (id, organiser_id, title, summary, category, format, municipality_id,
                             starts_at, ends_at, capacity, status)
  values (pg_temp.new_fx(p_key), pg_temp.fx(p_org), 'zz-test ' || p_key, 'Test event', 'welcome', 'on_site', 'vasteras',
          now() + p_starts, now() + p_starts + interval '2 hours', p_capacity, p_status)
  returning id
$$;

-- Registers a fixture user through the real function, then returns to the owner.
create function pg_temp.register(p_user text, p_event text) returns void language plpgsql as $$
begin
  perform pg_temp.act_as(p_user);
  perform public.register_for_event(pg_temp.fx(p_event));
  perform pg_temp.act_owner();
end $$;

-- Moves an event into the past (as owner), e.g. after registering, to test post-event rules.
create function pg_temp.end_event(p_event text) returns void language sql as $$
  update public.events set starts_at = now() - interval '3 hours', ends_at = now() - interval '1 hour'
  where id = pg_temp.fx(p_event)
$$;

-- {registered_count, registered rows} for an event; call as owner so RLS does not hide rows.
create function pg_temp.seats(p_event text) returns int[] language sql as $$
  select array[e.registered_count,
               (select count(*)::int from public.event_registrations r where r.event_id = e.id and r.status = 'registered')]
  from public.events e where e.id = pg_temp.fx(p_event)
$$;

-- Common world: users ua..ud (role user), organisers org/org2 with approved organisations o1/o2,
-- an administrator and a super admin, and one upcoming approved event e1 run by o1.
create function pg_temp.base_world() returns void language plpgsql as $$
begin
  insert into public.municipalities (id, name) values ('vasteras', 'Västerås') on conflict do nothing;
  perform pg_temp.mk_user(k) from unnest(array['ua', 'ub', 'uc', 'ud']) k;
  perform pg_temp.mk_user('org', 'organiser');
  perform pg_temp.mk_user('org2', 'organiser');
  perform pg_temp.mk_user('adm', 'admin');
  perform pg_temp.mk_user('sup', 'super_admin');
  insert into public.organisers (id, owner_id, name, kind, status)
  values (pg_temp.new_fx('o1'), pg_temp.fx('org'), 'zz-test org one', 'community', 'approved'),
         (pg_temp.new_fx('o2'), pg_temp.fx('org2'), 'zz-test org two', 'university', 'approved');
  perform pg_temp.mk_event('e1');
end $$;
