create function new_community(creator uuid, details jsonb) returns void language plpgsql set search_path=public as $$
declare name_key text:=lower(details->>'name');
begin
 insert into communities(slug,name,description,rules,restricted,owner_id)
 values(name_key,details->>'name',details->>'description',details->>'rules',(details->>'restricted')::boolean,creator);
 insert into members values(name_key,creator,'owner');
end $$;
create function community_feed(viewer_id uuid,feed_mode text,group_slug text,profile_name text,folder text,start_at int)
returns table(story_id uuid) language sql stable set search_path=public as $$
with preferences_for_user as (select coalesce((select settings from preferences where user_id=viewer_id),'{}') settings),
eligible as (
 select p.*,coalesce(p.community,'') as topic,
 exists(select from relationships where user_id=viewer_id and kind='follow' and target=p.author_id::text) follows,
 exists(select from members where user_id=viewer_id and community=p.community and role<>'banned') joined,
 exists(select from relationships where user_id=viewer_id and kind='destination' and lower(target)=lower(p.destination)) likes_place,
 (settings->'interests') ?| p.tags interests,coalesce((settings->>'personalized')::boolean,true) personalize,
 greatest(0,extract(epoch from now()-p.published_at)/3600) hours_old,
 ln(1+greatest(0,(select sum(value) from post_votes where post_id=p.id))+
 (select count(distinct author_id) from comments where post_id=p.id and not deleted)+(select count(*) from bookmarks where post_id=p.id)) engagement
 from posts p cross join preferences_for_user
 where status='published' and not removed and (group_slug is null or p.community=group_slug)
 and (profile_name is null or exists(select from profiles where id=p.author_id and username=profile_name))
 and (feed_mode<>'saved' or exists(select from bookmarks where user_id=viewer_id and post_id=p.id and (folder is null or collection=folder)))
 and not exists(select from relationships where user_id=viewer_id and
 ((kind='hide' and target=p.id::text) or (kind='block' and target=p.author_id::text) or (kind='mute' and target=p.community)))
), ranked as (
 select *,case when feed_mode='popular' then engagement/power(hours_old+2,1.3)
 when feed_mode='home' and personalize and viewer_id is not null then
 0.3*coalesce(interests::int,0)+0.2*joined::int+0.15*likes_place::int+0.15*least(engagement/4,1)+0.1*follows::int+0.1/(1+hours_old/24)
 else 0 end as relevance from eligible where feed_mode<>'following' or follows or joined
), varied as (
 select *,row_number() over(partition by author_id order by relevance desc,published_at desc,id) as author_rank,
 row_number() over(partition by topic order by relevance desc,published_at desc,id) as topic_rank from ranked
)
select id from varied order by case when group_slug is not null then pinned end desc,
 case when feed_mode='home' and personalize then relevance/(1+0.18*(author_rank-1)+0.1*(topic_rank-1)) else relevance end desc,
 published_at desc,id offset start_at limit 13
$$;
revoke execute on function new_community(uuid,jsonb),community_feed(uuid,text,text,text,text,int) from public,anon,authenticated;
grant execute on function new_community(uuid,jsonb),community_feed(uuid,text,text,text,text,int) to service_role;
