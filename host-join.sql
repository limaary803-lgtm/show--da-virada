create or replace function role_virada_private.host_join_v2(args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare tok uuid; result jsonb;
begin
 if not role_virada_private.director_authorized(args) then return jsonb_build_object('ok',false,'error','Acesso exclusivo do anfitrião.');end if;
 perform pg_advisory_xact_lock(82701596);
 select token into tok from role_virada_private.rehearsal where handle='@a_rysousa';
 if tok is null then tok:=gen_random_uuid();end if;
 result:=role_virada_private.rehearsal_gateway('join',(args-'access')||jsonb_build_object('handle','@a_rysousa','token',tok));
 if result->>'ok'='true' then return result||jsonb_build_object('token',tok);end if;
 return result;
end $$;
revoke all on function role_virada_private.host_join_v2(jsonb) from public,anon,authenticated;
grant execute on function role_virada_private.host_join_v2(jsonb) to anon,authenticated;
create or replace function public.role_host_join_v2(args jsonb) returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.host_join_v2(args)$$;
revoke all on function public.role_host_join_v2(jsonb) from public;
grant execute on function public.role_host_join_v2(jsonb) to anon,authenticated;

-- Pit position is an absolute road distance and lateral offset; independent of
-- the normal maneuver clamp. Use the same authenticated participant token.
create or replace function role_virada_private.pit_state_v2(args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a role_virada_private.rehearsal%rowtype; n timestamptz:=clock_timestamp();
begin
 if coalesce(args->>'token','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or jsonb_typeof(args->'distance') is distinct from 'number' or jsonb_typeof(args->'lateral') is distinct from 'number' or length(args->>'distance')>24 or length(args->>'lateral')>24 then return jsonb_build_object('ok',false,'error','Estado inválido.');end if;
 select * into a from role_virada_private.rehearsal where token=(args->>'token')::uuid;
 if a.token is null or not exists(select 1 from public.role_ride_gate_v1 where mode='test' and started_at<=n) then return jsonb_build_object('ok',false,'error','Aguarde a largada.');end if;
 insert into public.role_ride_state_v1(slot,handle,updated_at,offset_m,side,clearance,mode,action,elapsed_ms)
 values(a.slot,a.handle,n,greatest(-3500,least(100000,(args->>'distance')::numeric)),greatest(-14,least(5,(args->>'lateral')::numeric)),0,0,'pit',0)
 on conflict(slot) do update set updated_at=excluded.updated_at,offset_m=excluded.offset_m,side=excluded.side,clearance=0,mode=0,action='pit',elapsed_ms=0
 where public.role_ride_state_v1.updated_at<n-interval '350 milliseconds';
 return jsonb_build_object('ok',true);
end $$;
revoke all on function role_virada_private.pit_state_v2(jsonb) from public,anon,authenticated;
grant execute on function role_virada_private.pit_state_v2(jsonb) to anon,authenticated;
create or replace function public.role_pit_state_v2(args jsonb) returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.pit_state_v2(args)$$;
revoke all on function public.role_pit_state_v2(jsonb) from public;
grant execute on function public.role_pit_state_v2(jsonb) to anon,authenticated;
