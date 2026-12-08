-- Reserva atómica del cupo diario de errores entre todas las instancias.
-- Aplicar ANTES del código: sin esta función el registro de errores falla cerrado.
begin;

create or replace function public.ops_consume_event_quota(p_day date, p_kind text, p_cap integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  reserved integer;
begin
  if p_day is null or p_kind is null or length(p_kind) < 1 or length(p_kind) > 120
     or p_cap is null or p_cap < 1 or p_cap > 10000 then
    raise exception 'ops_consume_event_quota: parámetros inválidos' using errcode = '22023';
  end if;

  insert into public.ops_daily_counters (day, metric, key, count)
  values (p_day, 'events', p_kind, 1)
  on conflict (day, metric, key) do update
    set count = public.ops_daily_counters.count + 1
    where public.ops_daily_counters.count < p_cap
  returning count into reserved;

  if reserved is null then
    perform public.ops_increment_counter(p_day, 'capped', p_kind, 1);
    return false;
  end if;
  return true;
end;
$$;

revoke all on function public.ops_consume_event_quota(date, text, integer) from public, anon, authenticated;
grant execute on function public.ops_consume_event_quota(date, text, integer) to service_role;

commit;
