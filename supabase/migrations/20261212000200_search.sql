create function find_stories(filters jsonb, query_vector extensions.vector default null)
returns table(story_id uuid,score double precision)
language sql stable set search_path=public,extensions as $$
with params as (
 select lower(trim(coalesce(filters->>'q',''))) q, filters->>'sort' sorting,
 websearch_to_tsquery('simple',filters->>'q') terms
), candidates as (
 select p.id,p.published_at,p.rating,p.budget_per_person,
 case when q='' then 0 when lower(destination)=q then 3 when lower(title)=q then 2 when q=any(tags) then 1 else 0 end exact,
 case when search_vector @@ terms then ts_rank_cd(search_vector,terms) else 0 end keyword,
 case when length(q)>=3 then greatest(similarity(lower(destination),q),similarity(lower(title),q)) end fuzzy,
 case when query_vector is not null then (select max(1-(e.embedding <=> query_vector)) from post_embeddings e
 where e.post_id=p.id and e.version=p.content_version and e.model='multilingual-e5-small-v1') end semantic
 from posts p cross join params
 where status='published'
 and (not filters?'destination' or lower(destination)=lower(filters->>'destination'))
 and (not filters?'origin' or lower(origin)=lower(filters->>'origin'))
 and (not filters?'travelGroup' or travel_group=filters->>'travelGroup')
 and (not filters?'tag' or tags @> array[lower(filters->>'tag')])
 and (not filters?'duration' or duration_days=(filters->>'duration')::int)
 and (not filters?'month' or extract(month from start_date)=(filters->>'month')::int)
 and (not filters?'rating' or rating>=(filters->>'rating')::numeric)
 and (not filters?'currency' or currency=filters->>'currency')
 and (not filters?'maxBudget' or budget_per_person<=(filters->>'maxBudget')::numeric)
 and (not filters?'minBudget' or budget_per_person>=(filters->>'minBudget')::numeric)
 and not exists(select from regexp_matches(q,'"([^"]+)"','g') phrase where strpos(search_text,phrase[1])=0)
), ranked as (
 select *,(
 case when exact>0 then 2.0/(60+rank() over(order by exact desc)) else 0 end +
 case when keyword>0 then 1.0/(60+rank() over(order by keyword desc)) else 0 end +
 case when fuzzy>=0.3 then 0.5/(60+rank() over(order by fuzzy desc nulls last)) else 0 end +
 case when semantic>=0.75 then 1.0/(60+rank() over(order by semantic desc nulls last)) else 0 end
 )::float8 relevance from candidates
)
select id,relevance from ranked cross join params
where q='' or relevance>0 or (q ~ '^"[^"]+"$')
order by case when sorting='rating' then rating end desc nulls last,
case when sorting='budget' then budget_per_person end asc nulls last,
case when coalesce(sorting,'relevance')='relevance' then relevance end desc,
published_at desc,id
limit least(51,coalesce((filters->>'limit')::int,12)+1) offset coalesce((filters->>'offset')::int,0)
$$;
revoke execute on function find_stories(jsonb,extensions.vector) from public,anon,authenticated;
grant execute on function find_stories(jsonb,extensions.vector) to service_role;
