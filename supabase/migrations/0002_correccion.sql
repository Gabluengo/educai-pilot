-- Respuestas abiertas: el alumno las envía y el profesor las corrige con nota y comentario.
alter table public.intentos drop constraint if exists intentos_resultado_check;
alter table public.intentos add constraint intentos_resultado_check
  check (resultado in ('correcto', 'incorrecto', 'autoevaluado', 'pendiente', 'corregido'));
alter table public.intentos
  add column if not exists nota numeric,
  add column if not exists comentario_profesor text,
  add column if not exists corregido_en timestamptz;

drop policy if exists intentos_corregir on public.intentos;
create policy intentos_corregir on public.intentos for update
  using (public.es_profesor()) with check (public.es_profesor());
