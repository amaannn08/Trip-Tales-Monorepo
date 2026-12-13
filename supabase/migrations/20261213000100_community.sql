alter table profiles add column username text unique check(username ~ '^[a-z0-9_]{3,30}$'),
 add column bio text default '', add column avatar_url text, add column joined_at timestamptz default now();

create table communities(
 slug text primary key check(slug ~ '^[a-z0-9_]{2,40}$'), name text not null,
 description text not null default '', rules text not null default '', owner_id uuid references profiles on delete set null,
 restricted boolean default false, created_at timestamptz default now()
);
insert into communities(slug,name,description) values
 ('indiatravel','IndiaTravel','Routes, questions and stories across India'),
 ('himachal','Himachal','Trails, hill towns and mountain roads'),
 ('goa','Goa','Beaches, food and the quieter side of Goa'),
 ('solotravel','SoloTravel','Advice for travelling independently'),
 ('budgettravel','BudgetTravel','Honest expenses and affordable ideas'),
 ('backpacking','Backpacking','Hostels, hikes and travelling light'),
 ('internationaltravel','InternationalTravel','Beyond borders'),
 ('travelphotography','TravelPhotography','Share the world through your lens');
create table members(
 community text references communities on delete cascade,user_id uuid references profiles on delete cascade,
 role text not null default 'member' check(role in ('member','moderator','owner','banned')),
 primary key(community,user_id)
);
alter table posts add column community text references communities on delete set null,
 add column post_type text not null default 'Experience',add column flair text,
 add column extras jsonb not null default '{}', add column pinned boolean default false,
 add column locked boolean default false, add column removed boolean not null default false;
create index community_posts on posts(community,published_at desc);
alter policy read_stories on posts using ((status='published' and not removed) or author_id=(select auth.uid()));
create table preferences(user_id uuid primary key references profiles on delete cascade,settings jsonb not null default '{}');
create table relationships(user_id uuid references profiles on delete cascade,kind text not null,target text not null,
 primary key(user_id,kind,target));
create table comments(
 id uuid primary key default gen_random_uuid(),author_id uuid not null references profiles on delete cascade,
 post_id uuid not null references posts on delete cascade,body text not null check(char_length(body)<=4000),
 parent_id uuid, depth int not null default 0 check(depth between 0 and 32),deleted boolean default false,
 created_at timestamptz default now(),unique(id,post_id),
 foreign key(parent_id,post_id) references comments(id,post_id) on delete cascade
);
create index comment_thread on comments(post_id,created_at);
create table post_votes(user_id uuid references profiles on delete cascade,post_id uuid references posts on delete cascade,
 value smallint not null check(value in (-1,1)),primary key(post_id,user_id));
create table comment_votes(user_id uuid references profiles on delete cascade,comment_id uuid references comments on delete cascade,
 value smallint not null check(value in (-1,1)),primary key(comment_id,user_id));
create table poll_votes(user_id uuid references profiles on delete cascade,post_id uuid references posts on delete cascade,
 choice int not null check(choice between 0 and 5),primary key(post_id,user_id));
create table bookmarks(user_id uuid references profiles on delete cascade,post_id uuid references posts on delete cascade,
 collection text default 'Saved', created_at timestamptz default now(),primary key(user_id,post_id));
create table notifications(id uuid primary key default gen_random_uuid(),user_id uuid references profiles on delete cascade,
 message text not null, href text not null,seen boolean default false,created_at timestamptz default now());
create index personal_alerts on notifications(user_id,created_at desc);
create table reports(id uuid primary key default gen_random_uuid(),reporter uuid references profiles on delete set null,
 post_id uuid references posts on delete cascade,comment_id uuid,reason text not null,decision text,reviewer uuid references profiles on delete set null,
 created_at timestamptz default now(),foreign key(comment_id,post_id) references comments(id,post_id) on delete cascade);
create table audit_events(id uuid primary key default gen_random_uuid(),actor uuid references profiles on delete set null,action text,target text,created_at timestamptz default now());
create table conversations(id uuid primary key default gen_random_uuid(),user_id uuid references profiles on delete cascade,
 title text,created_at timestamptz default now());
create table messages(id uuid primary key default gen_random_uuid(),conversation_id uuid references conversations on delete cascade,
 role text not null,body text not null,sources jsonb default '[]',feedback int,created_at timestamptz default now());
create table itineraries(id uuid primary key default gen_random_uuid(),owner_id uuid references profiles on delete cascade,
 plan jsonb not null,version integer not null default 1,share_id uuid unique,updated_at timestamptz default now());
create table itinerary_members(itinerary_id uuid references itineraries on delete cascade,user_id uuid references profiles on delete cascade,
 role text check(role in ('viewer','editor')),primary key(itinerary_id,user_id));
create table itinerary_versions(itinerary_id uuid references itineraries on delete cascade,version int,plan jsonb,primary key(itinerary_id,version));
create function archive_plan() returns trigger language plpgsql set search_path=public as $$
begin
 insert into itinerary_versions values(old.id,old.version,old.plan);
 new.version=old.version+1;
 new.updated_at=now();
 return new;
end $$;
create trigger history before update of plan on itineraries for each row execute function archive_plan();

do $$
declare t text;
begin
 foreach t in array array['communities','members','preferences','relationships','comments','post_votes','comment_votes','poll_votes','bookmarks','notifications','reports','audit_events','conversations','messages','itineraries','itinerary_members','itinerary_versions'] loop
 execute format('alter table %I enable row level security',t);
 execute format('revoke all on %I from public,anon,authenticated',t);
 execute format('grant all on %I to service_role',t);
 end loop;
end $$;
grant select on notifications,itineraries to authenticated;
create policy private_events on notifications for select to authenticated using(user_id=auth.uid());
create policy owned_plans on itineraries for select to authenticated using(owner_id=auth.uid());
alter publication supabase_realtime add table notifications,itineraries;
create function guard_community() returns trigger language plpgsql set search_path=public as $$
declare membership text;
begin
 if new.removed then new.status='draft'; end if;
 if new.community is distinct from old.community then new.pinned=false; end if;
 if new.status='published' and new.community is not null then
 select role into membership from members where community=new.community and user_id=new.author_id;
 if membership='banned' or (membership is null and (select restricted from communities where slug=new.community)) then
 raise exception 'Membership required' using errcode='42501';
 end if;
 end if;
 return new;
end $$;
create trigger check_community before insert or update on posts for each row execute function guard_community();
create function clear_poll() returns trigger language plpgsql set search_path=public as $$
begin
 if new.extras->'options' is distinct from old.extras->'options' or new.post_type<>old.post_type then delete from poll_votes where post_id=new.id; end if;
 return new;
end $$;
create trigger reset_poll after update of extras,post_type on posts for each row execute function clear_poll();
