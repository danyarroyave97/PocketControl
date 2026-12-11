import React, { useState } from 'react';
import { authService } from '../services/authService.js';
import { isSupabaseConfigured } from '../lib/supabaseClient.js';

export default function AuthPage({ onAuthSuccess, onStartDemo }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'recovery'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [oAuthProvider, setOAuthProvider] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email.trim()) {
      setErrorMsg('Por favor ingresa un correo electrónico válido.');
      return;
    }

    if (mode !== 'recovery' && (!password || password.length < 6)) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'login') {
        const data = await authService.signIn(email.trim(), password);
        if (data?.user) {
          onAuthSuccess(data.user);
        }
      } else if (mode === 'register') {
        const data = await authService.signUp(email.trim(), password);
        if (data?.session) {
          onAuthSuccess(data.user);
        } else {
          setSuccessMsg(
            '¡Cuenta creada con éxito! Si tu proyecto requiere confirmación por correo, revisa tu bandeja de entrada.'
          );
        }
      } else if (mode === 'recovery') {
        await authService.resetPassword(email.trim());
        setSuccessMsg(
          'Se ha enviado un correo con instrucciones para restablecer tu contraseña.'
        );
      }
    } catch (err) {
      console.error('[AuthPage] Error de autenticación:', err?.message || err);
      let message = err.message || 'Ocurrió un error inesperado al procesar la solicitud.';
      if (message.includes('Invalid login credentials')) {
        message = 'Correo electrónico o contraseña incorrectos.';
      } else if (message.includes('User already registered')) {
        message = 'Este correo electrónico ya se encuentra registrado.';
      } else if (message.includes('Password should be')) {
        message = 'La contraseña debe tener al menos 6 caracteres.';
      }
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider) => {
    setErrorMsg('');
    setSuccessMsg('');
    setOAuthProvider(provider);
    setLoading(true);

    try {
      await authService.signInWithOAuth(provider);
      // Supabase redirige automáticamente al proveedor OAuth (Google / GitHub)
    } catch (err) {
      console.error(`[AuthPage] Error con proveedor ${provider}:`, err?.message || err);
      let message = err.message || `No fue posible iniciar sesión con ${provider}.`;
      if (
        message.toLowerCase().includes('provider is not enabled') ||
        message.toLowerCase().includes('unsupported provider')
      ) {
        message = `El proveedor "${provider}" debe ser activado primero en la consola de Supabase (Authentication > Providers > ${provider}).`;
      }
      setErrorMsg(message);
      setLoading(false);
      setOAuthProvider(null);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6 bg-surface">
      <div className="bg-surface-container-lowest rounded-3xl p-6 sm:p-10 border border-surface-container-high shadow-lg w-full max-w-md flex flex-col gap-5 sm:gap-6">
        {/* Marca y Logo */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white shadow-md">
            <span className="material-symbols-outlined text-[32px]">wallet</span>
          </div>
          <h1 className="font-headline-lg text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            PocketControl
          </h1>
          <p className="text-sm font-semibold text-primary">Mi Plata - Fácil y Claro</p>
          <p className="text-xs text-on-surface-variant">Control de finanzas personales en pesos colombianos (COP)</p>
        </div>

        {/* Notificación si falta .env.local */}
        {!isSupabaseConfigured && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm">
            <div className="font-bold flex items-center gap-1 mb-1">
              <span className="material-symbols-outlined text-[18px] text-amber-700">warning</span>
              Configuración de Supabase requerida
            </div>
            Ingresa tus credenciales en <code>.env.local</code> para conectar con la base de datos de Supabase en la nube.
          </div>
        )}

        {/* Pestañas de Login y Registro */}
        {mode !== 'recovery' && (
          <div className="flex border-b border-surface-container" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-3 text-center font-bold text-sm transition-all border-b-2 ${
                mode === 'login'
                  ? 'text-primary border-primary'
                  : 'text-on-surface-variant border-transparent hover:text-on-surface'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-3 text-center font-bold text-sm transition-all border-b-2 ${
                mode === 'register'
                  ? 'text-primary border-primary'
                  : 'text-on-surface-variant border-transparent hover:text-on-surface'
              }`}
            >
              Registrarse
            </button>
          </div>
        )}

        {/* Alertas de error y éxito */}
        {errorMsg && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2.5"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0 text-rose-600">error</span>
            <span className="leading-snug">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2.5"
          >
            <span className="material-symbols-outlined text-[20px] shrink-0 text-emerald-600">check_circle</span>
            <span className="leading-snug">{successMsg}</span>
          </div>
        )}

        {/* BOTONES OAUTH (Google, GitHub) */}
        {mode !== 'recovery' && (
          <div className="flex flex-col gap-2.5">
            {/* Botón de Google */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleOAuthSignIn('google')}
              className="w-full h-12 px-4 rounded-2xl bg-white hover:bg-surface-container-low border-2 border-surface-container-high hover:border-surface-container-highest text-on-surface font-bold text-sm sm:text-base flex items-center justify-center gap-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {oAuthProvider === 'google' && loading ? (
                <span className="material-symbols-outlined text-[20px] animate-spin text-primary">
                  progress_activity
                </span>
              ) : (
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>
                {oAuthProvider === 'google' && loading
                  ? 'Conectando con Google...'
                  : 'Continuar con Google'}
              </span>
            </button>

            {/* Botón de GitHub */}
            <button
              type="button"
              disabled={loading}
              onClick={() => handleOAuthSignIn('github')}
              className="w-full h-12 px-4 rounded-2xl bg-[#1e232a] hover:bg-[#161a20] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {oAuthProvider === 'github' && loading ? (
                <span className="material-symbols-outlined text-[20px] animate-spin text-white">
                  progress_activity
                </span>
              ) : (
                <svg className="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                </svg>
              )}
              <span>
                {oAuthProvider === 'github' && loading
                  ? 'Conectando con GitHub...'
                  : 'Continuar con GitHub'}
              </span>
            </button>

            {/* Separador con texto */}
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-surface-container"></div>
              <span className="flex-shrink mx-3 text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                o con tu correo
              </span>
              <div className="flex-grow border-t border-surface-container"></div>
            </div>
          </div>
        )}

        {/* FORMULARIO DE CORREO / CONTRASEÑA */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="auth-email"
              className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
            >
              Correo Electrónico
            </label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                mail
              </span>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full h-12 pl-10 pr-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
              />
            </div>
          </div>

          {mode !== 'recovery' && (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label
                  htmlFor="auth-password"
                  className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                >
                  Contraseña
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('recovery');
                      setErrorMsg('');
                      setSuccessMsg('');
                    }}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                  lock
                </span>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full h-12 pl-10 pr-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 mt-1 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm sm:text-base shadow-md transition-all active:scale-[0.99] flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading && !oAuthProvider && (
              <span className="material-symbols-outlined text-[20px] animate-spin">
                progress_activity
              </span>
            )}
            <span>
              {loading && !oAuthProvider
                ? 'Procesando...'
                : mode === 'login'
                ? 'Ingresar a mi cuenta'
                : mode === 'register'
                ? 'Crear mi cuenta'
                : 'Enviar enlace de recuperación'}
            </span>
          </button>
        </form>

        {/* Modo invitado: recorrer la app con datos de ejemplo, sin cuenta */}
        {mode !== 'recovery' && (
          <div className="flex flex-col gap-2">
            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-surface-container"></div>
              <span className="flex-shrink mx-3 text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                o mira la demo
              </span>
              <div className="flex-grow border-t border-surface-container"></div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={onStartDemo}
              className="w-full h-12 rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-[20px]">visibility</span>
              <span>Entrar como invitado (demo)</span>
            </button>
            <p className="text-[11px] text-center text-on-surface-variant leading-relaxed">
              No se crea una cuenta y no se escribe nada en Supabase. Los datos de
              ejemplo se guardan solo en este navegador.
            </p>
          </div>
        )}

        {mode === 'recovery' && (
          <div className="text-center text-xs text-on-surface-variant">
            <span>¿Recordaste tu clave? </span>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className="text-primary font-bold hover:underline"
            >
              Volver a iniciar sesión
            </button>
          </div>
        )}

        {/* Nota informativa de despliegue en GitHub Pages y Supabase */}
        <div className="text-[11px] text-center text-on-surface-variant/80 border-t border-surface-container pt-3 leading-relaxed">
          🔒 PocketControl protege tus datos con autenticación segura y Row Level Security (RLS) en Supabase.
        </div>
      </div>
    </main>
  );
}
