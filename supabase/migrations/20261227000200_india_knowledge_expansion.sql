-- India travel knowledge expansion: official guidance and public Reddit
-- traveller reports reviewed on 2026-12-27.

alter table knowledge_notes
  add column if not exists category text not null default 'general';

alter table knowledge_notes
  drop constraint if exists knowledge_notes_category_check;

alter table knowledge_notes
  add constraint knowledge_notes_category_check
  check (category in (
    'general', 'permits', 'transport', 'budget', 'itinerary',
    'stay', 'tips', 'scam_alert', 'food'
  ));

create index if not exists knowledge_notes_place_category_idx
  on knowledge_notes (place, category);

insert into knowledge_places (slug, name, aliases) values
  ('sikkim', 'Sikkim', array['sikkim', 'east sikkim', 'west sikkim']),
  ('gangtok', 'Gangtok', array['gangtok', 'mg marg', 'tsomgo', 'changu']),
  ('nathula-pass', 'Nathula Pass', array['nathula', 'nathu la', 'nathula pass', 'baba mandir']),
  ('north-sikkim', 'North Sikkim', array['north sikkim', 'lachung', 'lachen', 'yumthang', 'zero point', 'gurudongmar']),
  ('pelling', 'Pelling', array['pelling', 'ravangla', 'namchi']),
  ('arunachal-pradesh', 'Arunachal Pradesh', array['arunachal', 'arunachal pradesh', 'eilp', 'bhalukpong']),
  ('tawang', 'Tawang', array['tawang', 'sela pass', 'bumla', 'bum la', 'dirang', 'bomdila', 'sangti']),
  ('ziro', 'Ziro Valley', array['ziro', 'ziro valley', 'apatani']),
  ('ladakh', 'Ladakh', array['ladakh', 'leh', 'khardung la', 'hanle', 'tso moriri', 'kargil']),
  ('nubra-valley', 'Nubra Valley', array['nubra', 'nubra valley', 'hunder', 'diskit', 'turtuk']),
  ('pangong-tso', 'Pangong Tso', array['pangong', 'pangong tso', 'pangong lake']),
  ('spiti-valley', 'Spiti Valley', array['spiti', 'spiti valley', 'kaza', 'tabo', 'kalpa', 'chitkul', 'kunzum', 'komic', 'hikkim', 'langza']),
  ('chandratal', 'Chandratal', array['chandratal', 'chandra taal', 'chandratal lake']),
  ('himachal-pradesh', 'Himachal Pradesh', array['himachal', 'himachal pradesh', 'kullu', 'koksar', 'dharamshala', 'mcleodganj']),
  ('manali', 'Manali', array['manali', 'old manali', 'atal tunnel', 'solang', 'rohtang', 'sissu']),
  ('kasol', 'Kasol', array['kasol', 'parvati valley', 'tosh', 'kheerganga', 'manikaran']),
  ('jibhi', 'Jibhi', array['jibhi', 'tirthan', 'shoja', 'jalori', 'sainj']),
  ('bir-billing', 'Bir Billing', array['bir', 'billing', 'bir billing']),
  ('uttarakhand', 'Uttarakhand', array['uttarakhand', 'devbhoomi', 'joshimath', 'govindghat']),
  ('rishikesh', 'Rishikesh', array['rishikesh', 'ram jhula', 'laxman jhula', 'triveni ghat']),
  ('nainital', 'Nainital', array['nainital', 'naini lake', 'kainchi dham']),
  ('valley-of-flowers', 'Valley of Flowers', array['valley of flowers', 'hemkund', 'hemkund sahib', 'ghangaria']),
  ('auli', 'Auli', array['auli', 'nanda devi']),
  ('kashmir', 'Kashmir', array['kashmir', 'jammu and kashmir', 'doodhpathri']),
  ('srinagar', 'Srinagar', array['srinagar', 'dal lake', 'nigeen lake', 'shikara', 'mughal gardens']),
  ('gulmarg', 'Gulmarg', array['gulmarg', 'gondola', 'apharwat']),
  ('pahalgam', 'Pahalgam', array['pahalgam', 'aru valley', 'betaab valley', 'chandanwari']),
  ('sonamarg', 'Sonamarg', array['sonamarg', 'sonmarg', 'thajiwas']),
  ('kerala', 'Kerala', array['kerala', 'thekkady', 'vagamon', 'kovalam']),
  ('munnar', 'Munnar', array['munnar', 'kolukkumalai', 'eravikulam']),
  ('alleppey', 'Alleppey', array['alleppey', 'alappuzha', 'backwaters', 'houseboat', 'kumarakom']),
  ('varkala', 'Varkala', array['varkala', 'varkala cliff']),
  ('kochi', 'Kochi', array['kochi', 'cochin', 'fort kochi', 'mattancherry']),
  ('rajasthan', 'Rajasthan', array['rajasthan', 'pushkar', 'bikaner', 'kumbhalgarh', 'jawai']),
  ('jaipur', 'Jaipur', array['jaipur', 'amber fort', 'amer fort', 'hawa mahal', 'nahargarh']),
  ('udaipur', 'Udaipur', array['udaipur', 'lake pichola', 'city palace', 'fatehsagar']),
  ('jaisalmer', 'Jaisalmer', array['jaisalmer', 'sam sand dunes', 'khuri', 'longewala', 'thar']),
  ('jodhpur', 'Jodhpur', array['jodhpur', 'mehrangarh', 'blue city']),
  ('andaman', 'Andaman & Nicobar', array['andaman', 'andaman and nicobar', 'baratang', 'ross island']),
  ('port-blair', 'Port Blair', array['port blair', 'sri vijaya puram', 'cellular jail', 'corbyn']),
  ('havelock', 'Havelock Island', array['havelock', 'swaraj dweep', 'radhanagar', 'elephanta beach', 'kalapathar']),
  ('neil-island', 'Neil Island', array['neil island', 'neil', 'shaheed dweep', 'bharatpur beach', 'laxmanpur'])
on conflict (slug) do update
  set name = excluded.name,
      aliases = excluded.aliases;

