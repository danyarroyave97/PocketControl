import React, { useState, useEffect } from 'react';
import { authService } from './services/authService.js';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    // 1. Obtener sesión activa al cargar
    authService.getSession()
      .then((session) => {
        setUser(session?.user || null);
        // Limpiar hash de tokens OAuth en la URL si existen
        if (window.location.hash && window.location.hash.includes('access_token')) {
          window.history.replaceState(null, '', window.location.pathname);
        }
      })
      .catch((err) => {
        console.error('[App] Error al verificar sesión:', err?.message || err);
      })
      .finally(() => {
        setLoadingSession(false);
      });

    // 2. Suscribirse a cambios en Supabase Auth
    const { data: authListener } = authService.onAuthStateChange((_event, session) => {
      setUser(session?.user || null);
      if (session?.user && window.location.hash && window.location.hash.includes('access_token')) {
        window.history.replaceState(null, '', window.location.pathname);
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

  return (
    <div className="min-h-screen bg-surface">
      {!user ? (
        <AuthPage onAuthSuccess={(authenticatedUser) => setUser(authenticatedUser)} />
      ) : (
        <DashboardPage user={user} onSignOut={handleSignOut} />
      )}
    </div>
  );
}
