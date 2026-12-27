-- Destination hubs, verified travel agents, packages, inquiries, and message cards

create table public.destination_hubs (
  slug text primary key,
  name text not null,
  state text not null,
  aliases text[] not null default '{}',
  nearest_airports jsonb not null default '[]',
  nearest_stations jsonb not null default '[]',
  permits_required text,
  best_months smallint[] not null default '{}',
  avoid_months smallint[] not null default '{}',
  avg_daily_budget_inr integer not null check (avg_daily_budget_inr >= 0),
  summary text not null,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(nearest_airports) = 'array'),
  check (jsonb_typeof(nearest_stations) = 'array')
);

create index destination_hubs_aliases_idx on public.destination_hubs using gin (aliases);

alter table public.destination_hubs enable row level security;
revoke all on public.destination_hubs from public, anon, authenticated;
grant select on public.destination_hubs to anon, authenticated;
grant all on public.destination_hubs to service_role;
create policy destination_hubs_public_select on public.destination_hubs
  for select to anon, authenticated using (true);

create table public.travel_agents (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references auth.users(id) on delete set null,
  name text not null,
  slug text not null unique,
  city text not null,
  states_covered text[] not null default '{}',
  verified boolean not null default false,
  whatsapp text,
  email text,
  website text,
  bio text not null default '',
  rating_avg numeric(2,1) not null default 4.5 check (rating_avg between 1.0 and 5.0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index travel_agents_states_idx on public.travel_agents using gin (states_covered);
create index travel_agents_owner_idx on public.travel_agents (owner_user_id) where owner_user_id is not null;

alter table public.travel_agents enable row level security;
revoke all on public.travel_agents from public, anon, authenticated;
grant select on public.travel_agents to anon, authenticated;
grant insert, update, delete on public.travel_agents to authenticated;
grant all on public.travel_agents to service_role;

create policy travel_agents_public_select on public.travel_agents
  for select to anon, authenticated
  using (active = true or (select auth.uid()) = owner_user_id);

create policy travel_agents_owner_insert on public.travel_agents
  for insert to authenticated
  with check ((select auth.uid()) = owner_user_id);

create policy travel_agents_owner_update on public.travel_agents
  for update to authenticated
  using ((select auth.uid()) = owner_user_id)
  with check ((select auth.uid()) = owner_user_id);

create policy travel_agents_owner_delete on public.travel_agents
  for delete to authenticated
  using ((select auth.uid()) = owner_user_id);

create table public.agent_packages (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.travel_agents(id) on delete cascade,
  title text not null,
  slug text not null unique,
  destination text not null,
  states text[] not null default '{}',
  duration_days smallint not null check (duration_days between 1 and 30),
  duration_nights smallint not null check (duration_nights between 0 and 29),
  price_inr_minor integer not null check (price_inr_minor >= 0),
  price_scope text not null default 'person' check (price_scope in ('person', 'couple', 'group')),
  min_pax smallint not null default 1 check (min_pax >= 1),
  max_pax smallint not null default 12 check (max_pax >= min_pax),
  inclusions text[] not null default '{}',
  exclusions text[] not null default '{}',
  highlights text[] not null default '{}',
  itinerary_summary jsonb not null default '[]',
  best_months smallint[] not null default '{}',
  customizable boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (jsonb_typeof(itinerary_summary) = 'array')
);

create index agent_packages_agent_idx on public.agent_packages (agent_id) where active = true;
create index agent_packages_states_idx on public.agent_packages using gin (states);
create index agent_packages_destination_idx on public.agent_packages (lower(destination)) where active = true;

alter table public.agent_packages enable row level security;
revoke all on public.agent_packages from public, anon, authenticated;
grant select on public.agent_packages to anon, authenticated;
grant insert, update, delete on public.agent_packages to authenticated;
grant all on public.agent_packages to service_role;

create policy agent_packages_public_select on public.agent_packages
  for select to anon, authenticated
  using (
    (
      active = true
      and exists (
        select 1 from public.travel_agents a
        where a.id = agent_id and a.active = true
      )
    )
    or exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  );

create policy agent_packages_owner_insert on public.agent_packages
  for insert to authenticated
  with check (
    exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  );

create policy agent_packages_owner_update on public.agent_packages
  for update to authenticated
  using (
    exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  );

create policy agent_packages_owner_delete on public.agent_packages
  for delete to authenticated
  using (
    exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  );

create table public.package_inquiries (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references public.agent_packages(id) on delete cascade,
  agent_id uuid not null references public.travel_agents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  origin_city text not null,
  travel_start date,
  pax smallint not null default 2 check (pax between 1 and 40),
  budget_inr_minor integer check (budget_inr_minor is null or budget_inr_minor >= 0),
  notes text not null default '',
  conversation_id uuid,
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'closed')),
  created_at timestamptz not null default now()
);

create index package_inquiries_user_idx on public.package_inquiries (user_id, created_at desc);
create index package_inquiries_agent_idx on public.package_inquiries (agent_id, created_at desc);

alter table public.package_inquiries enable row level security;
revoke all on public.package_inquiries from public, anon, authenticated;
grant select, insert, update on public.package_inquiries to authenticated;
grant all on public.package_inquiries to service_role;

create policy package_inquiries_select on public.package_inquiries
  for select to authenticated
  using (
    (select auth.uid()) = user_id
    or exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  );

create policy package_inquiries_user_insert on public.package_inquiries
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy package_inquiries_agent_update on public.package_inquiries
  for update to authenticated
  using (
    exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.travel_agents a
      where a.id = agent_id and a.owner_user_id = (select auth.uid())
    )
  );

alter table public.messages
  add column if not exists cards jsonb not null default '[]'::jsonb;

