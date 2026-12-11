import React, { useState, useEffect } from 'react';
import { authService } from './services/authService.js';
import {
  DEMO_USER,
  isDemoModeActive,
  setDemoModeActive,
} from './services/demoService.js';
import AuthPage from './pages/AuthPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);
  // Modo invitado: datos de ejemplo en el navegador, sin Supabase.
  const [isDemo, setIsDemo] = useState(() => isDemoModeActive());

  useEffect(() => {
    // 1. Obtener sesión activa al cargar
    authService.getSession()
      .then((session) => {
        setUser(session?.user || null);
        // Una sesión real siempre gana: nunca mostrar la demo encima de datos reales.
        if (session?.user) {
          setDemoModeActive(false);
          setIsDemo(false);
        }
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
      if (session?.user) {
        setDemoModeActive(false);
        setIsDemo(false);
      }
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

  const handleStartDemo = () => {
    setDemoModeActive(true);
    setIsDemo(true);
  };

  const handleExitDemo = () => {
    setDemoModeActive(false);
    setIsDemo(false);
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
        />
      )}
    </div>
  );
}
