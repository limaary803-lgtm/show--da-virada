-- Preserve the shared gate and add two stationary actions.
do $migration$
declare f text;
begin
 f:=pg_get_functiondef('role_virada_private.ride_gateway(text,jsonb)'::regprocedure);
 if position('''none'',''wheelie'',''rev'',''boost''' in f)=0 then raise exception 'Action validation not found';end if;
 execute replace(f,'''none'',''wheelie'',''rev'',''boost''','''none'',''wheelie'',''rev'',''boost'',''burnout'',''throttle''');
 f:=pg_get_functiondef('role_virada_private.rehearsal_gateway(text,jsonb)'::regprocedure);
 if position('if op=''join'' then' in f)=0 then raise exception 'Join validation not found';end if;
 execute replace(f,'if op=''join'' then','if op=''join'' then
  if a.token is null and exists(select 1 from public.role_ride_gate_v1 where mode=''test'' and started_at is not null) then return jsonb_build_object(''ok'',false,''error'',''O comboio já saiu. Aguarde a próxima largada na Beira-Mar Norte.'');end if;');
end $migration$;
create or replace function role_virada_private.capture_ride_action() returns trigger language plpgsql security definer set search_path='' as $$
declare started timestamptz; begin
 select started_at into started from public.role_ride_gate_v1 where mode='test';
 if started is null or started>clock_timestamp() then
  new.offset_m:=0;new.side:=0;new.clearance:=0;new.mode:=0;
  if new.action='wheelie' then new.action:='rev';elsif new.action='boost' then new.action:='throttle';end if;
 elsif new.action='burnout' then new.action:='none';new.elapsed_ms:=0;
 end if;
 return new;
end $$;
-- One password, stored as a salted bcrypt hash. Bootstrap is authorized by the existing private link.
create table role_virada_private.host_password_v1 (
 id boolean primary key default true check(id), hash text not null, failures int not null default 0, blocked_until timestamptz
);
alter table role_virada_private.host_password_v1 enable row level security;
revoke all on role_virada_private.host_password_v1 from public,anon,authenticated;
create function role_virada_private.host_gateway(op text,args jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare h role_virada_private.host_password_v1%rowtype; p text:=args->>'password'; token text; n timestamptz:=clock_timestamp();begin
 perform pg_advisory_xact_lock(82701595);
 select * into h from role_virada_private.host_password_v1 where id;
 if op='status' then return jsonb_build_object('ok',true,'configured',h.hash is not null,'setup',h.hash is null and role_virada_private.director_authorized(args));end if;
 if op='setup' then
  if h.hash is not null or not role_virada_private.director_authorized(args) then return jsonb_build_object('ok',false,'error','Use o link privado de configuração.');end if;
  if p is null or length(p)<6 or octet_length(p)>72 then return jsonb_build_object('ok',false,'error','Use entre 6 e 72 caracteres (até 72 bytes).');end if;
  insert into role_virada_private.host_password_v1(id,hash) values(true,extensions.crypt(p,extensions.gen_salt('bf',11)));
  update role_virada_private.director_access_v1 set enabled=false where enabled;
 elsif op='login' then
  if h.hash is null then return jsonb_build_object('ok',false,'error','Configure a senha primeiro pelo link privado.');end if;
  if h.blocked_until>n then return jsonb_build_object('ok',false,'error','Muitas tentativas. Aguarde 3 minutos.');end if;
  if p is null or octet_length(p)>72 or extensions.crypt(p,h.hash)<>h.hash then
   update role_virada_private.host_password_v1 set failures=case when failures>=5 then 0 else failures+1 end,blocked_until=case when failures>=5 then n+interval '3 minutes' else null end where id;
   return jsonb_build_object('ok',false,'error','Senha incorreta.');
  end if;
  update role_virada_private.host_password_v1 set failures=0,blocked_until=null where id;
 else return jsonb_build_object('ok',false,'error','Operação inválida.');end if;
 token:=translate(rtrim(encode(extensions.gen_random_bytes(32),'base64'),'='),'+/','-_');
 insert into role_virada_private.director_access_v1(digest,expires_at) values(pg_catalog.sha256(pg_catalog.convert_to(token,'UTF8')),n+interval '12 hours');
 return jsonb_build_object('ok',true,'access',token);
end $$;
revoke all on function role_virada_private.host_gateway(text,jsonb) from public,anon,authenticated;
grant execute on function role_virada_private.host_gateway(text,jsonb) to anon,authenticated;
create function public.role_host_access_v1(op text,args jsonb) returns jsonb language sql security invoker set search_path='' as $$select role_virada_private.host_gateway(op,args)$$;
revoke all on function public.role_host_access_v1(text,jsonb) from public;
grant execute on function public.role_host_access_v1(text,jsonb) to anon,authenticated;
