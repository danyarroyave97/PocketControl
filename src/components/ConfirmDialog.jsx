import React, { useEffect, useRef, useState } from 'react';

/**
 * Diálogo de confirmación accesible para acciones delicadas.
 *
 * - Cierra con Escape y devuelve el foco al elemento anterior.
 * - Atrapa el foco con Tab mientras está abierto.
 * - Si `requireText` tiene valor, exige escribirlo para habilitar el botón.
 *
 * @param {{
 *   open: boolean,
 *   title: string,
 *   description?: string,
 *   confirmLabel?: string,
 *   cancelLabel?: string,
 *   tone?: 'danger' | 'primary',
 *   requireText?: string,
 *   busy?: boolean,
 *   error?: string,
 *   children?: React.ReactNode,
 *   onConfirm: () => void,
 *   onCancel: () => void,
 * }} props
 */
export default function ConfirmDialog({
  open,
  title,
  description = '',
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  requireText = '',
  busy = false,
  error = '',
  children,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const [typed, setTyped] = useState('');

  // Foco inicial, bloqueo del scroll y restauración al cerrar.
  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    setTyped('');

    const node = dialogRef.current;
    const target = requireText
      ? node?.querySelector('#confirm-dialog-text')
      : node?.querySelector('[data-confirm-cancel]');
    (target || node)?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousOverflow;
      const previous = previousFocusRef.current;
      if (previous && typeof previous.focus === 'function') {
        previous.focus();
      }
    };
  }, [open, requireText]);

  // Escape y trampa de foco.
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (!busy) {
          event.preventDefault();
          onCancel();
        }
        return;
      }

      if (event.key !== 'Tab') return;

      const node = dialogRef.current;
      if (!node) return;

      const focusables = Array.from(
        node.querySelectorAll(
          'button, input, [href], select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => !element.disabled && element.offsetParent !== null);

      if (focusables.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const normalized = typed.trim().toUpperCase();
  const required = requireText.trim();
  const textMatches = !required || normalized === required.toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/50 sm:p-4"
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={description ? 'confirm-dialog-description' : undefined}
        tabIndex={-1}
        className="w-full sm:max-w-lg bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl border border-surface-container-high shadow-xl p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="flex items-start gap-3">
          <span
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-100 text-rose-700'
                : 'bg-primary/10 text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">
              {tone === 'danger' ? 'warning' : 'help'}
            </span>
          </span>
          <div className="min-w-0">
            <h2
              id="confirm-dialog-title"
              className="text-lg font-extrabold text-on-surface"
            >
              {title}
            </h2>
            {description && (
              <p
                id="confirm-dialog-description"
                className="mt-1 text-sm text-on-surface-variant leading-relaxed"
              >
                {description}
              </p>
            )}
          </div>
        </div>

        {children}

        {required && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="confirm-dialog-text"
              className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant"
            >
              Escribe «{required}» para confirmar
            </label>
            <input
              id="confirm-dialog-text"
              type="text"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              autoComplete="off"
              disabled={busy}
              className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low border border-surface-container-high text-sm font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-secondary/30 focus:border-secondary/50"
            />
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium px-3 py-2.5"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            data-confirm-cancel
            className="rounded-xl border border-surface-container-high bg-white px-4 py-2.5 text-sm font-bold text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy || !textMatches}
            className={`rounded-xl px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
              tone === 'danger'
                ? 'bg-secondary hover:bg-secondary-container'
                : 'bg-primary hover:bg-primary-container'
            }`}
          >
            {busy ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
