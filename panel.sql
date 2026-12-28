create schema if not exists role_virada_private;
revoke all on schema role_virada_private from public,anon,authenticated;
create table if not exists role_virada_private.gate (
 id integer primary key check(id=1), activated_at timestamptz
);
insert into role_virada_private.gate(id) values(1) on conflict do nothing;
create table if not exists role_virada_private.admissions (
 token uuid primary key, slot integer unique not null check(slot between 2 and 10199),
 handle text unique not null check(handle ~ '^@[a-z0-9_.]{1,30}$'),
 model text not null, gender text not null, helmet text not null, color text not null,
 passenger text not null, passenger_helmet text not null, bike_trim integer not null default 0 check (bike_trim between 0 and 7),
 entered_at timestamptz not null default now()
);
alter table role_virada_private.gate enable row level security;
alter table role_virada_private.admissions enable row level security;
revoke all on all tables in schema role_virada_private from public,anon,authenticated;
alter table role_virada_private.admissions add column if not exists appearance jsonb not null default '{}'::jsonb check(jsonb_typeof(appearance)='object');
create or replace function role_virada_private.gateway(op text, args jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 now_at timestamptz:=clock_timestamp(); activated timestamptz;
 admin boolean:=false; t uuid; a role_virada_private.admissions%rowtype;
 h text; m text; g text; hel text; col text; p text; ph text; candidate integer; i integer; bt integer; look jsonb;
 valid_session boolean:=false; rows_json jsonb;
begin
 select activated_at into activated from role_virada_private.gate where id=1;
 if auth.uid() is not null then select exists(select 1 from public.role_motos_admin where user_id=auth.uid()) into admin; end if;
 if coalesce(args->>'token','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
  t:=(args->>'token')::uuid;select * into a from role_virada_private.admissions where token=t;valid_session:=a.token is not null and a.entered_at+interval '40 minutes'>now_at;
 end if;
 if op='status' then return jsonb_build_object('mode',case when activated is null then 'test' else 'official' end,'admin',admin,'activated_at',activated,'now',now_at,'state',case when a.token is null then 'new' when valid_session then 'active' else 'expired' end,'entry',case when a.token is not null then to_jsonb(a)-'token' else null end);end if;
 if op='activate' then
  if not admin then return jsonb_build_object('ok',false,'error','Acesso administrativo necessário.');end if;
  if (now_at at time zone 'America/Sao_Paulo')::date <> date '2027-01-01' then return jsonb_build_object('ok',false,'error','A liberação oficial está programada para 1º de janeiro.');end if;
  update role_virada_private.gate set activated_at=now_at where id=1 and activated_at is null;
  return jsonb_build_object('ok',true);
 end if;
 if op='join' then
  if activated is null then return jsonb_build_object('ok',false,'error','Evento oficial ainda não liberado.');end if;
  if t is null then return jsonb_build_object('ok',false,'error','Sessão inválida.');end if;
  if a.token is not null then return jsonb_build_object('ok',valid_session,'error',case when not valid_session then 'Seu passeio de 40 minutos terminou.' else null end,'entry',to_jsonb(a)-'token','now',now_at);end if;
  if coalesce(args->>'bike_trim','0') !~ '^[0-7]$' then return jsonb_build_object('ok',false,'error','Personalização inválida.');end if;bt:=coalesce(args->>'bike_trim','0')::int;
  look:=coalesce(args->'appearance','{}'::jsonb);
  if jsonb_typeof(look)<>'object' or length(look::text)>1200 then return jsonb_build_object('ok',false,'error','Visual inválido.');end if;
  if exists(select 1 from jsonb_each_text(look) as kv(k,v) where not coalesce(
   case when k in ('bike_color','top_color','passenger_top_color','passenger_color') then v in ('default','252a30','f4f0e5','286cdf','ed4537','e9ad31','2b967b','ad536b')
   when k in ('top','passenger_top') then v in ('jacket','tee','hoodie')
   when k in ('bottom','passenger_bottom') then v in ('jeans','legging','short')
   when k in ('shoes','passenger_shoes') then v in ('sneakers','boots')
   when k in ('helmet_design','passenger_helmet_design') then v in ('stripe','solid','bolt') else false end,false)) then return jsonb_build_object('ok',false,'error','Visual inválido.');end if;
  h:=lower(trim(coalesce(args->>'handle','')));m:=args->>'model';g:=args->>'gender';hel:=args->>'helmet';col:=args->>'color';p:=args->>'passenger';ph:=args->>'passenger_helmet';
  if h !~ '^@[a-z0-9_.]{1,30}$' or m is null or m not in ('pop','titan','biz','bros','crosser','lander','ybr','cb300','cbr650','cf400','tenere','africa','s1000','xre','cb500x') or g is null or g not in ('male','female') or hel is null or hel not in ('sanmarino','sl2','norisk','tcross','competicao','none') or col is null or col !~ '^[0-9a-f]{6}$' or p is null or p not in ('none','male','female') or ph is null or ph not in ('sanmarino','sl2','norisk','tcross','competicao','none') then return jsonb_build_object('ok',false,'error','Revise suas escolhas.');end if;
  if exists(select 1 from role_virada_private.admissions where handle=h) then return jsonb_build_object('ok',false,'error','Este arroba já utilizou uma vaga.');end if;
  for i in 1..24 loop
    candidate:=2+floor(random()*10198)::int;
    insert into role_virada_private.admissions(token,slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance) values(t,candidate,h,m,g,hel,col,p,ph,bt,look) on conflict do nothing returning * into a;
    exit when a.token is not null;
  end loop;
  if a.token is null then
    select v into candidate from generate_series(2,10199) v where not exists(select 1 from role_virada_private.admissions where slot=v) limit 1;
    if candidate is not null then insert into role_virada_private.admissions(token,slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance) values(t,candidate,h,m,g,hel,col,p,ph,bt,look) on conflict do nothing returning * into a;end if;
  end if;
  if a.token is null then return jsonb_build_object('ok',false,'error','Vaga indisponível ou arroba já utilizado.');end if;
  return jsonb_build_object('ok',true,'entry',to_jsonb(a)-'token','now',clock_timestamp());
 end if;
 if op='roster' then
  if not(admin or valid_session) then return jsonb_build_object('ok',false,'error','Seu acesso terminou.');end if;
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows_json from(select slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance,entered_at from role_virada_private.admissions where slot>greatest(-1,least(10199,coalesce((args->>'after')::int,-1))) order by slot limit 1000)x;
  return jsonb_build_object('ok',true,'rows',rows_json);
 end if;
 return jsonb_build_object('ok',false,'error','Operação desconhecida.');
end $$;
revoke all on function role_virada_private.gateway(text,jsonb) from public,anon,authenticated;
grant usage on schema role_virada_private to anon,authenticated;
grant execute on function role_virada_private.gateway(text,jsonb) to anon,authenticated;
create or replace function public.role_virada_panel_v2(op text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.gateway(op,args)$$;
revoke all on function public.role_virada_panel_v2(text,jsonb) from public;
grant execute on function public.role_virada_panel_v2(text,jsonb) to anon,authenticated;