-- Seed 15 Indian destination hubs
insert into public.destination_hubs (
  slug, name, state, aliases, nearest_airports, nearest_stations,
  permits_required, best_months, avoid_months, avg_daily_budget_inr, summary
) values
(
  'sikkim',
  'Sikkim',
  'Sikkim',
  array['sikkim', 'gangtok', 'lachung', 'lachen', 'pelling', 'yumthang', 'nathula', 'gurudongmar'],
  '[
    {"code": "PYG", "name": "Pakyong Airport", "distanceKm": 31, "driveMinutes": 75},
    {"code": "IXB", "name": "Bagdogra Airport", "distanceKm": 124, "driveMinutes": 240}
  ]'::jsonb,
  '[
    {"code": "NJP", "name": "New Jalpaiguri Junction", "distanceKm": 120, "driveMinutes": 240},
    {"code": "SGUJ", "name": "Siliguri Junction", "distanceKm": 114, "driveMinutes": 230}
  ]'::jsonb,
  'Indian citizens require a Protected Area Permit (PAP) for Tsomgo Lake, Nathula Pass, Lachen, Gurudongmar Lake, and Yumthang Valley (arranged in Gangtok with photo ID and passport photos). Foreign nationals need an Inner Line Permit / Restricted Area Permit (RAP) plus PAP through a registered operator (Nathula Pass is closed to foreign nationals).',
  array[3, 4, 5, 10, 11, 12]::smallint[],
  array[6, 7, 8, 9]::smallint[],
  3500,
  'Alpine Himalayan state famed for Gangtok, Tsomgo Lake, Yumthang Valley of Flowers, Pelling monasteries, and high-altitude passes bordering Tibet and Bhutan.'
),
(
  'darjeeling',
  'Darjeeling',
  'West Bengal',
  array['darjeeling', 'kurseong', 'kalimpong', 'tiger hill', 'sandakphu', 'mirik'],
  '[
    {"code": "IXB", "name": "Bagdogra Airport", "distanceKm": 70, "driveMinutes": 165}
  ]'::jsonb,
  '[
    {"code": "NJP", "name": "New Jalpaiguri Junction", "distanceKm": 73, "driveMinutes": 180},
    {"code": "DJ", "name": "Darjeeling Himalayan Railway Station", "distanceKm": 0, "driveMinutes": 0}
  ]'::jsonb,
  'No permit required for Indian or foreign visitors in Darjeeling, Kurseong, and Kalimpong. Trekkers entering Singalila National Park (Sandakphu-Phalut) need a forest entry permit issued at Manebhanjan.',
  array[3, 4, 5, 10, 11, 12]::smallint[],
  array[7, 8]::smallint[],
  3000,
  'Heritage hill station known for Kanchenjunga sunrises from Tiger Hill, UNESCO Toy Train rides, colonial tea estates, and high-ridge treks along Singalila.'
),
(
  'meghalaya',
  'Meghalaya',
  'Meghalaya',
  array['meghalaya', 'shillong', 'sohra', 'cherrapunji', 'dawki', 'mawlynnong', 'nongriat', 'laitlum'],
  '[
    {"code": "SHL", "name": "Shillong Umroi Airport", "distanceKm": 30, "driveMinutes": 55},
    {"code": "GAU", "name": "Lokpriya Gopinath Bordoloi International Airport (Guwahati)", "distanceKm": 118, "driveMinutes": 180}
  ]'::jsonb,
  '[
    {"code": "GHY", "name": "Guwahati Railway Station", "distanceKm": 100, "driveMinutes": 165},
    {"code": "KYQ", "name": "Kamakhya Junction", "distanceKm": 104, "driveMinutes": 175}
  ]'::jsonb,
  'No Inner Line Permit is required for Indian or foreign tourists visiting Shillong, Sohra, Dawki, and Nongriat. Carry valid government photo ID (passport for foreign visitors) for checkpost registration.',
  array[10, 11, 12, 1, 2, 3, 4]::smallint[],
  array[6, 7, 8]::smallint[],
  3200,
  'Abode of clouds offering living root bridges in Nongriat, crystal-clear winter waters at Dawki Umngot River, limestone caves, and dramatic canyon waterfalls around Sohra.'
),
(
  'arunachal-pradesh',
  'Arunachal Pradesh',
  'Arunachal Pradesh',
  array['arunachal', 'arunachal pradesh', 'tawang', 'ziro', 'dirang', 'bomdila', 'mechuka', 'anini', 'sela pass'],
  '[
    {"code": "HGI", "name": "Donyi Polo Airport (Itanagar)", "distanceKm": 25, "driveMinutes": 45},
    {"code": "TEZ", "name": "Tezpur Airport", "distanceKm": 160, "driveMinutes": 270},
    {"code": "GAU", "name": "Guwahati International Airport", "distanceKm": 445, "driveMinutes": 720}
  ]'::jsonb,
  '[
    {"code": "NHL", "name": "Naharlagun Railway Station", "distanceKm": 15, "driveMinutes": 30},
    {"code": "RPAN", "name": "Rangapara North Junction", "distanceKm": 165, "driveMinutes": 280},
    {"code": "GHY", "name": "Guwahati Railway Station", "distanceKm": 320, "driveMinutes": 540}
  ]'::jsonb,
  'Mandatory Inner Line Permit (ILP) for all non-resident Indian citizens (apply online at arunachalilp.com or state bhavans). Foreign nationals require a Protected Area Permit (PAP) issued for groups of 2+ via registered tour operators.',
  array[3, 4, 5, 10, 11]::smallint[],
  array[6, 7, 8, 9]::smallint[],
  4000,
  'Eastern Himalayan frontier spanning snow-bound Sela Pass and Tawang Monastery, Ziro Valley rice terraces, and remote river valleys like Mechuka and Anini.'
),
(
  'goa',
  'Goa',
  'Goa',
  array['goa', 'north goa', 'south goa', 'panaji', 'panjim', 'palolem', 'anjuna', 'agonda', 'baga'],
  '[
    {"code": "GOX", "name": "Manohar International Airport (Mopa)", "distanceKm": 30, "driveMinutes": 50},
    {"code": "GOI", "name": "Goa International Airport (Dabolim)", "distanceKm": 28, "driveMinutes": 45}
  ]'::jsonb,
  '[
    {"code": "MAO", "name": "Madgaon Junction", "distanceKm": 35, "driveMinutes": 55},
    {"code": "THVM", "name": "Thivim Railway Station", "distanceKm": 22, "driveMinutes": 40},
    {"code": "KRMI", "name": "Karmali Railway Station", "distanceKm": 13, "driveMinutes": 25}
  ]'::jsonb,
  null,
  array[11, 12, 1, 2, 3]::smallint[],
  array[6, 7, 8]::smallint[],
  4500,
  'Coastal state balancing lively northern beaches and Portuguese-era Latin quarters in Panaji with quiet palm-fringed coves in South Goa and Western Ghats spice plantations.'
),
(
  'ladakh',
  'Ladakh',
  'Ladakh',
  array['ladakh', 'leh', 'nubra', 'pangong', 'tso moriri', 'khardung la', 'hanle', 'zanskar', 'kargil'],
  '[
    {"code": "IXL", "name": "Kushok Bakula Rimpochee Airport (Leh)", "distanceKm": 4, "driveMinutes": 15}
  ]'::jsonb,
  '[
    {"code": "JAT", "name": "Jammu Tawi Railway Station", "distanceKm": 700, "driveMinutes": 1080},
    {"code": "CDG", "name": "Chandigarh Junction", "distanceKm": 790, "driveMinutes": 1200}
  ]'::jsonb,
  'Domestic Indian tourists no longer require an Inner Line Permit for most Ladakh circuits but must pay the Ladakh Environment/Green Fee and Wildlife Fee online (lahdclehpermit.in) for Nubra, Pangong, Hanle, and Tso Moriri. Foreign nationals require a Protected Area Permit (PAP) via a registered Leh agent.',
  array[5, 6, 7, 8, 9]::smallint[],
  array[11, 12, 1, 2, 3]::smallint[],
  4500,
  'High-altitude trans-Himalayan desert plateau featuring Buddhist gompas, Khardung La, Bactrian camels in Nubra Valley, and high-altitude lakes Pangong Tso and Tso Moriri.'
),
(
  'spiti-valley',
  'Spiti Valley',
  'Himachal Pradesh',
  array['spiti', 'spiti valley', 'kaza', 'key monastery', 'tabo', 'chandratal', 'langza', 'kibber', 'pin valley'],
  '[
    {"code": "KUU", "name": "Kullu-Manali Airport (Bhuntar)", "distanceKm": 245, "driveMinutes": 480},
    {"code": "SLV", "name": "Shimla Airport", "distanceKm": 415, "driveMinutes": 760},
    {"code": "IXC", "name": "Chandigarh International Airport", "distanceKm": 420, "driveMinutes": 780}
  ]'::jsonb,
  '[
    {"code": "KLK", "name": "Kalka Railway Station", "distanceKm": 410, "driveMinutes": 750},
    {"code": "CDG", "name": "Chandigarh Junction", "distanceKm": 425, "driveMinutes": 780},
    {"code": "SML", "name": "Shimla Railway Station", "distanceKm": 405, "driveMinutes": 740}
  ]'::jsonb,
  'No permit required for Indian citizens. Foreign nationals require an Inner Line Permit (ILP) to cross Sumdo checkpost along the Kinnaur-Spiti corridor, issued at Shimla, Reckong Peo, or Kaza via a registered travel agent.',
  array[5, 6, 7, 8, 9, 10]::smallint[],
  array[12, 1, 2, 3]::smallint[],
  3500,
  'Cold desert mountain valley connecting Kinnaur to Lahaul via Kaza, millennia-old Tabo and Key monasteries, fossil villages like Langza, and glacial Chandratal Lake.'
),
(
  'himachal',
  'Himachal Pradesh',
  'Himachal Pradesh',
  array['himachal', 'himachal pradesh', 'manali', 'shimla', 'dharamshala', 'mcleodganj', 'kasol', 'jibhi', 'tirthan', 'bir', 'dalhousie'],
  '[
    {"code": "KUU", "name": "Kullu-Manali Airport (Bhuntar)", "distanceKm": 50, "driveMinutes": 90},
    {"code": "DHM", "name": "Kangra-Gaggal Airport (Dharamshala)", "distanceKm": 15, "driveMinutes": 40},
    {"code": "SLV", "name": "Shimla Jubbarhatti Airport", "distanceKm": 20, "driveMinutes": 45},
    {"code": "IXC", "name": "Chandigarh International Airport", "distanceKm": 115, "driveMinutes": 180}
  ]'::jsonb,
  '[
    {"code": "CDG", "name": "Chandigarh Junction", "distanceKm": 115, "driveMinutes": 180},
    {"code": "KLK", "name": "Kalka Railway Station", "distanceKm": 90, "driveMinutes": 150},
    {"code": "PTKC", "name": "Pathankot Cantt", "distanceKm": 85, "driveMinutes": 150}
  ]'::jsonb,
  'No entry permit for Indian citizens; private vehicles crossing Rohtang Pass require an online NGT congestion permit. Foreign nationals require an ILP for border stretches of Kinnaur and Spiti.',
  array[3, 4, 5, 6, 10, 11, 12]::smallint[],
  array[7, 8]::smallint[],
  3200,
  'Classic Himalayan state spanning pine valleys of Tirthan and Jibhi, paragliding in Bir Billing, Tibetan heritage in Dharamshala, and snowline trails above Manali.'
),
(
  'uttarakhand',
  'Uttarakhand',
  'Uttarakhand',
  array['uttarakhand', 'rishikesh', 'nainital', 'mussoorie', 'auli', 'kedarnath', 'badrinath', 'chopta', 'munsiyari', 'valley of flowers', 'jim corbett'],
  '[
    {"code": "DED", "name": "Jolly Grant Airport (Dehradun)", "distanceKm": 25, "driveMinutes": 45},
    {"code": "PGH", "name": "Pantnagar Airport", "distanceKm": 65, "driveMinutes": 110}
  ]'::jsonb,
  '[
    {"code": "HW", "name": "Haridwar Junction", "distanceKm": 25, "driveMinutes": 45},
    {"code": "DDN", "name": "Dehradun Railway Station", "distanceKm": 35, "driveMinutes": 75},
    {"code": "KGM", "name": "Kathgodam Railway Station", "distanceKm": 35, "driveMinutes": 70}
  ]'::jsonb,
  'No permit required for hill stations or standard treks. Char Dham pilgrims must complete free online yatra registration; Valley of Flowers and Nanda Devi treks require forest gate permits at Govindghat/Joshimath.',
  array[3, 4, 5, 6, 9, 10, 11]::smallint[],
  array[7, 8]::smallint[],
  3000,
  'Garhwal and Kumaon mountains combining Ganga rafting in Rishikesh, alpine meadows in Chopta and Auli, glacial lakes, and tiger reserves around Corbett.'
),
(
  'kashmir',
  'Kashmir',
  'Jammu and Kashmir',
  array['kashmir', 'srinagar', 'gulmarg', 'pahalgam', 'sonamarg', 'dal lake', 'gurez', 'doodhpathri'],
  '[
    {"code": "SXR", "name": "Sheikh ul-Alam International Airport (Srinagar)", "distanceKm": 12, "driveMinutes": 30}
  ]'::jsonb,
  '[
    {"code": "JAT", "name": "Jammu Tawi Railway Station", "distanceKm": 270, "driveMinutes": 420},
    {"code": "SVDK", "name": "Shri Mata Vaishno Devi Katra", "distanceKm": 245, "driveMinutes": 390},
    {"code": "SINA", "name": "Srinagar Railway Station", "distanceKm": 12, "driveMinutes": 25}
  ]'::jsonb,
  'No permit required for Srinagar, Gulmarg, Pahalgam, or Sonamarg. Carry valid photo ID for security checkposts; border valleys such as Gurez or Keran require police checkpost registration.',
  array[4, 5, 6, 9, 10, 11, 12, 1, 2]::smallint[],
  array[7, 8]::smallint[],
  3800,
  'Vale of Kashmir celebrated for Dal Lake shikara stays, Mughal gardens, summer wildflower meadows in Pahalgam and Sonamarg, and winter powder skiing in Gulmarg.'
),
(
  'kerala',
  'Kerala',
  'Kerala',
  array['kerala', 'kochi', 'munnar', 'alleppey', 'alappuzha', 'thekkady', 'wayanad', 'varkala', 'kovalam', 'kumarakom'],
  '[
    {"code": "COK", "name": "Cochin International Airport", "distanceKm": 30, "driveMinutes": 55},
    {"code": "TRV", "name": "Thiruvananthapuram International Airport", "distanceKm": 16, "driveMinutes": 30},
    {"code": "CCJ", "name": "Calicut International Airport", "distanceKm": 28, "driveMinutes": 50}
  ]'::jsonb,
  '[
    {"code": "ERS", "name": "Ernakulam Junction", "distanceKm": 12, "driveMinutes": 30},
    {"code": "TVC", "name": "Thiruvananthapuram Central", "distanceKm": 16, "driveMinutes": 30},
    {"code": "ALLP", "name": "Alappuzha Railway Station", "distanceKm": 4, "driveMinutes": 15}
  ]'::jsonb,
  null,
  array[9, 10, 11, 12, 1, 2, 3]::smallint[],
  array[6, 7]::smallint[],
  3800,
  'Tropical Malabar coast pairing Munnar mist-covered tea hills and Wayanad wildlife sanctuaries with Alleppey backwater houseboats, Fort Kochi heritage, and Varkala cliffs.'
),
(
  'rajasthan',
  'Rajasthan',
  'Rajasthan',
  array['rajasthan', 'jaipur', 'udaipur', 'jodhpur', 'jaisalmer', 'pushkar', 'bikaner', 'ranthambore', 'mount abu'],
  '[
    {"code": "JAI", "name": "Jaipur International Airport", "distanceKm": 12, "driveMinutes": 30},
    {"code": "UDR", "name": "Maharana Pratap Airport (Udaipur)", "distanceKm": 22, "driveMinutes": 35},
    {"code": "JDH", "name": "Jodhpur Airport", "distanceKm": 6, "driveMinutes": 15},
    {"code": "JSA", "name": "Jaisalmer Airport", "distanceKm": 15, "driveMinutes": 25}
  ]'::jsonb,
  '[
    {"code": "JP", "name": "Jaipur Junction", "distanceKm": 4, "driveMinutes": 15},
    {"code": "UDZ", "name": "Udaipur City", "distanceKm": 3, "driveMinutes": 10},
    {"code": "JU", "name": "Jodhpur Junction", "distanceKm": 3, "driveMinutes": 10},
    {"code": "JSM", "name": "Jaisalmer Railway Station", "distanceKm": 3, "driveMinutes": 10}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2, 3]::smallint[],
  array[4, 5, 6]::smallint[],
  3600,
  'Royal forts, Aravalli lakes in Udaipur, blue old-city alleys of Jodhpur, Pink City palaces in Jaipur, Ranthambore safaris, and Thar Desert dunes near Jaisalmer.'
),
(
  'andaman',
  'Andaman & Nicobar Islands',
  'Andaman and Nicobar Islands',
  array['andaman', 'andamans', 'port blair', 'havelock', 'swaraj dweep', 'neil island', 'shaheed dweep', 'baratang', 'diglipur'],
  '[
    {"code": "IXZ", "name": "Veer Savarkar International Airport (Port Blair)", "distanceKm": 4, "driveMinutes": 15}
  ]'::jsonb,
  '[]'::jsonb,
  'Indian citizens need no permit for Port Blair, Havelock (Swaraj Dweep), or Neil (Shaheed Dweep), while tribal reserves are off-limits and Baratang/Jolly Buoy need local forest passes. Foreign nationals get a Restricted Area Permit (RAP) exemption for 30+ inhabited islands on arrival.',
  array[11, 12, 1, 2, 3, 4]::smallint[],
  array[6, 7, 8, 9]::smallint[],
  4800,
  'Bay of Bengal archipelago renowned for Radhanagar Beach, coral reef scuba diving around Havelock and Neil islands, bioluminescent mangroves, and Cellular Jail history.'
),
(
  'coorg',
  'Coorg',
  'Karnataka',
  array['coorg', 'kodagu', 'madikeri', 'kushalnagar', 'virajpet', 'kabini', 'talacauvery'],
  '[
    {"code": "CNN", "name": "Kannur International Airport", "distanceKm": 90, "driveMinutes": 150},
    {"code": "MYQ", "name": "Mysore Airport", "distanceKm": 130, "driveMinutes": 195},
    {"code": "IXE", "name": "Mangaluru International Airport", "distanceKm": 140, "driveMinutes": 210},
    {"code": "BLR", "name": "Kempegowda International Airport (Bengaluru)", "distanceKm": 285, "driveMinutes": 330}
  ]'::jsonb,
  '[
    {"code": "MYS", "name": "Mysuru Junction", "distanceKm": 120, "driveMinutes": 180},
    {"code": "HAS", "name": "Hassan Junction", "distanceKm": 105, "driveMinutes": 165},
    {"code": "MAJN", "name": "Mangaluru Junction", "distanceKm": 135, "driveMinutes": 210}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2, 3, 4]::smallint[],
  array[7, 8]::smallint[],
  3400,
  'Misty Western Ghats coffee-estate highlands in Kodagu with heritage planter homestays, Abbey and Iruppu waterfalls, Bylakuppe Tibetan monastery, and Brahmagiri peaks.'
),
(
  'hampi',
  'Hampi',
  'Karnataka',
  array['hampi', 'hospet', 'hosapete', 'anegundi', 'badami', 'vijayanagara'],
  '[
    {"code": "VDY", "name": "Jindal Vijaynagar Airport (Vidyanagar)", "distanceKm": 35, "driveMinutes": 50},
    {"code": "HBX", "name": "Hubballi Airport", "distanceKm": 165, "driveMinutes": 210},
    {"code": "BLR", "name": "Kempegowda International Airport (Bengaluru)", "distanceKm": 340, "driveMinutes": 360}
  ]'::jsonb,
  '[
    {"code": "HPT", "name": "Hosapete Junction", "distanceKm": 13, "driveMinutes": 25},
    {"code": "UBL", "name": "Hubballi Junction", "distanceKm": 160, "driveMinutes": 210}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2]::smallint[],
  array[4, 5, 6]::smallint[],
  2500,
  'UNESCO World Heritage Vijayanagara ruins set amid surreal Tungabhadra granite boulder landscapes, ancient Virupaksha and Vittala stone temples, and Anegundi coracle rides.'
);