with reviewed_sources (id, url, publisher, kind, published_on) as (
  values
    -- Official tourism & permit portals
    ('sikkim-pap', 'https://sikkimtourism.gov.in/pap', 'Sikkim Tourism', 'official', null::date),
    ('incredible-india-sikkim', 'https://www.incredibleindia.gov.in/en/sikkim', 'Incredible India', 'official', null::date),
    ('arunachal-eilp', 'https://eilp.arunachal.gov.in/ilpInfo', 'Arunachal Pradesh eILP', 'official', null::date),
    ('lahdc-leh-permit', 'https://www.lahdclehpermit.in/register-as-domestic', 'LAHDC Leh', 'official', null::date),
    ('incredible-india-ladakh', 'https://www.incredibleindia.gov.in/en/ladakh', 'Incredible India', 'official', null::date),
    ('lahaul-spiti-foreigner', 'https://hplahaulspiti.nic.in/foreigner-section', 'District Lahaul & Spiti', 'official', null::date),
    ('himachal-tourism', 'https://himachaltourism.gov.in/', 'Himachal Tourism', 'official', null::date),
    ('incredible-india-uttarakhand', 'https://www.incredibleindia.gov.in/en/uttarakhand', 'Incredible India', 'official', null::date),
    ('incredible-india-kashmir', 'https://www.incredibleindia.gov.in/en/jammu-and-kashmir', 'Incredible India', 'official', null::date),
    ('kerala-tourism', 'https://www.keralatourism.org/', 'Kerala Tourism', 'official', null::date),
    ('incredible-india-rajasthan', 'https://www.incredibleindia.gov.in/en/rajasthan', 'Incredible India', 'official', null::date),
    ('andaman-dss-eticketing', 'https://dss.andaman.gov.in/eticketing', 'Directorate of Shipping Services (Andaman)', 'official', null::date),
    ('incredible-india-andaman', 'https://www.incredibleindia.gov.in/en/andaman-and-nicobar-islands', 'Incredible India', 'official', null::date),

    -- Sikkim Reddit reports
    ('reddit-1spcilp', 'https://www.reddit.com/r/india_tourism/comments/1spcilp/sikkim_itinerary_with_nathula_pass_north_sikkim/', 'Reddit', 'traveller_report', date '2026-04-18'),
    ('reddit-1pfl776', 'https://www.reddit.com/r/SoloTravel_India/comments/1pfl776/my_solo_trip_to_sikkim/', 'Reddit', 'traveller_report', date '2025-12-06'),
    ('reddit-1q9rzmi', 'https://www.reddit.com/r/SoloTravel_India/comments/1q9rzmi/gangtok_and_pelling_travel_experience/', 'Reddit', 'traveller_report', date '2026-01-11'),

    -- Arunachal Pradesh Reddit reports
    ('reddit-1t8bfz2', 'https://www.reddit.com/r/indiatravel/comments/1t8bfz2/first_time_in_northeast_heading_to_tawang_slow/', 'Reddit', 'traveller_report', date '2026-05-09'),
    ('reddit-1kg37h4', 'https://www.reddit.com/r/india_tourism/comments/1kg37h4/my_recent_trip_to_arunachal/', 'Reddit', 'traveller_report', date '2025-05-06'),
    ('reddit-1tazgz4', 'https://www.reddit.com/r/ArunachalPradesh/comments/1tazgz4/all_my_love_to_arunachal_and_its_people/', 'Reddit', 'traveller_report', date '2026-05-12'),
    ('reddit-1rw48ci', 'https://www.reddit.com/r/ArunachalPradesh/comments/1rw48ci/visiting_tawang/', 'Reddit', 'traveller_report', date '2026-03-17'),
    ('reddit-1rkexo9', 'https://www.reddit.com/r/indianbikes/comments/1rkexo9/resource_2026_solo_travel_guide_to_india_routes/', 'Reddit', 'traveller_report', date '2026-03-04'),

    -- Ladakh Reddit reports
    ('reddit-1udcva2', 'https://www.reddit.com/r/ladakh/comments/1udcva2/selfplanned_ladakh_family_trip_report_2_adults_3/', 'Reddit', 'traveller_report', date '2026-06-23'),
    ('reddit-1lnlir2', 'https://www.reddit.com/r/ladakh/comments/1lnlir2/problems_with_acclimatization_and_how_our_driver/', 'Reddit', 'traveller_report', date '2025-06-29'),
    ('reddit-1tb5pzq', 'https://www.reddit.com/r/ladakh/comments/1tb5pzq/ladakhi_hospitalitykindness_beyond_words/', 'Reddit', 'traveller_report', date '2026-05-12'),

    -- Spiti Valley Reddit reports
    ('reddit-1uann44', 'https://www.reddit.com/r/india_tourism/comments/1uann44/spiti_valley_completed_ama/', 'Reddit', 'traveller_report', date '2026-06-20'),
    ('reddit-1w36zhj', 'https://www.reddit.com/r/TravelManali/comments/1w36zhj/spiti_valley_tripneed_help/', 'Reddit', 'traveller_report', date '2026-08-31'),
    ('reddit-1hbv773', 'https://www.reddit.com/r/SoloTravel_India/comments/1hbv773/spitichandratal_suggetions_needed/', 'Reddit', 'traveller_report', date '2024-12-11'),
    ('reddit-1wqjfx2', 'https://www.reddit.com/r/india_tourism/comments/1wqjfx2/tawang_or_spiti_in_october_im_genuinely_confused/', 'Reddit', 'traveller_report', date '2026-09-26'),

    -- Himachal Pradesh Reddit reports
    ('reddit-1kf7sof', 'https://www.reddit.com/r/SoloTravel_India/comments/1kf7sof/my_solo_trip_to_himachal_manali_koksar_kullu/', 'Reddit', 'traveller_report', date '2025-05-05'),
    ('reddit-1j6as4k', 'https://www.reddit.com/r/SoloTravel_India/comments/1j6as4k/budgetfriendly_10day_trip_itinerary_in_himachal/', 'Reddit', 'traveller_report', date '2025-03-08'),
    ('reddit-1sn1yhu', 'https://www.reddit.com/r/india_tourism/comments/1sn1yhu/himachal_with_my_mother_pls_be_honest/', 'Reddit', 'traveller_report', date '2026-04-16'),
    ('reddit-1wqt1d2', 'https://www.reddit.com/r/SoloTravel_India/comments/1wqt1d2/first_solo_trip_to_bir_billing_himachal_25f_1/', 'Reddit', 'traveller_report', date '2026-09-26'),

    -- Uttarakhand Reddit reports
    ('reddit-1m0qn1y', 'https://www.reddit.com/r/backpacks/comments/1m0qn1y/just_got_back_from_valley_of_flowers_indias_most/', 'Reddit', 'traveller_report', date '2025-07-15'),
    ('reddit-1nsuzgd', 'https://www.reddit.com/r/SoloTravel_India/comments/1nsuzgd/my_trip_to_valley_of_flowers/', 'Reddit', 'traveller_report', date '2025-09-28'),
    ('reddit-1jik6d7', 'https://www.reddit.com/r/SoloTravel_India/comments/1jik6d7/mornings_by_the_lake_evenings_by_the_ganges_and_a/', 'Reddit', 'traveller_report', date '2025-03-24'),
    ('reddit-1s40802', 'https://www.reddit.com/r/india_tourism/comments/1s40802/auli_you_beauty/', 'Reddit', 'traveller_report', date '2026-03-26'),

    -- Kashmir Reddit reports
    ('reddit-1nao1qe', 'https://www.reddit.com/r/SoloTravel_India/comments/1nao1qe/kashmir/', 'Reddit', 'traveller_report', date '2025-09-07'),
    ('reddit-1s26n0r', 'https://www.reddit.com/r/backpacking/comments/1s26n0r/5day_budget_kashmir_trip/', 'Reddit', 'traveller_report', date '2026-03-24'),
    ('reddit-1x90y3i', 'https://www.reddit.com/r/KashmirLadakhTravel/comments/1x90y3i/a_realistic_6night_kashmir_itinerary_srinagar/', 'Reddit', 'traveller_report', date '2026-10-18'),
    ('reddit-1wos1du', 'https://www.reddit.com/r/KashmirLadakhTravel/comments/1wos1du/what_does_a_kashmir_trip_actually_cost_an_honest/', 'Reddit', 'traveller_report', date '2026-09-24'),

    -- Kerala Reddit reports
    ('reddit-1vjf8tn', 'https://www.reddit.com/r/SoloTravel_India/comments/1vjf8tn/8_days_in_kerala_mountains_backwaters_beaches/', 'Reddit', 'traveller_report', date '2026-08-09'),
    ('reddit-1ncgqn9', 'https://www.reddit.com/r/Kerala/comments/1ncgqn9/help_me_plan_a_5_day_trip_to_kerala/', 'Reddit', 'traveller_report', date '2025-09-09'),
    ('reddit-1mj37ys', 'https://www.reddit.com/r/SoloTravel_India/comments/1mj37ys/itinerary_review_for_kerala_first_solo_trip/', 'Reddit', 'traveller_report', date '2025-08-06'),

    -- Rajasthan Reddit reports
    ('reddit-1i14ze0', 'https://www.reddit.com/r/SoloTravel_India/comments/1i14ze0/solo_travel_to_jodhpur_blue_city/', 'Reddit', 'traveller_report', date '2025-01-14'),
    ('reddit-1qofxom', 'https://www.reddit.com/r/Solotravelindia/comments/1qofxom/things_i_wish_id_clarified_before_booking_a_group/', 'Reddit', 'traveller_report', date '2026-01-27'),
    ('reddit-1rm7btj', 'https://www.reddit.com/r/india_tourism/comments/1rm7btj/17day_rajasthan_itinerary_jaisalmer_udaipur/', 'Reddit', 'traveller_report', date '2026-03-06'),
    ('reddit-1pujj2s', 'https://www.reddit.com/r/Rajasthan/comments/1pujj2s/5_day_rajasthan_trip/', 'Reddit', 'traveller_report', date '2025-12-24'),
    ('reddit-1vjop7o', 'https://www.reddit.com/r/udaipur/comments/1vjop7o/udaipur_trip_total_cost_for_2_person_for_3_nights/', 'Reddit', 'traveller_report', date '2026-08-09'),

    -- Andaman Reddit reports
    ('reddit-1r4p3m0', 'https://www.reddit.com/r/Andaman_and_Nicobar/comments/1r4p3m0/mesmerising_andaman_trip/', 'Reddit', 'traveller_report', date '2026-02-14'),
    ('reddit-1qsybga', 'https://www.reddit.com/r/Andaman_and_Nicobar/comments/1qsybga/andaman_is_beautiful/', 'Reddit', 'traveller_report', date '2026-02-01'),
    ('reddit-1rrsgtk', 'https://www.reddit.com/r/Andaman_and_Nicobar/comments/1rrsgtk/5_days_in_andaman_full_itinerary_costs_and/', 'Reddit', 'traveller_report', date '2026-03-12'),
    ('reddit-1tnxt4w', 'https://www.reddit.com/r/SoloTravel_India/comments/1tnxt4w/a_week_of_diving_in_andaman_port_blair_neil/', 'Reddit', 'traveller_report', date '2026-05-26')
),
saved_sources as (
  insert into knowledge_sources (id, url, publisher, kind, published_on, checked_on)
  select id, url, publisher, kind, published_on, date '2026-12-27'
  from reviewed_sources
  on conflict (url) do update
    set checked_on = greatest(knowledge_sources.checked_on, excluded.checked_on)
  returning id, url
),
reviewed_notes (id, source_id, place, related_place, relation, category, title, summary, search_terms) as (
  values
    -- Sikkim
    ('sikkim-pap-foreigners', 'sikkim-pap', 'sikkim', 'nathula-pass', 'has_stop', 'permits',
     'Protected and Restricted Area Permits for Sikkim',
     'Sikkim Tourism states foreign travellers can request a Sikkim Protected Area / Restricted Area Permit endorsement alongside an Indian visa at Indian missions abroad, or obtain permits at designated offices such as Siliguri, Darjeeling or Rangpo. Nathula Pass permits are issued only for Indian nationals via registered agencies.',
     'sikkim permit pap rap foreigner restricted protected area nathula pass indian nationals visa'),
    ('sikkim-airports', 'incredible-india-sikkim', 'sikkim', 'gangtok', 'route_to', 'transport',
     'Airports serving Sikkim and Gangtok',
     'Incredible India lists Bagdogra International Airport (IXB) and Pakyong Airport (PYG) as the nearest air gateways for Sikkim. Road transfers from Bagdogra or NJP to Gangtok typically take 4 to 6 hours depending on hill traffic.',
     'sikkim gangtok bagdogra pakyong ixb pyg airport njp transfer road'),
    ('reddit-1spcilp-sikkim-circuit', 'reddit-1spcilp', 'sikkim', 'north-sikkim', 'has_stop', 'budget',
     'Five-day Gangtok, Nathula and Lachung circuit costs',
     'An April 2026 traveller covered NJP to Gangtok, Tsomgo Lake, Nathula Pass, Lachung, Yumthang Valley and Zero Point for roughly ₹12,500 per person including stays, North Sikkim meals, permits and vehicle. They noted Nathula permits are limited and should be arranged 1 to 2 days ahead via a local operator.',
     'sikkim njp gangtok nathula pass tsomgo lake lachung yumthang zero point cost budget permit april'),
    ('reddit-1pfl776-solo', 'reddit-1pfl776', 'sikkim', 'gangtok', 'has_stop', 'transport',
     'Shared cabs from Siliguri and hostel-based Sikkim travel',
     'A December 2025 solo visitor took a ₹400 shared Bolero from Siliguri to Gangtok in four hours, stayed at a Gangtok hostel near MG Marg, and joined shared cabs arranged with fellow guests for Nathula Pass and a three-day Lachung and Zero Point trip, spending about ₹35,000 overall.',
     'sikkim solo siliguri shared cab bolero gangtok mg marg hostel zostel lachung zero point budget december'),
    ('reddit-1q9rzmi-gangtok-pelling', 'reddit-1q9rzmi', 'sikkim', 'pelling', 'route_to', 'itinerary',
     'Family trip across Gangtok, Nathula and Pelling',
     'A late-December 2025 family report quoted ₹4,500 for a Bagdogra–Gangtok cab (6 hours with traffic), ₹10,000 for four hotel nights near MG Marg, ₹6,000 for a Nathula Pass cab including permit, and ₹200 vegetarian thalis on MG Marg before continuing to Pelling via Namchi and Ravangla.',
     'sikkim bagdogra gangtok mg marg nathula pass permit cab cost pelling namchi ravangla family food thali'),

    -- Arunachal Pradesh
    ('arunachal-eilp-rules', 'arunachal-eilp', 'arunachal-pradesh', null, null, 'permits',
     'Mandatory eILP rules for Arunachal Pradesh',
     'Arunachal Pradesh eILP guidelines require Indian nationals entering the state to hold a valid Inner Line Permit (15, 30 or 60 days), applied individually or in a group. Applicants must upload a recent photo (20–50 KB) and an approved government ID copy; ILP fees are non-refundable.',
     'arunachal pradesh ilp eilp inner line permit indian nationals documents photo id fee non refundable'),
    ('reddit-1kg37h4-tawang-cost', 'reddit-1kg37h4', 'arunachal-pradesh', 'tawang', 'has_stop', 'itinerary',
     'Seven-day Guwahati to Tawang circuit and seasonal timing',
     'A May 2025 traveller covered Guwahati, Dirang, Sangti Valley, Sela Pass, Tawang, Bumla Pass and Shergaon in 7 days for ₹49,500 total across two people (cab and hotels), noting April offers clear vistas, September brings lush greenery and February has heavy snow.',
     'arunachal guwahati dirang sangti valley sela pass tawang bumla shergaon itinerary cost season february april september'),
    ('reddit-1t8bfz2-tawang-tips', 'reddit-1t8bfz2', 'arunachal-pradesh', 'tawang', 'has_stop', 'permits',
     'Checkposts, driving rules and ATMs toward Tawang',
     'A May 2026 thread notes ILP checks are strict at the Bhalukpong entry gate and again near Dirang. Travellers driving self-drive cars report local drivers rarely honk on blind curves and advise carrying sufficient cash from Guwahati as Tawang ATMs can be unreliable.',
     'arunachal tawang bhalukpong dirang ilp checkpost self drive atm cash driving tips'),
    ('reddit-1tazgz4-arunachal-pacing', 'reddit-1tazgz4', 'arunachal-pradesh', 'ziro', 'has_stop', 'tips',
     'Avoid cramming Tawang, Ziro, Menchuka and Anini together',
     'A May 2026 road-trip report covering Dirang, Tawang, Ziro Valley, Menchuka, Roing and Anini cautioned that squeezing all three Arunachal circuits into 10 days is exhausting and risky due to road construction and landslides; allow dedicated time per valley.',
     'arunachal tawang ziro menchuka roing anini road conditions landslides pacing itinerary'),
    ('reddit-1rkexo9-ziro-budget', 'reddit-1rkexo9', 'arunachal-pradesh', 'ziro', 'has_stop', 'budget',
     'Daily budget benchmark for Ziro Valley solo travel',
     'A March 2026 India solo travel budgeting guide estimates Ziro Valley at roughly ₹3,300 per day covering basic stays, local meals and transport, higher than mainland hill hubs due to remoteness and transit distances.',
     'ziro valley arunachal budget daily cost solo travel 2026'),

    -- Ladakh
    ('ladakh-lahdc-ilp', 'lahdc-leh-permit', 'ladakh', null, null, 'permits',
     'Online LAHDC Leh domestic tourist permit workflow',
     'The official LAHDC Leh portal states domestic tourists can pay the permit contribution fee online at lahdclehpermit.in and proceed directly without DM office verification. Keep a PDF or printed payment slip and carry your Leh arrival boarding pass to show at checkposts.',
     'ladakh leh ilp inner line permit lahdclehpermit online payment boarding pass checkpost nubra pangong hanle'),
    ('ladakh-gateways', 'incredible-india-ladakh', 'ladakh', null, null, 'transport',
     'Air and rail gateways to Ladakh',
     'Incredible India lists Leh Kushok Bakula Rimpochee Airport (IXL) and Srinagar Airport (SXR) as primary air access points, with Jammu Tawi (JAT) as the nearest major railhead before overland mountain routes.',
     'ladakh leh ixl airport srinagar sxr jammu tawi jat gateway transport'),
    ('reddit-1udcva2-family-circuit', 'reddit-1udcva2', 'ladakh', 'pangong-tso', 'has_stop', 'itinerary',
     'Nine-day acclimatized Ladakh circuit and 2026 costs',
     'A June 2026 self-planned family trip (5 people) spent 2 full nights in Leh, 2 in Nubra (Hunder and Turtuk), and 1 each at Pangong, Hanle and Tso Moriri. Reported June 2026 costs included ~₹55,000 for an Innova Crysta, ₹75,880 for two-room stays, and ₹500 per person for ILP.',
     'ladakh leh nubra turtuk pangong hanle tso moriri 9 day itinerary acclimatization cost innova ilp june'),
    ('reddit-1lnlir2-ams-warning', 'reddit-1lnlir2', 'ladakh', 'nubra-valley', 'has_stop', 'scam_alert',
     'Altitude sickness warning: do not ascend higher with low SpO2',
     'A June 2025 couple report describes SpO2 dropping to 55 in Leh on Day 2 requiring hospital oxygen, and symptoms worsening at Pangong and Hanle in freezing nights. Commenters stressed taking official medical guidance on Diamox seriously and descending to Leh (11,500 ft) rather than climbing to Hanle (15,000 ft) when unwell.',
     'ladakh leh pangong hanle ams altitude sickness spo2 oxygen diamox acclimatization health warning'),
    ('reddit-1tb5pzq-ladakh-weather', 'reddit-1tb5pzq', 'ladakh', 'pangong-tso', 'has_stop', 'tips',
     'Sub-zero nights and photography zones in May',
     'A May 2026 solo rider covering Srinagar–Kargil–Leh–Nubra–Pangong–Nyoma reported extreme night temperatures (-8°C at Pangong, -3°C in Nubra, snowfall on Khardung La) and noted strict no-drone and no-photography rules around military zones.',
     'ladakh pangong nubra khardung la cold temperature snow may drone photography military zone'),

    -- Spiti Valley
    ('spiti-foreigner-pap', 'lahaul-spiti-foreigner', 'spiti-valley', null, null, 'permits',
     'Protected Area Permit requirements for foreigners in Spiti',
     'District Lahaul & Spiti guidelines specify foreign nationals require Protected Area Permits for border-belt areas including Khab, Samdo, Dhankar, Tabo, Kaza, Morang and Dubling, and must register via Form-C at authorised stays.',
     'spiti valley foreigner permit pap tabo kaza dhankar samdo khab form c rules'),
    ('reddit-1uann44-circuit-direction', 'reddit-1uann44', 'spiti-valley', 'chandratal', 'route_to', 'itinerary',
     'Shimla vs Manali direction and Kunzum Pass conditions',
     'A June 2026 Spiti traveller who entered via Manali, Baralacha La and Kunzum Pass hit AMS early and needed a rest day in Keylong, noting the Keylong–Kaza stretch took roughly 12 hours on rough roads with river crossings. Most travellers start from Shimla–Kinnaur–Tabo for gradual acclimatization, and pre-booking stays in Kaza and Tabo is advised in peak summer.',
     'spiti shimla manali circuit direction kunzum pass keylong kaza tabo kalpa acclimatization ams roads'),
    ('reddit-1w36zhj-offline-maps', 'reddit-1w36zhj', 'spiti-valley', 'chandratal', 'has_stop', 'tips',
     'No-signal stretches and Chandratal pacing',
     'An August 2026 TravelManali thread warns that roughly 150 km stretches—especially toward Kunzum Pass and Chandratal—have little to no mobile signal, so download offline maps beforehand and avoid rushing the full circuit in under 5–6 days without acclimatization.',
     'spiti chandratal kunzum pass offline maps mobile network signal acclimatization itinerary'),
    ('reddit-1hbv773-winter-closures', 'reddit-1hbv773', 'spiti-valley', 'chandratal', 'has_stop', 'tips',
     'Winter closures on the Manali–Kaza and Chandratal route',
     'A December thread confirms the Manali–Batal–Kunzum Pass axis and Chandratal close during heavy winter snow (typically through winter into spring). Winter access is usually limited to the Shimla–Narkanda–Tabo–Kaza road, subject to weather and local road clearance.',
     'spiti chandratal winter december january february kunzum pass closed shimla narkanda tabo kaza'),

    -- Himachal Pradesh
    ('himachal-all-seasons', 'himachal-tourism', 'himachal-pradesh', 'manali', 'has_stop', 'general',
     'Regional diversity across Himachal valleys',
     'Himachal Tourism highlights year-round hill circuits stretching from Shimla and Kullu-Manali to Kangra (Dharamshala/Bir) and Kinnaur/Lahaul-Spiti.',
     'himachal pradesh tourism shimla manali kullu kangra dharamshala seasons'),
    ('reddit-1kf7sof-manali-kasol', 'reddit-1kf7sof', 'himachal-pradesh', 'kasol', 'route_to', 'budget',
     'Manali, Koksar, Kullu, Kasol and Tosh on HRTC buses',
     'A late-April 2025 solo report spent ₹1,350 on an overnight Chandigarh–Manali bus, ₹600 round-trip to Koksar snow points, ₹120 total on HRTC local buses from Kullu to Kasol via Bhuntar, ₹100–₹150 for a shared cab to Tosh, and ₹600–₹700/night for hostels; recommends HRTC buses over taxis and trying local siddu.',
     'himachal manali koksar kullu kasol tosh hrtc bus hostel budget cost siddu'),
    ('reddit-1j6as4k-dharamshala-bir-jibhi', 'reddit-1j6as4k', 'himachal-pradesh', 'bir-billing', 'has_stop', 'itinerary',
     'Connecting Dharamshala, Bir Billing, Jibhi and Sainj Valley',
     'Experienced Himachal backpackers in a March 2025 thread recommend splitting 10 days either along Delhi–Dharamshala/Dharamkot (Triund)–Palampur–Bir Billing (3 nights), or taking an overnight Kullu bus to Aut for Jibhi, Shoja, Raghupur Fort and Shangarh in Sainj Valley using hostels and HRTC buses.',
     'himachal dharamshala dharamkot triund bir billing jibhi aut shoja sainj shangarh itinerary bus'),
    ('reddit-1sn1yhu-jibhi-avoid-scooty', 'reddit-1sn1yhu', 'himachal-pradesh', 'jibhi', 'has_stop', 'tips',
     'May road tips for Manali, Kasol and Jibhi',
     'An April 2026 planning thread estimates ₹10,000–₹15,000 per person is realistic for a 5-day self-planned Manali–Kasol–Jibhi trip with homestays and pahadi food; experienced travellers advise against renting a scooter with a pillion in heavy hill traffic and suggest Jalori Pass and Raghupur Fort near Jibhi.',
     'manali kasol jibhi shoja jalori pass raghupur fort scooter traffic homestay budget may'),
    ('reddit-1wqt1d2-bir-cafes', 'reddit-1wqt1d2', 'himachal-pradesh', 'bir-billing', 'has_stop', 'food',
     'Cafe-hopping and solo stay costs in Bir Billing',
     'A September 2026 Bir Billing thread highlights popular cafes (Northern Cafe, Ara, June 16, Avva’s, Tenzin Jamdol) and social hostels like Zostel and The Hosteller, while warning that ₹5,000 is too tight for a full week once safe dorms and meals are included.',
     'bir billing cafes zostel hosteller solo female safety budget accommodation'),

    -- Uttarakhand
    ('uttarakhand-gateways', 'incredible-india-uttarakhand', 'uttarakhand', 'rishikesh', 'has_stop', 'transport',
     'Dehradun airport access for Rishikesh, Nainital and Garhwal',
     'Incredible India lists Dehradun Airport (DED) as the primary air gateway for Uttarakhand circuits including Rishikesh, Auli, Nainital and Valley of Flowers.',
     'uttarakhand dehradun ded airport rishikesh nainital auli valley of flowers gateway'),
    ('reddit-1m0qn1y-vof-season', 'reddit-1m0qn1y', 'uttarakhand', 'valley-of-flowers', 'has_stop', 'itinerary',
     'Valley of Flowers trek timing, altitude and budget',
     'A July 2025 trekker completed Valley of Flowers (~14,000 ft) on a ₹10,000–₹14,000 budget using shared cabs and hostels, recommending July–August for peak blooms, packing a rain poncho and power bank, and staying at least two nights in Ghangaria (one day for the Valley, one for Hemkund Sahib).',
     'uttarakhand valley of flowers hemkund sahib ghangaria july august bloom budget trek altitude'),
    ('reddit-1nsuzgd-vof-route', 'reddit-1nsuzgd', 'uttarakhand', 'valley-of-flowers', 'route_to', 'transport',
     'Rishikesh to Govindghat bus and Pulna–Ghangaria trek',
     'A 2025 traveller caught an early 5 am bus from Rishikesh to Govindghat (~8–9 hours, ~₹800), stayed overnight at the Govindghat Gurudwara, took a 4 km shared taxi to Pulna, and trekked 9–10 km up to Ghangaria.',
     'rishikesh govindghat pulna ghangaria valley of flowers bus fare gurudwara trek route'),
    ('reddit-1jik6d7-nainital-rishikesh', 'reddit-1jik6d7', 'uttarakhand', 'nainital', 'has_stop', 'itinerary',
     'Four-day Nainital and Rishikesh weekend loop',
     'A March 2025 solo traveller paired Nainital (Naini Peak, Kainchi Dham, rented two-wheeler) with Rishikesh (Ram Jhula, river rafting and evening Ganga Aarti at Triveni Ghat) over four days from Delhi ISBT.',
     'uttarakhand nainital naini peak kainchi dham rishikesh ram jhula triveni ghat rafting aarti delhi'),
    ('reddit-1s40802-auli-snow', 'reddit-1s40802', 'uttarakhand', 'auli', 'has_stop', 'tips',
     'Auli snow melt by mid-March and ropeway views',
     'A March 2026 visitor to Auli (19–21 March) found Nanda Devi sunrise views clear and the ropeway running, but noted snow had already melted enough that skiing was no longer viable—plan January–February for ski slopes.',
     'uttarakhand auli joshimath nanda devi ropeway skiing snow march winter season'),

    -- Kashmir
    ('kashmir-gateways', 'incredible-india-kashmir', 'kashmir', 'srinagar', 'has_stop', 'transport',
     'Rail and air connections into Jammu & Kashmir',
     'Incredible India highlights Jammu Tawi Railway Station (JAT) and Jammu Airport (IXJ) alongside Srinagar (SXR) as key entry points connecting the Kashmir Valley’s Srinagar, Gulmarg and Pahalgam circuit.',
     'kashmir srinagar jammu tawi jat ixj sxr airport train gateway'),
    ('reddit-1x90y3i-6night-loop', 'reddit-1x90y3i', 'kashmir', 'srinagar', 'has_stop', 'itinerary',
     'Realistic 6-night Kashmir circuit pacing',
     'An October 2026 guide recommends 6 nights across Srinagar (Dal Lake shikara, Old City, Mughal Gardens), a Gulmarg day trip (1.5–2 hrs each way for Gondola Phase 1 & 2), 1 night in Pahalgam (Betaab and Aru Valleys, ~2.5 hrs away) and a Sonamarg day trip (2.5–3 hrs each way), avoiding back-to-back Gulmarg and Sonamarg drives.',
     'kashmir srinagar gulmarg gondola pahalgam betaab aru sonamarg thajiwas 6 night itinerary october'),
    ('reddit-1s26n0r-budget-kashmir', 'reddit-1s26n0r', 'kashmir', 'sonamarg', 'has_stop', 'budget',
     'Budget Kashmir trip via Katra and shared cabs',
     'A March 2026 group traveller reported a ~₹6,000 per-person 5-day budget from Chandigarh via Katra–Srinagar–Sonamarg by taking overnight trains (₹1,700), shared cabs (₹2,500 pp), budget stays (₹800) and simple meals (₹1,000), noting Sonamarg felt less crowded than Gulmarg and weather shifts rapidly.',
     'kashmir budget katra srinagar sonamarg thajiwas shared cab train cost march'),
    ('reddit-1wos1du-scam-cabs', 'reddit-1wos1du', 'kashmir', 'gulmarg', 'has_stop', 'scam_alert',
     'Fix cab pricing and vet saffron or pashmina shops in Kashmir',
     'A September 2026 Kashmir budget guide warns travellers to fix multi-day cab routes and prices upfront to prevent mid-trip disputes, budget activities separately (Gulmarg Gondola, pony rides, shikara), and avoid buying saffron or pashmina from unsolicited roadside sellers.',
     'kashmir cab price scam alert saffron pashmina gulmarg gondola shikara pony budget'),

    -- Kerala
    ('kerala-official-regions', 'kerala-tourism', 'kerala', 'munnar', 'has_stop', 'general',
     'Kerala hills, backwaters and coast overview',
     'Kerala Tourism organizes classic state itineraries across hill stations (Munnar, Wayanad), backwaters (Alappuzha, Kumarakom) and coastal beaches (Varkala, Kovalam, Fort Kochi).',
     'kerala tourism munnar alleppey alappuzha backwaters varkala kochi hills beaches'),
    ('reddit-1vjf8tn-8day-loop', 'reddit-1vjf8tn', 'kerala', 'alleppey', 'has_stop', 'itinerary',
     'Eight-day Kerala circuit: Munnar, Jatayu and Alleppey',
     'An August 2026 traveller combined two days in Munnar tea estates and viewpoints with Jatayu Earth’s Center and two days on the Alleppey backwaters (houseboat sunset cruise plus local sightseeing) on an 8-day loop.',
     'kerala munnar tea estates jatayu alleppey alappuzha houseboat backwaters 8 day itinerary'),
    ('reddit-1ncgqn9-december-cab-tip', 'reddit-1ncgqn9', 'kerala', 'kochi', 'route_to', 'tips',
     'Private cab vs group tour and late-December peak surge',
     'Kerala locals in a 2025 planning thread advise booking hotels independently and hiring a dedicated cab-and-driver (Kochi–Munnar 4–5 hrs, Kolukkumalai, Alleppey) rather than rigid group tours, while warning that the last 10 days of December bring heavy Munnar traffic and peak hotel prices.',
     'kerala kochi munnar kolukkumalai alleppey cab driver december peak season traffic prices'),
    ('reddit-1rkexo9-munnar-varkala-budget', 'reddit-1rkexo9', 'kerala', 'varkala', 'has_stop', 'budget',
     'Daily solo budget for Munnar and coastal Varkala',
     'A March 2026 India solo travel guide places Munnar around ₹2,300/day for hostels, local meals and basic transit, and highlights Varkala as a walkable cliff-top coastal stop on the Arabian Sea.',
     'kerala munnar varkala cliff solo travel daily budget cost'),

    -- Rajasthan
    ('rajasthan-airports', 'incredible-india-rajasthan', 'rajasthan', 'jaipur', 'has_stop', 'transport',
     'Airports across Rajasthan circuits',
     'Incredible India lists Jaipur, Jodhpur, Udaipur, Jaisalmer (JSA), Bikaner (BKB) and Kota as Rajasthan air hubs, making open-jaw trips (e.g., flying into Jaipur/Jaisalmer and out of Udaipur) practical.',
     'rajasthan jaipur jaisalmer udaipur jodhpur bikaner airports gateway transport'),
    ('reddit-1i14ze0-udaipur-jodhpur-budget', 'reddit-1i14ze0', 'rajasthan', 'jodhpur', 'route_to', 'budget',
     'Hostel, bike rental and bus costs between Udaipur and Jodhpur',
     'A January 2025 solo report spent ₹562/night in an Udaipur hostel, ₹39/day for MyByk cycles (or ₹300/day for a motorbike), ₹629 for the 5.5-hour Udaipur–Jodhpur bus, and ₹1,232 for two nights in a Jodhpur hostel to explore Mehrangarh Fort and the Blue City lanes.',
     'rajasthan udaipur jodhpur blue city mehrangarh hostel bus bike rental budget cost'),
    ('reddit-1qofxom-jaisalmer-scam', 'reddit-1qofxom', 'rajasthan', 'jaisalmer', 'has_stop', 'scam_alert',
     'Jaisalmer desert camp bait-and-switch and cash add-on warning',
     'A January 2026 traveller warned against booking vague Jaisalmer group packages after arriving to a different Swiss tent camp without hot water, plus unreceipted cash demands at Longewala (₹350 pp) and Kuldhara (₹40 asked vs ₹30 posted ticket). Always confirm exact property names and inclusions in writing.',
     'rajasthan jaisalmer sam dunes desert camp kuldhara longewala scam alert cash group tour'),
    ('reddit-1rm7btj-rajasthan-pacing', 'reddit-1rm7btj', 'rajasthan', 'udaipur', 'has_stop', 'itinerary',
     'Trains, taxis and realistic pacing across Rajasthan cities',
     'A March 2026 Rajasthan thread notes Jaipur, Jodhpur, Jaisalmer and Udaipur are 300+ km apart—avoid cramming all four into 5–7 days without a dedicated vehicle, book IRCTC train tickets in advance rather than relying on day-before Tatkal, and expect ~₹4,500 for a Jaisalmer–Jodhpur cab via Khichan.',
     'rajasthan jaipur jodhpur jaisalmer udaipur jawai kumbhalgarh ranakpur train irctc tatkal taxi pacing'),
    ('reddit-1vjop7o-pichola-tickets', 'reddit-1vjop7o', 'rajasthan', 'udaipur', 'has_stop', 'tips',
     'Lake Pichola boat fares and local Udaipur transit',
     'Udaipur locals in an August 2026 cost thread clarify that standard Lake Pichola boat rides cost ~₹180–₹500 before 2 pm while sunset/Jagmandir rides run ~₹800, and suggest checking local sleeper buses rather than overpriced last-minute tickets.',
     'rajasthan udaipur lake pichola jagmandir boat ticket price cost transport'),

    -- Andaman
    ('andaman-dss-ferries', 'andaman-dss-eticketing', 'andaman', 'port-blair', 'has_stop', 'transport',
     'Official DSS STARS inter-island ferry e-ticketing',
     'The Andaman Directorate of Shipping Services operates daily government ferries between Sri Vijaya Puram (Port Blair), Swaraj Dweep (Havelock) and Shaheed Dweep (Neil Island), bookable via the STARS e-ticketing portal and counters.',
     'andaman port blair sri vijaya puram havelock swaraj dweep neil shaheed dweep dss stars government ferry'),
    ('andaman-gateway', 'incredible-india-andaman', 'andaman', 'port-blair', 'has_stop', 'general',
     'Port Blair air gateway to the Andaman Islands',
     'Incredible India lists Veer Savarkar International Airport (IXZ) in Port Blair (Sri Vijaya Puram) as the main air gateway to the Andaman Islands.',
     'andaman port blair sri vijaya puram ixz airport gateway'),
    ('reddit-1r4p3m0-andaman-costs', 'reddit-1r4p3m0', 'andaman', 'havelock', 'has_stop', 'budget',
     'Six-night family trip costs across Port Blair, Havelock and Neil',
     'A late-January 2026 four-adult family report spent ~₹45,000 per person (including Bengaluru flights at ₹13k pp, Nautika ferries at ₹1,200–₹1,700 per leg, Havelock scuba at ₹4,000 pp, Elephanta boat ₹1,000 pp, ₹600/day scooters and ₹1,800 Neil Island cab), hitting Cellular Jail, Radhanagar, Kalapatthar and Bharatpur.',
     'andaman port blair havelock neil island nautika ferry scuba radhanagar kalapatthar bharatpur cost budget'),
    ('reddit-1rrsgtk-ferry-stay-tips', 'reddit-1rrsgtk', 'andaman', 'havelock', 'has_stop', 'stay',
     'Havelock stay locations and open-deck vs private ferries',
     'A March 2026 traveller advises staying near Havelock Jetty or Vijay Nagar Beach rather than isolated Radhanagar properties, and notes government ferries and Ocean Green allow open-deck sea views at lower fares than sealed glass cabins on Makruzz/Nautika.',
     'andaman havelock vijay nagar jetty radhanagar stay hotel makruzz nautika ocean green government ferry'),
    ('reddit-1tnxt4w-diving-neil', 'reddit-1tnxt4w', 'andaman', 'neil-island', 'has_stop', 'itinerary',
     'Diving in calm Neil Island vs bustling Havelock',
     'A May 2026 solo diver took the ₹750 government ferry straight from Port Blair to Neil Island for four quiet days of diving, then moved to Havelock for cafés and dive sites; non-flight, non-course expenses totaled ~₹25,000–₹28,000 for 8 days, with October–April best for calm seas.',
     'andaman port blair neil island havelock scuba diving govt ferry 750 budget season october april')
)
insert into knowledge_notes (id, source_id, place, related_place, relation, category, title, summary, search_terms)
select n.id, s.id, n.place, n.related_place, n.relation, n.category, n.title, n.summary, n.search_terms
from reviewed_notes n
join reviewed_sources r on r.id = n.source_id
join saved_sources s on s.url = r.url
on conflict (id) do update
  set source_id = excluded.source_id,
      place = excluded.place,
      related_place = excluded.related_place,
      relation = excluded.relation,
      category = excluded.category,
      title = excluded.title,
      summary = excluded.summary,
      search_terms = excluded.search_terms;

