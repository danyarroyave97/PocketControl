-- ==============================================================================
-- PocketControl - Consultas de cálculos (equivalente SQL a la app)
-- Muestra cómo la app calcula movimientos y reportes, pero en SQL.
-- Las consultas usan el esquema normalizado después de 0007/0008/0009:
--   transactions.type_id      -> transaction_types (income/expense)
--   transactions.category_id  -> transaction_categories (9 códigos)
-- La app hace estos cálculos en JS (src/utils/financialCalculations.js,
-- src/pages/DashboardPage.jsx, PanelPrincipalView, BalanceYReportesView,
-- MovimientosView y ChartOverview). Aquí están las versiones SQL.
--
-- Uso en Supabase SQL Editor:
--   - Las consultas filtran por `auth.uid()` (igual que la app con RLS).
--   - OJO: en el SQL Editor `auth.uid()` es NULL, así que esas consultas
--     devuelven 0. Primero encuentra tu usuario (sección 0A) y luego
--     reemplaza `auth.uid()` por `'TU_USER_ID'::uuid` en las consultas.
--   - Los montos son NUMERIC(14,2) en COP; no se formatean aquí.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 0A. Diagnóstico rápido (ejecuta esto primero)
-- 1) Confirma que auth.uid() es NULL en el editor:
--    select auth.uid() as uid_editor;
-- 2) Encuentra tu user_id:
--    select id, email from auth.users;
--    -- o los user_id que tienen movimientos:
--    select distinct user_id from public.transactions;
-- 3) Confirma que hay datos y en qué fechas:
--    select count(*) as total, min(transaction_date) as desde, max(transaction_date) as hasta
--    from public.transactions;
-- 4) Luego corre la consulta 1 reemplazando auth.uid() por tu id:
--    ... where t.user_id = 'PUID'::uuid
-- ------------------------------------------------------------------------------

select auth.uid() as uid_editor,
       current_date,
       date_trunc('month', current_date)::date as mes_actual;

select count(*) as total_movimientos,
       min(transaction_date) as desde,
       max(transaction_date) as hasta
from public.transactions;

select distinct t.user_id, a.email
from public.transactions t
left join auth.users a on a.id = t.user_id;

-- ------------------------------------------------------------------------------
-- 0. Periodo del panel: mes calendario actual
-- Equivalente a getCurrentMonthRange() en src/utils/formatters.js
-- (primer día y último día del mes actual).
-- ------------------------------------------------------------------------------

with periodo as (
  select
    date_trunc('month', current_date)::date as mes_inicio,
    (date_trunc('month', current_date) + interval '1 month - 1 day')::date as mes_fin
)
select * from periodo;

-- ------------------------------------------------------------------------------
-- 1. Panel principal: ingresos, gastos y balance del mes actual
-- Equivalente a DashboardPage.jsx (periodTransactions ->
-- calculateTotalIncome / calculateTotalExpense / calculateBalance)
-- + BalanceYReportesView.jsx (savingsPercentage) + PanelPrincipalView
-- (expensePercentage).
-- Equivalente JS:
--   totalIncome   = sum(amount where type='income' and date in mes)
--   totalExpense  = sum(amount where type='expense' and date in mes)
--   balance       = totalIncome - totalExpense
--   savingsPct    = round(balance / totalIncome * 100) si totalIncome > 0
--   expensePct    = min(round(totalExpense / totalIncome * 100), 100)
-- ------------------------------------------------------------------------------