-- Seed 5 sample verified partner travel agents
insert into public.travel_agents (
  id, owner_user_id, name, slug, city, states_covered,
  verified, whatsapp, email, website, bio, rating_avg, active
) values
(
  '11111111-1111-4111-8111-111111111101',
  null,
  'Himalayan Canopy Expeditions',
  'himalayan-canopy-expeditions',
  'Gangtok',
  array['Sikkim', 'West Bengal', 'Arunachal Pradesh'],
  true,
  '+91-98320-11204',
  'hello@himalayancanopy.in',
  'https://himalayancanopy.in',
  'Sikkim-registered alpine tour operator handling North Sikkim PAP permits, small-group mountain SUVs, and Darjeeling heritage stays since 2016.',
  4.8,
  true
),
(
  '11111111-1111-4111-8111-111111111102',
  null,
  'Khasi Hills Trailcraft',
  'khasi-hills-trailcraft',
  'Shillong',
  array['Meghalaya', 'Assam', 'Arunachal Pradesh'],
  true,
  '+91-94361-44890',
  'trips@khasitrailcraft.in',
  'https://khasitrailcraft.in',
  'Local Northeast India specialists curating Meghalaya living-root bridge treks, Dawki river camps, and ILP-assisted Tawang circuits with Khasi and Monpa community hosts.',
  4.7,
  true
),
(
  '11111111-1111-4111-8111-111111111103',
  null,
  'Trans-Himalaya Overland',
  'trans-himalaya-overland',
  'Leh',
  array['Ladakh', 'Himachal Pradesh', 'Jammu and Kashmir'],
  true,
  '+91-94191-77512',
  'expeditions@transhimalaya.in',
  'https://transhimalaya.in',
  'Acclimatization-first Ladakh and Spiti Valley expedition outfitters with oxygen-equipped 4x4 Innova/Scorpio fleets and vetted local homestay partners.',
  4.9,
  true
),
(
  '11111111-1111-4111-8111-111111111104',
  null,
  'Konkan & Coast Journeys',
  'konkan-coast-journeys',
  'Panaji',
  array['Goa', 'Karnataka', 'Maharashtra'],
  true,
  '+91-98221-60318',
  'concierge@konkancoast.in',
  'https://konkancoast.in',
  'Boutique coastal specialists focused on South Goa heritage villas, Mandovi backwater kayaking, and Western Ghats spice estate retreats.',
  4.6,
  true
),
(
  '11111111-1111-4111-8111-111111111105',
  null,
  'Malabar Backwater Collective',
  'malabar-backwater-collective',
  'Kochi',
  array['Kerala', 'Tamil Nadu', 'Karnataka'],
  true,
  '+91-98470-32914',
  'stay@malabarcollective.in',
  'https://malabarcollective.in',
  'Responsible Kerala travel collective pairing boutique Munnar planters bungalows, Periyar naturalist walks, and solar-assisted Alleppey houseboats.',
  4.8,
  true
);

