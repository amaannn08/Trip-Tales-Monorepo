-- Upsert Indian travel spot communities, seed remaining destination hubs,
-- backfill posts.community, and support community assignment in import_reddit_story.

insert into public.communities (slug, name, description, rules, restricted)
values
  (
    'sikkim',
    'Sikkim',
    'Gangtok, North Sikkim, Tsomgo Lake, Pelling, and high-altitude Himalayan passes.',
    'Share travel month, transport split (shared vs private cab), and permit status for Nathula or North Sikkim. Avoid unverified operator promotions.',
    false
  ),
  (
    'darjeeling',
    'Darjeeling',
    'Kanchenjunga sunrises, heritage tea estates, Toy Train rides, Kurseong, and Kalimpong.',
    'Include NJP/IXB transfer details, season visibility notes, and realistic stay costs. Keep trail and ridge recommendations respectful of local villages.',
    false
  ),
  (
    'meghalaya',
    'Meghalaya',
    'Shillong, Sohra waterfalls, Nongriat living root bridges, and Dawki Umngot River.',
    'Mention weather conditions, waterfall water levels, and local guide details. Practice strict leave-no-trace around root bridges and river camps.',
    false
  ),
  (
    'arunachal',
    'Arunachal Pradesh',
    'Tawang Monastery, Sela Pass, Ziro Valley, Dirang, Mechuka, and eILP guidance.',
    'Note ILP/PAP requirements, checkpost timings, and road buffer days clearly. Respect local Monpa, Apatani, and tribal customs.',
    false
  ),
  (
    'goa',
    'Goa',
    'North & South Goa beaches, Fontainhas heritage, spice plantations, and quiet coastal stays.',
    'Distinguish North vs South Goa logistics, scooter/cab realities, and monsoon vs peak-season pricing. No club spam or unlicensed rental promos.',
    false
  ),
  (
    'ladakh',
    'Ladakh',
    'Leh, Nubra Valley, Pangong Tso, Hanle dark skies, Tso Moriri, and acclimatization logs.',
    'Always share acclimatization pacing and road/pass conditions accurately. Respect no-drone and military photography restrictions.',
    false
  ),
  (
    'spiti',
    'Spiti Valley',
    'Kaza, Key Monastery, Tabo, Chandratal Lake, and Kinnaur-to-Manali mountain loops.',
    'Specify Shimla vs Manali entry direction, pass opening dates, and AMS precautions. Avoid reckless off-roading recommendations.',
    false
  ),
  (
    'himachal',
    'Himachal Pradesh',
    'Manali, Kasol, Jibhi, Tirthan Valley, Bir Billing, Dharamshala, and mountain trails.',
    'Include HRTC bus/cab costs, trek safety, and seasonal snow or monsoon warnings. Keep Parvati and Tirthan communities clean.',
    false
  ),
  (
    'uttarakhand',
    'Uttarakhand',
    'Rishikesh, Nainital, Auli, Chopta, Valley of Flowers, and Garhwal-Kumaon circuits.',
    'Note trek permits, yatra registration, and monsoon landslide advisories honestly. Respect temple towns and alpine meadows.',
    false
  ),
  (
    'kashmir',
    'Kashmir',
    'Srinagar Dal Lake, Gulmarg Gondola, Pahalgam valleys, Sonamarg, and winter snow guides.',
    'Share transparent cab/shikara pricing and seasonal snow or gondola booking tips. Report verified scam warnings constructively.',
    false
  ),
  (
    'kerala',
    'Kerala',
    'Munnar tea hills, Alleppey backwaters, Fort Kochi heritage, Wayanad, and Varkala cliffs.',
    'Share houseboat, KSRTC/train, or private cab breakdowns and monsoon vs winter conditions.',
    false
  ),
  (
    'rajasthan',
    'Rajasthan',
    'Jaipur, Udaipur lakes, Jodhpur Blue City, Jaisalmer desert camps, and heritage forts.',
    'Include intercity train/road transit times and verified desert camp reviews. Call out unreceipted add-ons or bait-and-switch warnings clearly.',
    false
  ),
  (
    'andaman',
    'Andaman',
    'Port Blair, Havelock (Swaraj Dweep), Neil Island, DSS/private ferries, and scuba diving.',
    'Specify ferry operators, sea conditions, and dive/permit logistics. Protect coral reefs—no touching marine life or littering.',
    false
  ),
  (
    'hampi',
    'Hampi',
    'Vijayanagara UNESCO stone ruins, boulder hills, Virupaksha, and Anegundi coracle rides.',
    'Note heat/monsoon timing, Hospet train connections, and cycle/moped tips for exploring both sides of the Tungabhadra.',
    false
  ),
  (
    'coorg',
    'Coorg',
    'Kodagu coffee-estate homestays, Madikeri, Abbey & Iruppu falls, and Brahmagiri.',
    'Share road access from Bengaluru/Mysuru/Kannur, estate stay tips, and monsoon leech/trek prep.',
    false
  ),
  (
    'gokarna',
    'Gokarna',
    'Kudle & Om Beach coastal treks, Half Moon coves, cliff cafes, and slow stays.',
    'Include beach trail safety, tide/night-walk advice, and train/bus access via Gokarna Road or Kumta.',
    false
  ),
  (
    'varanasi',
    'Varanasi',
    'Kashi ghats, Ganga Aarti, Sarnath, sunrise boat rides, and Banarasi food alleys.',
    'Share fair boat/rickshaw rates, morning timing tips, and respectful photography habits around ghats.',
    false
  ),
  (
    'puri',
    'Puri',
    'Jagannath Puri, Konark Sun Temple, Chilika Lake, Marine Drive, and coastal Odisha.',
    'Include temple dress/queue notes, Konark transit tips, and fair auto/hotel pricing.',
    false
  ),
  (
    'amritsar',
    'Amritsar',
    'Golden Temple (Harmandir Sahib), Partition Museum, Wagah Border, and culinary walks.',
    'Note darshan timings, dress/head-covering etiquette, and authentic local food recommendations.',
    false
  ),
  (
    'kutch',
    'Kutch',
    'White Rann of Kutch, Bhuj craft villages, Dholavira Harappan ruins, and Rann Utsav.',
    'Share full-moon dates, Bhuj permit/transit details, and tent vs village homestay comparisons.',
    false
  ),
  (
    'pondicherry',
    'Pondicherry',
    'White Town French Quarter, Auroville, Promenade Beach, and coastal Tamil Nadu escapes.',
    'Include scooter/cycle rentals, Auroville visitor pass timing, and honest cafe or beach reviews.',
    false
  )
