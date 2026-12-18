-- ==============================================================================
-- PocketControl - Migración 0012: Eliminación de la propia cuenta
-- ==============================================================================
-- Permite que un usuario autenticado elimine su cuenta desde la app sin
-- exponer `service_role` en el cliente (AGENTS.md).
--
-- La función es `security definer` y usa `auth.uid()` como única fuente de
-- identidad: el cliente no puede indicar qué usuario borrar. Al eliminar la
-- fila de `auth.users`, las tablas con `on delete cascade` (transactions)
-- se limpian automáticamente.
--
-- Requisito: ejecutar esta migración en el SQL Editor de Supabase.
-- ==============================================================================

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'No hay una sesión autenticada.';
  end if;

  delete from auth.users where id = current_user_id;
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

comment on function public.delete_own_account() is
  'Elimina la cuenta del usuario autenticado. Solo accesible para authenticated.';