-- Seed 8 realistic sample packages covering Sikkim, Darjeeling, Meghalaya, Arunachal Pradesh, Goa, Ladakh, Spiti, and Kerala
insert into public.agent_packages (
  id, agent_id, title, slug, destination, states,
  duration_days, duration_nights, price_inr_minor, price_scope,
  min_pax, max_pax, inclusions, exclusions, highlights,
  itinerary_summary, best_months, customizable, active
) values
(
  '22222222-2222-4222-8222-222222222201',
  '11111111-1111-4111-8111-111111111101',
  'North Sikkim & Gangtok Alpine Circuit',
  'north-sikkim-gangtok-alpine-circuit',
  'Sikkim',
  array['Sikkim'],
  6,
  5,
  2650000,
  'person',
  2,
  10,
  array[
    '5 nights twin-sharing stays (3N Gangtok boutique hotel, 1N Lachen, 1N Lachung)',
    'Daily breakfast and dinner (all meals included in Lachen & Lachung)',
    'Exclusive Bolero/Innova transfers from NJP/IXB and full North Sikkim circuit',
    'North Sikkim & Tsomgo Lake PAP permit processing and driver allowances'
  ],
  array[
    'Flights or train tickets to IXB/NJP',
    'Nathula Pass optional permit surcharge (weather and Army clearance dependent)',
    'Zero Point / Katao local union cab upgrades',
    'Personal travel insurance and lunches in Gangtok'
  ],
  array[
    'Gurudongmar Lake at 17,800 ft',
    'Yumthang Valley of Flowers',
    'Tsomgo Lake and MG Marg Gangtok',
    'Hassle-free PAP permits included'
  ],
  '[
    {"day": 1, "title": "IXB/NJP to Gangtok", "details": "Scenic Teesta river valley drive and evening walk on MG Marg."},
    {"day": 2, "title": "Tsomgo Lake & Baba Mandir", "details": "High-altitude glacial lake excursion with optional Nathula Pass add-on."},
    {"day": 3, "title": "Gangtok to Lachen", "details": "Drive past Seven Sisters and Naga waterfalls to Lachen village."},
    {"day": 4, "title": "Gurudongmar Lake to Lachung", "details": "Early morning visit to Gurudongmar Lake, then descend to Lachung."},
    {"day": 5, "title": "Yumthang Valley to Gangtok", "details": "Morning meadow walk in Yumthang Valley and return drive to Gangtok."},
    {"day": 6, "title": "Gangtok to IXB/NJP Drop", "details": "Breakfast and timely drop at Bagdogra Airport or New Jalpaiguri."}
  ]'::jsonb,
  array[3, 4, 5, 10, 11, 12]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222202',
  '11111111-1111-4111-8111-111111111101',
  'Darjeeling Tea Estates & Tiger Hill Slow Escape',
  'darjeeling-tea-estates-tiger-hill-escape',
  'Darjeeling',
  array['West Bengal'],
  4,
  3,
  1680000,
  'person',
  2,
  8,
  array[
    '3 nights stay in heritage hill hotel / tea estate cottage with breakfast',
    'Private vehicle transfers from Bagdogra (IXB) or NJP via Kurseong',
    'Pre-dawn Tiger Hill, Ghoom Monastery, and Batasia Loop guided tour',
    'Single-estate tea factory tour and tasting session'
  ],
  array[
    'DHR Joy Ride Toy Train tickets (booked on actuals subject to IRCTC availability)',
    'Flights/trains to Bagdogra or NJP',
    'Lunches, dinners, and monument camera fees'
  ],
  array[
    'Kanchenjunga sunrise at Tiger Hill',
    'Guided tea tasting in Happy Valley / Makaibari',
    'Batasia Loop and Peace Pagoda',
    'Slow pace with Mall Road café hours'
  ],
  '[
    {"day": 1, "title": "IXB/NJP to Darjeeling", "details": "Ascend through Rohini or Kurseong tea gardens; evening stroll at Chowrasta."},
    {"day": 2, "title": "Tiger Hill & Tea Heritage", "details": "04:00 AM Tiger Hill sunrise, Ghoom Monastery, Himalayan Mountaineering Institute, and tea estate tasting."},
    {"day": 3, "title": "Lamahatta & Mirik / Toy Train", "details": "Pine forest walk in Lamahatta, Mirik lake drive, or optional DHR Toy Train ride."},
    {"day": 4, "title": "Departure to IXB/NJP", "details": "Morning coffee overlooking the valley and drop at airport or station."}
  ]'::jsonb,
  array[3, 4, 5, 10, 11, 12]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222203',
  '11111111-1111-4111-8111-111111111102',
  'Living Root Bridges, Sohra & Dawki Trail',
  'meghalaya-root-bridges-sohra-dawki',
  'Meghalaya',
  array['Meghalaya'],
  5,
  4,
  2150000,
  'person',
  2,
  12,
  array[
    '4 nights accommodation (1N Shillong, 2N Sohra eco-resort, 1N Shnongpdeng/Dawki)',
    'Daily breakfast and local Khasi dinner in Sohra',
    'Private AC sedan/SUV from Guwahati Airport (GAU) or Station (GHY)',
    'Local guide for Double Decker Living Root Bridge & Rainbow Falls trek'
  ],
  array[
    'Flights/trains to Guwahati',
    'Kayaking, cliff-jumping, or country boat charges at Shnongpdeng',
    'Entry tickets at caves, waterfalls, and parking fees'
  ],
  array[
    'Nongriat Double Decker Living Root Bridge trek',
    'Clear-water boating on Umngot River (Dawki)',
    'Nohkalikai Falls & Wei Sawdong canyons',
    'Laitlum Canyons & Umiam Lake'
  ],
  '[
    {"day": 1, "title": "Guwahati to Shillong", "details": "Stop at Umiam Lake viewpoint and Police Bazaar evening market."},
    {"day": 2, "title": "Shillong to Sohra via Laitlum", "details": "Hike Laitlum ridge, then visit Wei Sawdong and Nohkalikai Falls."},
    {"day": 3, "title": "Nongriat Double Decker Trek", "details": "Full-day guided trek down 3,500 steps to Nongriat root bridges and Rainbow Falls."},
    {"day": 4, "title": "Mawlynnong & Dawki River", "details": "Walk Asia cleanest village and boat on crystal-clear Umngot River at Shnongpdeng."},
    {"day": 5, "title": "Krang Suri & Guwahati Drop", "details": "Morning swim at Krang Suri turquoise falls before evening drop at GAU/GHY."}
  ]'::jsonb,
  array[10, 11, 12, 1, 2, 3, 4]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222204',
  '11111111-1111-4111-8111-111111111102',
  'Tawang Monastery & Sela Pass Expedition',
  'tawang-monastery-sela-pass-expedition',
  'Arunachal Pradesh',
  array['Arunachal Pradesh'],
  7,
  6,
  3490000,
  'person',
  2,
  8,
  array[
    '6 nights stays across Dirang, Tawang (3N), Bomdila, and Sangti Valley',
    'Daily breakfast and dinner at boutique hotels and Monpa homestays',
    'Dedicated Innova Crysta / SUV from Guwahati (GAU/GHY) with experienced mountain driver',
    'Arunachal Pradesh ILP processing for Indian nationals'
  ],
  array[
    'Flights/trains to Guwahati',
    'Mandatory local Tawang syndicate SUV for Bum La Pass & Madhuri Lake (approx ₹5,500 per cab)',
    'Foreign national PAP surcharge and lunches en route'
  ],
  array[
    'Tawang Monastery — largest monastery in India',
    'Snow-draped Sela Pass (13,700 ft) & Sela Lake',
    'Sangti Valley black-necked crane habitat',
    'Bum La Pass & Shonga-tser (Madhuri) Lake'
  ],
  '[
    {"day": 1, "title": "Guwahati to Dirang", "details": "Cross Bhalukpong checkpost into Kameng valley and reach Dirang."},
    {"day": 2, "title": "Sangti Valley & Dirang Dzong", "details": "Relaxed acclimatization day in Sangti Valley orchards and hot water springs."},
    {"day": 3, "title": "Dirang to Tawang via Sela Pass", "details": "Cross Sela Pass, Jaswant Garh War Memorial, and Nuranang Falls."},
    {"day": 4, "title": "Tawang Monastery & Local Heritage", "details": "Explore Tawang Monastery, Urgelling Gompa, and Giant Buddha statue."},
    {"day": 5, "title": "Bum La Pass & Madhuri Lake", "details": "High-altitude border excursion in local Tawang union cab."},
    {"day": 6, "title": "Tawang to Bomdila", "details": "Drive back across Sela Pass to Bomdila Monastery viewpoint."},
    {"day": 7, "title": "Bomdila to Guwahati Drop", "details": "Descend to Assam plains for evening flight or train from Guwahati."}
  ]'::jsonb,
  array[3, 4, 5, 10, 11]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222205',
  '11111111-1111-4111-8111-111111111104',
  'South Goa Coastal Villa & Spice Plantation Retreat',
  'south-goa-coastal-villa-spice-retreat',
  'Goa',
  array['Goa'],
  4,
  3,
  3800000,
  'couple',
  2,
  4,
  array[
    '3 nights boutique coastal suite near Agonda / Palolem for two with breakfast',
    'Private AC sedan transfers from GOI/GOX airport or Madgaon (MAO) station',
    'Guided Fontainhas Latin Quarter heritage walk in Panaji with traditional lunch',
    'Organic Ponda spice plantation tour and sunset backwater kayak session'
  ],
  array[
    'Flights or train tickets to Goa',
    'Alcoholic beverages, water sports, and dinners',
    'Self-drive scooter/car rental outside guided days'
  ],
  array[
    'Quiet palm beaches of Agonda and Palolem',
    'Fontainhas Portuguese quarter walking tour',
    'Cabo de Rama fort ocean sunset',
    'Backwater kayaking through coastal mangroves'
  ],
  '[
    {"day": 1, "title": "Arrival & South Goa Beach Check-in", "details": "Private pickup from airport/MAO and sunset walk along Agonda beach."},
    {"day": 2, "title": "Cabo de Rama & Mangrove Kayaking", "details": "Morning kayak paddle on calm Sal backwaters and fort cliff sunset."},
    {"day": 3, "title": "Old Goa, Fontainhas & Spice Farm", "details": "Heritage morning in Old Goa & Panaji followed by Ponda spice estate lunch."},
    {"day": 4, "title": "Palolem Morning & Departure", "details": "Leisurely seaside breakfast and private airport/station drop."}
  ]'::jsonb,
  array[11, 12, 1, 2, 3]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222206',
  '11111111-1111-4111-8111-111111111103',
  'Leh, Nubra Valley & Pangong Tso Overland',
  'leh-nubra-pangong-overland',
  'Ladakh',
  array['Ladakh'],
  6,
  5,
  2950000,
  'person',
  2,
  12,
  array[
    '5 nights stays (3N Leh boutique hotel, 1N Nubra Valley deluxe camp/cottage, 1N Pangong lakeside cottage)',
    'Daily breakfast and dinner plus emergency oxygen cylinder in vehicle',
    'Private Xylo/Innova from Leh Airport (IXL) covering Sham Valley, Khardung La, Nubra, and Pangong via Shyok',
    'Ladakh Environment/Green Fee & Wildlife Protection Permit online clearance'
  ],
  array[
    'Flights to Leh (IXL)',
    'Lunches, camel/ATV rides at Hunder dunes, and monastery entry tickets',
    'Personal cold-weather gear and medical evacuation insurance'
  ],
  array[
    '24-hour Leh acclimatization protocol built in',
    'Khardung La pass & Hunder sand dunes',
    'Turquoise Pangong Tso via Shyok river route',
    'Thiksey Monastery morning prayers & Magnetic Hill'
  ],
  '[
    {"day": 1, "title": "Leh Arrival & Mandatory Rest", "details": "Airport pickup, warm kahwa, and complete rest for high-altitude acclimatization."},
    {"day": 2, "title": "Sham Valley Acclimatization Drive", "details": "Hall of Fame, Sangam confluence, Magnetic Hill, and Alchi/Likir monasteries."},
    {"day": 3, "title": "Leh to Nubra via Khardung La", "details": "Cross Khardung La to Diskit Monastery and Hunder cold desert dunes."},
    {"day": 4, "title": "Nubra to Pangong Tso via Shyok", "details": "Scenic Shyok river valley drive arriving at Pangong lakeside before sunset."},
    {"day": 5, "title": "Pangong Sunrise to Leh via Chang La", "details": "Cross Chang La pass and visit Thiksey Monastery en route to Leh."},
    {"day": 6, "title": "Leh Airport Drop", "details": "Early morning drop at Kushok Bakula Rimpochee Airport (IXL)."}
  ]'::jsonb,
  array[5, 6, 7, 8, 9]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222207',
  '11111111-1111-4111-8111-111111111103',
  'Shimla to Kaza & Chandratal Full Spiti Loop',
  'shimla-kaza-chandratal-spiti-loop',
  'Spiti Valley',
  array['Himachal Pradesh'],
  8,
  7,
  3100000,
  'person',
  2,
  10,
  array[
    '7 nights handpicked mountain stays (Narkanda, Sangla/Chitkul, Tabo, 2N Kaza, Chandratal camp, Manali)',
    'Daily breakfast and dinner including local Spitian homestay dinner',
    '4x4 SUV / Tempo Traveller from Chandigarh (CDG/IXC) with Manali drop',
    'Experienced high-altitude driver and Spiti village circuit transfers'
  ],
  array[
    'Flights or trains to Chandigarh and return from Manali/Bhuntar',
    'Lunches, monastery donations, and Rohtang/Atal Tunnel congestion fee if applicable',
    'Foreign national Sumdo ILP processing fee'
  ],
  array[
    'Gradual Kinnaur ascent prevents altitude sickness',
    '1,000-year-old Tabo Monastery & Key Gompa',
    'Langza, Hikkim (highest post office) & Komic',
    'Camping near Chandratal Lake & Kunzum Pass'
  ],
  '[
    {"day": 1, "title": "Chandigarh to Narkanda", "details": "Drive through Shimla pines to apple orchards in Narkanda."},
    {"day": 2, "title": "Narkanda to Sangla & Chitkul", "details": "Enter Kinnaur valley and visit Chitkul, last village on the Indo-Tibet road."},
    {"day": 3, "title": "Sangla to Nako & Tabo", "details": "Cross Khab confluence, Nako Lake, and Gue mummy shrine to Tabo."},
    {"day": 4, "title": "Tabo, Dhankar & Kaza", "details": "Explore Dhankar cliff monastery and Pin Valley before checking in at Kaza."},
    {"day": 5, "title": "Key Monastery & High Villages", "details": "Visit Key Gompa, Kibber, Chicham Bridge, Komic, Hikkim, and Langza."},
    {"day": 6, "title": "Kaza to Chandratal Lake", "details": "Cross Kunzum Pass and walk to crescent-shaped Chandratal Lake."},
    {"day": 7, "title": "Chandratal to Manali", "details": "Drive along Chandra river via Batal and Atal Tunnel to Manali."},
    {"day": 8, "title": "Manali to Chandigarh Drop", "details": "Morning riverside breakfast and drop at Chandigarh airport/station."}
  ]'::jsonb,
  array[6, 7, 8, 9]::smallint[],
  true,
  true
),
(
  '22222222-2222-4222-8222-222222222208',
  '11111111-1111-4111-8111-111111111105',
  'Munnar Hills, Thekkady & Alleppey Houseboat',
  'munnar-thekkady-alleppey-houseboat',
  'Kerala',
  array['Kerala'],
  5,
  4,
  4200000,
  'couple',
  2,
  6,
  array[
    '4 nights stays for two (2N Munnar tea-valley boutique resort, 1N Thekkady forest lodge, 1N private premium Alleppey houseboat)',
    'Daily breakfast; all meals (breakfast, lunch, evening tea, dinner) aboard the houseboat',
    'Private AC sedan transfers from Kochi Airport (COK) or Ernakulam Junction (ERS)',
    'Guided tea-plantation walk in Munnar and spice garden visit in Thekkady'
  ],
  array[
    'Flights or train tickets to Kochi/Ernakulam',
    'Periyar lake boat safari tickets and Eravikulam National Park entry',
    'Ayurveda spa sessions and dinners in Munnar/Thekkady'
  ],
  array[
    'Private overnight houseboat in Alleppey backwaters',
    'Munnar misty tea estates & Top Station ridge',
    'Periyar Wildlife Sanctuary boat cruise',
    'Fort Kochi sunset & Chinese fishing nets'
  ],
  '[
    {"day": 1, "title": "Kochi to Munnar", "details": "Pickup at COK/ERS, Cheeyappara waterfalls stop, and tea estate check-in."},
    {"day": 2, "title": "Munnar Hills & Tea Museum", "details": "Eravikulam National Park, Mattupetty Dam, Echo Point, and guided tea walk."},
    {"day": 3, "title": "Munnar to Thekkady", "details": "Scenic Cardamom Hills drive, spice tour, and evening Kalaripayattu show."},
    {"day": 4, "title": "Thekkady to Alleppey Houseboat", "details": "Board private houseboat at noon for backwater cruising and Kerala Sadhya meals."},
    {"day": 5, "title": "Alleppey to Fort Kochi & Drop", "details": "Disembark after breakfast, explore Fort Kochi, and transfer to COK/ERS."}
  ]'::jsonb,
  array[9, 10, 11, 12, 1, 2, 3]::smallint[],
  true,
  true
);
