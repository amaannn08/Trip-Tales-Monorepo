create extension if not exists vector with schema extensions;
create extension if not exists pg_trgm with schema extensions;
set search_path = public, extensions;
create table profiles (
 id uuid primary key references auth.users on delete cascade,
 display_name text not null default 'Traveller'
);
create function public.create_traveller() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id) values(new.id) on conflict do nothing;
 return new;
end $$;
create trigger traveller_created after insert on auth.users for each row execute function create_traveller();
insert into profiles(id) select id from auth.users on conflict do nothing;

create table posts (
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references profiles on delete cascade,
 title text not null default '', destination text not null default '', description text not null default '',
 origin text, start_date date, end_date date, duration_days integer check(duration_days>0),
 budget_per_person numeric check(budget_per_person>=0), currency text not null default 'INR',
 travel_group text, transport_modes text[] not null default '{}', rating numeric check(rating between 1 and 5),
 recommendations text, things_to_avoid text, tags text[] not null default '{}',
 status text not null default 'draft' check(status in ('draft','published')),
 content_version integer not null default 1, published_at timestamptz,
 created_at timestamptz default now() not null, updated_at timestamptz default now() not null,
 search_vector tsvector, search_text text,
 check(end_date>=start_date), check(cardinality(tags)<=10),
 check(status='draft' or (length(trim(title)) between 5 and 150 and length(trim(destination)) between 2 and 120 and length(trim(description)) between 30 and 15000))
);
create table post_media (
 id uuid primary key default gen_random_uuid(), post_id uuid not null references posts on delete cascade,
 path text unique not null, position int not null check(position between 0 and 7),
 unique(post_id,position) deferrable initially deferred
);
create table embedding_jobs (
 post_id uuid primary key references posts on delete cascade, version integer not null,
 attempts integer default 0 not null, available_at timestamptz default now() not null
);
create table post_embeddings (
 post_id uuid references posts on delete cascade, version integer not null, model text not null,
 chunk integer, embedding vector(384) not null, primary key(post_id,chunk)
);
create table media_cleanup(path text primary key, available_at timestamptz not null default now());
alter table profiles enable row level security;
alter table posts enable row level security;
alter table post_media enable row level security;
alter table post_embeddings enable row level security;
alter table embedding_jobs enable row level security;
alter table media_cleanup enable row level security;
revoke all on profiles,posts,post_media,post_embeddings,embedding_jobs,media_cleanup from public,anon,authenticated;
grant select on profiles,posts,post_media to authenticated,anon;
grant all on profiles,posts,post_media,post_embeddings,embedding_jobs,media_cleanup to service_role;
create policy read_authors on profiles for select using(true);
create policy read_stories on posts for select using(status='published' or author_id=(select auth.uid()));
create policy read_photos on post_media for select using(exists(select 1 from posts where id=post_id));
create index posts_author on posts(author_id,updated_at desc);
create index posts_recent on posts(published_at desc,id) where status='published';
create index posts_budget on posts(currency,budget_per_person);
create index posts_duration on posts(duration_days);
create index posts_keywords on posts using gin(search_vector);
create index posts_title on posts using gin(lower(title) gin_trgm_ops);
create index posts_destination on posts using gin(lower(destination) gin_trgm_ops);
create index posts_tags on posts using gin(tags);

create function prepare_story() returns trigger language plpgsql as $$
begin
 new.updated_at=now();
 if tg_op='UPDATE' then new.content_version=old.content_version+1; end if;
 if new.status='draft' then new.published_at=null;
 elsif new.published_at is null then new.published_at=now(); end if;
 new.search_text=lower(concat_ws(' ',new.title,new.destination,array_to_string(new.tags,' '),new.origin,new.recommendations,new.description,new.things_to_avoid,new.travel_group,array_to_string(new.transport_modes,' ')));
 new.search_vector=setweight(to_tsvector('simple',concat_ws(' ',new.title,new.destination,array_to_string(new.tags,' '))),'A') ||
 setweight(to_tsvector('simple',concat_ws(' ',new.origin,new.recommendations,new.travel_group,array_to_string(new.transport_modes,' '))),'B') ||
 setweight(to_tsvector('simple',concat_ws(' ',new.description,new.things_to_avoid)),'C');
 return new;
end $$;
create trigger prepare_post before insert or update on posts for each row execute function prepare_story();
create function enqueue_story() returns trigger language plpgsql as $$
begin
 if tg_op='UPDATE' and new.status=old.status and new.search_text=old.search_text then
 update post_embeddings set version=new.content_version where post_id=new.id;
 update embedding_jobs set version=new.content_version where post_id=new.id;
 return new;
 end if;
 delete from post_embeddings where post_id=new.id;
 delete from embedding_jobs where post_id=new.id;
 if new.status='published' then insert into embedding_jobs(post_id,version) values(new.id,new.content_version); end if;
 return new;
end $$;
create trigger index_story after insert or update on posts for each row execute function enqueue_story();

create function claim_story() returns setof posts language sql as $$
 with job as (select post_id from embedding_jobs where available_at<=now() and attempts<5 order by available_at limit 1 for update skip locked),
 claimed as (update embedding_jobs j set attempts=attempts+1,available_at=now()+interval '2 minutes'*power(2,attempts)
 from job where j.post_id=job.post_id returning j.post_id)
 select p.* from posts p join claimed c on p.id=c.post_id where p.status='published'
$$;
create function finish_story(story uuid, revision int, encoder text, vectors jsonb) returns boolean language plpgsql as $$
begin
 perform 1 from posts where id=story and status='published' and content_version=revision for update;
 if not found then return false; end if;
 delete from embedding_jobs where post_id=story and version=revision;
 if not found then return false; end if;
 insert into post_embeddings select story,revision,encoder,ordinality,value::text::extensions.vector from jsonb_array_elements(vectors) with ordinality;
 return true;
end $$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('post-media','post-media',false,10485760,array['image/jpeg','image/png','image/webp']);
create function retire_media() returns trigger language plpgsql as $$
begin
 insert into media_cleanup(path) values(old.path) on conflict do nothing;
 return old;
end $$;
create trigger retire_photo after delete on post_media for each row execute function retire_media();
create function add_photo(story uuid, owner_id uuid, object_path text) returns post_media language plpgsql as $$
declare photo post_media;
begin
 perform 1 from posts where id=story and author_id=owner_id for update;
 if not found then raise exception 'Invalid post'; end if;
 insert into post_media(post_id,path,position) select story,object_path,min(i) from generate_series(0,7) i
 where not exists(select 1 from post_media where post_id=story and position=i) returning * into photo;
 delete from media_cleanup where path=object_path;
 return photo;
end $$;
create function order_photos(story uuid, owner_id uuid, ids uuid[]) returns void language plpgsql as $$
begin
 perform 1 from posts where id=story and author_id=owner_id for update;
 if not found or cardinality(ids)<>(select count(*) from post_media where post_id=story) then raise exception 'Invalid gallery'; end if;
 update post_media set position=array_position(ids,id)-1 where post_id=story;
end $$;
revoke execute on function claim_story(),finish_story(uuid,int,text,jsonb),add_photo(uuid,uuid,text),order_photos(uuid,uuid,uuid[]) from public,anon,authenticated;
grant execute on function claim_story(),finish_story(uuid,int,text,jsonb),add_photo(uuid,uuid,text),order_photos(uuid,uuid,uuid[]) to service_role;
