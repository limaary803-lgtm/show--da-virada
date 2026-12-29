create table if not exists role_virada_private.rehearsal (
 token uuid primary key, slot integer unique not null check(slot between 8 and 10199),
 handle text unique not null check(handle ~ '^@[a-z0-9_.]{1,30}$'),
 model text not null, gender text not null, helmet text not null, color text not null,
 passenger text not null, passenger_helmet text not null, bike_trim integer not null default 0,
 appearance jsonb not null default '{}'::jsonb,
 entered_at timestamptz not null default now(), last_seen timestamptz not null default now()
);
alter table role_virada_private.rehearsal enable row level security;
revoke all on role_virada_private.rehearsal from public,anon,authenticated;
create index if not exists rehearsal_last_seen on role_virada_private.rehearsal(last_seen);
create or replace function role_virada_private.rehearsal_gateway(op text,args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare 
 now_at timestamptz:=clock_timestamp(); t uuid; a role_virada_private.rehearsal%rowtype;
 h text; m text; g text; hel text; col text; p text; ph text; candidate integer; i integer; bt integer; look jsonb;
 rows_json jsonb; epoch timestamptz; admin boolean:=false; after_slot int:=-1;
begin
 if auth.uid() is not null then select exists(select 1 from public.role_motos_admin where user_id=auth.uid()) into admin; end if;
 if coalesce(args->>'token','') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
 t:=(args->>'token')::uuid; select * into a from role_virada_private.rehearsal where token=t;
 end if;
 if op='join' then
 if t is null then return jsonb_build_object('ok',false,'error','Sessão inválida.'); end if;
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
  if h !~ '^@[a-z0-9_.]{1,30}$' or m is null or m not in ('pop','titan','biz','bros','crosser','lander','ybr','cb300','cbr650','cf400','tenere','africa','s1000','xre','cb500x','moped','touring3d','sport3d','cross3d','scooter3d','cg125','hayabusa','delivery') or g is null or g not in ('male','female') or hel is null or hel not in ('sanmarino','sl2','norisk','tcross','competicao','none','integral3d') or col is null or col !~ '^[0-9a-f]{6}$' or p is null or p not in ('none','male','female') or ph is null or ph not in ('sanmarino','sl2','norisk','tcross','competicao','none','integral3d') then return jsonb_build_object('ok',false,'error','Revise suas escolhas.');end if;

 if m='delivery' then p:='none';end if;
 if a.token is not null then
   if a.handle<>h then return jsonb_build_object('ok',false,'error','Este aparelho já entrou com '||a.handle||'. Use o mesmo arroba.');end if;
   update role_virada_private.rehearsal set model=m,gender=g,helmet=hel,color=col,passenger=p,passenger_helmet=ph,bike_trim=bt,appearance=look,last_seen=now_at where token=t returning * into a;
 else
   if exists(select 1 from role_virada_private.rehearsal where handle=h) then return jsonb_build_object('ok',false,'error','Este arroba já está no comboio.');end if;
   for i in 1..30 loop
    candidate:=8+floor(random()*10192)::int;
    insert into role_virada_private.rehearsal(token,slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance,last_seen) values(t,candidate,h,m,g,hel,col,p,ph,bt,look,now_at) on conflict do nothing returning * into a;
    exit when a.token is not null;
   end loop;
   if a.token is null then
    select v into candidate from generate_series(8,10199) v where not exists(select 1 from role_virada_private.rehearsal where slot=v) limit 1;
    if candidate is not null then insert into role_virada_private.rehearsal(token,slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance,last_seen) values(t,candidate,h,m,g,hel,col,p,ph,bt,look,now_at) on conflict do nothing returning * into a;end if;
   end if;
 end if;
 if a.token is null then return jsonb_build_object('ok',false,'error','Arroba já utilizado ou comboio lotado.');end if;
 select min(entered_at) into epoch from role_virada_private.rehearsal;
 return jsonb_build_object('ok',true,'entry',to_jsonb(a)-'token'-'last_seen','epoch',epoch,'now',now_at);
 end if;
 if op='roster' then
 if a.token is null and not admin then return jsonb_build_object('ok',false,'error','Entre no teste primeiro.');end if;
 if coalesce(args->>'after','') ~ '^-?[0-9]{1,5}$' then after_slot:=greatest(-1,least(10199,(args->>'after')::int));end if;
 if a.token is not null and after_slot=-1 then update role_virada_private.rehearsal set last_seen=now_at where token=t;end if;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into rows_json from(select slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance, last_seen>now_at-interval '80 seconds' as online from role_virada_private.rehearsal where slot>after_slot order by slot limit 1000)x;
 return jsonb_build_object('ok',true,'rows',rows_json);
 end if;
 return jsonb_build_object('ok',false,'error','Operação desconhecida.');
end $$;
revoke all on function role_virada_private.rehearsal_gateway(text,jsonb) from public,anon,authenticated;
grant execute on function role_virada_private.rehearsal_gateway(text,jsonb) to anon,authenticated;
create or replace function public.role_virada_rehearsal_v1(op text,args jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.rehearsal_gateway(op,args)$$;
revoke all on function public.role_virada_rehearsal_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.role_virada_rehearsal_v1(text,jsonb) to anon,authenticated;
