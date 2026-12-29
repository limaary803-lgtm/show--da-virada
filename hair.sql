-- Extend only the appearance whitelist; preserve existing admission and roster logic.
do $migration$
declare f record; def text; needle text:='when k in (''helmet_design'',''passenger_helmet_design'')'; replacement text:='when k = ''passenger_hair_style'' then v in (''straight'',''curly'') when k = ''passenger_hair_color'' then v in (''211c19'',''51372c'',''c49a49'',''9d442a'',''a5a3a0'') '; found int:=0;
begin
 for f in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='role_virada_private' and p.proname in ('gateway','rehearsal_gateway') loop
  def:=pg_get_functiondef(f.oid);if position(needle in def)=0 then raise exception 'Appearance whitelist not found';end if;
  execute replace(def,needle,replacement||needle);found:=found+1;
 end loop;
 if found<>2 then raise exception 'Expected two admission functions';end if;
end $migration$;
