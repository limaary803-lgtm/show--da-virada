do $migration$
declare f record; def text; needle text:='when k in (''helmet_design'',''passenger_helmet_design'')'; replacement text:='when k in (''accessory'',''passenger_accessory'') then v in (''none'',''juliette'',''cap'',''cap_juliette'') '; found int:=0;
begin
 for f in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='role_virada_private' and p.proname in ('gateway','rehearsal_gateway') loop
  def:=pg_get_functiondef(f.oid);if position(needle in def)=0 then raise exception 'Appearance whitelist not found';end if;
  execute replace(def,needle,replacement||needle);found:=found+1;
 end loop;
 if found<>2 then raise exception 'Expected two admission functions';end if;
end $migration$;
