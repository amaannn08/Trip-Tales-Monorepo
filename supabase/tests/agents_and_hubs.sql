-- Local integration checks for destination_hubs, travel_agents, agent_packages,
-- package_inquiries, and messages.cards. All writes are rolled back.
begin;
set local search_path = public, extensions;

-- 1. Verify seed counts, messages.cards column, and table privileges
do $$
declare
  hub_count integer;
  agent_count integer;
  package_count integer;
  cards_default text;
begin
  select count(*) into hub_count from public.destination_hubs;
  assert hub_count = 15, format('Expected 15 destination_hubs, got %s', hub_count);

  assert exists (
    select 1 from public.destination_hubs
    where slug = 'sikkim' and state = 'Sikkim' and permits_required is not null
  );
  assert exists (
    select 1 from public.destination_hubs
    where slug = 'hampi' and state = 'Karnataka'
  );

  select count(*) into agent_count from public.travel_agents where verified = true and active = true;
  assert agent_count >= 5, format('Expected at least 5 verified travel_agents, got %s', agent_count);

  select count(*) into package_count from public.agent_packages where active = true;
  assert package_count >= 8, format('Expected at least 8 active agent_packages, got %s', package_count);

  select column_default into cards_default
  from information_schema.columns
  where table_schema = 'public' and table_name = 'messages' and column_name = 'cards';
  assert cards_default is not null, 'Expected messages.cards column to exist with default';

  assert has_table_privilege('anon', 'public.destination_hubs', 'select');
  assert not has_table_privilege('anon', 'public.destination_hubs', 'insert');
  assert not has_table_privilege('authenticated', 'public.destination_hubs', 'update');
  assert not has_table_privilege('anon', 'public.travel_agents', 'insert');
  assert not has_table_privilege('anon', 'public.agent_packages', 'insert');
  assert not has_table_privilege('anon', 'public.package_inquiries', 'select');
  assert not has_table_privilege('authenticated', 'public.package_inquiries', 'delete');
end $$;

-- 2. Verify check constraints
do $$
declare
  sample_agent uuid := '11111111-1111-4111-8111-111111111101';
  sample_package uuid := '22222222-2222-4222-8222-222222222201';
  test_user uuid := gen_random_uuid();
  failed boolean;
begin
  insert into auth.users (id) values (test_user);

  failed := false;
  begin
    insert into public.agent_packages (
      agent_id, title, slug, destination, duration_days, duration_nights, price_inr_minor
    ) values (sample_agent, 'Invalid days', 'invalid-days-pkg', 'Sikkim', 0, 0, 10000);
  exception when check_violation then
    failed := true;
  end;
  assert failed, 'duration_days = 0 should fail check constraint';

  failed := false;
  begin
    insert into public.agent_packages (
      agent_id, title, slug, destination, duration_days, duration_nights, price_inr_minor, price_scope
    ) values (sample_agent, 'Invalid scope', 'invalid-scope-pkg', 'Sikkim', 3, 2, 10000, 'invalid');
  exception when check_violation then
    failed := true;
  end;
  assert failed, 'Invalid price_scope should fail check constraint';

  failed := false;
  begin
    insert into public.agent_packages (
      agent_id, title, slug, destination, duration_days, duration_nights, price_inr_minor
    ) values (sample_agent, 'Negative price', 'negative-price-pkg', 'Sikkim', 3, 2, -1);
  exception when check_violation then
    failed := true;
  end;
  assert failed, 'Negative price_inr_minor should fail check constraint';

  failed := false;
  begin
    insert into public.package_inquiries (
      package_id, agent_id, user_id, origin_city, pax
    ) values (sample_package, sample_agent, test_user, 'Delhi', 41);
  exception when check_violation then
    failed := true;
  end;
  assert failed, 'pax = 41 should fail check constraint';

  failed := false;
  begin
    insert into public.package_inquiries (
      package_id, agent_id, user_id, origin_city, pax, status
    ) values (sample_package, sample_agent, test_user, 'Delhi', 2, 'bogus');
  exception when check_violation then
    failed := true;
  end;
  assert failed, 'Invalid inquiry status should fail check constraint';
end $$;

-- 3. Create test fixtures for RLS verification (owner, traveller, bystander)
do $$
declare
  owner_a uuid := 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
  traveller_b uuid := 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
  bystander_c uuid := 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3';
  agent_active uuid := 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1';
  agent_inactive uuid := 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaa2';
  pkg_active uuid := 'bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1';
  pkg_inactive uuid := 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbb2';
  pkg_under_inactive_agent uuid := 'bbbbbbbb-3333-4333-8333-bbbbbbbbbbb3';
