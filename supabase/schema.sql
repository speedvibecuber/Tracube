-- Fresh Tracube installation, also usable on a self-hosted Supabase instance.
begin;
create schema if not exists tc_private;
revoke all on schema tc_private from public, anon, authenticated;
create table if not exists public.tracube_solves (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null check (id ~ '^(w|m)-[A-Za-z0-9_-]{1,100}$'),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=524288),
  edited bigint not null default 0 check (edited>=0),
  seq bigint generated always as identity,
  primary key (owner,id)
);
create unique index if not exists tracube_by_change on public.tracube_solves(owner,seq);
alter table public.tracube_solves enable row level security;
revoke all on public.tracube_solves from public, anon, authenticated;
grant select,insert(owner,id,payload,edited),update(owner,id,payload,edited) on public.tracube_solves to authenticated;
drop policy if exists my_solves on public.tracube_solves;
create policy my_solves on public.tracube_solves to authenticated
 using (owner=(select auth.uid()) and ((select auth.jwt())->'app_metadata'->>'tracube')='true')
 with check (owner=(select auth.uid()) and ((select auth.jwt())->'app_metadata'->>'tracube')='true');
create or replace function tc_private.check_change() returns trigger
 language plpgsql set search_path = '' as $$
begin
 if new.edited>extract(epoch from now())*1000+86400000 then raise exception 'Clock outside permitted range'; end if;
 if tg_op='UPDATE' then
   if old.owner<>new.owner or old.id<>new.id then raise exception 'Immutable key'; end if;
   if old.edited>=new.edited then return null; end if;
 end if;
 return new;
end $$;
drop trigger if exists tracube_guard on public.tracube_solves;
create trigger tracube_guard before insert or update on public.tracube_solves
 for each row execute function tc_private.check_change();

-- Only the provisioning function may consume a registration or recovery slot.
create table if not exists public.tracube_limits (
 bucket text primary key, start_at timestamptz not null default now(), uses int not null default 1
);
alter table public.tracube_limits enable row level security;
revoke all on public.tracube_limits from public,anon,authenticated;
grant all on public.tracube_limits to service_role;
create or replace function public.tracube_limit(bucket_id text) returns boolean language plpgsql set search_path='' as $$
declare hits int;
begin
 delete from public.tracube_limits where start_at < now() - interval '1 hour';
 insert into public.tracube_limits(bucket) values(bucket_id)
 on conflict (bucket) do update set uses=public.tracube_limits.uses+1 returning uses into hits;
 return hits<=10;
end $$;
revoke execute on function public.tracube_limit(text) from public,anon,authenticated;
grant execute on function public.tracube_limit(text) to service_role;
commit;
