-- ==============================================================================
-- PocketControl - Migración 0010: Categoría de gasto «Ocio»
-- Agrega la categoría de gasto planificada para salidas del fin de semana y
-- paseos previstos en el mes.
-- ==============================================================================

-- 1. Ampliar la restricción de códigos del catálogo
alter table public.transaction_categories
  drop constraint if exists transaction_categories_code_check;

alter table public.transaction_categories
  add constraint transaction_categories_code_check check (
    code in (
      'fijo', 'variable', 'hormiga', 'factura', 'ocio',
      'nomina', 'ocasional', 'negocio', 'rendimiento', 'otro'
    )
  );

-- 2. Insertar la categoría (10 = Ocio, type_id 2 = expense)
insert into public.transaction_categories (id, code, name, type_id)
values (10, 'ocio', 'Ocio', 2)
on conflict (id) do update
set code = excluded.code,
    name = excluded.name,
    type_id = excluded.type_id;

-- 3. Actualizar el mensaje del trigger de validación de gastos
create or replace function public.validate_transaction_category()
returns trigger
language plpgsql
as $$
declare
  v_type_id smallint;
  v_type_code text;
  v_category_type_id smallint;
  v_category_code text;
begin
  v_type_id := new.type_id;

  select code into v_type_code
  from public.transaction_types
  where id = v_type_id;

  if v_type_code is null then
    raise exception 'Tipo de movimiento inválido: %', new.type_id;
  end if;

  if new.category_id is not null then
    select type_id, code into v_category_type_id, v_category_code
    from public.transaction_categories
    where id = new.category_id;

    if v_category_type_id is null then
      raise exception 'Categoría de movimiento inválida: %', new.category_id;
    end if;

    if v_category_type_id <> v_type_id then
      raise exception 'La categoría % no pertenece al tipo de movimiento.', v_category_code;
    end if;
  end if;

  if v_type_code = 'expense' and new.category_id is null then
    raise exception 'Los gastos requieren una categoría válida: fijo, variable, hormiga, factura u ocio.';
  end if;

  -- Los ingresos pueden llevar una categoría de ingreso o ninguna.
  return new;
end;
$$;

-- 4. Pedir a PostgREST que recargue el esquema para reconocer la categoría
notify pgrst, 'reload schema';
