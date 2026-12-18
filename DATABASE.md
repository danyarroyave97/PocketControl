# DATABASE.md --- Modelo de datos de PocketControl

## 1. Motor y principios

-   Motor: PostgreSQL administrado por Supabase.
-   Autenticación: Supabase Auth.
-   Tabla de movimientos vinculada a `auth.users`.
-   RLS obligatorio.
-   Los importes usan `NUMERIC`, nunca tipos de punto flotante.
-   El balance se deriva de los movimientos; no se almacena como campo
    editable.

## 2. Modelo entidad-relación textual

``` text
auth.users (1) ─────────── (N) public.transactions (N) ─────── (1) public.transaction_types
                                      │ (N) ─────── (1) public.transaction_categories

Un usuario autenticado puede tener muchos movimientos.
Cada movimiento pertenece a exactamente un usuario.
Cada movimiento apunta a exactamente un tipo de movimiento del catálogo.
Cada categoría pertenece a un solo tipo de movimiento (ingreso o gasto).
Un movimiento puede apuntar a una categoría de su mismo tipo, o a ninguna
(solo los ingresos pueden no tener categoría).
```

El tipo de movimiento y las categorías se normalizan en catálogos
cerrados (`public.transaction_types` y
`public.transaction_categories`) porque se relacionan con cada movimiento
mediante llaves foráneas numéricas.

## 3. Tabla `public.transaction_types`

Catálogo cerrado de tipos de movimiento. La app traduce `type_id` al
código (`income` / `expense`) en la frontera con Supabase, de modo que la
lógica de dominio sigue trabajando con el código.

  -----------------------------------------------------------------------
  Campo                   Tipo                    Restricción /
                                                  descripción
  ----------------------- ----------------------- -----------------------
  `id`                    `SMALLINT`              PK, valor numérico
                                                  estable (`1` ingreso,
                                                  `2` gasto).

  `code`                  `TEXT`                  NOT NULL, UNIQUE,
                                                  `income` o `expense`.

  `name`                  `TEXT`                  NOT NULL, etiqueta
                                                  legible en español.

  `created_at`            `TIMESTAMPTZ`           NOT NULL, default
                                                  `now()`.
  -----------------------------------------------------------------------

Contenido esperado:

| `id` | `code`    | `name`    |
| ---- | --------- | --------- |
| 1    | `income`  | Ingreso   |
| 2    | `expense` | Gasto     |

RLS activo con una única política de lectura para usuarios autenticados.
No se conceden permisos de escritura desde el cliente: el catálogo solo
cambia mediante migraciones.

## 4. Tabla `public.transaction_categories`

Catálogo cerrado de categorías. Cada categoría pertenece a un solo tipo
de movimiento. La app traduce `category_id` al código en la frontera con
Supabase, de modo que la lógica de dominio sigue trabajando con el código.

  -----------------------------------------------------------------------
  Campo                   Tipo                    Restricción /
                                                  descripción
  ----------------------- ----------------------- -----------------------
  `id`                    `SMALLINT`              PK, valor numérico
                                                  estable.

  `code`                  `TEXT`                  NOT NULL, UNIQUE, uno
                                                  de los 9 códigos del
                                                  catálogo.

  `name`                  `TEXT`                  NOT NULL, etiqueta
                                                  legible en español.

  `type_id`               `SMALLINT`              NOT NULL, FK a
                                                  `transaction_types(id)`,
                                                  `ON UPDATE CASCADE`,
                                                  `ON DELETE RESTRICT`.

  `created_at`            `TIMESTAMPTZ`           NOT NULL, default
                                                  `now()`.
  -----------------------------------------------------------------------

Contenido esperado (los IDs son estables y no deben reutilizarse):

