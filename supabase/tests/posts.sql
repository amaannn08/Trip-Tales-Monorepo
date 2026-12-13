-- Local integration checks. All writes, including the test user, are rolled back.
begin;
set local search_path = public,extensions;
do $$
declare
  author uuid := gen_random_uuid();
  story uuid;
  job posts;
  vec jsonb := jsonb_build_array(to_jsonb(array_fill(0.05,array[384])));
begin
  insert into auth.users(id) values(author);
  insert into posts(author_id,title,destination,description,tags)
  values(author,'Tea gardens','Munnar','We spent our anniversary hiking among the tea plantations.',array['tea']) returning id into story;
  assert not exists(select from find_stories('{"q":"Munnar"}') where story_id=story);
  update posts set status='published' where id=story;
  update embedding_jobs set available_at=now()+interval '1 hour' where post_id<>story;
  select * into job from claim_story();
  assert job.id=story;
  assert not exists(select from claim_story());
  update posts set title='Plantation trails' where id=story;
  assert not finish_story(story,job.content_version,'multilingual-e5-small-v1',vec);
  select * into job from claim_story();
  assert finish_story(story,job.content_version,'multilingual-e5-small-v1',vec);
  assert not finish_story(story,job.content_version,'multilingual-e5-small-v1',vec);
  assert exists(select from find_stories('{"q":"Munnar","tag":"tea"}') where story_id=story);
  assert not exists(select from find_stories('{"maxBudget":10000}') where story_id=story);
  update posts set status='draft' where id=story;
  assert not exists(select from post_embeddings where post_id=story);
  assert not exists(select from embedding_jobs where post_id=story);
  assert not has_table_privilege('anon','posts','insert');
  assert not has_table_privilege('authenticated','posts','update');
  assert not has_table_privilege('anon','post_embeddings','select');
end $$;
set local role anon;
do $$ begin assert not exists(select from posts where status='draft'); end $$;
rollback;
