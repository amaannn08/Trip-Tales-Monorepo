create table knowledge_places (
  slug text primary key,
  name text not null,
  aliases text[] not null,
  check (cardinality(aliases) > 0)
);

create table knowledge_sources (
  id text primary key,
  url text not null unique check (url ~ '^https://[^/]+/'),
  publisher text not null,
  kind text not null check (kind in ('official', 'traveller_report')),
  published_on date,
  checked_on date not null
);

create table knowledge_notes (
  id text primary key,
  source_id text not null references knowledge_sources on delete cascade,
  place text not null references knowledge_places,
  related_place text references knowledge_places,
  relation text check (relation in ('has_stop', 'route_to')),
  title text not null,
  summary text not null check (char_length(summary) between 1 and 500),
  search_terms text not null,
  embedding extensions.vector(384),
  check ((related_place is null) = (relation is null))
);

alter table knowledge_places enable row level security;
alter table knowledge_sources enable row level security;
alter table knowledge_notes enable row level security;
revoke all on knowledge_places, knowledge_sources, knowledge_notes from anon, authenticated;
grant select, insert, update, delete on knowledge_places, knowledge_sources, knowledge_notes to service_role;

insert into knowledge_places values
  ('darjeeling','Darjeeling',array['darjeeling']),
  ('tiger-hill','Tiger Hill',array['tiger hill']),
  ('goa','Goa',array['goa','north goa','south goa']),
  ('old-goa','Old Goa',array['old goa','velha goa']),
  ('meghalaya','Meghalaya',array['meghalaya']),
  ('dawki','Dawki',array['dawki','umngot']),
  ('sohra','Sohra',array['sohra','cherrapunji']),
  ('puri','Puri',array['puri']),
  ('sikkim','Sikkim',array['sikkim']),
  ('arunachal-pradesh','Arunachal Pradesh',array['arunachal','arunachal pradesh']),
  ('visakhapatnam','Visakhapatnam',array['vizag','visakhapatnam','vishakhapatnam']),
  ('gujarat','Gujarat',array['gujarat']),
  ('manali','Manali',array['manali']),
  ('shimla','Shimla',array['shimla','simla']);

insert into knowledge_sources (id,url,publisher,kind,checked_on) values
  ('darjeeling-district','https://darjeeling.gov.in/tourist-place/tiger-hill/','Darjeeling District','official','2026-12-13'),
  ('incredible-india-goa','https://www.incredibleindia.gov.in/en/goa','Incredible India','official','2026-12-13'),
  ('meghalaya-dawki','https://www.meghalayatourism.in/destinations/dawki/','Meghalaya Tourism','official','2026-12-13'),
  ('meghalaya-nohkalikai','https://www.meghalayatourism.in/experiences/by-interest/majestic-waterfalls/nohkalikai/','Meghalaya Tourism','official','2026-12-13');

insert into knowledge_notes (id,source_id,place,related_place,relation,title,summary,search_terms) values
  ('tiger-hill','darjeeling-district','darjeeling','tiger-hill','has_stop','Tiger Hill sunrise','Tiger Hill is a sunrise viewpoint near Darjeeling. The district tourism page describes views of Kanchenjunga and Mount Everest in clear conditions.','sunrise morning mountains viewpoint kanchenjunga'),
  ('goa-beaches','incredible-india-goa','goa',null,null,'Beaches in Goa','Incredible India highlights lively beaches at Baga and Calangute and quieter stretches at Palolem and Agonda. These are options for different parts of a Goa trip.','baga calangute palolem agonda beach beaches quiet north south'),
  ('old-goa','incredible-india-goa','goa','old-goa','has_stop','Basilica of Bom Jesus in Old Goa','The Basilica of Bom Jesus is a heritage stop in Old Goa. It houses the remains of St Francis Xavier.','heritage church basilica architecture history'),
  ('dawki','meghalaya-dawki','meghalaya','dawki','has_stop','Dawki and the Umngot River','Dawki is a Meghalaya Tourism destination on the Umngot River. Consider it for a river-focused stop and check local conditions before planning a boat trip.','dawki umngot river boating boat'),
  ('sohra','meghalaya-nohkalikai','meghalaya','sohra','has_stop','Nohkalikai Falls near Sohra','Nohkalikai Falls is a sightseeing stop near Sohra, also called Cherrapunji.','sohra cherrapunji nohkalikai waterfall falls');

create function find_destination_notes(question text, query_vector extensions.vector default null)
returns table (
  id text, title text, excerpt text, url text, publisher text,
  kind text, published_on date, checked_on date, place text, related_place text, relation text
)
language sql stable set search_path = public, extensions as $$
  with input as (
    select trim(regexp_replace(lower(left(question, 500)), '[^[:alnum:]]+', ' ', 'g')) as text
  ), matched_places as (
    select p.slug
    from knowledge_places p cross join input i
    where exists (select 1 from unnest(p.aliases) a where strpos(' ' || i.text || ' ', ' ' || a || ' ') > 0)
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
  )
  select r.id, r.title, r.summary, s.url, s.publisher, s.kind, s.published_on, s.checked_on,
    r.place_name, r.related_name, r.relation
  from ranked r join knowledge_sources s on s.id = r.source_id
  where case when exists (select 1 from matched_places) then r.place_match
             else r.keyword > 0 or r.semantic >= 0.8 end
  order by r.keyword desc, r.semantic desc nulls last, (s.kind = 'official') desc, r.id
  limit 5
$$;

revoke all on function find_destination_notes(text, extensions.vector) from public, anon, authenticated;
grant execute on function find_destination_notes(text, extensions.vector) to service_role;

create function invalidate_knowledge_embedding() returns trigger
language plpgsql set search_path = '' as $$
begin
  if row(new.title, new.summary, new.search_terms) is distinct from row(old.title, old.summary, old.search_terms) then
    new.embedding := null;
  end if;
  return new;
end;
$$;

create trigger knowledge_note_changed before update of title, summary, search_terms on knowledge_notes
for each row execute function invalidate_knowledge_embedding();