begin
  insert into auth.users (id) values (owner_a), (traveller_b), (bystander_c);

  insert into public.travel_agents (id, owner_user_id, name, slug, city, verified, active)
  values
    (agent_active, owner_a, 'Active Test Agent', 'active-test-agent', 'Gangtok', true, true),
    (agent_inactive, owner_a, 'Inactive Test Agent', 'inactive-test-agent', 'Leh', false, false);

  insert into public.agent_packages (
    id, agent_id, title, slug, destination, duration_days, duration_nights, price_inr_minor, active
  ) values
    (pkg_active, agent_active, 'Active Pkg', 'rls-active-pkg', 'Sikkim', 4, 3, 1500000, true),
    (pkg_inactive, agent_active, 'Inactive Pkg', 'rls-inactive-pkg', 'Sikkim', 4, 3, 1500000, false),
    (pkg_under_inactive_agent, agent_inactive, 'Hidden Agent Pkg', 'rls-hidden-agent-pkg', 'Ladakh', 5, 4, 2000000, true);
end $$;

-- 4. Test anon RLS visibility
set local role anon;
do $$
begin
  assert (select count(*) from public.destination_hubs) = 15;
  assert exists (select 1 from public.travel_agents where id = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1');
  assert not exists (select 1 from public.travel_agents where id = 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaa2');
  assert exists (select 1 from public.agent_packages where id = 'bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1');
  assert not exists (select 1 from public.agent_packages where id = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbb2');
  assert not exists (select 1 from public.agent_packages where id = 'bbbbbbbb-3333-4333-8333-bbbbbbbbbbb3');
end $$;
reset role;

-- 5. Test traveller_b inserting inquiry & failing cross-user/cross-owner mutations
set local role authenticated;
set local "request.jwt.claim.sub" = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2';
set local "request.jwt.claims" = '{"sub":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2","role":"authenticated"}';
do $$
declare
  created_inquiry uuid;
  failed boolean;
begin
  -- Cannot see owner_a inactive agent or inactive packages
  assert not exists (select 1 from public.travel_agents where id = 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaa2');
  assert not exists (select 1 from public.agent_packages where id = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbb2');

  -- Cannot spoof another user_id on inquiry insert
  failed := false;
  begin
    insert into public.package_inquiries (
      package_id, agent_id, user_id, origin_city, pax
    ) values (
      'bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1',
      'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1',
      'cccccccc-cccc-4ccc-8ccc-ccccccccccc3',
      'Mumbai',
      2
    );
  exception when insufficient_privilege then
    failed := true;
  end;
  assert failed, 'Inserting inquiry for another user_id must fail RLS';

  -- Can insert own inquiry
  insert into public.package_inquiries (
    package_id, agent_id, user_id, origin_city, pax, notes
  ) values (
    'bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1',
    'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2',
    'Bengaluru',
    2,
    'Looking for October dates'
  ) returning id into created_inquiry;

  assert exists (select 1 from public.package_inquiries where id = created_inquiry);

  -- Cannot update inquiry status as traveller
  update public.package_inquiries set status = 'quoted' where id = created_inquiry;
  assert not found, 'Traveller should not be able to update inquiry status';

  -- Cannot update owner_a agent or package
  update public.travel_agents set city = 'Pune' where id = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1';
  assert not found, 'Non-owner should not update travel_agent';

  update public.agent_packages set price_inr_minor = 100 where id = 'bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1';
  assert not found, 'Non-owner should not update agent_package';
end $$;

-- 6. Test bystander_c cannot see traveller_b inquiry
set local "request.jwt.claim.sub" = 'cccccccc-cccc-4ccc-8ccc-ccccccccccc3';
set local "request.jwt.claims" = '{"sub":"cccccccc-cccc-4ccc-8ccc-ccccccccccc3","role":"authenticated"}';
do $$
begin
  assert not exists (
    select 1 from public.package_inquiries where origin_city = 'Bengaluru'
  ), 'Bystander should not see another user inquiry';
end $$;

-- 7. Test owner_a can see own inactive agent/package, manage packages, and update inquiry status
set local "request.jwt.claim.sub" = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
set local "request.jwt.claims" = '{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1","role":"authenticated"}';
do $$
begin
  assert exists (select 1 from public.travel_agents where id = 'aaaaaaaa-2222-4222-8222-aaaaaaaaaaa2');
  assert exists (select 1 from public.agent_packages where id = 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbb2');

  update public.agent_packages set price_inr_minor = 1550000 where id = 'bbbbbbbb-1111-4111-8111-bbbbbbbbbbb1';
  assert found, 'Owner should be able to update own agent_package';

  update public.package_inquiries
  set status = 'quoted'
  where agent_id = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaa1' and origin_city = 'Bengaluru';
  assert found, 'Agent owner should be able to update inquiry status for their agent';
end $$;

rollback;
