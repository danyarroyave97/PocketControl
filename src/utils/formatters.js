/**
 * Formatea un número como pesos colombianos (COP).
 * Se muestran sin decimales: en Colombia no se usan centavos en la práctica
 * y así las cifras ocupan menos espacio en móvil. La base de datos conserva
 * su precisión NUMERIC(14,2); esto solo afecta la presentación.
 * @param {number|string} amount
 * @returns {string}
 */
export function formatCOP(amount) {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '$ 0';

  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Formatea una cadena de fecha YYYY-MM-DD de forma localizada en español de Colombia.
 * Evita desfases de huso horario parseando los componentes de la fecha contable.
 * @param {string} dateString - "YYYY-MM-DD"
 * @returns {string}
 */
export function formatDate(dateString) {
  if (!dateString) return '';
  const [year, month, day] = dateString.split('-').map(Number);
  if (!year || !month || !day) return dateString;

  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat('es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Etiqueta corta del mes para pantallas pequeñas: "Nov 26"
 * (mes abreviado sin punto y año con dos cifras).
 * @param {Date} [date]
 * @returns {string}
 */
export function getShortMonthLabel(date = new Date()) {
  const month = new Intl.DateTimeFormat('es-CO', { month: 'short' })
    .format(date)
    .replace('.', '');
  const year = String(date.getFullYear()).slice(-2);
  return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${year}`;
}

/**
 * Retorna la fecha actual en formato YYYY-MM-DD.
 * @returns {string}
 */
export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Retorna el rango del mes actual en formato YYYY-MM-DD.
 * @returns {{ startDate: string, endDate: string }}
 */
export function getCurrentMonthRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const format = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  return {
    startDate: format(firstDay),
    endDate: format(lastDay),
  };
}

/**
 * Retorna la etiqueta, icono y estilo de una categoría según su tipo.
 * @param {string} category
 * @param {string} type
 * @returns {{ label: string, icon: string, bg: string }}
 */
export function getCategoryBadge(category, type = 'expense') {
  if (type === 'income') {
    switch (category) {
      case 'nomina':
        return { label: 'Pago Nómina', icon: 'payments', bg: 'bg-emerald-100 text-emerald-800' };
      case 'ocasional':
        return { label: 'Ingreso Ocasional', icon: 'volunteer_activism', bg: 'bg-blue-100 text-blue-800' };
      case 'negocio':
        return { label: 'Ventas / Negocio', icon: 'storefront', bg: 'bg-amber-100 text-amber-800' };
      case 'rendimiento':
        return { label: 'Rendimientos', icon: 'trending_up', bg: 'bg-teal-100 text-teal-800' };
      case 'otro':
        return { label: 'Otro Ingreso', icon: 'savings', bg: 'bg-purple-100 text-purple-800' };
      default:
        return { label: 'Ingreso', icon: 'arrow_downward', bg: 'bg-emerald-100 text-emerald-800' };
    }
  }

  switch (category) {
    case 'fijo':
      return { label: 'Gasto Fijo', icon: 'home', bg: 'bg-blue-100 text-blue-800' };
    case 'variable':
      return { label: 'Gasto Variable', icon: 'shopping_cart', bg: 'bg-amber-100 text-amber-800' };
    case 'hormiga':
      return { label: 'Gasto Hormiga', icon: 'local_cafe', bg: 'bg-purple-100 text-purple-800' };
    case 'factura':
      return { label: 'Factura / Servicio', icon: 'receipt_long', bg: 'bg-rose-100 text-rose-800' };
    case 'ocio':
      return { label: 'Ocio / Salidas planeadas', icon: 'local_activity', bg: 'bg-teal-100 text-teal-800' };
    default:
      return { label: 'Gasto', icon: 'arrow_upward', bg: 'bg-gray-100 text-gray-800' };
  }
}

