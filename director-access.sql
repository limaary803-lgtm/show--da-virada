create table role_virada_private.director_access_v1 (
 digest bytea primary key, expires_at timestamptz not null, enabled boolean not null default true
);
alter table role_virada_private.director_access_v1 enable row level security;
revoke all on role_virada_private.director_access_v1 from public,anon,authenticated;
create function role_virada_private.director_authorized(args jsonb) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.role_motos_admin where user_id=auth.uid())
 or exists(select 1 from role_virada_private.director_access_v1 where enabled and expires_at>now() and coalesce(args->>'access','') ~ '^[A-Za-z0-9_-]{43}$' and digest=pg_catalog.sha256(pg_catalog.convert_to(args->>'access','UTF8')))
$$;
revoke all on function role_virada_private.director_authorized(jsonb) from public,anon,authenticated;
create or replace function role_virada_private.director_gateway(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m text:=args->>'mode'; r public.role_ride_gate_v1%rowtype; c bigint:=0; after_slot int:=-1; rows jsonb; n timestamptz:=clock_timestamp(); begin
 if m is null or m not in ('test','official') then return jsonb_build_object('ok',false,'error','Modo inválido.');end if;
 if op='status' then select * into r from public.role_ride_gate_v1 where mode=m;return jsonb_build_object('ok',true,'gate',to_jsonb(r),'now',n);end if;
 if not role_virada_private.director_authorized(args) then return jsonb_build_object('ok',false,'error','Acesso exclusivo do organizador.');end if;
 if op='authorize' then return jsonb_build_object('ok',true);end if;
 if op='roster' then
  if coalesce(args->>'after','') ~ '^-?[0-9]{1,5}$' then after_slot:=greatest(-1,least(10199,(args->>'after')::int));end if;
  if m='test' then
   select coalesce(jsonb_agg(to_jsonb(x) order by x.slot),'[]'::jsonb) into rows from(select slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance,last_seen>n-interval '80 seconds' as online from role_virada_private.rehearsal where slot>after_slot order by slot limit 1000)x;
  else
   select coalesce(jsonb_agg(to_jsonb(x) order by x.slot),'[]'::jsonb) into rows from(select slot,handle,model,gender,helmet,color,passenger,passenger_helmet,bike_trim,appearance,entered_at from role_virada_private.admissions where slot>after_slot order by slot limit 1000)x;
  end if;
  return jsonb_build_object('ok',true,'rows',rows);
 end if;
 if op='start' then update public.role_ride_gate_v1 set started_at=n+interval '5 seconds',revision=revision+1 where mode=m and started_at is null returning * into r;
 elsif op='reset' and m='test' then update public.role_ride_gate_v1 set started_at=null,revision=revision+1 where mode=m returning * into r;
 elsif op='activity' then
  if coalesce(args->>'after','') ~ '^[0-9]{1,16}$' then c:=(args->>'after')::bigint;end if;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]'::jsonb) into rows from (select id,slot,handle,action,created_at from role_virada_private.ride_activity where id>c order by id limit 200)x;
  return jsonb_build_object('ok',true,'rows',rows);
 else return jsonb_build_object('ok',false,'error','Operação inválida.');end if;
 if r.mode is null then select * into r from public.role_ride_gate_v1 where mode=m;end if;
 return jsonb_build_object('ok',true,'gate',to_jsonb(r),'now',n);
end $$;