with periodo as (
  select
    date_trunc('month', current_date)::date as mes_inicio,
    (date_trunc('month', current_date) + interval '1 month')::date as mes_fin_exclusivo
),
base as (
  select
    tt.code as tipo,
    t.amount
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  cross join periodo p
  where t.user_id = auth.uid()
    and t.transaction_date >= p.mes_inicio
    and t.transaction_date < p.mes_fin_exclusivo
)
select
  coalesce(sum(amount) filter (where tipo = 'income'), 0) as total_income,
  coalesce(sum(amount) filter (where tipo = 'expense'), 0) as total_expense,
  coalesce(sum(case
    when tipo = 'income' then amount
    when tipo = 'expense' then -amount
  end), 0) as balance,
  case
    when coalesce(sum(amount) filter (where tipo = 'income'), 0) > 0
    then greatest(0, round(
      coalesce(sum(case when tipo = 'income' then amount when tipo = 'expense' then -amount end), 0)
      / nullif(sum(amount) filter (where tipo = 'income'), 0) * 100
    )::int)
    else 0
  end as savings_percentage,
  case
    when coalesce(sum(amount) filter (where tipo = 'income'), 0) > 0
    then least(100, round(
      sum(amount) filter (where tipo = 'expense')
      / nullif(sum(amount) filter (where tipo = 'income'), 0) * 100
    )::int)
    else 0
  end as expense_percentage,
  (coalesce(sum(case when tipo = 'income' then amount when tipo = 'expense' then -amount end), 0) < 0)
    as balance_negativo
from base;

-- ------------------------------------------------------------------------------
-- 2. Saldo histórico (todos los movimientos)
-- Equivalente a allTimeBalance en DashboardPage.jsx:
--   calculateBalance(transactions) sin filtrar por fechas.
-- La app lo usa como base para proyectar el balance del formulario.
-- ------------------------------------------------------------------------------

select
  coalesce(sum(t.amount) filter (where tt.code = 'income'), 0) as total_income_historico,
  coalesce(sum(t.amount) filter (where tt.code = 'expense'), 0) as total_expense_historico,
  coalesce(sum(case
    when tt.code = 'income' then t.amount
    when tt.code = 'expense' then -t.amount
  end), 0) as balance_historico
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where t.user_id = auth.uid();

-- ------------------------------------------------------------------------------
-- 3. Lista de movimientos (equivalente a transactionService.getTransactions)
-- Equivalente JS:
--   order transaction_date desc, created_at desc, id desc
-- La app traduce type_id/category_id a códigos en el servicio.
-- ------------------------------------------------------------------------------

select
  t.id,
  tt.code as tipo,
  tc.code as categoria,
  tc.name as categoria_nombre,
  t.amount,
  t.description,
  t.transaction_date,
  t.created_at
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
order by t.transaction_date desc, t.created_at desc, t.id desc;

-- ------------------------------------------------------------------------------
-- 4. Últimos 5 movimientos del panel
-- Equivalente a recentTransactions = transactions.slice(0, 5)
-- en PanelPrincipalView.jsx.
-- ------------------------------------------------------------------------------

select
  t.id,
  tt.code as tipo,
  tc.code as categoria,
  t.amount,
  t.description,
  t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
order by t.transaction_date desc, t.created_at desc, t.id desc
limit 5;

-- ------------------------------------------------------------------------------
-- 5. Filtros de MovimientosView
-- Equivalente a filterTransactions() en financialCalculations.js
-- (type, category, startDate, endDate) + búsqueda por texto.
-- Cambia los valores de ejemplo para probar cada filtro.
-- ------------------------------------------------------------------------------

-- 5a. Solo gastos / solo ingresos (pillFilter)
select
  t.id, tt.code as tipo, tc.code as categoria, t.amount, t.description, t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
  and tt.code = 'expense' -- cambia a 'income' para solo ingresos
order by t.transaction_date desc, t.created_at desc, t.id desc;

-- 5b. Por categoría (categoría de gasto o de ingreso)
-- Ejemplos: 'hormiga', 'fijo', 'nomina', 'rendimiento'
select
  t.id, tt.code as tipo, tc.code as categoria, t.amount, t.description, t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
  and tc.code = 'hormiga'
order by t.transaction_date desc, t.created_at desc, t.id desc;