drop function if exists find_destination_notes(text, extensions.vector);

create function find_destination_notes(
  question text,
  query_vector extensions.vector default null,
  destination_filter text default null,
  category_filter text default null
)
returns table (
  id text,
  title text,
  excerpt text,
  url text,
  publisher text,
  kind text,
  published_on date,
  checked_on date,
  place text,
  related_place text,
  relation text,
  category text
)
language sql stable set search_path = public, extensions as $$
  with input as (
    select
      trim(regexp_replace(lower(left(coalesce(question, ''), 500)), '[^[:alnum:]]+', ' ', 'g')) as text,
      nullif(trim(regexp_replace(lower(left(coalesce(destination_filter, ''), 120)), '[^[:alnum:]]+', ' ', 'g')), '') as dest_text,
      nullif(lower(trim(coalesce(category_filter, ''))), '') as cat
  ), matched_places as (
    select p.slug
    from knowledge_places p cross join input i
    where case
      when i.dest_text is not null then
        p.slug = lower(trim(destination_filter))
        or lower(p.name) = lower(trim(destination_filter))
        or exists (
          select 1 from unnest(p.aliases) a
          where strpos(' ' || i.dest_text || ' ', ' ' || a || ' ') > 0
        )
      else
        exists (
          select 1 from unnest(p.aliases) a
          where strpos(' ' || i.text || ' ', ' ' || a || ' ') > 0
        )
    end
  ), ranked as (
    select n.*, p.name as place_name, related.name as related_name,
      (n.place in (select slug from matched_places)
       or coalesce(n.related_place in (select slug from matched_places), false)) as place_match,
      (select count(distinct word)
       from regexp_split_to_table(i.text, ' ') word
       where length(word) >= 3
         and word not in ('the','and','for','from','what','how','can','hai','kya','mein')
         and strpos(' ' || lower(n.search_terms) || ' ', ' ' || word || ' ') > 0) as keyword,
      case when query_vector is not null then 1 - (n.embedding <=> query_vector) end as semantic
    from knowledge_notes n
    join knowledge_places p on p.slug = n.place
    left join knowledge_places related on related.slug = n.related_place
    cross join input i
    where i.cat is null or n.category = i.cat
  )
  select r.id, r.title, r.summary, s.url, s.publisher, s.kind, s.published_on, s.checked_on,
    r.place_name, r.related_name, r.relation, r.category
  from ranked r
  join knowledge_sources s on s.id = r.source_id
  cross join input i
  where case
    when i.dest_text is not null then r.place_match
    when exists (select 1 from matched_places) then r.place_match
    else r.keyword > 0 or r.semantic >= 0.8
  end
  order by r.keyword desc, r.semantic desc nulls last, (s.kind = 'official') desc, r.id
  limit 5
$$;

revoke all on function find_destination_notes(text, extensions.vector, text, text) from public, anon, authenticated;
grant execute on function find_destination_notes(text, extensions.vector, text, text) to service_role;
