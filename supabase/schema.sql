-- Pega todo este archivo en Supabase > SQL Editor y pulsa "Run". Se puede ejecutar más de una vez.

create table if not exists public.records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text        not null check (kind in ('workout', 'routine', 'exercise', 'prefs')),
  id         text        not null check (length(id) between 1 and 64),
  data       jsonb       not null default '{}'::jsonb check (octet_length(data::text) < 100000),
  deleted    boolean     not null default false,
  updated_at timestamptz not null,
  primary key (user_id, kind, id)
);

-- Privacidad: cada persona solo puede ver y cambiar sus propias filas.
alter table public.records enable row level security;
revoke all on public.records from anon, authenticated;
grant select, insert, update, delete on public.records to authenticated;

drop policy if exists "solo mis datos" on public.records;
create policy "solo mis datos" on public.records
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Si un móvil sube tarde un cambio antiguo, no pisa otro más reciente.
create or replace function public.keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.updated_at < old.updated_at then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists records_keep_newest on public.records;
create trigger records_keep_newest before update on public.records
  for each row execute function public.keep_newest();
