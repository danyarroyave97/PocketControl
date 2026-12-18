/**
 * Preferencias de interfaz adicionales al tema y la vista inicial.
 *
 * Se guardan en `user_metadata` para cuentas reales; en la demo viven solo
 * en el navegador. Incluyen privacidad, recordatorio, resumen, accesibilidad
 * visual y formato de fecha.
 */

export const DATE_FORMAT_OPTIONS = Object.freeze([
  {
    id: 'short',
    label: '17 dic 2026',
    description: 'Día, mes abreviado y año.',
  },
  {
    id: 'numeric',
    label: '17/12/2026',
    description: 'Día/mes/año en números.',
  },
]);

export const DEFAULT_DATE_FORMAT = 'short';

export const DEFAULT_INTERFACE_PREFS = Object.freeze({
  discreetMode: false,
  dailyReminder: false,
  showSummaryHormiga: true,
  showSummaryFijos: true,
  showSummaryCharts: true,
  largeText: false,
  reduceMotion: false,
  dateFormat: DEFAULT_DATE_FORMAT,
});

const BOOLEAN_KEYS = Object.freeze([
  'discreetMode',
  'dailyReminder',
  'showSummaryHormiga',
  'showSummaryFijos',
  'showSummaryCharts',
  'largeText',
  'reduceMotion',
]);

const PREF_KEYS = Object.freeze([...BOOLEAN_KEYS, 'dateFormat']);

/** ¿El formato de fecha es uno de los permitidos? */
export function isValidDateFormat(value) {
  return DATE_FORMAT_OPTIONS.some((option) => option.id === value);
}

/**
 * Normaliza cualquier objeto de preferencias con los valores por defecto.
 * @param {unknown} input
 * @returns {typeof DEFAULT_INTERFACE_PREFS}
 */
export function normalizeInterfacePrefs(input) {
  const source = input && typeof input === 'object' ? input : {};
  const result = {};
  for (const key of BOOLEAN_KEYS) {
    result[key] =
      typeof source[key] === 'boolean' ? source[key] : DEFAULT_INTERFACE_PREFS[key];
  }
  result.dateFormat = isValidDateFormat(source.dateFormat)
    ? source.dateFormat
    : DEFAULT_DATE_FORMAT;
  return result;
}

/**
 * Lee las preferencias guardadas en los metadatos del usuario.
 * @param {object} [user]
 */
export function resolveInterfacePrefs(user) {
  const metadata = user?.user_metadata || {};
  return normalizeInterfacePrefs({
    discreetMode: metadata.discreet_mode,
    dailyReminder: metadata.daily_reminder,
    showSummaryHormiga: metadata.show_summary_hormiga,
    showSummaryFijos: metadata.show_summary_fijos,
    showSummaryCharts: metadata.show_summary_charts,
    largeText: metadata.large_text,
    reduceMotion: metadata.reduce_motion,
    dateFormat: metadata.date_format,
  });
}

/**
 * Traduce las preferencias a los metadatos que se guardan en Supabase.
 * @param {unknown} prefs
 */
export function interfacePrefsToMetadata(prefs) {
  const normalized = normalizeInterfacePrefs(prefs);
  return {
    discreet_mode: normalized.discreetMode,
    daily_reminder: normalized.dailyReminder,
    show_summary_hormiga: normalized.showSummaryHormiga,
    show_summary_fijos: normalized.showSummaryFijos,
    show_summary_charts: normalized.showSummaryCharts,
    large_text: normalized.largeText,
    reduce_motion: normalized.reduceMotion,
    date_format: normalized.dateFormat,
  };
}

/** Compara dos objetos de preferencias ignorando campos extra. */
export function areInterfacePrefsEqual(a, b) {
  const left = normalizeInterfacePrefs(a);
  const right = normalizeInterfacePrefs(b);
  return PREF_KEYS.every((key) => left[key] === right[key]);
}
