/**
 * Modo invitado (demo) de PocketControl.
 *
 * Vive únicamente en el navegador: NO habla con Supabase, no crea cuentas, no
 * escribe movimientos y no modifica RLS. Sirve para presentar la app a
 * reclutadores o clientes sin exponer datos reales (AGENTS.md).
 *
 * Persistencia local y aislada:
 * - Los movimientos de ejemplo se guardan en `localStorage` (por equipo y
 *   navegador) para continuar la demo tras recargar.
 * - El modo activo se guarda en `sessionStorage`, así sobrevive a un recargón
 *   durante una presentación pero se cierra al cerrar la pestaña.
 * - Los datos reales del usuario nunca se mezclan: la demo no usa Supabase.
 */

import { isValidTheme } from '../utils/theme.js';
import {
  normalizeInterfacePrefs,
  DEFAULT_INTERFACE_PREFS,
} from '../utils/interfacePrefs.js';

const TRANSACTIONS_KEY = 'pocketcontrol:demo-transactions:v1';
const MODE_KEY = 'pocketcontrol:demo-mode:v1';
const HOME_VIEW_KEY = 'pocketcontrol:demo-home-view:v1';
const AVATAR_KEY = 'pocketcontrol:demo-avatar:v1';
const THEME_KEY = 'pocketcontrol:demo-theme:v1';
const INTERFACE_PREFS_KEY = 'pocketcontrol:demo-interface-prefs:v1';

/** Límite defensivo: la demo no puede crecer sin control en el navegador. */
const MAX_DEMO_TRANSACTIONS = 300;

export const DEMO_USER = {
  id: 'demo-invitado',
  email: null,
  user_metadata: {
    full_name: 'Invitado',
  },
};

