# Instrucciones de Base de Datos y Migraciones SQL - PocketControl

Este directorio contiene las migraciones SQL ordenadas y ejecutables para configurar PostgreSQL y Row Level Security (RLS) en Supabase.

## Orden de ejecución

1. `migrations/0001_schema.sql`: Creación de extensiones, funciones, tabla `public.transactions`, restricciones `CHECK`, índices y trigger de actualización `updated_at`.
2. `migrations/0002_security.sql`: Activación estricta de Row Level Security (RLS) y políticas de aislamiento para `SELECT`, `INSERT`, `UPDATE` y `DELETE` limitadas a `auth.uid() = user_id`.
3. `migrations/0003_storage.sql`: Documentación de almacenamiento (no requerido en el MVP).
4. `migrations/0004_seed.sql`: Guía para carga de datos de prueba seguros.
5. `migrations/0005_income_categories.sql`: Permitió categorías opcionales en ingresos (decisión revertida).
6. `migrations/0006_income_category_strict.sql`: **Obligatoria**: restaura la regla del MVP (categoría nula en ingresos). Normaliza los ingresos y reaplica la restricción `transactions_category_rule`. Si existen gastos antiguos sin categoría válida, la restricción queda como `NOT VALID`; corrige esos gastos y ejecuta `ALTER TABLE public.transactions VALIDATE CONSTRAINT transactions_category_rule;`.
7. `migrations/0007_transaction_types.sql`: **Obligatoria**: crea el catálogo `public.transaction_types` (IDs `1` ingreso y `2` gasto), rellena `transactions.type_id` desde `type`, crea la llave foránea, elimina la columna `type`, añade el trigger `validate_transaction_category_before_write` y la RLS de lectura del catálogo. **Aplícala junto con la versión actual del frontend**, que ya consulta `type_id`.
8. `migrations/0008_income_categories_reactivation.sql`: **Obligatoria**: reactiva categorías opcionales en ingresos (`nomina`, `ocasional`, `negocio`, `rendimiento`, `otro`). Amplía `transactions_category_values_check` y actualiza el trigger. **Aplícala junto con el frontend actualizado**.
9. `migrations/0009_transaction_categories.sql`: **Obligatoria**: crea el catálogo `public.transaction_categories` (IDs `1`–`4` gastos, `5`–`9` ingresos), rellena `transactions.category_id` desde `category`, crea la llave foránea, actualiza el trigger y elimina la columna `category`. **Aplícala junto con el frontend actualizado**.

> `0007` reemplaza la columna `type` por la llave foránea numérica `type_id`. `0009` reemplaza la columna `category` por la llave foránea numérica `category_id`. No apliques `0007` ni `0009` sobre una versión antigua de la app ni publiques la app nueva antes de aplicarlas.

---

## Cómo aplicar en Supabase

