/**
 * Accesibilidad visual elegida por el usuario.
 *
 * Aplica dos clases al <html>:
 * - `pc-large-text`: aumenta el tamaño base de la tipografía.
 * - `pc-reduce-motion`: reduce animaciones y transiciones (excepto el
 *   indicador de carga, que sigue girando para mostrar actividad).
 *
 * También expone el estado para que el código que anima por JavaScript
 * (desplazamientos y gráficos) lo respete.
 */

let animationsReduced = false;

/** ¿El usuario pidió reducir el movimiento? */
export function areAnimationsReduced() {
  return animationsReduced;
}

/** Comportamiento de desplazamiento según la preferencia activa. */
export function getScrollBehavior() {
  return animationsReduced ? 'auto' : 'smooth';
}

export function applyAccessibility(
  { largeText = false, reduceMotion = false } = {},
  doc = typeof document !== 'undefined' ? document : null
) {
  animationsReduced = Boolean(reduceMotion);
  if (!doc) return;
  const root = doc.documentElement;
  root.classList.toggle('pc-large-text', Boolean(largeText));
  root.classList.toggle('pc-reduce-motion', Boolean(reduceMotion));
}
