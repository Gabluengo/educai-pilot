-- Esquema inicial del piloto (Química 2º Bachillerato, sistema español).
-- Modelo genérico: el temario es un único árbol, así que añadir otras
-- asignaturas o sistemas es cargar datos, no cambiar el esquema.

create extension if not exists pgcrypto;

-- ---------- Usuarios y roles ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol text not null default 'alumno' check (rol in ('profesor', 'alumno')),
  nombre text,
  email text,
  acepta_privacidad_en timestamptz,
  created_at timestamptz not null default now()
);

create function public.es_profesor() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and rol = 'profesor');
$$;

-- Al invitar a un alumno se crea su perfil automáticamente (rol alumno).
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nombre', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.crear_perfil();

-- ---------- Temario (árbol genérico) ----------
create table public.nodos_temario (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.nodos_temario (id) on delete cascade,
  nivel text not null check (nivel in ('sistema', 'curso', 'asignatura', 'bloque', 'tema', 'subtema')),
  slug text not null,
  nombre text not null,
  numero int,
  descripcion text,
  orden int not null default 0,
  unique (parent_id, slug)
);
create index on public.nodos_temario (parent_id);

-- Qué asignaturas puede ver cada usuario.
create table public.acceso_asignaturas (
  user_id uuid not null references public.profiles (id) on delete cascade,
  asignatura_id uuid not null references public.nodos_temario (id) on delete cascade,
  primary key (user_id, asignatura_id)
);

-- ---------- Ejercicios ----------
create table public.fuentes (
  id uuid primary key default gen_random_uuid(),
  comunidad text not null,
  anio int not null,
  convocatoria text not null,
  url text,
  unique (comunidad, anio, convocatoria)
);

create table public.ejercicios (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique,                       -- p. ej. Q2B-T3-001
  nodo_id uuid not null references public.nodos_temario (id),
  tipo text not null check (tipo in ('problema', 'cuestion', 'formulacion')),
  dificultad smallint not null check (dificultad between 1 and 5),  -- N1..N5
  enunciado text not null,
  apartados jsonb not null,                       -- ver docs/formato-ejercicios.md
  origen jsonb not null,                          -- {tipo: pau|ia|propio, ...}
  fuente_id uuid references public.fuentes (id),
  comprobacion text not null default 'coincide' check (comprobacion in ('coincide', 'no coincide')),
  estado text not null default 'en_revision' check (estado in ('borrador', 'en_revision', 'publicado', 'retirado')),
  notas_profesor text,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  publicado_en timestamptz
);
create index on public.ejercicios (nodo_id, estado);

create function public.tocar_ejercicio() returns trigger
language plpgsql as $$
begin
  new.actualizado_en = now();
  if new.estado = 'publicado' and old.estado is distinct from 'publicado' then
    new.publicado_en = now();
  end if;
  return new;
end $$;
create trigger ejercicios_tocar before update on public.ejercicios
  for each row execute function public.tocar_ejercicio();

-- Tarea: conjunto de ejercicios con título y fecha de entrega para un alumno (bloque `tarea` del JSON).
create table public.tareas (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.profiles (id) on delete cascade,
  titulo text not null,
  fecha_entrega date not null,
  creado_en timestamptz not null default now(),
  unique (alumno_id, titulo)
);

create table public.asignaciones (
  id uuid primary key default gen_random_uuid(),
  ejercicio_id uuid not null references public.ejercicios (id) on delete cascade,
  alumno_id uuid not null references public.profiles (id) on delete cascade,
  tarea_id uuid references public.tareas (id) on delete cascade,
  creado_en timestamptz not null default now(),
  unique (ejercicio_id, alumno_id)
);

-- ---------- Actividad del alumno (medición de adopción) ----------
create table public.eventos (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  tipo text not null check (tipo in ('entrada', 'ver_ejercicio', 'pedir_pista', 'ver_solucion')),
  ejercicio_id uuid references public.ejercicios (id) on delete set null,
  detalle jsonb,
  creado_en timestamptz not null default now()
);
create index on public.eventos (user_id, creado_en);

create table public.intentos (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.profiles (id) on delete cascade,
  ejercicio_id uuid not null references public.ejercicios (id) on delete cascade,
  apartado text not null,
  respuesta jsonb,
  resultado text not null check (resultado in ('correcto', 'incorrecto', 'autoevaluado')),
  pistas_usadas smallint not null default 0,
  vio_solucion boolean not null default false,
  como_fue text check (como_fue in ('bien', 'con_ayuda', 'mal')),
  creado_en timestamptz not null default now()
);
create index on public.intentos (alumno_id, creado_en);
create index on public.intentos (ejercicio_id);

create table public.valoraciones (
  alumno_id uuid not null references public.profiles (id) on delete cascade,
  ejercicio_id uuid not null references public.ejercicios (id) on delete cascade,
  pulgar smallint not null check (pulgar in (-1, 1)),
  comentario text,
  creado_en timestamptz not null default now(),
  primary key (alumno_id, ejercicio_id)
);

