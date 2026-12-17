/**
 * Lista de categorías permitidas para gastos según REQUISITOS.md
 */
export const ALLOWED_EXPENSE_CATEGORIES = ['fijo', 'variable', 'hormiga', 'factura', 'ocio'];

/**
 * Lista de categorías opcionales para ingresos (reactivadas en la migración 0008).
 * Un ingreso puede llevar una de estas categorías o ninguna (null).
 */
export const ALLOWED_INCOME_CATEGORIES = ['nomina', 'ocasional', 'negocio', 'rendimiento', 'otro'];

/**
 * Verifica que una cadena sea una fecha real en formato YYYY-MM-DD.
 * @param {string} value
 * @returns {boolean}
 */
function isValidDateString(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Calcula el total acumulado de ingresos.
 * @param {Array} transactions
 * @returns {number}
 */
export function calculateTotalIncome(transactions = []) {
  if (!Array.isArray(transactions)) return 0;
  return transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
}

/**
 * Calcula el total acumulado de gastos.
 * @param {Array} transactions
 * @returns {number}
 */
export function calculateTotalExpense(transactions = []) {
  if (!Array.isArray(transactions)) return 0;
  return transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
}

/**
 * Calcula el balance neto: total de ingresos menos total de gastos.
 * @param {Array} transactions
 * @returns {number}
 */
export function calculateBalance(transactions = []) {
  return calculateTotalIncome(transactions) - calculateTotalExpense(transactions);
}

/**
 * Agrupa los gastos por categoría según las 5 categorías permitidas.
 * @param {Array} transactions
 * @returns {{ fijo: number, variable: number, hormiga: number, factura: number, ocio: number }}
 */
export function calculateExpenseByCategory(transactions = []) {
  const result = {
    fijo: 0,
    variable: 0,
    hormiga: 0,
    factura: 0,
    ocio: 0,
  };

  if (!Array.isArray(transactions)) return result;

  transactions
    .filter((t) => t.type === 'expense' && ALLOWED_EXPENSE_CATEGORIES.includes(t.category))
    .forEach((t) => {
      const amount = Number(t.amount) || 0;
      result[t.category] += amount;
    });

  return result;
}

/**
 * Filtra transacciones según tipo, categoría y rango de fechas.
 * @param {Array} transactions
 * @param {Object} filters
 * @returns {Array}
 */
export function filterTransactions(transactions = [], filters = {}) {
  if (!Array.isArray(transactions)) return [];
  const { type = 'all', category = 'all', startDate = '', endDate = '' } = filters;

  return transactions.filter((t) => {
    // Filtro por tipo
    if (type !== 'all' && t.type !== type) {
      return false;
    }

    // Filtro por categoría: aplica a gastos e ingresos (cada uno con su
    // propio catálogo). Permite filtrar por ejemplo "nómina" o "hormiga".
    if (category !== 'all') {
      if (t.category !== category) {
        return false;
      }
    }

    // Filtro por rango de fechas
    if (startDate && t.transaction_date < startDate) {
      return false;
    }
    if (endDate && t.transaction_date > endDate) {
      return false;
    }

    return true;
  });
}

/**
 * Valida un movimiento antes de enviarlo a la base de datos según REQUISITOS.md y DATABASE.md.
 * @param {Object} transaction
 * @returns {{ isValid: boolean, errors: Object }}
 */
export function validateTransaction(transaction) {
  const errors = {};

  // 1. Tipo obligatorio: 'income' o 'expense'
  if (!transaction.type || !['income', 'expense'].includes(transaction.type)) {
    errors.type = 'El tipo es obligatorio y debe ser ingreso o gasto.';
  }

  // 2. Monto obligatorio, numérico y > 0
  const parsedAmount = Number(transaction.amount);
  if (
    transaction.amount === '' ||
    transaction.amount === null ||
    transaction.amount === undefined ||
    !Number.isFinite(parsedAmount) ||
    parsedAmount <= 0
  ) {
    errors.amount = 'El monto debe ser numérico y estrictamente mayor que cero.';
  } else if (/\.\d{3,}$/.test(String(transaction.amount).trim())) {
    // NUMERIC(14,2): máximo dos decimales.
    errors.amount = 'El monto admite como máximo dos decimales.';
  }

  // 3. Descripción obligatoria y longitud máx 150 caracteres
  const desc = (transaction.description || '').trim();
  if (!desc) {
    errors.description = 'La descripción es obligatoria.';
  } else if (desc.length > 150) {
    errors.description = 'La descripción no puede exceder 150 caracteres.';
  }

  // 4. Fecha contable obligatoria y válida (YYYY-MM-DD)
  if (!transaction.transaction_date || !String(transaction.transaction_date).trim()) {
    errors.transaction_date = 'La fecha del movimiento es obligatoria.';
  } else if (!isValidDateString(String(transaction.transaction_date).trim())) {
    errors.transaction_date = 'La fecha del movimiento no es válida.';
  }

  // 5. Categoría según regla de negocio
  if (transaction.type === 'expense') {
    if (!transaction.category || !ALLOWED_EXPENSE_CATEGORIES.includes(transaction.category)) {
      errors.category = 'Todo gasto debe tener una categoría válida: fijo, variable, hormiga, factura u ocio.';
    }
  } else if (transaction.type === 'income') {
    // Los ingresos pueden llevar una categoría opcional del catálogo de
    // ingreso o ninguna (migración 0008).
    if (transaction.category && !ALLOWED_INCOME_CATEGORIES.includes(transaction.category)) {
      errors.category =
        'La categoría de ingreso debe ser nómina, ocasional, negocio, rendimiento u otro.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
