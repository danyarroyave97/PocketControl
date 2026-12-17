/**
 * Preferencias de apariencia.
 *
 * Funciones puras para validar y resolver el tema. Se guarda en
 * `user_metadata.theme` para cuentas reales; en la demo, en localStorage.
 */

export const THEMES = [
  {
    id: 'light',
    label: 'Claro',
    description: 'Fondo claro para usar de día.',
    icon: 'light_mode',
  },
  {
    id: 'dark',
    label: 'Oscuro',
    description: 'Grafito neutro para cuidar la vista.',
    icon: 'dark_mode',
  },
  {
    id: 'system',
    label: 'Sistema',
    description: 'Sigue la apariencia de tu dispositivo.',
    icon: 'contrast',
  },
];

export const DEFAULT_THEME = 'light';

export function isValidTheme(value) {
  return THEMES.some((theme) => theme.id === value);
}

export function resolveTheme(user) {
  const saved = user?.user_metadata?.theme;
  return isValidTheme(saved) ? saved : DEFAULT_THEME;
}

export function resolveEffectiveTheme(theme, prefersDark = false) {
  if (theme === 'system') return prefersDark ? 'dark' : 'light';
  return theme === 'dark' ? 'dark' : 'light';
}

/** Aplica la clase `dark` al <html> y actualiza el color de la barra del navegador. */
export function applyTheme(effectiveTheme, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) return;
  const isDark = effectiveTheme === 'dark';
  const root = doc.documentElement;
  root.classList.toggle('dark', isDark);
  root.style.colorScheme = isDark ? 'dark' : 'light';
  const meta = doc.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', isDark ? '#121214' : '#faf8ff');
}
