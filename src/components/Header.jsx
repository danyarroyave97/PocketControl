import React from 'react';
import { getShortMonthLabel } from '../utils/formatters.js';
import UserAvatar from './UserAvatar.jsx';

export default function Header({
  onOpenMobileMenu,
  onOpenNewRecord,
  onOpenSettings,
  user,
  profileName = '',
  avatarIcon = '',
  avatarUrl = '',
}) {
  const now = new Date();
  const currentMonthName = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(now);
  const capitalizedMonth = currentMonthName.charAt(0).toUpperCase() + currentMonthName.slice(1);

  // Etiqueta corta para móvil: "Nov 26" (mes abreviado y año de dos cifras)
  // para dejar aire respecto al botón de anotar.
  const shortMonthLabel = getShortMonthLabel(now);

  return (
    <header className="fixed top-0 left-0 lg:left-72 right-0 h-16 sm:h-20 bg-surface-container-lowest/90 backdrop-blur-md border-b border-surface-container-high z-40 px-2 min-[400px]:px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-4">
      {/* Lado izquierdo: Menú móvil + Logo + Mes contable */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
        {/* Botón hamburguesa para móvil */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 sm:p-2 rounded-xl text-on-surface hover:bg-surface-container transition-colors shrink-0"
          aria-label="Abrir menú de navegación"
        >
          <span className="material-symbols-outlined text-[24px] sm:text-[26px]">menu</span>
        </button>

        {/* Logo compacto visible en móviles cuando la barra lateral está oculta */}
        <div className="flex items-center gap-2 lg:hidden shrink-0">
          <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center text-white shadow-sm">
            <span className="material-symbols-outlined text-[20px]">wallet</span>
          </div>
          <span className="font-headline-lg text-lg font-extrabold text-on-surface tracking-tight hidden min-[480px]:inline sm:hidden">
            PocketControl
          </span>
        </div>

        {/* Indicador de Mes: abreviado en móvil ("Nov 26") y completo desde sm. */}
        <div
          className="flex items-center gap-1.5 sm:gap-2 min-w-0 bg-surface-container-low px-2 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold text-on-surface whitespace-nowrap overflow-hidden"
          title={capitalizedMonth}
          aria-label={capitalizedMonth}
        >
          <span className="material-symbols-outlined text-primary text-[18px] sm:text-[22px] shrink-0">
            calendar_today
          </span>
          <span className="sm:hidden whitespace-nowrap">{shortMonthLabel}</span>
          <span className="hidden sm:inline">{capitalizedMonth}</span>
        </div>

        {/* Badge de moneda colombiana COP */}
        <div className="hidden lg:flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 bg-emerald-100 text-emerald-800 rounded-full shrink-0">
          <span>🇨🇴 Pesos Colombianos (COP)</span>
        </div>
      </div>

      {/* Lado derecho: Botón Anotar + Avatar de Usuario */}
      <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
        <button
          onClick={onOpenNewRecord}
          className="bg-primary hover:bg-primary-container text-on-primary font-bold text-[11px] min-[400px]:text-xs sm:text-sm md:text-base px-2.5 min-[400px]:px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl flex items-center gap-1 sm:gap-1.5 md:gap-2 shadow-sm transition-all active:scale-95 whitespace-nowrap"
          type="button"
        >
          <span className="material-symbols-outlined text-[18px] sm:text-[24px]">add_circle</span>
          {/* El icono add_circle ya incluye el "+": se evita repetirlo en el texto. */}
          <span className="hidden sm:inline">Anotar Movimiento</span>
          <span className="sm:hidden">Anotar</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="rounded-full p-0.5 hover:bg-surface-container transition-colors shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          title="Configuración y perfil"
          aria-label="Abrir configuración y perfil"
        >
          <UserAvatar
            user={user}
            name={profileName}
            chosenIcon={avatarIcon}
            avatarUrl={avatarUrl}
            size="sm"
            className="sm:w-10 sm:h-10 sm:text-sm"
          />
        </button>
      </div>
    </header>
  );
}
