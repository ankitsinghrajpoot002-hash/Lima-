-- Prep Buddy cloud schema. Supabase > SQL Editor > paste all > Run (once).
create table if not exists profiles(
 id uuid primary key references auth.users on delete cascade,
 username text unique not null check(username ~ '^[a-z0-9_]{3,20}$'),
 name text not null default '' check(length(name)<=40),
 avatar text not null default '' check(length(avatar)<=12000),
 cat text not null default 'Other' check(length(cat)<=20),
 exp int not null default 0, total_sec bigint not null default 0, week_sec int not null default 0,
 week_start date not null default date_trunc('week',now())::date,
 streak int not null default 0, live_sub text, live_until timestamptz, synced_at timestamptz not null default now());
create table if not exists groups(id uuid primary key default gen_random_uuid(), name text not null check(length(name) between 2 and 30), code text unique not null, owner uuid not null references profiles on delete cascade);
create table if not exists members(group_id uuid references groups on delete cascade, user_id uuid references profiles on delete cascade, primary key(group_id,user_id));
create table if not exists backups(user_id uuid primary key references auth.users on delete cascade, data jsonb not null check(pg_column_size(data)<3000000), updated_at timestamptz default now());
alter table profiles enable row level security; alter table groups enable row level security; alter table members enable row level security; alter table backups enable row level security;
drop policy if exists own_backup on backups;
create policy own_backup on backups for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
-- profiles, groups, members have no direct access: everything goes through the functions below
revoke all on profiles,groups,members from anon,authenticated;

create or replace function my_profile() returns profiles language sql security definer set search_path=public as $$select * from profiles where id=auth.uid()$$;
create or replace function save_profile(p_user text,p_name text,p_avatar text,p_cat text) returns void language plpgsql security definer set search_path=public as $$
begin if auth.uid() is null then raise exception 'Sign in first'; end if;
 insert into profiles(id,username,name,avatar,cat) values(auth.uid(),lower(p_user),left(p_name,40),p_avatar,left(p_cat,20))
 on conflict(id) do update set username=excluded.username,name=excluded.name,avatar=excluded.avatar,cat=excluded.cat;
exception when unique_violation then raise exception 'Username taken'; end $$;
-- anti-cheat: study time cannot grow faster than real time, EXP capped at 25/min (+400 slack)
create or replace function submit_stats(p_total bigint,p_exp int,p_streak int,p_week int) returns void language plpgsql security definer set search_path=public as $$
declare p profiles; gap bigint; mon date:=date_trunc('week',now())::date;
begin select * into p from profiles where id=auth.uid(); if not found then raise exception 'Create your profile first'; end if;
 gap:=extract(epoch from now()-p.synced_at)::bigint+120; if p.total_sec=0 and p.exp=0 then gap:=7200000; end if;
 p_total:=greatest(p_total,0); p_exp:=greatest(p_exp,0);
 if p_total-p.total_sec>gap or p_exp-p.exp>gap/60*25+400 then raise exception 'Stats rejected'; end if;
 if p.week_start<>mon then p.week_sec:=0; end if;
 update profiles set total_sec=p_total,exp=p_exp,streak=least(greatest(p_streak,0),9999),week_sec=least(greatest(p_week,0),p.week_sec+gap,p_total)::int,week_start=mon,synced_at=now() where id=auth.uid();
end $$;
create or replace function leaderboard(p_cat text,p_weekly boolean) returns table(pos bigint,username text,name text,avatar text,exp int,secs bigint,is_me boolean) language sql security definer set search_path=public as $$
select t.r,t.u,t.n,t.a,t.e,t.s,t.m from (select rank() over(order by case when p_weekly then week_sec else exp end desc) r,username u,name n,avatar a,exp e,(case when p_weekly then week_sec else total_sec end)::bigint s,(id=auth.uid()) m
 from profiles where (p_cat is null or cat=p_cat) and (not p_weekly or week_start=date_trunc('week',now())::date)) t where t.r<=50 or t.m order by t.r$$;
create or replace function create_group(p_name text) returns text language plpgsql security definer set search_path=public as $$
declare c text:=upper(substr(md5(random()::text||clock_timestamp()::text),1,6)); g uuid;
begin if (select count(*) from members where user_id=auth.uid())>=10 then raise exception 'Group limit reached'; end if;
 insert into groups(name,code,owner) values(left(p_name,30),c,auth.uid()) returning id into g; insert into members values(g,auth.uid()); return c; end $$;
create or replace function join_group(p_code text) returns void language plpgsql security definer set search_path=public as $$
declare g uuid; begin select id into g from groups where code=upper(trim(p_code)); if g is null then raise exception 'Invalid code'; end if;
 if (select count(*) from members where group_id=g)>=50 then raise exception 'Group full'; end if;
 insert into members values(g,auth.uid()) on conflict do nothing; end $$;
create or replace function leave_group(p_id uuid) returns void language sql security definer set search_path=public as $$delete from members where group_id=p_id and user_id=auth.uid()$$;
create or replace function group_board() returns table(gid uuid,gname text,code text,username text,name text,avatar text,week_sec int,streak int,live text,is_me boolean) language sql security definer set search_path=public as $$
select g.id,g.name,g.code,p.username,p.name,p.avatar,(case when p.week_start=date_trunc('week',now())::date then p.week_sec else 0 end),p.streak,(case when p.live_until>now() then p.live_sub end),(p.id=auth.uid())
 from members m join groups g on g.id=m.group_id join profiles p on p.id=m.user_id where m.group_id in(select group_id from members where user_id=auth.uid()) order by g.name$$;
create or replace function set_live(p_sub text) returns void language sql security definer set search_path=public as $$
update profiles set live_sub=left(p_sub,40),live_until=case when p_sub is null then null else now()+interval '3 hours' end where id=auth.uid()$$;
revoke all on all functions in schema public from public,anon;
grant execute on all functions in schema public to authenticated;
