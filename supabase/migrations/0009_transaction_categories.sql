-- ==============================================================================
-- PocketControl - Migración 0009: Catálogo de categorías de movimiento
-- Normaliza `public.transactions.category` en una tabla
-- `public.transaction_categories` y una llave foránea numérica
-- `public.transactions.category_id`.
-- ==============================================================================

-- 1. Catálogo de categorías (4 de gasto + 5 de ingreso opcionales)
create table if not exists public.transaction_categories (
  id smallint primary key,
  code text not null unique check (
    code in (
      'fijo', 'variable', 'hormiga', 'factura',
      'nomina', 'ocasional', 'negocio', 'rendimiento', 'otro'
    )
  ),
  name text not null,
  type_id smallint not null references public.transaction_types(id)
    on update cascade on delete restrict,
  created_at timestamptz not null default now()
);

-- Los IDs dependen de transaction_types: 1 = income, 2 = expense.
insert into public.transaction_categories (id, code, name, type_id)
values
  (1, 'fijo', 'Fijo', 2),
  (2, 'variable', 'Variable', 2),
  (3, 'hormiga', 'Hormiga', 2),
  (4, 'factura', 'Factura', 2),
  (5, 'nomina', 'Nómina', 1),
  (6, 'ocasional', 'Ocasional', 1),
  (7, 'negocio', 'Negocio', 1),
  (8, 'rendimiento', 'Rendimiento', 1),
  (9, 'otro', 'Otro', 1)
on conflict (id) do update
set code = excluded.code,
    name = excluded.name,
    type_id = excluded.type_id;

-- 2. Nueva columna FK en transactions
alter table public.transactions
  add column if not exists category_id smallint;

-- 3. Migrar los datos existentes desde la columna `category`
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'transactions'
      and column_name = 'category'
  ) then
    execute 'update public.transactions t
             set category_id = tc.id
             from public.transaction_categories tc
             where tc.code = t.category
               and t.category_id is null';
  end if;
end;
$$;

-- 4. Llave foránea numérica
alter table public.transactions
  drop constraint if exists transactions_category_id_fkey;

alter table public.transactions
  add constraint transactions_category_id_fkey
  foreign key (category_id) references public.transaction_categories(id)
  on update cascade
  on delete restrict;

-- 5. Actualizar el trigger de categoría para validar con la FK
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
    raise exception 'Los gastos requieren una categoría válida: fijo, variable, hormiga o factura.';
  end if;

  -- Los ingresos pueden llevar una categoría de ingreso o ninguna.
  return new;
end;
$$;

-- 6. Eliminar la columna antigua y la restricción de valores
alter table public.transactions
  drop constraint if exists transactions_category_values_check;

alter table public.transactions
  drop column if exists category;

-- 7. Índice para la nueva FK
create index if not exists transactions_user_category_idx
  on public.transactions (user_id, category_id);

-- 8. RLS del catálogo: lectura para usuarios autenticados, sin escritura
alter table public.transaction_categories enable row level security;

drop policy if exists "Authenticated users can read transaction categories" on public.transaction_categories;
create policy "Authenticated users can read transaction categories"
  on public.transaction_categories
  for select
  to authenticated
  using (true);

revoke insert, update, delete on public.transaction_categories from anon, authenticated;
grant select on public.transaction_categories to authenticated;

-- 9. Aviso por gastos antiguos sin categoría (no bloquea la migración)
do $$
declare
  invalid_expenses integer;
begin
  select count(*) into invalid_expenses
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  where tt.code = 'expense'
    and t.category_id is null;

  if invalid_expenses > 0 then
    raise notice 'Existen % gasto(s) sin categoría. Edítalos en la app; los nuevos movimientos ya están protegidos por el trigger.', invalid_expenses;
  end if;
end;
$$;

-- 10. Pedir a PostgREST que recargue el esquema para reconocer category_id
--     y la relación con transaction_categories.
notify pgrst, 'reload schema';
