-- ==============================================================================
-- PocketControl - Migración 0001: Esquema de base de datos
-- Tabla: public.transactions
-- ==============================================================================

-- 1. Asegurar extensión para generación de UUID
create extension if not exists "pgcrypto";

-- 2. Función genérica para actualización automática de updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Tabla principal de movimientos
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  description varchar(150) not null check (length(trim(description)) > 0),
  category text,
  transaction_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Regla de negocio: gastos requieren categoría ('fijo', 'variable', 'hormiga', 'factura')
  -- Ingresos no deben tener categoría en el MVP (debe ser null)
  constraint transactions_category_rule check (
    (type = 'income' and category is null)
    or
    (type = 'expense' and category in ('fijo', 'variable', 'hormiga', 'factura'))
  )
);

-- 4. Índices para optimizar consultas frecuentes por usuario y periodo
create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc);

create index if not exists transactions_user_type_idx
  on public.transactions (user_id, type);

-- 5. Trigger para actualizar automáticamente updated_at
drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at
before update on public.transactions
for each row
execute function public.set_updated_at();
