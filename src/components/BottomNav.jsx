import React from 'react';

export default function BottomNav({
  activeView,
  onNavigate,
  onOpenMobileMenu,
  onOpenNewRecord,
}) {
  return (
    <nav
      aria-label="Navegación móvil inferior"
      className="relative z-40 shrink-0 sm:fixed sm:bottom-0 sm:left-0 sm:right-0 lg:hidden bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container-high px-2 pt-1.5 pb-[max(0.375rem,min(env(safe-area-inset-bottom),2.25rem))] shadow-[0_-2px_10px_rgba(0,0,0,0.05)] sm:shadow-[0_-2px_10px_rgba(0,0,0,0.05)]"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {/* 1. Inicio */}
        <button
          type="button"
          onClick={() => onNavigate('panel-principal')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors min-w-[56px] ${
            activeView === 'panel-principal'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">home</span>
          <span className="text-[11px] mt-0.5">Inicio</span>
        </button>

        {/* 2. Movimientos */}
        <button
          type="button"
          onClick={() => onNavigate('movimientos')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors min-w-[56px] ${
            activeView === 'movimientos'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">receipt_long</span>
          <span className="text-[11px] mt-0.5">Cuentas</span>
        </button>

        {/* 3. Botón Central Destacado: + Anotar */}
        <button
          type="button"
          onClick={onOpenNewRecord}
          className="flex flex-col items-center justify-center -mt-5 transition-transform active:scale-95 group focus:outline-none"
          aria-label="Anotar nuevo gasto o ingreso"
        >
          <div className="w-14 h-14 rounded-full bg-primary hover:bg-primary-container text-white flex items-center justify-center shadow-lg shadow-primary/30 border-4 border-surface-container-lowest group-hover:shadow-xl transition-all">
            <span className="material-symbols-outlined text-[30px]">add</span>
          </div>
          <span className="text-[11px] font-extrabold text-primary mt-0.5">Anotar</span>
        </button>

        {/* 4. Reportes */}
        <button
          type="button"
          onClick={() => onNavigate('balance-y-reportes')}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-colors min-w-[56px] ${
            activeView === 'balance-y-reportes'
              ? 'text-primary font-bold'
              : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span className="material-symbols-outlined text-[24px]">pie_chart</span>
          <span className="text-[11px] mt-0.5">Reportes</span>
        </button>

        {/* 5. Menú completo / Perfil */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-on-surface-variant hover:text-on-surface transition-colors min-w-[56px]"
          aria-label="Abrir menú y perfil"
        >
          <span className="material-symbols-outlined text-[24px]">menu</span>
          <span className="text-[11px] mt-0.5">Menú</span>
        </button>
      </div>
    </nav>
  );
}

