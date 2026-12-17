/**
 * Utilidades del perfil del usuario.
 *
 * Funciones puras para poder probarlas en Node: nombre visible y resolución
 * del avatar (foto de la cuenta, ícono elegido o iniciales).
 */

export const MAX_NAME_LENGTH = 60;

/**
 * Limpia y valida el nombre visible.
 *
 * @param {unknown} rawName
 * @returns {{ isValid: boolean, value: string, error: string }}
 */
export function validateDisplayName(rawName) {
  const value = String(rawName ?? '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!value) {
    return {
      isValid: false,
      value,
      error: 'Escribe tu nombre para personalizar la app.',
    };
  }

  if (value.length > MAX_NAME_LENGTH) {
    return {
      isValid: false,
      value,
      error: `El nombre no puede superar ${MAX_NAME_LENGTH} caracteres.`,
    };
  }

  return { isValid: true, value, error: '' };
}

/**
 * Decide qué mostrar como avatar.
 *
 * Prioridad: ícono elegido por el usuario → foto de la cuenta (Google, GitHub)
 * → iniciales del nombre o del correo.
 *
 * @param {{ avatarUrl?: string, chosenIcon?: string, displayName?: string, email?: string }} [options]
 * @returns {{ type: 'icon' | 'photo' | 'initials', value: string }}
 */
export function resolveAvatar({
  avatarUrl = '',
  chosenIcon = '',
  displayName = '',
  email = '',
} = {}) {
  const icon = typeof chosenIcon === 'string' ? chosenIcon.trim() : '';
  if (icon) {
    return { type: 'icon', value: icon };
  }

  const rawPhoto = typeof avatarUrl === 'string' ? avatarUrl.trim() : '';
  const photo = /^(https?:\/\/|data:image\/(?:webp|jpeg|png);base64,)/i.test(rawPhoto)
    ? rawPhoto
    : '';
  if (photo) {
    return { type: 'photo', value: photo };
  }

  const source = String(displayName || '').trim() || String(email || '').split('@')[0] || '';
  const initials = source ? source.slice(0, 2).toUpperCase() : 'PC';

  return { type: 'initials', value: initials };
}

/** Nombre para saludar: metadatos, correo o un valor por defecto. */
export function resolveDisplayName(user) {
  const metadata = user?.user_metadata || {};
  return (
    metadata.full_name ||
    metadata.name ||
    (user?.email ? user.email.split('@')[0] : '') ||
    'Mi Cuenta'
  );
}
