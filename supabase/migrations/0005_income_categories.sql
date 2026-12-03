-- ==============================================================================
-- PocketControl - Migración 0005: Permitir categorías en Ingresos
-- Permite categorías en ingresos (nómina, ocasional, negocio, rendimiento u opcional null)
-- mientras mantiene las restricciones estrictas de gastos (fijo, variable, hormiga, factura).
-- ==============================================================================

-- 1. Eliminar la restricción previa de categorías
alter table public.transactions
  drop constraint if exists transactions_category_rule;

-- 2. Añadir la nueva restricción que admite categorías de ingreso opcionales
alter table public.transactions
  add constraint transactions_category_rule check (
    (
      type = 'expense' and category in ('fijo', 'variable', 'hormiga', 'factura')
    )
    or
    (
      type = 'income' and (
        category is null or category in ('nomina', 'ocasional', 'negocio', 'rendimiento', 'otro')
      )
    )
  );

