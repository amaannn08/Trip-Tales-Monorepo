create table reddit_story_sources (
  post_id uuid primary key references posts on delete cascade,
  thread_id text not null unique check (thread_id ~ '^[a-z0-9]+$'),
  subreddit text not null check (subreddit ~ '^[A-Za-z0-9_]+$'),
  url text not null unique,
  posted_on date,
  checked_on date not null,
  replies jsonb not null default '[]',
  withdrawn boolean not null default false,
  check (url ~ ('^https://www[.]reddit[.]com/r/' || subreddit ||
    '/comments/' || thread_id || '/[a-z0-9_-]+/$')),
  check (jsonb_typeof(replies) = 'array' and jsonb_array_length(replies) <= 5)
);

alter table reddit_story_sources enable row level security;
revoke all on reddit_story_sources from public, anon, authenticated;
grant select (post_id, subreddit, url, posted_on, replies) on reddit_story_sources to anon, authenticated;
grant select, insert, update, delete on reddit_story_sources to service_role;
create policy visible_reddit_sources on reddit_story_sources for select to anon, authenticated
  using (not withdrawn and exists (
    select 1 from posts where id = post_id and status = 'published' and not removed
  ));

create function import_reddit_story(editor uuid, source jsonb, story jsonb)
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
           current_post.tags, current_post.recommendations)
       is distinct from row(story->>'title', story->>'description', story->>'destination',
                            labels, reply_notes) then
      update posts set title = story->>'title', description = story->>'description',
        destination = story->>'destination', tags = labels, recommendations = reply_notes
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

  insert into posts (author_id, title, description, destination, tags, recommendations, status)
  values (editor, story->>'title', story->>'description', story->>'destination',
          labels, reply_notes, 'published')
  returning id into result_id;

  insert into reddit_story_sources (post_id, thread_id, subreddit, url, posted_on, checked_on, replies)
  values (result_id, thread, source->>'subreddit', permalink, (source->>'posted_on')::date,
          (source->>'checked_on')::date, reviewed_replies);
  return 'published';
end;
$$;

create function withdraw_reddit_story(thread text)
returns boolean language plpgsql set search_path = public as $$
declare affected_post uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('reddit-story:' || thread, 0));
  update reddit_story_sources set withdrawn = true where thread_id = thread and not withdrawn
    returning post_id into affected_post;
  if affected_post is null then return false; end if;
  update posts set status = 'draft' where id = affected_post and status = 'published';
  return true;
end;
$$;

revoke all on function import_reddit_story(uuid,jsonb,jsonb), withdraw_reddit_story(text)
  from public, anon, authenticated;
grant execute on function import_reddit_story(uuid,jsonb,jsonb), withdraw_reddit_story(text)
  to service_role;

create function restore_reddit_story(editor uuid, source jsonb, story jsonb)
returns text language plpgsql set search_path = public as $$
declare
  existing reddit_story_sources%rowtype;
  thread text := source->>'thread_id';
begin
  perform pg_advisory_xact_lock(hashtextextended('reddit-story:' || thread, 0));
  select * into existing from reddit_story_sources where thread_id = thread for update;
  if not found or not existing.withdrawn then return 'not withdrawn'; end if;
  if (source->>'checked_on')::date < existing.checked_on then return 'stale'; end if;

  update posts set status = 'published'
  where id = existing.post_id and author_id = editor and not removed;
  if not found then return 'withheld'; end if;
  update reddit_story_sources set withdrawn = false where post_id = existing.post_id;
  if import_reddit_story(editor, source, story) not in ('updated', 'unchanged') then
    raise exception 'Could not restore the reviewed story';
  end if;
  return 'restored';
end;
$$;

revoke all on function restore_reddit_story(uuid,jsonb,jsonb) from public, anon, authenticated;
grant execute on function restore_reddit_story(uuid,jsonb,jsonb) to service_role;
