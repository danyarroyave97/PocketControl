import React, { useRef } from 'react';
import { formatCOP, formatDate, getShortMonthLabel } from '../../utils/formatters.js';
import { useFitText } from '../../hooks/useFitText.js';
import { resolveDisplayName } from '../../utils/profile.js';

export default function PanelPrincipalView({
  user,
  profileName = '',
  transactions,
  totalIncome,
  totalExpense,
  balance,
  monthBalance = 0,
  amountsHidden = false,
  onToggleAmountsHidden,
  showDailyReminder = false,
  onDismissReminder,
  onNavigate,
}) {
  const isNegative = balance < 0;
  const expensePercentage = totalIncome > 0 ? Math.min(Math.round((totalExpense / totalIncome) * 100), 100) : (totalExpense > 0 ? 100 : 0);

  const now = new Date();
  const dateFormatted = new Intl.DateTimeFormat('es-CO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  const capitalizedDate = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1);

  const monthFormatted = new Intl.DateTimeFormat('es-CO', {
    month: 'long',
    year: 'numeric',
  }).format(now);
  const capitalizedMonth = monthFormatted.charAt(0).toUpperCase() + monthFormatted.slice(1);

  // Etiqueta corta para móvil: "Nov 26", sin puntos suspensivos.
  const shortMonthLabel = getShortMonthLabel(now);
  // Columna de texto de la tarjeta de saludo: ancho estable para medir.
  const textColumnRef = useRef(null);
  const greetingRef = useFitText({ minScale: 0.72, containerRef: textColumnRef });

  const recentTransactions = transactions.slice(0, 5);

  const getCategoryIcon = (category, type) => {
    if (type === 'income') {
      switch (category) {
        case 'nomina':
          return { icon: 'work', bg: 'bg-emerald-100 text-emerald-800', label: 'Nómina / Salario' };
        case 'ocasional':
          return { icon: 'card_giftcard', bg: 'bg-emerald-100 text-emerald-800', label: 'Ocasional' };
        case 'negocio':
          return { icon: 'storefront', bg: 'bg-emerald-100 text-emerald-800', label: 'Negocio' };
        case 'rendimiento':
          return { icon: 'trending_up', bg: 'bg-emerald-100 text-emerald-800', label: 'Rendimiento' };
        case 'otro':
          return { icon: 'auto_awesome', bg: 'bg-emerald-100 text-emerald-800', label: 'Otro ingreso' };
        default:
          return { icon: 'payments', bg: 'bg-emerald-100 text-emerald-800', label: 'Ingreso' };
      }
    }

    switch (category) {
      case 'fijo':
        return { icon: 'home', bg: 'bg-indigo-100 text-indigo-700', label: 'Fijo / Vivienda' };
      case 'variable':
        return { icon: 'shopping_cart', bg: 'bg-orange-100 text-orange-700', label: 'Variable / Mercado' };
      case 'hormiga':
        return { icon: 'coffee', bg: 'bg-amber-100 text-amber-800', label: 'Hormiga / Antojos' };
      case 'factura':
        return { icon: 'bolt', bg: 'bg-blue-100 text-blue-700', label: 'Factura / Servicios' };
      case 'ocio':
        return { icon: 'local_activity', bg: 'bg-teal-100 text-teal-700', label: 'Ocio / Salidas planeadas' };
      default:
        return { icon: 'receipt_long', bg: 'bg-amber-50 text-amber-800', label: 'Sin categoría' };
    }
  };

  return (
    <div className="flex flex-col gap-6 sm:gap-8 max-w-6xl mx-auto w-full">
      {/* SALUDO AMIGABLE Y FECHA CLARA */}
      <section className="bg-surface-container-lowest p-5 sm:p-7 rounded-3xl border border-surface-container-high shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div ref={textColumnRef} className="min-w-0 flex-1">
            <h1
              ref={greetingRef}
              className="font-headline-lg text-2xl sm:text-3xl md:text-4xl font-extrabold text-on-surface tracking-tight truncate"
            >
              ¡Hola, {profileName || resolveDisplayName(user)}!
            </h1>
            <p className="text-sm sm:text-lg text-on-surface-variant mt-0.5 sm:mt-1 font-medium">
              Aquí está tu resumen de hoy en pesos colombianos.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 bg-surface-container px-3.5 sm:px-4 py-2 rounded-xl text-on-surface font-semibold text-xs sm:text-sm self-start md:self-center shrink-0">
            <span className="material-symbols-outlined text-primary text-[20px] sm:text-[22px]">event</span>
            <span>{capitalizedDate}</span>
          </div>
        </div>
      </section>

      {/* RECORDATORIO DIARIO OPCIONAL (solo dentro de la app) */}
      {showDailyReminder && (
        <section className="bg-surface-container-lowest border border-primary/20 rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">edit_note</span>
            </span>
            <div>
              <p className="text-sm sm:text-base font-extrabold text-on-surface">
                Aún no anotas movimientos hoy
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                ¿Qué tal si registras el primero?
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate?.('nuevo-registro')}
              className="flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-white px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Anotar movimiento
            </button>
            <button
              type="button"
              onClick={onDismissReminder}
              className="rounded-xl border border-surface-container-high bg-surface-container-lowest px-3.5 py-2 text-xs sm:text-sm font-bold text-on-surface-variant hover:bg-surface-container transition-colors"
            >
              Hoy no
            </button>
          </div>
        </section>
      )}

      {/* ALERTA DE SALDO NEGATIVO (REGLA DE NEGOCIO OBLIGATORIA) */}
      {isNegative && (
        <section className="bg-rose-50 border-2 border-rose-300 rounded-3xl p-5 sm:p-7 shadow-sm text-rose-900 flex flex-col sm:flex-row items-start gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-rose-200 text-rose-800 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[26px] sm:text-[30px]">warning</span>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-rose-800">
              ¡Atención! Tu balance está en negativo
            </h2>
            <p className="text-sm sm:text-base text-rose-700 mt-1 font-medium leading-relaxed">
              Tus gastos acumulados superan a tus ingresos acumulados por{' '}
              <strong>{formatCOP(Math.abs(balance))}</strong>. Revisa tus gastos en categorías variables y hormiga para recuperar el balance.
            </p>
          </div>
        </section>
      )}

      {/* TARJETAS PRINCIPALES DE DINERO */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
        {/* Tarjeta Principal: Dinero Disponible */}
        <div
          className={`col-span-1 md:col-span-2 xl:col-span-3 rounded-3xl p-6 sm:p-10 shadow-lg relative overflow-hidden text-white ${
            isNegative
              ? 'bg-gradient-to-br from-[#991B1B] to-[#450A0A]'
              : 'bg-gradient-to-br from-primary to-[#004732]'
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5 sm:gap-3 mb-1 sm:mb-2 opacity-90">
                <span className="material-symbols-outlined text-[26px] sm:text-[32px]">
                  account_balance_wallet
                </span>
                <span className="text-base sm:text-xl md:text-2xl font-bold uppercase tracking-wide">
                  Dinero Disponible
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 sm:mt-2">
                <div className="font-display-currency text-3xl sm:text-5xl lg:text-4xl 2xl:text-6xl font-extrabold tracking-tight">
                  <span className="whitespace-nowrap">{formatCOP(balance)}</span>{' '}
                  <span className="text-xl sm:text-2xl md:text-3xl font-bold opacity-80">COP</span>
                </div>
                <button
                  type="button"
                  onClick={onToggleAmountsHidden}
                  className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-2 py-1 text-white/85 hover:bg-white/20 transition-colors shrink-0"
                  title={amountsHidden ? 'Mostrar montos' : 'Ocultar montos'}
                  aria-label={amountsHidden ? 'Mostrar montos' : 'Ocultar montos'}
                  aria-pressed={amountsHidden}
                >
                  <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
                    {amountsHidden ? 'visibility_off' : 'visibility'}
                  </span>
                  <span className="text-[10px] font-semibold opacity-75 whitespace-nowrap">
                    {amountsHidden ? 'Mostrar montos' : 'Ocultar montos'}
                  </span>
                </button>
              </div>
              <p className="text-sm sm:text-lg opacity-90 mt-2 sm:mt-3 font-medium max-w-2xl leading-relaxed">
                {isNegative
                  ? 'Presentas un déficit contable en tus movimientos registrados.'
                  : 'Este es tu saldo total: todos tus ingresos menos todos tus gastos registrados.'}
              </p>
              <div className="mt-3 flex w-full sm:inline-flex sm:w-auto items-start sm:items-center gap-1.5 sm:gap-2 bg-white/15 border border-white/25 px-3 py-1.5 rounded-xl text-[11px] md:text-sm font-semibold max-w-full overflow-hidden">
                <span className="material-symbols-outlined text-[18px] sm:text-[20px] shrink-0">calendar_month</span>
                <span className="xl:hidden min-w-0 truncate leading-snug">
                  Balance de {shortMonthLabel}: {formatCOP(monthBalance)}
                </span>
                <span className="hidden xl:inline min-w-0 truncate">
                  Balance de {capitalizedMonth}: {formatCOP(monthBalance)} COP
                </span>
              </div>
            </div>
            <button
              onClick={() => onNavigate('nuevo-registro')}
              className="w-full lg:w-auto bg-white text-primary hover:bg-surface-bright font-extrabold text-base sm:text-lg md:text-xl px-6 sm:px-8 py-3.5 sm:py-5 rounded-2xl shadow-md flex items-center justify-center gap-2 sm:gap-3 transition-transform active:scale-95 shrink-0"
              type="button"
            >
              <span className="material-symbols-outlined text-[24px] sm:text-[28px]">add_circle</span>
              <span>Anotar Movimiento</span>
            </button>
          </div>
        </div>

        {/* Tarjeta Secundaria 1: Ingresos */}
        <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 border-2 border-primary-container/30 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <span className="text-base sm:text-lg font-bold text-on-surface">Plata que entró</span>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-primary-container/20 text-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px] sm:text-[32px] font-bold">arrow_upward</span>
              </div>
            </div>
            <div className="text-xs font-bold text-primary uppercase tracking-wider mb-1">
              Ingresos del mes
            </div>
            <div className="font-display-currency text-2xl sm:text-3xl font-extrabold text-primary-container whitespace-nowrap">
              +{formatCOP(totalIncome)}
            </div>
          </div>
          <div className="mt-4 sm:mt-5 pt-3 border-t border-surface-container text-xs sm:text-sm text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-primary-container text-[18px] sm:text-[20px]">
              check_circle
            </span>
            <span>Entradas registradas</span>
          </div>
        </div>

        {/* Tarjeta Secundaria 2: Gastos */}
        <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 border-2 border-secondary/30 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <span className="text-base sm:text-lg font-bold text-on-surface">Plata que gastaste</span>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[28px] sm:text-[32px] font-bold">arrow_downward</span>
              </div>
            </div>
            <div className="text-xs font-bold text-secondary uppercase tracking-wider mb-1">
              Gastos del mes
            </div>
            <div className="font-display-currency text-2xl sm:text-3xl font-extrabold text-secondary whitespace-nowrap">
              -{formatCOP(totalExpense)}
            </div>
          </div>
          <div className="mt-4 sm:mt-5 pt-3 border-t border-surface-container text-xs sm:text-sm text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary text-[18px] sm:text-[20px]">info</span>
            <span>Salidas y compras</span>
          </div>
        </div>

        {/* Tarjeta Secundaria 3: Cómo vas este mes */}
        <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 border border-surface-container-high shadow-sm flex flex-col justify-between md:col-span-2 xl:col-span-1">
          <div>
            <div className="flex items-center justify-between mb-3 sm:mb-4">
              <span className="text-base sm:text-lg font-bold text-on-surface">Cómo vas este mes</span>
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px] sm:text-[30px]">
                  {expensePercentage <= 80 ? 'thumb_up' : 'warning'}
                </span>
              </div>
            </div>
            <span
              className={`text-xl sm:text-2xl font-bold block ${
                expensePercentage <= 80 ? 'text-primary' : 'text-secondary'
              }`}
            >
              {expensePercentage <= 50
                ? '¡Vas muy bien!'
                : expensePercentage <= 80
                ? 'Control equilibrado'
                : 'Cuidado con tus gastos'}
            </span>
            <p className="text-sm sm:text-base text-on-surface-variant mt-1">
              Has gastado el{' '}
              <strong className="text-on-surface font-bold text-base sm:text-lg">{expensePercentage}%</strong>{' '}
              de lo que ingresaste.
            </p>
          </div>
          <div className="mt-4 sm:mt-5">
            <div className="w-full bg-surface-container h-3.5 sm:h-4 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  expensePercentage <= 80 ? 'bg-primary-container' : 'bg-secondary'
                }`}
                style={{ width: `${Math.min(expensePercentage, 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs font-semibold text-on-surface-variant mt-2 flex-wrap gap-1">
              <span>Gastado: {formatCOP(totalExpense)}</span>
              <span>Total: {formatCOP(totalIncome)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECCIÓN: TUS ÚLTIMOS MOVIMIENTOS */}
      <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-8 border border-surface-container-high shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 sm:pb-6 mb-2 border-b border-surface-container gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[26px] sm:text-[30px]">receipt_long</span>
            </div>
            <div className="min-w-0">
              <h2 className="font-headline-lg text-xl sm:text-2xl md:text-3xl font-bold text-on-surface">
                Tus últimos movimientos
              </h2>
              <p className="text-xs sm:text-base text-on-surface-variant">
                Las cosas que compraste o el dinero que recibiste recientemente
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigate('movimientos')}
            className="text-primary hover:text-primary-container font-bold text-sm sm:text-base md:text-lg inline-flex items-center gap-1.5 p-1.5 sm:p-2 rounded-xl hover:bg-surface-container transition-colors self-start sm:self-auto shrink-0"
            type="button"
          >
            <span>Ver lista completa</span>
            <span className="material-symbols-outlined text-[20px] sm:text-[24px]">chevron_right</span>
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-10 sm:py-12 flex flex-col items-center gap-3 px-4">
            <span className="text-4xl">👛</span>
            <p className="text-base sm:text-lg font-bold text-on-surface">No hay movimientos registrados aún</p>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm">
              Empieza anotando tu primer ingreso o gasto con el botón de abajo.
            </p>
            <button
              onClick={() => onNavigate('nuevo-registro')}
              className="mt-2 w-full sm:w-auto px-6 py-3 bg-primary text-white font-bold rounded-2xl shadow hover:bg-primary-container transition-all text-sm sm:text-base"
            >
              + Anotar mi primer movimiento
            </button>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-surface-container-low">
            {recentTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              const catData = getCategoryIcon(tx.category, tx.type);

              return (
                <div
                  key={tx.id}
                  className="py-3.5 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 hover:bg-surface-container-low/40 rounded-2xl px-2 sm:px-3 transition-colors"
                >
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                    <div
                      className={`w-11 h-11 sm:w-14 sm:h-14 rounded-2xl ${catData.bg} flex items-center justify-center shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[24px] sm:text-[34px]">
                        {catData.icon}
                      </span>
                    </div>
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-sm sm:text-lg md:text-xl font-bold text-on-surface line-clamp-2 sm:block sm:truncate break-words">
                        {tx.description}
                      </span>
                      <span className="text-xs sm:text-sm text-on-surface-variant font-medium block sm:truncate">
                        {catData.label} • {formatDate(tx.transaction_date)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-display-currency text-base sm:text-xl md:text-2xl font-bold block whitespace-nowrap ${
                        isIncome ? 'text-primary-container' : 'text-secondary'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatCOP(tx.amount)}
                    </span>
                    <span
                      className={`text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-md inline-block mt-0.5 sm:mt-1 ${
                        isIncome ? 'bg-emerald-50 text-emerald-800' : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {isIncome ? 'Entrada' : 'Gasto'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* RECORDATORIO TRANQUILO */}
      <section className="bg-surface-container-low rounded-3xl p-5 sm:p-7 border border-surface-container flex flex-col sm:flex-row items-center gap-4 sm:gap-5">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-surface-container-lowest text-primary flex items-center justify-center shadow-sm shrink-0">
          <span className="material-symbols-outlined text-[28px] sm:text-[32px]">help_outline</span>
        </div>
        <div className="flex-1 text-center sm:text-left min-w-0">
          <h3 className="text-base sm:text-xl font-bold text-on-surface">
            ¿Necesitas ayuda para entender tus cuentas?
          </h3>
          <p className="text-xs sm:text-base text-on-surface-variant mt-0.5">
            Todos tus valores están protegidos y guardados en pesos colombianos ($ COP) para que tengas tranquilidad total.
          </p>
        </div>
        <button
          onClick={() => onNavigate('balance-y-reportes')}
          className="w-full sm:w-auto bg-surface-container-lowest hover:bg-white text-on-surface font-semibold text-xs sm:text-base px-5 sm:px-6 py-3 rounded-2xl border border-surface-container shadow-sm shrink-0 transition-colors text-center"
          type="button"
        >
          Ver consejos del mes
        </button>
      </section>
    </div>
  );
}
