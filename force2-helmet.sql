-- Add the new independently rendered helmet to both existing join validators.
do $migration$
declare f text; fn regprocedure; old text; replacement text;
begin
 foreach fn in array ARRAY['role_virada_private.rehearsal_gateway(text,jsonb)'::regprocedure,'role_virada_private.gateway(text,jsonb)'::regprocedure] loop
  f:=pg_get_functiondef(fn);
  old:=case when fn::text like '%rehearsal_gateway%' then '''sanmarino'',''sl2'',''norisk'',''tcross'',''competicao'',''none'',''integral3d''' else '''sanmarino'',''sl2'',''norisk'',''tcross'',''competicao'',''none''' end;
  replacement:=old||',''force2''';
  if position(old in f)=0 then raise exception 'Helmet validation not found for %',fn;end if;
  execute replace(f,old,replacement);
 end loop;
end $migration$;
