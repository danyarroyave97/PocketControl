-- ==============================================================================
-- PocketControl - Migración 0007: Catálogo de tipos de movimiento
-- Normaliza `public.transactions.type` en una tabla `public.transaction_types`
-- y una llave foránea numérica `public.transactions.type_id`.
-- ==============================================================================

-- 1. Catálogo de tipos de movimiento
create table if not exists public.transaction_types (
  id smallint primary key,
  code text not null unique check (code in ('income', 'expense')),
  name text not null,
  created_at timestamptz not null default now()
);

insert into public.transaction_types (id, code, name)
values
  (1, 'income', 'Ingreso'),
  (2, 'expense', 'Gasto')
on conflict (id) do update
set code = excluded.code,
    name = excluded.name;

-- 2. Nueva columna FK en transactions
alter table public.transactions
  add column if not exists type_id smallint;

-- 3. Migrar los datos existentes desde la columna `type`
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'transactions'
      and column_name = 'type'
  ) then
    execute 'update public.transactions t
             set type_id = tt.id
             from public.transaction_types tt
             where tt.code = t.type
               and t.type_id is null';
  end if;
end;
$$;

-- 4. Verificar que todos los movimientos tengan tipo antes de exigir NOT NULL
do $$
begin
  if exists (select 1 from public.transactions where type_id is null) then
    raise exception 'No se pudo asignar type_id a todos los movimientos. Revisa la columna type antes de continuar.';
  end if;
end;
$$;

alter table public.transactions
  alter column type_id set not null;

-- 5. Llave foránea numérica
alter table public.transactions
  drop constraint if exists transactions_type_id_fkey;

alter table public.transactions
  add constraint transactions_type_id_fkey
  foreign key (type_id) references public.transaction_types(id)
  on update cascade
  on delete restrict;

-- 6. Normalizar ingresos: el MVP exige categoría nula
update public.transactions t
set category = null
from public.transaction_types tt
where t.type_id = tt.id
  and tt.code = 'income'
  and t.category is not null;

alter table public.transactions
  drop constraint if exists transactions_category_rule;

-- 7. Valores de categoría permitidos (los gastos se validan por trigger)
alter table public.transactions
  drop constraint if exists transactions_category_values_check;

alter table public.transactions
  add constraint transactions_category_values_check
  check (
    category is null
    or category in ('fijo', 'variable', 'hormiga', 'factura')
  ) not valid;

do $$
begin
  begin
    alter table public.transactions
      validate constraint transactions_category_values_check;
  exception when check_violation then
    raise notice 'La restricción transactions_category_values_check quedó como NOT VALID: hay categorías antiguas fuera del catálogo. Corrígelas y vuelve a validarla.';
  end;
end;
$$;

-- 8. Regla completa ingresos/gastos según el código del tipo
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

  if v_type_code = 'income' and new.category is not null then
    raise exception 'Los ingresos no llevan categoría.';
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

drop trigger if exists validate_transaction_category_before_write on public.transactions;
create trigger validate_transaction_category_before_write
before insert or update on public.transactions
for each row
execute function public.validate_transaction_category();

-- 9. Eliminar la columna antigua y crear el índice de la nueva FK
alter table public.transactions
  drop column if exists type;

drop index if exists public.transactions_user_type_idx;
create index if not exists transactions_user_type_idx
  on public.transactions (user_id, type_id);

-- 10. RLS del catálogo: lectura para usuarios autenticados, sin escritura
alter table public.transaction_types enable row level security;

drop policy if exists "Authenticated users can read transaction types" on public.transaction_types;
create policy "Authenticated users can read transaction types"
  on public.transaction_types
  for select
  to authenticated
  using (true);

revoke insert, update, delete on public.transaction_types from anon, authenticated;
grant select on public.transaction_types to authenticated;

-- 11. Aviso por gastos antiguos sin categoría (no bloquea la migración)
do $$
declare
  invalid_expenses integer;
begin
  select count(*) into invalid_expenses
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  where tt.code = 'expense'
    and (
      t.category is null
      or t.category not in ('fijo', 'variable', 'hormiga', 'factura')
    );

  if invalid_expenses > 0 then
    raise notice 'Existen % gasto(s) sin categoría válida. Edítalos en la app; los nuevos movimientos ya están protegidos por el trigger.', invalid_expenses;
  end if;
end;
$$;

-- 12. Pedir a PostgREST que recargue el esquema para reconocer type_id
--     y la relación con transaction_types.
notify pgrst, 'reload schema';
