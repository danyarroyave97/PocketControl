-- ==============================================================================
-- PocketControl - Migración 0008: Reactivar categorías opcionales en ingresos
-- Revierte la parte de 0006/0007 que exigía categoría nula en ingresos.
-- Los ingresos pueden llevar una categoría del catálogo de ingreso o ninguna.
-- Los gastos siguen exigiendo una categoría de gasto.
-- ==============================================================================

-- 1. Ampliar la restricción de valores permitidos de category
alter table public.transactions
  drop constraint if exists transactions_category_values_check;

alter table public.transactions
  add constraint transactions_category_values_check
  check (
    category is null
    or category in (
      'fijo', 'variable', 'hormiga', 'factura',
      'nomina', 'ocasional', 'negocio', 'rendimiento', 'otro'
    )
  ) not valid;

do $$
begin
  begin
    alter table public.transactions
      validate constraint transactions_category_values_check;
  exception when check_violation then
    raise notice 'La restricción transactions_category_values_check quedó como NOT VALID: hay categorías antiguas fuera de los catálogos. Corrígelas y vuelve a validarla.';
  end;
end;
$$;

-- 2. Actualizar el trigger de categoría para validar según el código del tipo
create or replace function public.validate_transaction_category()
returns trigger
language plpgsql
as $$
declare
  v_type_code text;
begin
  select code into v_type_code
  from public.transaction_types
  where id = new.type_id;

  if v_type_code is null then
    raise exception 'Tipo de movimiento inválido: %', new.type_id;
  end if;

  if v_type_code = 'income' then
    if new.category is not null
       and new.category not in ('nomina', 'ocasional', 'negocio', 'rendimiento', 'otro') then
      raise exception 'Categoría de ingreso inválida: %', new.category;
    end if;
  end if;

  if v_type_code = 'expense'
     and (
       new.category is null
       or new.category not in ('fijo', 'variable', 'hormiga', 'factura')
     ) then
    raise exception 'Los gastos requieren una categoría válida: fijo, variable, hormiga o factura.';
  end if;

  return new;
end;
$$;

-- 3. Pedir a PostgREST que recargue el esquema
notify pgrst, 'reload schema';
