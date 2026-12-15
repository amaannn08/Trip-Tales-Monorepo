begin;

do $$
declare
  editor uuid;
  source jsonb := '{
    "thread_id": "tripfixture",
    "subreddit": "travel",
    "url": "https://www.reddit.com/r/travel/comments/tripfixture/example/",
    "posted_on": "2026-11-01",
    "checked_on": "2026-12-13",
    "replies": [{
      "url": "https://www.reddit.com/r/travel/comments/tripfixture/comment/reply1/",
      "summary": "A second traveler crossed the ridge using a shared taxi."
    }]
  }';
  story jsonb := '{
    "title": "A weekend around the ridge",
    "description": "An overnight rail journey followed by two days around the ridge.",
    "destination": "Kedarnath",
    "tags": ["rail", "ridge"]
  }';
  story_id uuid;
  initial_version integer;
begin
  select id into editor from profiles where username = 'trip_tales_reddit';
  if editor is null then
    editor := gen_random_uuid();
    insert into auth.users (id) values (editor);
    update profiles set username = 'trip_tales_reddit' where id = editor;
  end if;

  if import_reddit_story(editor, source, story) <> 'published' then
    raise exception 'First import should publish';
  end if;
  select post_id, content_version into strict story_id, initial_version
  from reddit_story_sources join posts on posts.id = post_id where thread_id = 'tripfixture';

  if import_reddit_story(editor, source, story) <> 'unchanged'
     or (select content_version from posts where id = story_id) <> initial_version then
    raise exception 'Identical imports should preserve the post revision';
  end if;
  if not exists (select 1 from posts where id = story_id and search_vector @@ to_tsquery('simple', 'taxi')) then
    raise exception 'Firsthand replies should be searchable';
  end if;
  if import_reddit_story(editor, source, story || '{"title":"Two days around the ridge"}') <> 'updated'
     or (select post_id from reddit_story_sources where thread_id = 'tripfixture') <> story_id then
    raise exception 'A changed summary should update the existing story';
  end if;
  if not has_column_privilege('anon', 'reddit_story_sources', 'url', 'select')
     or has_column_privilege('anon', 'reddit_story_sources', 'checked_on', 'select')
     or has_table_privilege('authenticated', 'reddit_story_sources', 'insert')
     or has_function_privilege('authenticated', 'import_reddit_story(uuid,jsonb,jsonb)', 'execute') then
    raise exception 'The public should only have read access to display fields';
  end if;
end $$;

set local role anon;
do $$
begin
  if not exists (
    select 1 from reddit_story_sources where url like '%/tripfixture/example/'
  ) then raise exception 'Published stories should have public attribution'; end if;
end $$;
reset role;

do $$
begin
  if not withdraw_reddit_story('tripfixture') or withdraw_reddit_story('tripfixture') then
    raise exception 'Withdrawal should be idempotent';
  end if;
  if exists (
    select 1 from community_feed(null, 'home', null, null, null, 0)
    where story_id = (select post_id from reddit_story_sources where thread_id = 'tripfixture')
  ) then raise exception 'Withdrawn story remains in feed'; end if;
end $$;

set local role anon;
do $$
begin
  if exists (
    select 1 from reddit_story_sources where url like '%/tripfixture/example/'
  ) then raise exception 'Withdrawn attribution should be private'; end if;
end $$;

reset role;
do $$
declare
  editor uuid;
  source jsonb;
  story jsonb;
begin
  select p.author_id, to_jsonb(s), to_jsonb(p) into strict editor, source, story
  from reddit_story_sources s join posts p on p.id = s.post_id
  where s.thread_id = 'tripfixture';
  if import_reddit_story(editor, source, story) <> 'withheld' then
    raise exception 'Routine import should not republish a withdrawn story';
  end if;
  if restore_reddit_story(editor, source, story) <> 'restored' then
    raise exception 'Explicit restore should republish the reviewed story';
  end if;
end $$;

rollback;
