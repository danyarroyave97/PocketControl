/**
 * Utilidades del retorno de Supabase Auth (enlaces por correo).
 *
 * Se mantienen como funciones puras para poder probarlas en Node sin
 * navegador: reciben una URL como texto y devuelven datos, nunca tocan el DOM.
 */

/** Códigos de error de Supabase que corresponden a enlaces vencidos o inválidos. */
const RECOVERY_ERROR_CODES = new Set([
  'otp_expired',
  'bad_code_verifier',
  'flow_state_not_found',
  'flow_state_expired',
]);

/**
 * Interpreta la URL con la que Supabase devuelve al usuario.
 *
 * - Flujo implícito (el que usa la app): los datos viajan en el hash, por
 *   ejemplo `#access_token=...&type=recovery`.
 * - Flujo PKCE: el código viaja en la query (`?code=...`).
 * - Enlace vencido: `#error=access_denied&error_code=otp_expired`.
 *
 * @param {string} rawUrl
 * @returns {{ kind: 'none' | 'session' | 'recovery' | 'recovery_error', errorCode?: string, errorDescription?: string }}
 */
export function parseAuthRedirect(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim() === '') {
    return { kind: 'none' };
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    return { kind: 'none' };
  }

  const hashParams = new URLSearchParams(
    url.hash.startsWith('#') ? url.hash.slice(1) : url.hash
  );
  const read = (key) => hashParams.get(key) ?? url.searchParams.get(key);

  const errorCode = read('error_code');
  const errorDescription = read('error_description');

  if (RECOVERY_ERROR_CODES.has(errorCode)) {
    return { kind: 'recovery_error', errorCode, errorDescription: errorDescription || '' };
  }

  if (read('type') === 'recovery') {
    return { kind: 'recovery' };
  }

  if (hashParams.get('access_token')) {
    return { kind: 'session' };
  }

  if (url.searchParams.get('code')) {
    return { kind: 'session' };
  }

  return { kind: 'none' };
}

/**
 * Mensaje comprensible para un enlace de recuperación caducado o ya usado.
 *
 * @param {{ kind?: string }} parsed
 * @returns {string} Cadena vacía si no hay error que mostrar.
 */
export function recoveryLinkErrorMessage(parsed) {
  if (!parsed || parsed.kind !== 'recovery_error') return '';
  return 'El enlace de recuperación no es válido o ya expiró. Solicita uno nuevo desde la pantalla de acceso.';
}

/**
 * Valida la nueva contraseña antes de enviarla a Supabase.
 *
 * Las mismas reglas que el registro: mínimo 6 caracteres (límite de la app) y
 * máximo 72 (límite de bcrypt en Supabase). La confirmación debe coincidir.
 *
 * @param {string} password
 * @param {string} confirmation
 * @returns {{ isValid: boolean, errors: { password?: string, confirmation?: string } }}
 */
export function validateNewPassword(password, confirmation) {
  const value = typeof password === 'string' ? password : '';
  const repeat = typeof confirmation === 'string' ? confirmation : '';
  const errors = {};

  if (!value) {
    errors.password = 'Escribe tu nueva contraseña.';
  } else if (value.length < 6) {
    errors.password = 'La contraseña debe tener al menos 6 caracteres.';
  } else if (value.length > 72) {
    errors.password = 'La contraseña no puede superar 72 caracteres.';
  }

  if (!repeat) {
    errors.confirmation = 'Repite la contraseña para confirmarla.';
  } else if (repeat !== value) {
    errors.confirmation = 'Las contraseñas no coinciden.';
  }

  return { isValid: Object.keys(errors).length === 0, errors };
}

/**
 * Valida el cambio de correo electrónico.
 *
 * @param {string} currentEmail
 * @param {string} newEmail
 * @returns {{ isValid: boolean, value: string, error: string }}
 */
export function validateEmailChange(currentEmail, newEmail) {
  const value = String(newEmail ?? '').trim().toLowerCase();
  const current = String(currentEmail ?? '').trim().toLowerCase();

  if (!value) {
    return { isValid: false, value, error: 'Escribe tu nuevo correo electrónico.' };
  }
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
    return { isValid: false, value, error: 'Escribe un correo electrónico válido.' };
  }
  if (value === current) {
    return { isValid: false, value, error: 'El nuevo correo debe ser diferente al actual.' };
  }
  return { isValid: true, value, error: '' };
}

/**
 * Traduce los errores de Supabase al solicitar el cambio de correo.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function emailUpdateErrorMessage(error) {
  const text = String(
    (error && typeof error === 'object' && 'message' in error && error.message) || error || ''
  );
  const normalized = text.toLowerCase();

  if (!normalized) {
    return 'No pudimos solicitar el cambio de correo. Inténtalo de nuevo.';
  }
  if (/already registered|already exists|already been registered|email address is already/.test(normalized)) {
    return 'Ese correo ya está registrado en otra cuenta.';
  }
  if (/invalid email|unable to validate email|email address is invalid/.test(normalized)) {
    return 'Escribe un correo electrónico válido.';
  }
  if (/rate limit|too many|for security purposes/.test(normalized)) {
    return 'Hubo demasiados intentos seguidos. Espera un momento e inténtalo de nuevo.';
  }
  if (/session missing|not authenticated|invalid jwt|token has expired/.test(normalized)) {
    return 'Tu sesión expiró. Vuelve a iniciar sesión e inténtalo de nuevo.';
  }
  return 'No pudimos solicitar el cambio de correo. Inténtalo de nuevo.';
}

/**
 * Traduce los errores de Supabase al actualizar la contraseña.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function passwordUpdateErrorMessage(error) {
  const text = String(
    (error && typeof error === 'object' && 'message' in error && error.message) || error || ''
  );
  const normalized = text.toLowerCase();

  if (!normalized) {
    return 'No pudimos actualizar tu contraseña. Inténtalo de nuevo.';
  }
  if (/session missing|not authenticated|invalid jwt|token has expired/.test(normalized)) {
    return 'Tu enlace de recuperación expiró o ya se usó. Solicita uno nuevo desde la pantalla de acceso.';
  }
  if (/should be different/.test(normalized)) {
    return 'La nueva contraseña debe ser diferente a la anterior.';
  }
  if (/at least|password should be|weak|pwned|stronger/.test(normalized)) {
    return 'Esa contraseña no es lo bastante segura. Prueba con una más larga y difícil de adivinar.';
  }
  if (/rate limit|too many|for security purposes/.test(normalized)) {
    return 'Hubo demasiados intentos seguidos. Espera un momento e inténtalo de nuevo.';
  }
  return text;
}
