-- Re-arm only an expired rehearsal. This does not start or reset an active ride
-- or touch official admissions; all clients retain their existing registration.
do $migration$
declare f text; old text:='if op=''status'' then select * into r from public.role_ride_gate_v1 where mode=m;';
new text:='if op=''status'' then
 if m=''test'' then
  update public.role_ride_gate_v1 set started_at=null,revision=revision+1 where mode=''test'' and started_at is not null and started_at<=n-interval ''50 minutes'';
 end if;
 select * into r from public.role_ride_gate_v1 where mode=m;';
begin
 f:=pg_get_functiondef('role_virada_private.director_gateway(text,jsonb)'::regprocedure);
 if position(old in f)=0 then raise exception 'Expected status function not found';end if;
 execute replace(f,old,new);
end $migration$;
