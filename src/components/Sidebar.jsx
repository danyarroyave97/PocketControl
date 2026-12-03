import React, { useEffect } from 'react';

export default function Sidebar({
  activeView,
  onNavigate,
  user,
  onSignOut,
  isOpenMobile,
  onCloseMobile,
}) {
  const navItems = [
    {
      id: 'panel-principal',
      label: 'Mi Plata (Inicio)',
      icon: 'home',
    },
    {
      id: 'movimientos',
      label: 'Ver Movimientos',
      icon: 'receipt_long',
    },
    {
      id: 'nuevo-registro',
      label: 'Anotar Gasto o Ingreso',
      icon: 'add_circle',
    },
    {
      id: 'balance-y-reportes',
      label: 'Resumen del Mes',
      icon: 'pie_chart',
    },
  ];

  // Cerrar menú móvil al presionar tecla Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpenMobile) {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpenMobile, onCloseMobile]);

  const userName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    'Mi Cuenta';

  const userAvatar = user?.user_metadata?.avatar_url;

  const getInitials = () => {
    if (userName && userName !== 'Mi Cuenta') {
      return userName.substring(0, 2).toUpperCase();
    }
    if (user?.email) {
      return user.email.substring(0, 2).toUpperCase();
    }
    return 'PC';
  };

  return (
    <>
      {/* Backdrop para móviles con desenfoque suave */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity duration-200"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        role="navigation"
        aria-label="Navegación principal"
        className={`fixed left-0 top-0 h-full w-64 sm:w-72 bg-surface-container-lowest z-50 flex flex-col justify-between shadow-[0_2px_16px_rgba(0,0,0,0.08)] border-r border-surface-container-high transition-transform duration-200 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col">
          {/* Logo y Título */}
          <div className="h-20 sm:h-24 px-5 sm:px-6 flex items-center justify-between border-b border-surface-container-low">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-primary flex items-center justify-center text-on-primary shadow-sm">
                <span className="material-symbols-outlined text-[26px] sm:text-[28px]">wallet</span>
              </div>
              <div className="flex flex-col">
                <span className="font-headline-lg text-xl sm:text-2xl font-bold text-on-surface tracking-tight">
                  PocketControl
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-primary">Fácil y Claro</span>
              </div>
            </div>

            {/* Botón cerrar para móvil */}
            <button
              type="button"
              className="lg:hidden p-2 rounded-xl text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              onClick={onCloseMobile}
              aria-label="Cerrar menú"
            >
              <span className="material-symbols-outlined text-[24px]">close</span>
            </button>
          </div>

          {/* Menú de Navegación */}
          <nav className="flex flex-col gap-1.5 p-3 sm:p-4 mt-2">
            {navItems.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    onCloseMobile();
                  }}
                  className={`flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-left font-semibold text-sm sm:text-base transition-colors ${
                    isActive
                      ? 'bg-surface-container text-primary border border-primary/20 shadow-sm'
                      : 'text-on-surface hover:bg-surface-container hover:text-primary'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[24px] ${
                      isActive ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Usuario y Cerrar Sesión en la Parte Inferior */}
        <div className="p-4 sm:p-5 border-t border-surface-container-low flex flex-col gap-3 bg-surface-container-low/50">
          <div className="flex items-center gap-3">
            {userAvatar ? (
              <img
                src={userAvatar}
                alt={userName}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover border-2 border-primary/30"
              />
            ) : (
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center border-2 border-primary/20 text-primary font-bold text-sm sm:text-base shrink-0">
                {getInitials()}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-bold text-on-surface truncate">
                {userName}
              </span>
              <span className="text-[11px] sm:text-xs text-on-surface-variant truncate">
                {user?.email || 'usuario@correo.com'}
              </span>
            </div>
          </div>
          <button
            onClick={() => {
              onCloseMobile();
              onSignOut();
            }}
            className="w-full py-2.5 px-3 rounded-xl text-secondary hover:bg-secondary-fixed/50 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors border border-secondary/20 active:scale-95"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] sm:text-[20px]">logout</span>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}