create table public.reportes (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.profiles (id) on delete cascade,
  ejercicio_id uuid not null references public.ejercicios (id) on delete cascade,
  tipo text not null check (tipo in ('error', 'duda')),
  mensaje text not null,
  respuesta_profesor text,
  estado text not null default 'abierto' check (estado in ('abierto', 'resuelto')),
  creado_en timestamptz not null default now()
);

-- Un reporte de error devuelve el ejercicio a revisión.
create function public.reporte_error_a_revision() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tipo = 'error' then
    update public.ejercicios set estado = 'en_revision'
    where id = new.ejercicio_id and estado = 'publicado';
  end if;
  return new;
end $$;
create trigger reportes_error after insert on public.reportes
  for each row execute function public.reporte_error_a_revision();

create table public.encuesta_final (
  alumno_id uuid primary key references public.profiles (id) on delete cascade,
  respuestas jsonb not null,            -- 5 preguntas, escala 1-5
  creado_en timestamptz not null default now()
);

-- ---------- Seguridad por fila ----------
alter table public.profiles enable row level security;
alter table public.nodos_temario enable row level security;
alter table public.acceso_asignaturas enable row level security;
alter table public.fuentes enable row level security;
alter table public.ejercicios enable row level security;
alter table public.tareas enable row level security;
alter table public.asignaciones enable row level security;
alter table public.eventos enable row level security;
alter table public.intentos enable row level security;
alter table public.valoraciones enable row level security;
alter table public.reportes enable row level security;
alter table public.encuesta_final enable row level security;

create policy profiles_propio on public.profiles for select using (id = auth.uid() or public.es_profesor());
create policy profiles_profesor on public.profiles for all using (public.es_profesor()) with check (public.es_profesor());
create policy profiles_aceptar on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and rol = (select rol from public.profiles where id = auth.uid()));

create policy nodos_leer on public.nodos_temario for select using (auth.uid() is not null);
create policy nodos_profesor on public.nodos_temario for all using (public.es_profesor()) with check (public.es_profesor());

create policy acceso_propio on public.acceso_asignaturas for select using (user_id = auth.uid() or public.es_profesor());
create policy acceso_profesor on public.acceso_asignaturas for all using (public.es_profesor()) with check (public.es_profesor());

create policy fuentes_leer on public.fuentes for select using (auth.uid() is not null);
create policy fuentes_profesor on public.fuentes for all using (public.es_profesor()) with check (public.es_profesor());

-- El alumno solo ve ejercicios publicados. (En el piloto las soluciones viajan en el mismo
-- registro; es aceptable con un alumno de confianza. Antes de abrir al público, moverlas a una
-- función que las entregue solo tras pedir la solución.)
create policy ejercicios_alumno on public.ejercicios for select using (estado = 'publicado');
create policy ejercicios_profesor on public.ejercicios for all using (public.es_profesor()) with check (public.es_profesor());

create policy tareas_propias on public.tareas for select using (alumno_id = auth.uid() or public.es_profesor());
create policy tareas_profesor on public.tareas for all using (public.es_profesor()) with check (public.es_profesor());

create policy asignaciones_propias on public.asignaciones for select using (alumno_id = auth.uid() or public.es_profesor());
create policy asignaciones_profesor on public.asignaciones for all using (public.es_profesor()) with check (public.es_profesor());

create policy eventos_propios on public.eventos for insert with check (user_id = auth.uid());
create policy eventos_leer on public.eventos for select using (user_id = auth.uid() or public.es_profesor());

create policy intentos_propios on public.intentos for insert with check (alumno_id = auth.uid());
create policy intentos_leer on public.intentos for select using (alumno_id = auth.uid() or public.es_profesor());

create policy valoraciones_propias on public.valoraciones for all using (alumno_id = auth.uid()) with check (alumno_id = auth.uid());
create policy valoraciones_profesor on public.valoraciones for select using (public.es_profesor());

create policy reportes_propios on public.reportes for insert with check (alumno_id = auth.uid());
create policy reportes_leer on public.reportes for select using (alumno_id = auth.uid() or public.es_profesor());
create policy reportes_profesor on public.reportes for update using (public.es_profesor());

create policy encuesta_propia on public.encuesta_final for all using (alumno_id = auth.uid()) with check (alumno_id = auth.uid());
create policy encuesta_profesor on public.encuesta_final for select using (public.es_profesor());

-- ---------- Imágenes SVG de los ejercicios (subidas desde un .zip) ----------
-- Bucket público de lectura: son diagramas sin datos personales, con ruta <ref>/<archivo>.
insert into storage.buckets (id, name, public) values ('ejercicios', 'ejercicios', true)
  on conflict (id) do nothing;
create policy ejercicios_img_profesor on storage.objects for all
  using (bucket_id = 'ejercicios' and public.es_profesor())
  with check (bucket_id = 'ejercicios' and public.es_profesor());
