create table public.role_comboio_teste_v1 (
 slot integer primary key check(slot between 0 and 9999),
 handle text not null unique check(handle ~ '^@[a-z0-9_.]{1,30}$'),
 model text not null check(model in ('pop','titan','biz','bros','crosser','lander','ybr','cb300','cbr650','cf400','tenere','africa','s1000','xre','cb500x')),
 created_at timestamptz not null default now()
);
alter table public.role_comboio_teste_v1 enable row level security;
revoke all on public.role_comboio_teste_v1 from public,anon,authenticated;
grant select,insert on public.role_comboio_teste_v1 to anon;
create policy role_comboio_teste_select on public.role_comboio_teste_v1 for select to anon using(true);
create policy role_comboio_teste_insert on public.role_comboio_teste_v1 for insert to anon with check (true);
alter publication supabase_realtime add table public.role_comboio_teste_v1;