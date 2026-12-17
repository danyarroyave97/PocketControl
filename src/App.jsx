import React, { useState, useEffect } from 'react';
import { authService } from './services/authService.js';
import {
  DEMO_USER,
  isDemoModeActive,
  setDemoModeActive,
} from './services/demoService.js';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ResetPasswordView from './components/ResetPasswordView.jsx';
import { parseAuthRedirect, recoveryLinkErrorMessage } from './utils/authFlow.js';

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  // Modo invitado: datos de ejemplo en el navegador, sin Supabase.
  const [isDemo, setIsDemo] = useState(() => isDemoModeActive());
  // Enlace de recuperación: se lee antes de limpiar la URL y manda sobre la demo.
  const [authRedirect] = useState(() => parseAuthRedirect(window.location.href));
  const [needsNewPassword, setNeedsNewPassword] = useState(
    authRedirect.kind === 'recovery' || authRedirect.kind === 'recovery_error'
  );
  const [recoveryNotice, setRecoveryNotice] = useState(() =>
    recoveryLinkErrorMessage(authRedirect)
  );

  useEffect(() => {
    const cameFromRecovery = authRedirect.kind === 'recovery';
    const isAuthHash = (hash) =>
      typeof hash === 'string' &&
      (hash.includes('access_token') || hash.includes('error_code'));

    // Limpia los tokens de la URL. Si venimos de un enlace de recuperación se
    // conservan hasta guardar la clave, para no perder el formulario al recargar.
    const stripAuthHash = (hash) => {
      if (cameFromRecovery) return;
      if (isAuthHash(hash)) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    };

    // 1. Obtener sesión activa al cargar
    authService.getSession()
      .then((session) => {
        setUser(session?.user || null);
        // Una sesión real siempre gana: nunca mostrar la demo encima de datos reales.
        if (session?.user) {
          setDemoModeActive(false);
          setIsDemo(false);
        }
        stripAuthHash(window.location.hash);
      })
      .catch((err) => {
        console.error('[App] Error al verificar sesión:', err?.message || err);
      })
      .finally(() => {
        setLoadingSession(false);
      });

    // 2. Suscribirse a cambios en Supabase Auth
    const { data: authListener } = authService.onAuthStateChange((event, session) => {
      // El enlace del correo abre una sesión temporal: hay que pedir la clave nueva.
      if (event === 'PASSWORD_RECOVERY') {
        setNeedsNewPassword(true);
        setRecoveryNotice('');
      }
      setUser(session?.user || null);
      if (session?.user) {
        setDemoModeActive(false);
        setIsDemo(false);
      }
      if (event !== 'PASSWORD_RECOVERY') {
        stripAuthHash(window.location.hash);
      }
    });

    return () => {
      if (authListener?.subscription?.unsubscribe) {
        authListener.subscription.unsubscribe();
      }
    };
  }, []);

  const handleSignOut = async () => {
    try {
      await authService.signOut();
      setUser(null);
    } catch (err) {
      console.error('[App] Error cerrando sesión:', err?.message || err);
    }
  };

  // Revoca la sesión en todos los dispositivos de la cuenta.
  const handleSignOutEverywhere = async () => {
    await authService.signOutEverywhere();
    setUser(null);
  };

  const handleStartDemo = () => {
    setDemoModeActive(true);
    setIsDemo(true);
  };

  const handleExitDemo = () => {
    setDemoModeActive(false);
    setIsDemo(false);
  };

  // Quita de la barra de direcciones los parámetros que devuelve Supabase.
  const cleanAuthUrl = () => {
    const { hash, search } = window.location;
    const hashHasAuth =
      hash &&
      (hash.includes('access_token') ||
        hash.includes('error_code') ||
        hash.includes('type=recovery'));
    const searchHasAuth = /[?&](code|error|error_code)=/.test(search);
    if (hashHasAuth || searchHasAuth) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const handlePasswordUpdated = () => {
    cleanAuthUrl();
    setRecoveryNotice('');
    setNeedsNewPassword(false);
  };

  const handleCancelRecovery = async () => {
    cleanAuthUrl();
    setRecoveryNotice('');
    setNeedsNewPassword(false);
    // La sesión temporal del enlace no debe quedar abierta si el usuario cancela.
    if (user) {
      await handleSignOut();
    }
  };

  if (loadingSession) {
    return (
      <div
        role="status"
        aria-live="polite"
        aria-busy="true"
        className="min-h-screen flex items-center justify-center bg-surface font-body text-on-surface p-4"
      >
        <div className="text-center flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white shadow-md">
            <span className="material-symbols-outlined text-[32px]">wallet</span>
          </div>
          <div className="text-2xl font-bold font-headline-lg text-on-surface">
            PocketControl
          </div>
          <p className="text-sm font-semibold text-primary">Cargando tus finanzas seguras...</p>
        </div>
      </div>
    );
  }

  // El enlace del correo manda sobre todo: primero se define la nueva clave.
  if (needsNewPassword) {
    return (
      <div className="min-h-screen bg-surface">
        <ResetPasswordView
          email={user?.email}
          initialError={recoveryNotice}
          onCompleted={handlePasswordUpdated}
          onCancel={handleCancelRecovery}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      {!user && !isDemo ? (
        <AuthPage
          onAuthSuccess={(authenticatedUser) => setUser(authenticatedUser)}
          onStartDemo={handleStartDemo}
        />
      ) : (
        <DashboardPage
          user={isDemo ? DEMO_USER : user}
          isDemo={isDemo}
          onExitDemo={handleExitDemo}
          onSignOut={handleSignOut}
          onSignOutEverywhere={handleSignOutEverywhere}
        />
      )}
    </div>
  );
}