| `id` | `code`        | `name`      | `type_id` | Tipo    |
| ---- | ------------- | ----------- | --------- | ------- |
| 1    | `fijo`        | Fijo        | 2         | Gasto   |
| 2    | `variable`    | Variable    | 2         | Gasto   |
| 3    | `hormiga`     | Hormiga     | 2         | Gasto   |
| 4    | `factura`     | Factura     | 2         | Gasto   |
| 10   | `ocio`        | Ocio        | 2         | Gasto   |
| 5    | `nomina`      | Nómina      | 1         | Ingreso |
| 6    | `ocasional`   | Ocasional   | 1         | Ingreso |
| 7    | `negocio`     | Negocio     | 1         | Ingreso |
| 8    | `rendimiento` | Rendimiento | 1         | Ingreso |
| 9    | `otro`        | Otro        | 1         | Ingreso |

RLS activo con una única política de lectura para usuarios autenticados.
No se conceden permisos de escritura desde el cliente: el catálogo solo
cambia mediante migraciones.

## 5. Tabla `public.transactions`

  -----------------------------------------------------------------------
  Campo                   Tipo                    Restricción /
                                                  descripción
  ----------------------- ----------------------- -----------------------
  `id`                    `UUID`                  PK, generado con
                                                  `gen_random_uuid()`.

  `user_id`               `UUID`                  NOT NULL, FK a
                                                  `auth.users(id)`,
                                                  `ON DELETE CASCADE`.

  `type_id`               `SMALLINT`              NOT NULL, FK a
                                                  `transaction_types(id)`,
                                                  `ON UPDATE CASCADE`,
                                                  `ON DELETE RESTRICT`.

  `amount`                `NUMERIC(14,2)`         NOT NULL, mayor que
                                                  cero.

  `description`           `VARCHAR(150)`          NOT NULL, no vacía tras
                                                  trim.

  `category_id`           `SMALLINT`              Nula o FK a
                                                  `transaction_categories(id)`,
                                                  `ON UPDATE CASCADE`,
                                                  `ON DELETE RESTRICT`.
                                                  Obligatoria para
                                                  gastos (validada por
                                                  trigger); opcional para
                                                  ingresos.

  `transaction_date`      `DATE`                  NOT NULL, fecha
                                                  contable del
                                                  movimiento.

  `created_at`            `TIMESTAMPTZ`           NOT NULL, default
                                                  `now()`.

  `updated_at`            `TIMESTAMPTZ`           NOT NULL, default
                                                  `now()`.
  -----------------------------------------------------------------------

La regla de categorías no se hardcodea contra los IDs: el trigger
`validate_transaction_category_before_write` consulta el `code` del tipo
y de la categoría, y valida que los gastos tengan una categoría de gasto
(`fijo`, `variable`, `hormiga`, `factura`, `ocio`) y que los ingresos lleven
una categoría de ingreso (`nomina`, `ocasional`, `negocio`,
`rendimiento`, `otro`) o ninguna.

## 6. Migración SQL inicial

Guardar como `supabase/migrations/0001_schema.sql`:

``` sql
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  description varchar(150) not null
    check (length(trim(description)) > 0),
  category text,
  transaction_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint transactions_category_rule check (
    (type = 'income' and category is null)
    or
    (type = 'expense' and category in ('fijo', 'variable', 'hormiga', 'factura', 'ocio'))
  )
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc);

create index if not exists transactions_user_type_idx
  on public.transactions (user_id, type);

alter table public.transactions enable row level security;

create policy "Users can read own transactions"
  on public.transactions
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own transactions"
  on public.transactions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own transactions"
  on public.transactions
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own transactions"
  on public.transactions
  for delete
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_transactions_updated_at
before update on public.transactions
for each row
execute function public.set_updated_at();
```

Las políticas deben revisarse si se cambia el esquema de roles o el modo
de acceso. No crear políticas permisivas para `anon`.

> **Nota:** este bloque corresponde a `0001_schema.sql` y se conserva como
> referencia histórica. El esquema final incluye `public.transaction_types`
> y la columna `transactions.type_id` añadidas por
> `0007_transaction_types.sql`, las categorías opcionales de ingreso de
> `0008_income_categories_reactivation.sql` y el catálogo
> `public.transaction_categories` con `transactions.category_id` de
> `0009_transaction_categories.sql` y la categoría `ocio` de
> `0010_ocio_category.sql`.

