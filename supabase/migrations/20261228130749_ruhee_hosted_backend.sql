-- Ruhee Pharma hosted data. The public API has no direct table access.
create table public.rp_records (
  kind text not null check(kind in ('product','category','staff','request','partner','inquiry','document','shipment','content','outbox','audit')),
  id text not null, record jsonb not null check(jsonb_typeof(record)='object'),
  created timestamptz not null default now(), updated timestamptz not null default now(),
  primary key(kind,id)
);
create index rp_records_kind_updated on public.rp_records(kind,updated desc);
create table public.rp_website (
  singleton integer primary key check(singleton=1), draft jsonb not null, published jsonb not null,
  draft_revision integer not null default 0, published_revision integer not null default 0,
  updated timestamptz not null default now()
);
create table public.rp_revisions (
  revision integer primary key, record jsonb not null, at timestamptz not null default now(), actor text not null
);
create table public.rp_stock (
  product text primary key, qty bigint not null default 0 check(qty>=0), n integer not null default 0
);
create table public.rp_movements (
  id bigint generated always as identity primary key, product text not null, delta integer not null, reason text not null, actor text not null, at timestamptz not null default now()
);
create index rp_movements_product_at on public.rp_movements(product,at desc);
create table public.rp_limits (
  key text primary key, bucket bigint not null, hits integer not null
);
alter table public.rp_records enable row level security;
alter table public.rp_website enable row level security;
alter table public.rp_revisions enable row level security;
alter table public.rp_stock enable row level security;
alter table public.rp_movements enable row level security;
alter table public.rp_limits enable row level security;
revoke all on public.rp_records,public.rp_website,public.rp_revisions,public.rp_stock,public.rp_movements,public.rp_limits from anon,authenticated;
grant select,insert,update,delete on public.rp_records,public.rp_website,public.rp_revisions,public.rp_stock,public.rp_movements,public.rp_limits to service_role;
grant usage,select on sequence public.rp_movements_id_seq to service_role;
-- Transactional draft/publish and rollback preparation. Only the server role can invoke.
create function public.rp_change_website(p_action text,p_revision integer,p_config jsonb,p_from integer,p_actor text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r public.rp_website%rowtype; previous jsonb; next_version integer;
begin
 select * into r from public.rp_website where singleton=1 for update;
 if r.draft_revision<>p_revision then return jsonb_build_object('error','Another edit was saved. Reload before saving again.','status',409); end if;
 if p_action='save' then
   update public.rp_website set draft=p_config,draft_revision=draft_revision+1,updated=now() where singleton=1;
 elsif p_action='publish' then
   next_version:=r.published_revision+1;
   insert into public.rp_revisions(revision,record,actor) values(next_version,r.draft,p_actor);
   update public.rp_website set published=draft,published_revision=next_version,draft_revision=draft_revision+1,updated=now() where singleton=1;
 elsif p_action='restore' then
   select record into previous from public.rp_revisions where revision=p_from;
   if previous is null then return jsonb_build_object('error','Revision not found','status',404); end if;
   update public.rp_website set draft=previous,draft_revision=draft_revision+1,updated=now() where singleton=1;
 else return jsonb_build_object('error','Unknown action','status',400); end if;
 insert into public.rp_records(kind,id,record) values('audit',gen_random_uuid()::text,jsonb_build_object('at',now(),'action','website_'||p_action,'target',p_actor));
 return jsonb_build_object('ok',true);
end; $$;
revoke execute on function public.rp_change_website(text,integer,jsonb,integer,text) from public,anon,authenticated;
grant execute on function public.rp_change_website(text,integer,jsonb,integer,text) to service_role;
create function public.rp_adjust_stock(p_product text,p_delta integer,p_reason text,p_actor text) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r public.rp_stock%rowtype;
begin
 if not exists(select 1 from public.rp_records where kind='product' and id=p_product and coalesce((record->>'archived')::boolean,false)=false) then return jsonb_build_object('error','Invalid product','status',400); end if;
 insert into public.rp_stock(product) values(p_product) on conflict do nothing;
 select * into r from public.rp_stock where product=p_product for update;
 if r.qty+p_delta<0 or p_delta=0 or abs(p_delta::bigint)>1000000 then return jsonb_build_object('error','Invalid adjustment or insufficient inventory','status',400); end if;
 update public.rp_stock set qty=qty+p_delta,n=n+1 where product=p_product returning * into r;
 insert into public.rp_movements(product,delta,reason,actor) values(p_product,p_delta,p_reason,p_actor);
 insert into public.rp_records(kind,id,record) values('audit',gen_random_uuid()::text,jsonb_build_object('at',now(),'action','stock_adjustment','target',p_product));
 return jsonb_build_object('quantity',r.qty);
end; $$;
revoke execute on function public.rp_adjust_stock(text,integer,text,text) from public,anon,authenticated;
grant execute on function public.rp_adjust_stock(text,integer,text,text) to service_role;
create function public.rp_rate(p_key text,p_bucket bigint,p_max integer) returns boolean
language plpgsql security invoker set search_path='' as $$
declare n integer;
begin
 insert into public.rp_limits(key,bucket,hits) values(p_key,p_bucket,1)
 on conflict(key) do update set bucket=excluded.bucket,hits=case when rp_limits.bucket=excluded.bucket then rp_limits.hits+1 else 1 end returning hits into n;
 return n<=p_max;
end; $$;
revoke execute on function public.rp_rate(text,bigint,integer) from public,anon,authenticated;
grant execute on function public.rp_rate(text,bigint,integer) to service_role;
-- Approved image files are public; writes go only through the authorized API.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('ruhee-media','ruhee-media',true,2000000,array['image/png','image/jpeg','image/webp'])
on conflict(id) do nothing;