/** Acceso seguro al almacenamiento (Safari privado o almacenamiento lleno). */
function getStorage(kind) {
  try {
    const storage = kind === 'session' ? window.sessionStorage : window.localStorage;
    const probe = '__pocketcontrol_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

let demoSequence = 0;

/** Identificador local único, aunque la página se recargue. */
export function nextDemoId() {
  demoSequence += 1;
  return `demo-${Date.now()}-${demoSequence}`;
}

const pad = (value) => String(value).padStart(2, '0');

const isoDate = (year, monthIndex, day) =>
  `${year}-${pad(monthIndex + 1)}-${pad(day)}`;

const byDateDescending = (a, b) =>
  b.transaction_date.localeCompare(a.transaction_date);

/**
 * Movimientos de ejemplo: suficientes para que el panel, los gráficos y las
 * cinco categorías de gasto tengan cifras realistas.
 *
 * Las fechas del mes en curso nunca superan el día de hoy, así la demo se ve
 * coherente sin importar cuándo se abra.
 *
 * @param {Date} [referenceDate]
 * @returns {Array<Object>}
 */
export function createDemoTransactions(referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const today = Math.max(1, referenceDate.getDate());
  const thisMonth = (day) => isoDate(year, month, Math.min(day, today));

  const previous = new Date(year, month - 1, 15);
  const previousMonth = (day) =>
    isoDate(previous.getFullYear(), previous.getMonth(), day);

  const demoTransactions = [
    // Mes en curso
    { type: 'income', category: 'nomina', amount: 3200000, description: 'Salario mensual', transaction_date: thisMonth(1) },
    { type: 'expense', category: 'fijo', amount: 950000, description: 'Arriendo del apartamento', transaction_date: thisMonth(2) },
    { type: 'expense', category: 'variable', amount: 480000, description: 'Mercado de la quincena', transaction_date: thisMonth(3) },
    { type: 'expense', category: 'factura', amount: 210000, description: 'Luz e internet', transaction_date: thisMonth(5) },
    { type: 'expense', category: 'hormiga', amount: 32000, description: 'Café con amigos', transaction_date: thisMonth(6) },
    { type: 'income', category: 'ocasional', amount: 350000, description: 'Venta de un artículo usado', transaction_date: thisMonth(8) },
    { type: 'expense', category: 'hormiga', amount: 18000, description: 'Helado y snacks', transaction_date: thisMonth(9) },
    { type: 'expense', category: 'variable', amount: 58000, description: 'Almuerzo fuera de casa', transaction_date: thisMonth(10) },
    { type: 'expense', category: 'ocio', amount: 90000, description: 'Salida de fin de semana', transaction_date: thisMonth(12) },
    // Mes anterior, para que el saldo acumulado no coincida con el del mes
    { type: 'income', category: 'nomina', amount: 3200000, description: 'Salario del mes anterior', transaction_date: previousMonth(15) },
    { type: 'expense', category: 'fijo', amount: 950000, description: 'Arriendo del mes anterior', transaction_date: previousMonth(16) },
    { type: 'expense', category: 'variable', amount: 430000, description: 'Mercado del mes anterior', transaction_date: previousMonth(18) },
    { type: 'expense', category: 'factura', amount: 195000, description: 'Servicios del mes anterior', transaction_date: previousMonth(20) },
    { type: 'expense', category: 'hormiga', amount: 41000, description: 'Salidas del mes anterior', transaction_date: previousMonth(24) },
  ];

  return demoTransactions
    .map((transaction) => ({ ...transaction, id: nextDemoId() }))
    .sort(byDateDescending);
}

/**
 * Comprueba que un movimiento guardado en el navegador siga siendo válido.
 * Evita que un dato corrupto o manipulado rompa la demo.
 */
function isDemoTransaction(value) {
  return Boolean(
    value &&
      typeof value === 'object' &&
      typeof value.id === 'string' &&
      (value.type === 'income' || value.type === 'expense') &&
      (value.category === null || typeof value.category === 'string') &&
      Number.isFinite(Number(value.amount)) &&
      Number(value.amount) > 0 &&
      typeof value.description === 'string' &&
      value.description.trim() !== '' &&
      typeof value.transaction_date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(value.transaction_date)
  );
}

function seedAndStore(storage) {
  const seeded = createDemoTransactions();
  if (storage) {
    try {
      storage.setItem(TRANSACTIONS_KEY, JSON.stringify(seeded));
    } catch {
      // Sin almacenamiento disponible: la demo sigue funcionando en memoria.
    }
  }
  return seeded;
}

/**
 * Devuelve los movimientos de la demo guardados en este equipo o siembra los
 * datos de ejemplo la primera vez.
 *
 * @param {{ storage?: Storage | null, referenceDate?: Date }} [options]
 * @returns {Array<Object>}
 */
export function loadDemoTransactions({ storage = getStorage('local'), referenceDate } = {}) {
  if (!storage) {
    return createDemoTransactions(referenceDate);
  }

  try {
    const raw = storage.getItem(TRANSACTIONS_KEY);
    if (!raw) return seedAndStore(storage);

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return seedAndStore(storage);

    const valid = parsed.filter(isDemoTransaction).slice(0, MAX_DEMO_TRANSACTIONS);
    if (valid.length === 0) return seedAndStore(storage);

    return valid.sort(byDateDescending);
  } catch {
    return seedAndStore(storage);
  }
}

/** Guarda el estado actual de la demo en este equipo. */
export function saveDemoTransactions(transactions, { storage = getStorage('local') } = {}) {
  if (!storage || !Array.isArray(transactions)) return;
  try {
    storage.setItem(
      TRANSACTIONS_KEY,
      JSON.stringify(transactions.slice(0, MAX_DEMO_TRANSACTIONS))
    );
  } catch {
    // Si el navegador no deja guardar, la demo continúa solo en memoria.
  }
}

/** Restaura los datos de ejemplo originales (útil antes de una presentación). */
export function resetDemoTransactions(options = {}) {
  const storage = options.storage ?? getStorage('local');
  return seedAndStore(storage);
}

/** ¿La pestaña actual está en modo invitado? */
export function isDemoModeActive() {
  const storage = getStorage('session');
  if (!storage) return false;
  try {
    return storage.getItem(MODE_KEY) === '1';
  } catch {
    return false;
  }
}

/** Activa o desactiva el modo invitado para esta pestaña. */
export function setDemoModeActive(active) {
  const storage = getStorage('session');
  if (!storage) return;
  try {
    if (active) {
      storage.setItem(MODE_KEY, '1');
    } else {
      storage.removeItem(MODE_KEY);
    }
  } catch {
    // Sin sessionStorage el modo sigue activo en memoria mientras dure la vista.
  }
}

/** Vista inicial elegida en la demo (solo dura lo que dure la pestaña). */
export function loadDemoHomeView() {
  const storage = getStorage('session');
  if (!storage) return '';
  try {
    return storage.getItem(HOME_VIEW_KEY) || '';
  } catch {
    return '';
  }
}

/** Guarda la vista inicial de la demo en la pestaña actual. */
export function saveDemoHomeView(viewId) {
  const storage = getStorage('session');
  if (!storage) return;
  try {
    if (viewId) {
      storage.setItem(HOME_VIEW_KEY, viewId);
    } else {
      storage.removeItem(HOME_VIEW_KEY);
    }
  } catch {
    // Sin sessionStorage la preferencia sigue en memoria mientras dure la vista.
  }
}

/** Foto de perfil de la demo (data URL local, solo en esta pestaña). */
export function loadDemoAvatar() {
  const storage = getStorage('session');
  if (!storage) return '';
  try {
    const value = storage.getItem(AVATAR_KEY) || '';
    return /^data:image\/(webp|jpeg|png);base64,/i.test(value) ? value : '';
  } catch {
    return '';
  }
}

export function saveDemoAvatar(dataUrl) {
  const storage = getStorage('session');
  if (!storage) return false;
  if (!/^data:image\/(webp|jpeg|png);base64,/i.test(String(dataUrl || ''))) return false;
  try {
    storage.setItem(AVATAR_KEY, dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function clearDemoAvatar() {
  const storage = getStorage('session');
  if (!storage) return;
  try {
    storage.removeItem(AVATAR_KEY);
  } catch {
    // Sin almacenamiento la foto solo vivía en memoria.
  }
}

/** Tema de la demo guardado en este navegador (localStorage). */
export function loadDemoTheme() {
  const storage = getStorage('local');
  if (!storage) return '';
  try {
    const value = storage.getItem(THEME_KEY) || '';
    return isValidTheme(value) ? value : '';
  } catch {
    return '';
  }
}

export function saveDemoTheme(theme) {
  const storage = getStorage('local');
  if (!storage || !isValidTheme(theme)) return;
  try {
    storage.setItem(THEME_KEY, theme);
  } catch {
    // Sin localStorage el tema sigue en memoria durante la sesión.
  }
}

/** Preferencias de interfaz de la demo (modo discreto, recordatorio, resumen). */
export function loadDemoInterfacePrefs() {
  const storage = getStorage('local');
  if (!storage) return { ...DEFAULT_INTERFACE_PREFS };
  try {
    const raw = storage.getItem(INTERFACE_PREFS_KEY);
    if (!raw) return { ...DEFAULT_INTERFACE_PREFS };
    return normalizeInterfacePrefs(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_INTERFACE_PREFS };
  }
}

export function saveDemoInterfacePrefs(prefs) {
  const storage = getStorage('local');
  const normalized = normalizeInterfacePrefs(prefs);
  if (!storage) return normalized;
  try {
    storage.setItem(INTERFACE_PREFS_KEY, JSON.stringify(normalized));
  } catch {
    // Sin localStorage las preferencias siguen en memoria durante la sesión.
  }
  return normalized;
}