on conflict (slug) do update
  set name = excluded.name,
      description = excluded.description,
      rules = excluded.rules;

-- Seed destination_hubs for the remaining Indian travel spot subreddits
insert into public.destination_hubs (
  slug, name, state, aliases, nearest_airports, nearest_stations,
  permits_required, best_months, avoid_months, avg_daily_budget_inr, summary
) values
(
  'gokarna',
  'Gokarna',
  'Karnataka',
  array['gokarna', 'kudle', 'om beach', 'half moon beach', 'paradise beach'],
  '[
    {"code": "GOI", "name": "Goa International Airport (Dabolim)", "distanceKm": 145, "driveMinutes": 210},
    {"code": "HBX", "name": "Hubballi Airport", "distanceKm": 150, "driveMinutes": 210}
  ]'::jsonb,
  '[
    {"code": "GOK", "name": "Gokarna Road Railway Station", "distanceKm": 10, "driveMinutes": 20},
    {"code": "KT", "name": "Kumta Railway Station", "distanceKm": 32, "driveMinutes": 50}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2, 3]::smallint[],
  array[6, 7, 8]::smallint[],
  2400,
  'Laid-back Karnataka temple-and-beach town celebrated for the scenic headland trail linking Kudle, Om, Half Moon, and Paradise beaches.'
),
(
  'varanasi',
  'Varanasi',
  'Uttar Pradesh',
  array['varanasi', 'banaras', 'benares', 'kashi', 'sarnath', 'assi ghat'],
  '[
    {"code": "VNS", "name": "Lal Bahadur Shastri International Airport (Varanasi)", "distanceKm": 26, "driveMinutes": 55}
  ]'::jsonb,
  '[
    {"code": "BSB", "name": "Varanasi Junction", "distanceKm": 4, "driveMinutes": 20},
    {"code": "DDU", "name": "Pt. Deen Dayal Upadhyaya Junction", "distanceKm": 18, "driveMinutes": 45}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2, 3]::smallint[],
  array[5, 6, 8]::smallint[],
  2500,
  'Ancient riverfront city along the Ganga renowned for sunrise wooden boat rides past 80+ ghats, evening Ganga Aarti, Sarnath stupas, and street food.'
),
(
  'puri',
  'Puri',
  'Odisha',
  array['puri', 'konark', 'chilika', 'jagannath'],
  '[
    {"code": "BBI", "name": "Biju Patnaik International Airport (Bhubaneswar)", "distanceKm": 60, "driveMinutes": 90}
  ]'::jsonb,
  '[
    {"code": "PURI", "name": "Puri Railway Station", "distanceKm": 2, "driveMinutes": 10}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2]::smallint[],
  array[5, 6, 7, 8]::smallint[],
  2400,
  'Coastal Odisha pilgrimage and beach hub pairing Shree Jagannath Temple and Golden Beach with the Konark Sun Temple Marine Drive and Chilika Lagoon.'
),
(
  'amritsar',
  'Amritsar',
  'Punjab',
  array['amritsar', 'golden temple', 'harmandir', 'wagah', 'attari'],
  '[
    {"code": "ATQ", "name": "Sri Guru Ram Dass Jee International Airport (Amritsar)", "distanceKm": 11, "driveMinutes": 25}
  ]'::jsonb,
  '[
    {"code": "ASR", "name": "Amritsar Junction", "distanceKm": 2, "driveMinutes": 10}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2, 3]::smallint[],
  array[5, 6, 7]::smallint[],
  2600,
  'Cultural heart of Punjab centered on the serene Golden Temple complex, Jallianwala Bagh, Partition Museum, Attari-Wagah ceremony, and legendary kulcha-lassi trails.'
),
(
  'kutch',
  'Kutch',
  'Gujarat',
  array['kutch', 'rann of kutch', 'white rann', 'bhuj', 'dholavira', 'mandvi'],
  '[
    {"code": "BHJ", "name": "Bhuj Airport", "distanceKm": 80, "driveMinutes": 95}
  ]'::jsonb,
  '[
    {"code": "BHUJ", "name": "Bhuj Railway Station", "distanceKm": 82, "driveMinutes": 95}
  ]'::jsonb,
  'Indian and foreign visitors entering Dhordo White Rann or Road to Heaven checkpoints require a nominal Rann entry permit (available online at permit.gujarat.gov.in or at Bhirandiyara checkpost).',
  array[11, 12, 1, 2]::smallint[],
  array[4, 5, 6, 7, 8, 9]::smallint[],
  3500,
  'Vast seasonal white salt desert in western Gujarat featuring full-moon Dhordo vistas, artisan mud-mirror villages, Mandvi coast, and Harappan ruins at Dholavira.'
),
(
  'pondicherry',
  'Pondicherry',
  'Puducherry',
  array['pondicherry', 'puducherry', 'pondy', 'auroville', 'white town'],
  '[
    {"code": "PNY", "name": "Puducherry Airport", "distanceKm": 6, "driveMinutes": 20},
    {"code": "MAA", "name": "Chennai International Airport", "distanceKm": 145, "driveMinutes": 195}
  ]'::jsonb,
  '[
    {"code": "PDY", "name": "Puducherry Railway Station", "distanceKm": 1, "driveMinutes": 8},
    {"code": "VM", "name": "Viluppuram Junction", "distanceKm": 38, "driveMinutes": 55}
  ]'::jsonb,
  null,
  array[10, 11, 12, 1, 2, 3]::smallint[],
  array[5, 6, 11]::smallint[],
  3000,
  'Coastal union territory blending mustard-walled French Quarter streets and seaside promenades in White Town with Auroville workshops and Serenity Beach.'
)
on conflict (slug) do nothing;

