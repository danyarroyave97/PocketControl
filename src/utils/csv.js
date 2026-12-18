/**
 * Exportación de movimientos a CSV.
 *
 * Funciones puras para armar el contenido y un helper de navegador para
 * descargarlo. No consulta Supabase: recibe los movimientos ya cargados.
 */

import { getCategoryBadge } from './formatters.js';

export const CSV_HEADERS = [
  'Fecha',
  'Tipo',
  'Categoría',
  'Descripción',
  'Monto (COP)',
];

/**
 * Escapa un valor para CSV (comillas dobles y separadores).
 * @param {unknown} value
 * @returns {string}
 */
export function csvEscape(value) {
  let text = value === null || value === undefined ? '' : String(value);
  // Neutraliza fórmulas que Excel podría ejecutar al abrir el archivo.
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * Convierte los movimientos en el contenido CSV.
 * Usa punto y coma como separador para que Excel en español lo abra en
 * columnas, y agrega BOM para conservar las tildes.
 * @param {Array<object>} transactions
 * @returns {string}
 */
export function transactionsToCsv(transactions = []) {
  const rows = transactions.map((tx) => {
    const isIncome = tx.type === 'income';
    const category = isIncome
      ? 'Ingreso'
      : getCategoryBadge(tx.category, 'expense').label;
    const amount = Number(tx.amount);
    return [
      tx.transaction_date || '',
      isIncome ? 'Ingreso' : 'Gasto',
      category,
      tx.description || '',
      Number.isFinite(amount) ? amount.toFixed(2) : '',
    ]
      .map(csvEscape)
      .join(';');
  });

  return `\uFEFF${CSV_HEADERS.map(csvEscape).join(';')}\r\n${rows.join('\r\n')}`;
}

/** Nombre de archivo estable con la fecha de exportación. */
export function buildCsvFilename(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `pocketcontrol-movimientos-${year}-${month}-${day}.csv`;
}

/**
 * Descarga el CSV en el navegador. Solo debe llamarse desde un evento de
 * usuario (clic en el botón de exportar).
 * @param {string} filename
 * @param {string} content
 */
export function downloadCsv(filename, content) {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
