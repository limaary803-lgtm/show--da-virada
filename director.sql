create table public.role_ride_gate_v1(
 mode text primary key check(mode in ('test','official')),
 started_at timestamptz, revision bigint not null default 0
);
insert into public.role_ride_gate_v1(mode) values('test'),('official');
alter table public.role_ride_gate_v1 enable row level security;
revoke all on public.role_ride_gate_v1 from public,anon,authenticated;
grant select on public.role_ride_gate_v1 to anon,authenticated;
create policy gate_read on public.role_ride_gate_v1 for select to anon,authenticated using(true);
alter publication supabase_realtime add table public.role_ride_gate_v1;
create table role_virada_private.ride_activity(
 id bigint generated always as identity primary key,
 slot int not null, handle text not null, action text not null, created_at timestamptz not null default clock_timestamp()
);
alter table role_virada_private.ride_activity enable row level security;
revoke all on role_virada_private.ride_activity from public,anon,authenticated;
create function role_virada_private.capture_ride_action() returns trigger language plpgsql security definer set search_path='' as $$
declare started timestamptz; begin
 select started_at into started from public.role_ride_gate_v1 where mode='test';
 if started is null or started>clock_timestamp() then
  new.offset_m:=0;new.side:=0;new.clearance:=0;new.mode:=0;
  if new.action in ('wheelie','boost') then new.action:='rev';end if;
 end if;
 return new;
end $$;
revoke all on function role_virada_private.capture_ride_action() from public,anon,authenticated;
create trigger normalize_ride_action before insert or update on public.role_ride_state_v1 for each row execute function role_virada_private.capture_ride_action();
create function role_virada_private.log_ride_action() returns trigger language plpgsql security definer set search_path='' as $$begin
 if new.action<>'none' and (tg_op='INSERT' or old.action is distinct from new.action or new.elapsed_ms<old.elapsed_ms) then
  insert into role_virada_private.ride_activity(slot,handle,action) values(new.slot,new.handle,new.action);
 end if;
 if (tg_op='INSERT' and new.mode<>0) or (tg_op='UPDATE' and old.mode is distinct from new.mode) then
  insert into role_virada_private.ride_activity(slot,handle,action) values(new.slot,new.handle,case new.mode when -1 then 'slow' when 1 then 'boost' else 'normal' end);
 end if;
 return new;end $$;
revoke all on function role_virada_private.log_ride_action() from public,anon,authenticated;
create trigger log_ride_action after insert or update on public.role_ride_state_v1 for each row execute function role_virada_private.log_ride_action();
create function role_virada_private.director_gateway(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare m text:=args->>'mode'; r public.role_ride_gate_v1%rowtype; c bigint:=0; rows jsonb; n timestamptz:=clock_timestamp(); begin
 if m is null or m not in ('test','official') then return jsonb_build_object('ok',false,'error','Modo inválido.');end if;
 if op='status' then select * into r from public.role_ride_gate_v1 where mode=m;return jsonb_build_object('ok',true,'gate',to_jsonb(r),'now',n);end if;
 if auth.uid() is null or not exists(select 1 from public.role_motos_admin where user_id=auth.uid()) then return jsonb_build_object('ok',false,'error','Acesso exclusivo do organizador.');end if;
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
revoke all on function role_virada_private.director_gateway(text,jsonb) from public,anon,authenticated;
grant execute on function role_virada_private.director_gateway(text,jsonb) to anon,authenticated;
create function public.role_ride_director_v1(op text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.director_gateway(op,args)$$;
revoke all on function public.role_ride_director_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.role_ride_director_v1(text,jsonb) to anon,authenticated;