-- 5c. Por rango de fechas (reemplaza 'YYYY-MM-DD')
select
  t.id, tt.code as tipo, tc.code as categoria, t.amount, t.description, t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
  and t.transaction_date >= date '2026-11-01'
  and t.transaction_date <= date '2026-11-30'
order by t.transaction_date desc, t.created_at desc, t.id desc;

-- 5d. Combinado: tipo + categoría + fechas (como la app)
select
  t.id, tt.code as tipo, tc.code as categoria, t.amount, t.description, t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
  and tt.code = 'expense'
  and tc.code = 'variable'
  and t.transaction_date >= date '2026-11-01'
  and t.transaction_date <= date '2026-11-30'
order by t.transaction_date desc, t.created_at desc, t.id desc;

-- 5e. Búsqueda por texto (descripción o categoría)
-- Equivalente al filtro searchTerm de MovimientosView.
select
  t.id, tt.code as tipo, tc.code as categoria, t.amount, t.description, t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
  and (
    t.description ilike '%gaseosa%'
    or coalesce(tc.code, '') ilike '%gaseosa%'
  )
order by t.transaction_date desc, t.created_at desc, t.id desc;

-- 5f. Resumen de la vista filtrada (las 3 tarjetas de MovimientosView)
-- Equivalente a summaryIncome / summaryExpense / summaryBalance
-- calculados sobre filteredList. Cambia los filtros de ejemplo.
with filtrados as (
  select t.amount, tt.code as tipo
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  left join public.transaction_categories tc on tc.id = t.category_id
  where t.user_id = auth.uid()
    -- Ejemplo: todos los movimientos del mes actual
    and t.transaction_date >= date_trunc('month', current_date)::date
    and t.transaction_date < (date_trunc('month', current_date) + interval '1 month')::date
    -- Descomenta para filtrar por tipo/categoría:
    -- and tt.code = 'income'
    -- and tc.code = 'nomina'
    -- and t.description ilike '%palabra%'
)
select
  coalesce(sum(amount) filter (where tipo = 'income'), 0) as total_entro,
  coalesce(sum(amount) filter (where tipo = 'expense'), 0) as total_salio,
  coalesce(sum(case when tipo = 'income' then amount else -amount end), 0) as te_queda,
  count(*) as cantidad_movimientos
from filtrados;

-- ------------------------------------------------------------------------------
-- 6. Distribución de gastos por categoría (mes actual)
-- Equivalente a calculateExpenseByCategory() + getCatPercentage()
-- de BalanceYReportesView.jsx.
-- Equivalente JS:
--   categoryExpenses = { fijo: sum, variable: sum, hormiga: sum, factura: sum }
--   percentage = round(amount / totalExpense * 100)
-- ------------------------------------------------------------------------------

with periodo as (
  select
    date_trunc('month', current_date)::date as mes_inicio,
    (date_trunc('month', current_date) + interval '1 month')::date as mes_fin_exclusivo
),
gastos as (
  select
    tc.code as categoria,
    coalesce(sum(t.amount), 0) as monto
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  left join public.transaction_categories tc on tc.id = t.category_id
  cross join periodo p
  where t.user_id = auth.uid()
    and tt.code = 'expense'
    and t.transaction_date >= p.mes_inicio
    and t.transaction_date < p.mes_fin_exclusivo
  group by tc.code
),
totales as (
  select coalesce(sum(monto), 0) as total_gastos from gastos
)
select
  coalesce(c.code, g.categoria) as categoria,
  coalesce(g.monto, 0) as monto,
  case
    when t.total_gastos = 0 then 0
    else round(coalesce(g.monto, 0) / t.total_gastos * 100)::int
  end as porcentaje
from (values ('fijo'), ('variable'), ('hormiga'), ('factura')) as c(code)
left join gastos g on g.categoria = c.code
cross join totales t
order by monto desc;

