-- Seguimiento financiero: tablas nuevas y privadas por usuario.
-- No toca ni borra ninguna tabla existente. Si alguna de estas ya existe, falla
-- entera y no deja nada a medias.
begin;

create table public.finanzas_tipos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  clase text not null check (clase in ('ingreso', 'egreso')),
  nombre text not null check (char_length(btrim(nombre)) between 1 and 40),
  archivado boolean not null default false,
  creado_en timestamptz not null default clock_timestamp(),
  unique (user_id, id)
);
create unique index finanzas_tipos_nombre on public.finanzas_tipos (user_id, clase, lower(btrim(nombre)));

create table public.finanzas_movimientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo_id uuid not null,
  fecha date not null,
  centimos bigint not null check (centimos > 0 and centimos <= 9007199254740991),
  detalle text not null default '' check (char_length(detalle) <= 120),
  notas text not null default '' check (char_length(notas) <= 2000),
  creado_en timestamptz not null default clock_timestamp(),
  -- La pareja obliga a que el tipo sea del mismo usuario; y un tipo con movimientos no se puede borrar.
  -- NO ACTION (no RESTRICT) para que borrar la cuenta entera sí funcione.
  foreign key (user_id, tipo_id) references public.finanzas_tipos (user_id, id)
);
create index finanzas_movimientos_fecha on public.finanzas_movimientos (user_id, fecha);
create index finanzas_movimientos_tipo on public.finanzas_movimientos (user_id, tipo_id);

alter table public.finanzas_tipos enable row level security;
alter table public.finanzas_movimientos enable row level security;

create policy "Cada usuario, sus tipos" on public.finanzas_tipos
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Cada usuario, sus movimientos" on public.finanzas_movimientos
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Sin sesión no se ve ni se escribe nada, aunque el proyecto conceda permisos por defecto.
revoke all on public.finanzas_tipos, public.finanzas_movimientos from public, anon, authenticated;
grant select, insert, update, delete on public.finanzas_tipos, public.finanzas_movimientos to authenticated;

commit;
