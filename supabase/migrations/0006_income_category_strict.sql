-- ==============================================================================
-- PocketControl - Migración 0006: Restaurar categoría nula en ingresos
-- Alinea la base de datos con REQUISITOS.md §5.7 y DATABASE.md §3:
-- los ingresos del MVP no llevan categoría.
-- Reemplaza la restricción permisiva introducida en 0005.
-- ==============================================================================

-- 1. Normalizar ingresos: el MVP exige categoría nula.
update public.transactions
set category = null
where type = 'income' and category is not null;

-- 2. Reemplazar la restricción de categorías.
alter table public.transactions
  drop constraint if exists transactions_category_rule;

-- Se crea como NOT VALID para no bloquear la migración si existen gastos
-- antiguos sin categoría válida. La restricción sí se aplica a inserts y
-- updates nuevos.
alter table public.transactions
  add constraint transactions_category_rule check (
    (type = 'income' and category is null)
    or
    (type = 'expense' and category in ('fijo', 'variable', 'hormiga', 'factura'))
  ) not valid;

-- 3. Validar la restricción sobre los datos existentes cuando sea posible.
do $$
declare
  invalid_expenses integer;
begin
  select count(*) into invalid_expenses
  from public.transactions
  where type = 'expense'
    and (
      category is null
      or category not in ('fijo', 'variable', 'hormiga', 'factura')
    );

  if invalid_expenses > 0 then
    raise notice
      'La restricción transactions_category_rule quedó como NOT VALID: % gasto(s) sin categoría válida. Corrígelos desde la app y luego ejecuta: ALTER TABLE public.transactions VALIDATE CONSTRAINT transactions_category_rule;',
      invalid_expenses;
  else
    alter table public.transactions
      validate constraint transactions_category_rule;
    raise notice 'Restricción transactions_category_rule validada correctamente.';
  end if;
end;
$$;