-- ------------------------------------------------------------------------------
-- 7. Distribución de ingresos por categoría (mes actual)
-- Equivalente al mismo patrón que gastos, pero para ingresos
-- (categorías reactivadas en 0008/0009). Incluye "sin categoría".
-- ------------------------------------------------------------------------------

with periodo as (
  select
    date_trunc('month', current_date)::date as mes_inicio,
    (date_trunc('month', current_date) + interval '1 month')::date as mes_fin_exclusivo
),
ingresos as (
  select
    coalesce(tc.code, 'sin_categoria') as categoria,
    coalesce(sum(t.amount), 0) as monto
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  left join public.transaction_categories tc on tc.id = t.category_id
  cross join periodo p
  where t.user_id = auth.uid()
    and tt.code = 'income'
    and t.transaction_date >= p.mes_inicio
    and t.transaction_date < p.mes_fin_exclusivo
  group by tc.code
),
totales as (
  select coalesce(sum(monto), 0) as total_ingresos from ingresos
)
select
  i.categoria,
  i.monto,
  case
    when t.total_ingresos = 0 then 0
    else round(i.monto / t.total_ingresos * 100)::int
  end as porcentaje
from ingresos i
cross join totales t
order by i.monto desc;

-- ------------------------------------------------------------------------------
-- 8. Reporte completo del mes (Equivalente a BalanceYReportesView)
-- Sección 1: ingresos / gastos / balance / ahorro (%)
-- Sección 2: distribución por categoría de gasto (ver consulta 6)
-- ------------------------------------------------------------------------------

with periodo as (
  select
    date_trunc('month', current_date)::date as mes_inicio,
    (date_trunc('month', current_date) + interval '1 month')::date as mes_fin_exclusivo
),
base as (
  select t.amount, tt.code as tipo
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  cross join periodo p
  where t.user_id = auth.uid()
    and t.transaction_date >= p.mes_inicio
    and t.transaction_date < p.mes_fin_exclusivo
)
select
  periodo.mes_inicio,
  periodo.mes_fin_exclusivo - interval '1 day' as mes_fin,
  coalesce(sum(amount) filter (where tipo = 'income'), 0) as ingresaron,
  coalesce(sum(amount) filter (where tipo = 'expense'), 0) as gastaste,
  coalesce(sum(case when tipo = 'income' then amount else -amount end), 0) as te_sobraron,
  case
    when sum(amount) filter (where tipo = 'income') > 0
    then greatest(0, round(
      coalesce(sum(case when tipo = 'income' then amount else -amount end), 0)
      / nullif(sum(amount) filter (where tipo = 'income'), 0) * 100
    )::int)
    else 0
  end as retencion_porcentaje
from base
cross join periodo
group by periodo.mes_inicio, periodo.mes_fin_exclusivo;

-- ------------------------------------------------------------------------------
-- 9. Datos para gráficos (ChartOverview.jsx)
-- 9a. Barras: ingresos vs gastos del mes
-- 9b. Dona: gastos por categoría del mes
-- ------------------------------------------------------------------------------

-- 9a. Comparativa ingresos vs gastos
select
  'Ingresos' as barra,
  coalesce(sum(t.amount) filter (where tt.code = 'income'), 0) as monto
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where t.user_id = auth.uid()
  and t.transaction_date >= date_trunc('month', current_date)::date
  and t.transaction_date < (date_trunc('month', current_date) + interval '1 month')::date
union all
select
  'Gastos',
  coalesce(sum(t.amount) filter (where tt.code = 'expense'), 0)
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where t.user_id = auth.uid()
  and t.transaction_date >= date_trunc('month', current_date)::date
  and t.transaction_date < (date_trunc('month', current_date) + interval '1 month')::date;

-- 9b. Dona: gastos por categoría (mismo orden que el gráfico)
select
  tc.code as categoria,
  coalesce(sum(t.amount), 0) as monto