### Migraciones versionadas

| Archivo | Propósito |
| --- | --- |
| `0001_schema.sql` | Tabla `public.transactions`, restricciones, índices y trigger de `updated_at`. |
| `0002_security.sql` | RLS y políticas por usuario para `SELECT`, `INSERT`, `UPDATE` y `DELETE`. |
| `0003_storage.sql` | Documenta que el MVP no usa Supabase Storage. |
| `0004_seed.sql` | Guía comentada para datos de prueba no sensibles. |
| `0005_income_categories.sql` | Permitió categorías opcionales en ingresos (cambio posterior revertido). |
| `0006_income_category_strict.sql` | Restaura la regla del MVP: categoría nula en ingresos y cuatro categorías de gasto. |
| `0007_transaction_types.sql` | Normaliza el tipo en `public.transaction_types`, añade `transactions.type_id`, el trigger de categoría, el índice `(user_id, type_id)` y la RLS de lectura del catálogo. |
| `0008_income_categories_reactivation.sql` | Reactiva categorías opcionales en ingresos (`nomina`, `ocasional`, `negocio`, `rendimiento`, `otro`): amplía `transactions_category_values_check` y el trigger. |
| `0009_transaction_categories.sql` | Normaliza las categorías en `public.transaction_categories`, añade `transactions.category_id`, actualiza el trigger y la RLS de lectura del catálogo. |
| `0010_ocio_category.sql` | Agrega la categoría de gasto `ocio` (ID `10`), amplía la restricción de códigos y actualiza el mensaje del trigger. |
| `0011_avatars_storage.sql` | Crea el bucket privado `avatars` (2 MB, JPG/PNG/WebP) y políticas RLS para que cada usuario autenticado solo gestione su propia foto. |
| `0012_delete_account.sql` | Crea la RPC `public.delete_own_account()` (`security definer`, solo `authenticated`) que elimina `auth.users` para `auth.uid()`; `transactions` se borra por `on delete cascade`. |

`0006` normaliza a `null` cualquier categoría de ingreso existente antes de
reaplicar la restricción estricta. Si detecta gastos antiguos sin categoría
válida, la restricción queda creada como `NOT VALID` (sigue aplicándose a
inserts y updates nuevos), muestra un aviso con el número de filas afectadas
y debes corregirlas desde la app antes de ejecutar:

```sql
alter table public.transactions
  validate constraint transactions_category_rule;
```

`0007` crea el catálogo con los IDs `1` (`income`) y `2` (`expense`),
rellena `type_id` desde la antigua columna `type`, exige `NOT NULL`, crea
la llave foránea `transactions_type_id_fkey`, elimina la columna `type` y
deja la validación de categorías en el trigger. Debe aplicarse junto con
esta versión del frontend: la app consulta `type_id` y la relación
`transaction_types(code)`.

`0008` reactiva las categorías opcionales de ingreso y revierte la
normalización a `null` de `0006`/`0007`. Debe aplicarse junto con el
frontend actualizado, que ya ofrece el selector de categoría de ingreso.

`0009` crea el catálogo de categorías con los IDs `1`–`4` para gastos y
`5`–`9` para ingresos, rellena `category_id` desde la antigua columna
`category`, crea la llave foránea `transactions_category_id_fkey`,
actualiza el trigger para validar que la categoría pertenezca al mismo
tipo y elimina la columna `category`. Debe aplicarse junto con esta
versión del frontend: la app consulta `type_id`, `category_id` y las
relaciones `transaction_types(code)` / `transaction_categories(code)`.

`0010` agrega la categoría de gasto `ocio` con ID `10` para salidas del
fin de semana y paseos planeados. La app la acepta como categoría válida;
debe aplicarse en Supabase antes de usarla en producción.

