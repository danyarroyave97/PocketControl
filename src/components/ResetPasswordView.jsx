import React, { useState } from 'react';
import { authService } from '../services/authService.js';
import {
  validateNewPassword,
  passwordUpdateErrorMessage,
} from '../utils/authFlow.js';

/**
 * Pantalla que aparece al abrir el enlace de recuperación del correo.
 *
 * Supabase deja al usuario con una sesión temporal; aquí define la nueva
 * contraseña con `updateUser`. Si el enlace venció, se muestra el aviso y se
 * ofrece volver al acceso para pedir otro.
 */
export default function ResetPasswordView({
  email,
  initialError = '',
  onCompleted,
  onCancel,
}) {
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState(initialError);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');

    const validation = validateNewPassword(password, confirmation);
    setFieldErrors(validation.errors);
    if (!validation.isValid) return;

    setLoading(true);
    try {
      await authService.updatePassword(password);
      setPassword('');
      setConfirmation('');
      setDone(true);
    } catch (err) {
      console.error('[ResetPasswordView] Error al actualizar la contraseña:', err?.message || err);
      setErrorMsg(passwordUpdateErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      await onCancel?.();
    } finally {
      setCancelling(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-surface">
      <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-10 border border-surface-container-high shadow-lg w-full max-w-md flex flex-col gap-5 sm:gap-6">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white shadow-md">
            <span className="material-symbols-outlined text-[32px]">
              {done ? 'lock_reset' : 'password'}
            </span>
          </div>
          <h1 className="font-headline-lg text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            {done ? 'Contraseña actualizada' : 'Nueva contraseña'}
          </h1>
          <p className="text-sm text-on-surface-variant max-w-sm">
            {done
              ? 'Ya puedes entrar a PocketControl con tu nueva contraseña.'
              : email
                ? `Vas a cambiar la contraseña de ${email}.`
                : 'Elige una nueva contraseña para tu cuenta.'}
          </p>
        </div>

        {done ? (
          <>
            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2.5"
            >
              <span className="material-symbols-outlined text-[20px] shrink-0 text-emerald-600">
                check_circle
              </span>
              <span className="leading-snug">
                La contraseña se guardó correctamente. Tu sesión actual sigue activa.
              </span>
            </div>
            <button
              type="button"
              onClick={onCompleted}
              className="w-full h-12 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm sm:text-base shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[20px]">dashboard</span>
              <span>Ir al panel</span>
            </button>
          </>
        ) : (
          <>
            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2.5"
              >
                <span className="material-symbols-outlined text-[20px] shrink-0 text-rose-600">
                  error
                </span>
                <span className="leading-snug">{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reset-password"
                  className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                >
                  Nueva contraseña
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                    lock
                  </span>
                  <input
                    id="reset-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    autoFocus
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'reset-password-error' : undefined}
                    required
                    className="w-full h-12 pl-10 pr-12 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="reset-password-error" className="text-xs font-semibold text-rose-700">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="reset-confirmation"
                  className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                >
                  Repite la contraseña
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                    lock
                  </span>
                  <input
                    id="reset-confirmation"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Escríbela otra vez"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    aria-invalid={Boolean(fieldErrors.confirmation)}
                    aria-describedby={
                      fieldErrors.confirmation ? 'reset-confirmation-error' : undefined
                    }
                    required
                    className="w-full h-12 pl-10 pr-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
                  />
                </div>
                {fieldErrors.confirmation && (
                  <p id="reset-confirmation-error" className="text-xs font-semibold text-rose-700">
                    {fieldErrors.confirmation}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 mt-1 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm sm:text-base shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading && (
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                )}
                <span>{loading ? 'Guardando...' : 'Guardar nueva contraseña'}</span>
              </button>

              <button
                type="button"
                disabled={loading || cancelling}
                onClick={handleCancel}
                className="w-full h-11 rounded-2xl border border-surface-container-high bg-surface-container-lowest hover:bg-surface-container-low text-on-surface-variant font-bold text-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              >
                Cancelar y volver al acceso
              </button>
            </form>
          </>
        )}

        <div className="text-[11px] text-center text-on-surface-variant/80 border-t border-surface-container pt-3 leading-relaxed">
          🔒 La contraseña se envía cifrada a Supabase Auth; no se guarda en el navegador.
        </div>
      </div>
    </main>
  );
}