from public.transaction_categories tc
left join public.transactions t
  on t.category_id = tc.id
  and t.user_id = auth.uid()
  and t.transaction_date >= date_trunc('month', current_date)::date
  and t.transaction_date < (date_trunc('month', current_date) + interval '1 month')::date
where tc.type_id = (select id from public.transaction_types where code = 'expense')
group by tc.id, tc.code, tc.name
order by case tc.code when 'fijo' then 1 when 'variable' then 2 when 'hormiga' then 3 when 'factura' then 4 end;

-- ------------------------------------------------------------------------------
-- 10. Serie mensual ingresos vs gastos (historial para gráficos)
-- La app solo calcula el mes actual; esta consulta es la versión SQL
-- para ver la evolución mes a mes.
-- ------------------------------------------------------------------------------

select
  date_trunc('month', t.transaction_date)::date as mes,
  coalesce(sum(t.amount) filter (where tt.code = 'income'), 0) as ingresos,
  coalesce(sum(t.amount) filter (where tt.code = 'expense'), 0) as gastos,
  coalesce(sum(case when tt.code = 'income' then t.amount else -t.amount end), 0) as balance,
  count(*) as movimientos
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where t.user_id = auth.uid()
group by date_trunc('month', t.transaction_date)::date
order by mes desc;

-- ------------------------------------------------------------------------------
-- 11. Formato COP (solo presentación, no afecta los cálculos)
-- Equivalente a formatCOP() en formatters.js (Intl 'es-CO', moneda COP).
-- Aquí solo como ejemplo; la app formatea en el frontend.
-- ------------------------------------------------------------------------------

with totales as (
  select
    coalesce(sum(t.amount) filter (where tt.code = 'income'), 0) as ingresos,
    coalesce(sum(t.amount) filter (where tt.code = 'expense'), 0) as gastos
  from public.transactions t
  join public.transaction_types tt on tt.id = t.type_id
  where t.user_id = auth.uid()
    and t.transaction_date >= date_trunc('month', current_date)::date
    and t.transaction_date < (date_trunc('month', current_date) + interval '1 month')::date
)
select
  ingresos,
  to_char(ingresos, 'FM$#,##0') as ingresos_cop_sin_decimales,
  to_char(ingresos, 'FM$#,##0.00') as ingresos_cop_con_decimales,
  gastos,
  ingresos - gastos as balance
from totales;

-- ------------------------------------------------------------------------------
-- 12. Verificaciones de integridad (lo que la app valida en JS)
-- Equivalente a validateTransaction().
-- ```sql
-- -- Gastos sin categoría (legados, la app los marca "Sin categoría")
-- select count(*), coalesce(sum(t.amount), 0) as monto_sin_clasificar
-- from public.transactions t
-- join public.transaction_types tt on tt.id = t.type_id
-- where t.user_id = auth.uid() and tt.code = 'expense' and t.category_id is null;
--
-- -- Categoría de otro tipo (el trigger no debería dejar pasar)
-- select t.id, tt.code as tipo_movimiento, tc.code as categoria
-- from public.transactions t
-- join public.transaction_types tt on tt.id = t.type_id
-- left join public.transaction_categories tc on tc.id = t.category_id
-- where t.user_id = auth.uid()
--   and t.category_id is not null
--   and tc.type_id <> t.type_id;
-- ```

-- Gastos sin categoría (legados)
select
  count(*) as gastos_sin_categoria,
  coalesce(sum(t.amount), 0) as monto_sin_clasificar
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
where t.user_id = auth.uid()
  and tt.code = 'expense'
  and t.category_id is null;

-- Categoría de otro tipo (no debería existir por el trigger)
select
  t.id,
  tt.code as tipo_movimiento,
  tc.code as categoria,
  t.amount,
  t.description,
  t.transaction_date
from public.transactions t
join public.transaction_types tt on tt.id = t.type_id
left join public.transaction_categories tc on tc.id = t.category_id
where t.user_id = auth.uid()
  and t.category_id is not null
  and tc.type_id <> t.type_id;