La regla vigente es la de este documento. `REQUISITOS.md` §5.7 debe
actualizarse si se mantiene la reactivación.

## 7. Integridad y autorización

-   `user_id` debe asignarse desde la sesión autenticada (`auth.uid()`),
    no confiar en un identificador arbitrario del cliente.
-   RLS debe permanecer activo incluso si se añade una API o lógica de
    servidor.
-   Las restricciones `CHECK`, `NOT NULL`, FK e índices son parte del
    contrato de datos.
-   Una solicitud con `user_id` de otra cuenta debe fallar o no devolver
    filas.
-   Las operaciones `UPDATE` deben conservar la propiedad del registro;
    `WITH CHECK` impide transferirlo a otro usuario.

## 8. Consultas y cálculos

Los totales deben calcularse considerando el usuario autenticado y el
periodo/filtros activos.

Ejemplo conceptual de agregación SQL:

``` sql
select
  coalesce(sum(t.amount) filter (where tt.code = 'income'), 0) as total_income,
  coalesce(sum(t.amount) filter (where tt.code = 'expense'), 0) as total_expense,
  coalesce(sum(case
    when tt.code = 'income' then t.amount
    when tt.code = 'expense' then -t.amount
  end), 0) as balance
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where t.user_id = auth.uid()
  and t.transaction_date >= date_trunc('month', current_date)::date
  and t.transaction_date < (date_trunc('month', current_date) + interval '1 month')::date;
```

En el MVP también se pueden calcular agregados en el cliente a partir de
filas obtenidas de forma segura, siempre que la consulta respete RLS y
la paginación no omita movimientos del periodo. Para volúmenes grandes,
preferir agregación en SQL.

## 9. Storage

El único uso aprobado de Supabase Storage son las fotos de perfil en el
bucket privado `avatars` (migración `0011_avatars_storage.sql`):

-   Ruta fija por usuario: `<auth.uid()>/avatar.webp`.
-   Límites replicados en el servidor: 2 MB y tipos JPG, PNG o WebP.
-   Políticas RLS en `storage.objects` limitan lectura, subida, reemplazo
  y borrado a la carpeta del propio usuario autenticado.
-   La app comprime y redimensiona en el navegador antes de subir, y
  muestra la foto con URL firmada temporal (bucket privado).

No crear otros buckets ni almacenar comprobantes sin aprobación y reglas
de privacidad, tamaño y retención.

## 10. Migraciones y cambios

-   Mantener migraciones SQL versionadas en `supabase/migrations/`.
-   No editar una migración ya aplicada en entornos compartidos; crear
    una nueva migración correctiva.
-   Probar migraciones en un proyecto de desarrollo antes de producción.
-   Documentar cambios de esquema, políticas e índices aquí.
-   No introducir datos personales o financieros reales en seeds o
    fixtures de prueba.

## 11. Pruebas de base de datos

1.  Insertar ingreso válido con usuario autenticado.
2.  Insertar gasto válido con cada categoría permitida.
3.  Rechazar monto cero y negativo.
4.  Rechazar un `type_id` que no exista en `transaction_types`.
5.  Rechazar gasto sin categoría o con categoría desconocida.
6.  Rechazar gasto con categoría de ingreso.
7.  Aceptar ingreso sin categoría y con cada categoría de ingreso
    permitida (`nomina`, `ocasional`, `negocio`, `rendimiento`, `otro`).
8.  Rechazar ingreso con categoría de gasto o con categoría desconocida.
9.  Rechazar descripción vacía.
10. Verificar que un usuario no lea, actualice ni elimine filas de otro.
11. Verificar que la eliminación de un usuario elimine sus movimientos
    por cascada.
12. Verificar actualización automática de `updated_at`.

## 12. Decisiones pendientes antes de ampliar el esquema

Cualquier función que involucre cuentas bancarias, sincronización,
archivos, terceros, pagos o datos compartidos requiere diseño de
seguridad y autorización explícita antes de implementarse.
