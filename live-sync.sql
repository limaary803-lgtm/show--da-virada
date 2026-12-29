create table public.role_ride_state_v1 (
 slot integer primary key references role_virada_private.rehearsal(slot) on delete cascade,
 handle text not null, updated_at timestamptz not null default now(),
 offset_m real not null, side real not null, clearance real not null, mode smallint not null,
 action text not null, elapsed_ms int not null
);
create table public.role_ride_chat_v1 (
 id bigint generated always as identity primary key,
 slot integer not null references role_virada_private.rehearsal(slot) on delete cascade,
 handle text not null, message text not null check(length(message) between 1 and 240), created_at timestamptz not null default now()
);
create index on public.role_ride_state_v1(updated_at);
create index on public.role_ride_chat_v1(slot,created_at desc);
alter table public.role_ride_state_v1 enable row level security;
alter table public.role_ride_chat_v1 enable row level security;
revoke all on public.role_ride_state_v1,public.role_ride_chat_v1 from public,anon,authenticated;
grant select on public.role_ride_state_v1,public.role_ride_chat_v1 to anon,authenticated;
create policy read_ride on public.role_ride_state_v1 for select to anon,authenticated using(updated_at > now()-interval '30 seconds');
create policy read_chat on public.role_ride_chat_v1 for select to anon,authenticated using(created_at > now()-interval '2 hours');
alter publication supabase_realtime add table public.role_ride_state_v1,public.role_ride_chat_v1;
create function role_virada_private.ride_gateway(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a role_virada_private.rehearsal%rowtype; n timestamptz:=clock_timestamp(); msg text; event text; r public.role_ride_chat_v1%rowtype; v_slot int;
begin
 if coalesce(args->>'token','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return jsonb_build_object('ok',false,'error','Sessão inválida.');end if;
 select * into a from role_virada_private.rehearsal where token=(args->>'token')::uuid for update;
 if a.token is null then return jsonb_build_object('ok',false,'error','Entre no comboio.');end if;
 if op='state' then
  event:=args->>'action';
  if event is null or event not in ('none','wheelie','rev','boost') or exists(select 1 from unnest(array['offset_m','side','clearance','mode','elapsed_ms']) k where jsonb_typeof(args->k) is distinct from 'number' or length(args->>k)>24) then return jsonb_build_object('ok',false,'error','Estado inválido.');end if;
  v_slot:=case a.handle when '@a_rysousa' then 0 when '@sousa_ajunior' then 1 when '@vini' then 2 when '@thiago_wvs' then 3 else a.slot end;
  insert into public.role_ride_state_v1(slot,handle,updated_at,offset_m,side,clearance,mode,action,elapsed_ms)
  values(a.slot,a.handle,n,greatest(-3373.45+floor(v_slot/8.0)*2.65,least(0,(args->>'offset_m')::numeric)),greatest(0,least(1,(args->>'side')::numeric)),greatest(0,least(1,(args->>'clearance')::numeric)),greatest(-1,least(1,(args->>'mode')::numeric))::smallint,event,greatest(0,least(3500,(args->>'elapsed_ms')::numeric))::int)
  on conflict(slot) do update set updated_at=excluded.updated_at,offset_m=excluded.offset_m,side=excluded.side,clearance=excluded.clearance,mode=excluded.mode,action=excluded.action,elapsed_ms=excluded.elapsed_ms
  where public.role_ride_state_v1.updated_at<n-interval '350 milliseconds';
  return jsonb_build_object('ok',true);
 elsif op='chat' then
  msg:=trim(coalesce(args->>'message',''));
  if length(msg) not between 1 and 240 or msg ~* '(https?://|www\.|[[:digit:]]{7,}|[[:alnum:]._%+-]+@[[:alnum:].-]+\.[a-z]{2,})' then return jsonb_build_object('ok',false,'error','Escreva até 240 caracteres, sem links ou dados pessoais.');end if;
  if exists(select 1 from public.role_ride_chat_v1 where slot=a.slot and created_at>n-interval '2 seconds') or (select count(*) from public.role_ride_chat_v1 where slot=a.slot and created_at>n-interval '1 minute')>=12 then return jsonb_build_object('ok',false,'error','Aguarde antes de mandar outra mensagem.');end if;
  insert into public.role_ride_chat_v1(slot,handle,message,created_at) values(a.slot,a.handle,msg,n) returning * into r;
  return jsonb_build_object('ok',true,'row',to_jsonb(r));
 end if;
 return jsonb_build_object('ok',false,'error','Operação inválida.');
end $$;
revoke all on function role_virada_private.ride_gateway(text,jsonb) from public,anon,authenticated;
grant execute on function role_virada_private.ride_gateway(text,jsonb) to anon,authenticated;
create function public.role_ride_live_v1(op text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.ride_gateway(op,args)$$;
revoke all on function public.role_ride_live_v1(text,jsonb) from public,anon,authenticated;
grant execute on function public.role_ride_live_v1(text,jsonb) to anon,authenticated;