-- Backfill posts.community on existing posts where community is null
with normalized_posts as (
  select
    id,
    ' ' || trim(regexp_replace(lower(coalesce(destination, '')), '[^a-z0-9]+', ' ', 'g')) || ' ' as dest_norm,
    ' ' || trim(regexp_replace(lower(coalesce(destination, '') || ' ' || coalesce(title, '') || ' ' || array_to_string(tags, ' ')), '[^a-z0-9]+', ' ', 'g')) || ' ' as full_norm
  from public.posts
  where community is null
),
matched_posts as (
  select
    id,
    case
      -- Check destination first for specific spots
      when dest_norm ~ ' (spiti|spiti valley|kaza|key monastery|tabo|chandratal|chandra taal|langza|kibber|komic|hikkim|pin valley|kunzum|kalpa|chitkul) ' then 'spiti'
      when dest_norm ~ ' (ladakh|leh|nubra|nubra valley|pangong|pangong tso|tso moriri|khardung la|hanle|zanskar|kargil|turtuk|hunder|diskit) ' then 'ladakh'
      when dest_norm ~ ' (darjeeling|kurseong|kalimpong|tiger hill|sandakphu|mirik|batasia|ghoom|ghum|lamahatta) ' then 'darjeeling'
      when dest_norm ~ ' (sikkim|gangtok|lachung|lachen|pelling|yumthang|nathula|nathu la|nathula pass|gurudongmar|tsomgo|changu|namchi|ravangla|zero point) ' then 'sikkim'
      when dest_norm ~ ' (meghalaya|shillong|cherrapunji|sohra|dawki|umngot|mawlynnong|nongriat|laitlum|shnongpdeng|krang suri|wei sawdong|umiam) ' then 'meghalaya'
      when dest_norm ~ ' (arunachal|arunachal pradesh|tawang|ziro|ziro valley|dirang|bomdila|mechuka|menchuka|anini|sela pass|bumla|bum la|sangti|bhalukpong) ' then 'arunachal'
      when dest_norm ~ ' (goa|north goa|south goa|panaji|panjim|palolem|anjuna|agonda|baga|calangute|old goa|fontainhas|arambol|vagator|candolim) ' then 'goa'
      when dest_norm ~ ' (himachal|himachal pradesh|manali|old manali|shimla|simla|dharamshala|mcleodganj|dharamkot|kasol|parvati valley|tosh|kheerganga|jibhi|tirthan|shoja|sainj|bir|billing|bir billing|dalhousie|koksar|sissu|triund) ' then 'himachal'
      when dest_norm ~ ' (uttarakhand|rishikesh|nainital|mussoorie|auli|kedarnath|badrinath|chopta|munsiyari|valley of flowers|hemkund|ghangaria|jim corbett|kainchi dham|joshimath|haridwar|dehradun) ' then 'uttarakhand'
      when dest_norm ~ ' (kashmir|jammu and kashmir|srinagar|gulmarg|pahalgam|sonamarg|sonmarg|dal lake|nigeen lake|gurez|doodhpathri|aru valley|betaab valley) ' then 'kashmir'
      when dest_norm ~ ' (kerala|kochi|cochin|fort kochi|munnar|alleppey|alappuzha|thekkady|wayanad|varkala|kovalam|kumarakom|vagamon|kolukkumalai) ' then 'kerala'
      when dest_norm ~ ' (rajasthan|jaipur|udaipur|jodhpur|jaisalmer|pushkar|bikaner|ranthambore|mount abu|jawai|kumbhalgarh|longewala) ' then 'rajasthan'
      when dest_norm ~ ' (andaman|andamans|andaman and nicobar|andaman nicobar|port blair|sri vijaya puram|havelock|swaraj dweep|neil island|shaheed dweep|baratang|diglipur|radhanagar) ' then 'andaman'
      when dest_norm ~ ' (hampi|hospet|hosapete|anegundi|badami|vijayanagara) ' then 'hampi'
      when dest_norm ~ ' (coorg|kodagu|madikeri|kushalnagar|virajpet|kabini|talacauvery|bylakuppe) ' then 'coorg'
      when dest_norm ~ ' (gokarna|kudle|om beach|half moon beach|paradise beach) ' then 'gokarna'
      when dest_norm ~ ' (varanasi|banaras|benares|kashi|sarnath|assi ghat) ' then 'varanasi'
      when dest_norm ~ ' (puri|konark|chilika|jagannath) ' then 'puri'
      when dest_norm ~ ' (amritsar|golden temple|harmandir|wagah|attari) ' then 'amritsar'
      when dest_norm ~ ' (kutch|rann of kutch|white rann|bhuj|dholavira|mandvi|rann utsav) ' then 'kutch'
      when dest_norm ~ ' (pondicherry|puducherry|pondy|auroville|white town) ' then 'pondicherry'

      -- Fallback to title + tags when destination was generic
      when full_norm ~ ' (spiti|spiti valley|kaza|key monastery|tabo|chandratal|chandra taal|langza|kibber|komic|hikkim|pin valley|kunzum|kalpa|chitkul) ' then 'spiti'
      when full_norm ~ ' (ladakh|leh|nubra|nubra valley|pangong|pangong tso|tso moriri|khardung la|hanle|zanskar|kargil|turtuk|hunder|diskit) ' then 'ladakh'
      when full_norm ~ ' (darjeeling|kurseong|kalimpong|tiger hill|sandakphu|mirik|batasia|ghoom|ghum|lamahatta) ' then 'darjeeling'
      when full_norm ~ ' (sikkim|gangtok|lachung|lachen|pelling|yumthang|nathula|nathu la|nathula pass|gurudongmar|tsomgo|changu|namchi|ravangla|zero point) ' then 'sikkim'
      when full_norm ~ ' (meghalaya|shillong|cherrapunji|sohra|dawki|umngot|mawlynnong|nongriat|laitlum|shnongpdeng|krang suri|wei sawdong|umiam) ' then 'meghalaya'
      when full_norm ~ ' (arunachal|arunachal pradesh|tawang|ziro|ziro valley|dirang|bomdila|mechuka|menchuka|anini|sela pass|bumla|bum la|sangti|bhalukpong) ' then 'arunachal'
      when full_norm ~ ' (goa|north goa|south goa|panaji|panjim|palolem|anjuna|agonda|baga|calangute|old goa|fontainhas|arambol|vagator|candolim) ' then 'goa'
      when full_norm ~ ' (himachal|himachal pradesh|manali|old manali|shimla|simla|dharamshala|mcleodganj|dharamkot|kasol|parvati valley|tosh|kheerganga|jibhi|tirthan|shoja|sainj|bir|billing|bir billing|dalhousie|koksar|sissu|triund) ' then 'himachal'
      when full_norm ~ ' (uttarakhand|rishikesh|nainital|mussoorie|auli|kedarnath|badrinath|chopta|munsiyari|valley of flowers|hemkund|ghangaria|jim corbett|kainchi dham|joshimath|haridwar|dehradun) ' then 'uttarakhand'
      when full_norm ~ ' (kashmir|jammu and kashmir|srinagar|gulmarg|pahalgam|sonamarg|sonmarg|dal lake|nigeen lake|gurez|doodhpathri|aru valley|betaab valley) ' then 'kashmir'
      when full_norm ~ ' (kerala|kochi|cochin|fort kochi|munnar|alleppey|alappuzha|thekkady|wayanad|varkala|kovalam|kumarakom|vagamon|kolukkumalai) ' then 'kerala'
      when full_norm ~ ' (rajasthan|jaipur|udaipur|jodhpur|jaisalmer|pushkar|bikaner|ranthambore|mount abu|jawai|kumbhalgarh|longewala) ' then 'rajasthan'
      when full_norm ~ ' (andaman|andamans|andaman and nicobar|andaman nicobar|port blair|sri vijaya puram|havelock|swaraj dweep|neil island|shaheed dweep|baratang|diglipur|radhanagar) ' then 'andaman'
      when full_norm ~ ' (hampi|hospet|hosapete|anegundi|badami|vijayanagara) ' then 'hampi'
      when full_norm ~ ' (coorg|kodagu|madikeri|kushalnagar|virajpet|kabini|talacauvery|bylakuppe) ' then 'coorg'
      when full_norm ~ ' (gokarna|kudle|om beach|half moon beach|paradise beach) ' then 'gokarna'
      when full_norm ~ ' (varanasi|banaras|benares|kashi|sarnath|assi ghat) ' then 'varanasi'
      when full_norm ~ ' (puri|konark|chilika|jagannath) ' then 'puri'
      when full_norm ~ ' (amritsar|golden temple|harmandir|wagah|attari) ' then 'amritsar'
      when full_norm ~ ' (kutch|rann of kutch|white rann|bhuj|dholavira|mandvi|rann utsav) ' then 'kutch'
      when full_norm ~ ' (pondicherry|puducherry|pondy|auroville|white town) ' then 'pondicherry'

      -- Fallback for other Indian destinations
      when full_norm ~ ' (india|indiatravel|delhi|new delhi|mumbai|bengaluru|bangalore|chennai|kolkata|hyderabad|pune|gujarat|assam|kaziranga|majuli|guwahati|vizag|visakhapatnam|odisha|maharashtra|madhya pradesh|tamil nadu|karnataka|ooty|kodaikanal|chikmagalur|lakshadweep|nagaland|mizoram|manipur|tripura) ' then 'indiatravel'
      else null
    end as matched_community
  from normalized_posts
)
update public.posts p
set community = m.matched_community
from matched_posts m
where p.id = m.id
  and p.community is null
  and m.matched_community is not null;