### Opción 1: Supabase Web Dashboard (Recomendada)
1. Inicia sesión en tu proyecto de Supabase en [https://supabase.com/dashboard](https://supabase.com/dashboard).
2. Entra a **SQL Editor** en el menú lateral izquierdo.
3. Copia y pega el contenido de `0001_schema.sql` y haz clic en **Run**.
4. Copia y pega el contenido de `0002_security.sql` y haz clic en **Run**.
5. Si tu proyecto aplicó `0005_income_categories.sql`, copia y pega `0006_income_category_strict.sql` y haz clic en **Run** para restaurar la regla del MVP. Revisa el panel **Messages**: si aparece un aviso de gastos sin categoría, corrígelos desde la app y luego valida la restricción con `ALTER TABLE public.transactions VALIDATE CONSTRAINT transactions_category_rule;`.
6. Copia y pega `0007_transaction_types.sql` y haz clic en **Run**. Revisa el panel **Messages**; si avisa de gastos sin categoría, edítalos en la app. Después reinicia `npm run dev` para que el frontend consulte el nuevo esquema.
7. Copia y pega `0008_income_categories_reactivation.sql` y haz clic en **Run** para reactivar las categorías opcionales de ingreso. Después reinicia `npm run dev`.
8. Copia y pega `0009_transaction_categories.sql` y haz clic en **Run**. Revisa el panel **Messages**; si avisa de gastos sin categoría, edítalos en la app. Después reinicia `npm run dev` para que el frontend consulte las nuevas llaves foráneas.

### Opción 2: Supabase CLI
```bash
supabase db push
# o bien
supabase migration up
```

---

## Consultas de verificación

Para comprobar que las restricciones y la seguridad funcionan correctamente:

### 1. Verificar existencia de las tablas e índices
```sql
select table_name, column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name in ('transactions', 'transaction_types', 'transaction_categories')
order by table_name, ordinal_position;

select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in ('transactions', 'transaction_types', 'transaction_categories');

-- Debe existir transactions.type_id (smallint, NOT NULL) y
-- transactions.category_id (smallint, NULL). Ya NO deben existir
-- transactions.type ni transactions.category.
```

### 1b. Verificar los catálogos y las llaves foráneas
```sql
select id, code, name
from public.transaction_types
order by id;
-- Debe devolver: (1, 'income', 'Ingreso') y (2, 'expense', 'Gasto')

select id, code, name, type_id
from public.transaction_categories
order by id;
-- Debe devolver 9 filas: 1-4 con type_id 2 (gasto) y 5-9 con type_id 1 (ingreso)

select conname, pg_get_constraintdef(oid) as definicion
from pg_constraint
where conrelid = 'public.transactions'::regclass
  and conname in ('transactions_type_id_fkey', 'transactions_category_id_fkey');

select count(*) filter (where type_id is null) as sin_tipo
from public.transactions;
-- Debe ser 0

-- Los gastos sin categoría (legados) deben ser 0 tras corregirlos en la app:
select count(*) as gastos_sin_categoria
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where tt.code = 'expense' and t.category_id is null;
```

### 2. Verificar que RLS está activo
```sql
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
  and tablename in ('transactions', 'transaction_types', 'transaction_categories');
-- Debe retornar rowsecurity = true en las tres tablas
```

### 3. Verificar las políticas RLS
```sql
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('transactions', 'transaction_types', 'transaction_categories');

-- transactions debe listar:
-- 1. "Users can read own transactions" (SELECT)
-- 2. "Users can insert own transactions" (INSERT)
-- 3. "Users can update own transactions" (UPDATE)
-- 4. "Users can delete own transactions" (DELETE)
-- transaction_types debe listar solo:
-- 5. "Authenticated users can read transaction types" (SELECT)
--    Sin políticas de INSERT, UPDATE ni DELETE.
-- transaction_categories debe listar solo:
-- 6. "Authenticated users can read transaction categories" (SELECT)
--    Sin políticas de INSERT, UPDATE ni DELETE.
```

### 4. Probar restricciones críticas
```sql
-- Los IDs del catálogo son 1 = income y 2 = expense.
-- Los IDs de categorías son 1-4 (gastos) y 5-9 (ingresos).

-- Caso A: Gasto sin categoría (debe fallar por el trigger validate_transaction_category_before_write)
-- insert into public.transactions (user_id, type_id, category_id, amount, description, transaction_date)
-- values (auth.uid(), 2, null, 10000, 'Test inválido', current_date);

-- Caso B: Monto cero o negativo (debe fallar por amount > 0)
-- insert into public.transactions (user_id, type_id, category_id, amount, description, transaction_date)
-- values (auth.uid(), 2, 2, 0, 'Test monto cero', current_date);

-- Caso C: Ingreso con categoría de ingreso válida (debe funcionar)
-- insert into public.transactions (user_id, type_id, category_id, amount, description, transaction_date)
-- values (auth.uid(), 1, 5, 50000, 'Test ingreso', current_date);

-- Caso C2: Ingreso con categoría de gasto (debe fallar por el trigger)
-- insert into public.transactions (user_id, type_id, category_id, amount, description, transaction_date)
-- values (auth.uid(), 1, 1, 50000, 'Test ingreso', current_date);

-- Caso D: type_id inexistente (debe fallar por transactions_type_id_fkey)
-- insert into public.transactions (user_id, type_id, category_id, amount, description, transaction_date)
-- values (auth.uid(), 99, 2, 50000, 'Test tipo inválido', current_date);

-- Caso E: category_id inexistente (debe fallar por transactions_category_id_fkey)
-- insert into public.transactions (user_id, type_id, category_id, amount, description, transaction_date)
-- values (auth.uid(), 2, 99, 50000, 'Test categoría inválida', current_date);
```
