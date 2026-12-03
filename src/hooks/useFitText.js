import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Mantiene una línea de texto dentro del ancho disponible reduciendo su
 * tamaño de fuente, en lugar de partirla en dos líneas o recortarla.
 *
 * El elemento debe permitir medir el desbordamiento (por ejemplo con
 * `truncate`: `white-space: nowrap` + `overflow: hidden`). Se parte del
 * tamaño que definan las clases de Tailwind y solo se reduce si el texto
 * no cabe, hasta `minScale` respecto a ese tamaño; si aún no cabe, el
 * `truncate` muestra puntos suspensivos.
 *
 * @param {{ minScale?: number, containerRef?: import('react').RefObject<HTMLElement> }} [options]
 * @returns {import('react').RefObject<HTMLElement>} Ref para el elemento de texto.
 */
export function useFitText({ minScale = 0.7, containerRef = null } = {}) {
  const ref = useRef(null);

  const fit = useCallback(() => {
    const el = ref.current;
    if (!el) return;

    // Volver al tamaño base definido por las clases antes de medir.
    el.style.fontSize = '';

    const styles = window.getComputedStyle(el);
    const base = parseFloat(styles.fontSize);
    if (!Number.isFinite(base) || base <= 0) return;

    // Elemento oculto (por ejemplo, la variante de otro breakpoint).
    const available =
      el.clientWidth -
      (parseFloat(styles.paddingLeft) || 0) -
      (parseFloat(styles.paddingRight) || 0);
    if (available <= 0) return;

    // Se mide el ancho real del texto (con decimales) mediante un Range,
    // porque scrollWidth se redondea y puede ocultar desbordes mínimos.
    const measure = () => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const width = range.getBoundingClientRect().width;
      return width;
    };

    const min = Math.max(12, base * minScale);
    let size = base;
    let guard = 0;

    // Se deja 1 px de holgura para evitar que el navegador recorte con "…".
    while (size > min && measure() > available - 1 && guard < 80) {
      size = Math.max(min, size - 1);
      el.style.fontSize = `${size}px`;
      guard += 1;
    }
  }, [minScale]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let frame = 0;
    const schedule = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = 0;
        fit();
      });
    };

    fit();

    // El ancho disponible cambia con el contenedor, la ventana o las fuentes.
    // Se observa un contenedor estable (no el propio texto) para no entrar en
    // un bucle: al reducir la letra el elemento medido no debe cambiar de ancho.
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    if (observer) {
      const target = containerRef?.current || el.parentElement || el;
      observer.observe(target);
    }

    window.addEventListener('resize', schedule);
    if (document.fonts?.ready) {
      document.fonts.ready.then(schedule).catch(() => {});
    }

    return () => {
      if (frame) cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', schedule);
    };
  }, [fit, containerRef]);

  return ref;
}