-- Update import_reddit_story so newly imported stories persist story->>'community'
create or replace function public.import_reddit_story(editor uuid, source jsonb, story jsonb)
returns text language plpgsql set search_path = public as $$
declare
  existing reddit_story_sources%rowtype;
  current_post posts%rowtype;
  reply_notes text;
  result_id uuid;
  thread text := source->>'thread_id';
  permalink text := source->>'url';
  reviewed_replies jsonb := coalesce(source->'replies', '[]');
  labels text[] := array(select jsonb_array_elements_text(story->'tags'));
  target_community text := (
    select c.slug from communities c
    where c.slug = nullif(trim(coalesce(story->>'community', '')), '')
  );
begin
  if not exists (
    select 1 from profiles where id = editor and username = 'trip_tales_reddit'
  ) then raise exception 'Missing Trip Tales Reddit editorial profile'; end if;

  if jsonb_typeof(reviewed_replies) <> 'array' or jsonb_array_length(reviewed_replies) > 5 then
    raise exception 'Expected at most five reviewed replies';
  end if;

  if exists (
    select 1 from jsonb_array_elements(reviewed_replies) as reply
    where not starts_with(coalesce(reply->>'url', ''),
      regexp_replace(permalink, '[^/]+/$', 'comment/'))
       or coalesce(substring(reply->>'url' from length(regexp_replace(permalink, '[^/]+/$', 'comment/')) + 1), '') !~ '^[a-z0-9]+/$'
       or coalesce(length(trim(reply->>'summary')), 0) not between 30 and 350
  ) or (select count(distinct reply->>'url') from jsonb_array_elements(reviewed_replies) as reply)
       <> jsonb_array_length(reviewed_replies) then
    raise exception 'Invalid or duplicate reviewed reply';
  end if;

  select string_agg(reply->>'summary', E'\n\n' order by position)
  into reply_notes
  from jsonb_array_elements(reviewed_replies) with ordinality as items(reply, position);

  perform pg_advisory_xact_lock(hashtextextended('reddit-story:' || thread, 0));
  select * into existing from reddit_story_sources where thread_id = thread for update;
  if found then
    select * into strict current_post from posts where id = existing.post_id for update;
    if existing.withdrawn or current_post.removed or current_post.status <> 'published' then
      return 'withheld';
    end if;
    if (source->>'checked_on')::date < existing.checked_on then return 'stale'; end if;

    if row(current_post.title, current_post.description, current_post.destination,
           current_post.tags, current_post.recommendations, current_post.community)
       is distinct from row(story->>'title', story->>'description', story->>'destination',
                            labels, reply_notes, coalesce(target_community, current_post.community)) then
      update posts set title = story->>'title', description = story->>'description',
        destination = story->>'destination', tags = labels, recommendations = reply_notes,
        community = coalesce(target_community, current_post.community)
      where id = existing.post_id;
    elsif row(existing.url, existing.posted_on, existing.replies) is not distinct from
          row(permalink, (source->>'posted_on')::date, reviewed_replies) then
      update reddit_story_sources set checked_on = (source->>'checked_on')::date
      where post_id = existing.post_id and checked_on < (source->>'checked_on')::date;
      return 'unchanged';
    end if;

    update reddit_story_sources set url = permalink, subreddit = source->>'subreddit',
      posted_on = (source->>'posted_on')::date, checked_on = (source->>'checked_on')::date,
      replies = reviewed_replies
    where post_id = existing.post_id;
    return 'updated';
  end if;

  insert into posts (author_id, community, title, description, destination, tags, recommendations, status)
  values (editor, target_community, story->>'title', story->>'description', story->>'destination',
          labels, reply_notes, 'published')
  returning id into result_id;

  insert into reddit_story_sources (post_id, thread_id, subreddit, url, posted_on, checked_on, replies)
  values (result_id, thread, source->>'subreddit', permalink, (source->>'posted_on')::date,
          (source->>'checked_on')::date, reviewed_replies);
  return 'published';
end;
$$;
