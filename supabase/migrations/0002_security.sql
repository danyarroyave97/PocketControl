-- ==============================================================================
-- PocketControl - Migración 0002: Seguridad y Row Level Security (RLS)
-- Políticas estrictas por usuario para public.transactions
-- ==============================================================================

-- 1. Habilitar RLS obligatoriamente
alter table public.transactions enable row level security;

-- 2. Eliminar políticas preexistentes si se reaplica la migración
drop policy if exists "Users can read own transactions" on public.transactions;
drop policy if exists "Users can insert own transactions" on public.transactions;
drop policy if exists "Users can update own transactions" on public.transactions;
drop policy if exists "Users can delete own transactions" on public.transactions;

-- 3. Política de lectura: los usuarios solo pueden consultar sus propios movimientos
create policy "Users can read own transactions"
  on public.transactions
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 4. Política de inserción: los usuarios solo pueden insertar registros donde user_id sea su propio auth.uid()
create policy "Users can insert own transactions"
  on public.transactions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- 5. Política de actualización: solo pueden modificar sus propios registros y no pueden transferirlos a otro usuario
create policy "Users can update own transactions"
  on public.transactions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 6. Política de eliminación: solo pueden borrar sus propios registros
create policy "Users can delete own transactions"
  on public.transactions
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- NOTA DE SEGURIDAD:
-- No se crea ninguna política para el rol "anon".
-- Las solicitudes anónimas no tienen acceso de lectura ni escritura a public.transactions.
