/**
 * Preferencias de la aplicación.
 *
 * Funciones puras para validar y resolver la vista con la que se abre el
 * panel. Se guardan en `user_metadata.home_view` para que viajen con la
 * cuenta; en la demo se conservan solo en la pestaña.
 */

export const HOME_VIEWS = [
  {
    id: 'panel-principal',
    label: 'Mi Plata (Inicio)',
    description: 'Saldo, resumen del mes y últimos movimientos.',
  },
  {
    id: 'movimientos',
    label: 'Ver Movimientos',
    description: 'La lista completa con búsqueda y filtros.',
  },
  {
    id: 'balance-y-reportes',
    label: 'Resumen del Mes',
    description: 'Gráficos y gastos por categoría.',
  },
];

export const DEFAULT_HOME_VIEW = 'panel-principal';

/**
 * ¿La vista es una de las que permite la app?
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidHomeView(value) {
  return HOME_VIEWS.some((view) => view.id === value);
}

/**
 * Vista inicial del usuario: metadato válido o el panel por defecto.
 *
 * @param {object} [user]
 * @returns {string}
 */
export function resolveHomeView(user) {
  const saved = user?.user_metadata?.home_view;
  return isValidHomeView(saved) ? saved : DEFAULT_HOME_VIEW;
}
