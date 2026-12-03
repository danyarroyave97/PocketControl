-- ==============================================================================
-- PocketControl - Migración 0004: Datos iniciales de prueba (Seed no sensible)
-- ==============================================================================

-- IMPORTANTE:
-- Por razones de seguridad (Supabase Auth), no se deben insertar usuarios directamente
-- en auth.users con contraseñas en texto plano desde SQL.
--
-- Para poblar datos de prueba en un entorno local o de desarrollo:
-- 1. Regístrate en la aplicación o crea un usuario desde el panel de Supabase Auth.
-- 2. Copia el UID del usuario (UUID).
-- 3. Si deseas insertar movimientos de prueba, puedes ejecutar el siguiente bloque
--    reemplazando 'TU_USER_UUID_AQUI' con el UID real:

/*
do $$
declare
  target_user_id uuid := '00000000-0000-0000-0000-000000000000'::uuid; -- Reemplazar con UID real
begin
  if target_user_id != '00000000-0000-0000-0000-000000000000'::uuid then
    insert into public.transactions (user_id, type, amount, description, category, transaction_date)
    values
      (target_user_id, 'income', 2500000.00, 'Salario quincenal', null, current_date - interval '5 days'),
      (target_user_id, 'expense', 850000.00, 'Arriendo de vivienda', 'fijo', current_date - interval '4 days'),
      (target_user_id, 'expense', 120000.00, 'Factura de energía Enel', 'factura', current_date - interval '3 days'),
      (target_user_id, 'expense', 45000.00, 'Café y merienda', 'hormiga', current_date - interval '2 days'),
      (target_user_id, 'expense', 180000.00, 'Mercado de víveres', 'variable', current_date - interval '1 day');
  end if;
end;
$$;
*/
