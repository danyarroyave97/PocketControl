import React from 'react';
import { formatCOP } from '../../utils/formatters.js';
import ChartOverview from '../ChartOverview.jsx';

export default function BalanceYReportesView({
  totalIncome,
  totalExpense,
  balance,
  categoryExpenses,
  showHormigaTip = true,
  showFijosTip = true,
  showCharts = true,
  reduceMotion = false,
  onOpenCategory,
}) {
  const isNegative = balance < 0;
  const savingsPercentage = totalIncome > 0 ? Math.max(0, Math.round((balance / totalIncome) * 100)) : 0;
  const categorizedExpense = Object.values(categoryExpenses).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0
  );
  const uncategorizedExpense = Math.max(0, totalExpense - categorizedExpense);

  // Porcentajes de cada categoría respecto al total de gastos
  const getCatPercentage = (amount) => {
    if (!totalExpense || totalExpense === 0) return 0;
    return Math.round((amount / totalExpense) * 100);
  };

  const categories = [
    {
      id: 'variable',
      title: '1) Variable (Comida y Mercado)',
      desc: 'Mercado de la quincena, víveres y compras del hogar',
      amount: categoryExpenses.variable,
      percentage: getCatPercentage(categoryExpenses.variable),
      colorBg: 'bg-primary',
      icon: 'restaurant',
      iconColor: 'text-primary',
    },
    {
      id: 'factura',
      title: '2) Factura (Servicios de la Casa)',
      desc: 'Luz, agua, gas, internet y recibos básicos',
      amount: categoryExpenses.factura,
      percentage: getCatPercentage(categoryExpenses.factura),
      colorBg: 'bg-primary-container',
      icon: 'bolt',
      iconColor: 'text-on-surface-variant',
    },
    {
      id: 'fijo',
      title: '3) Fijo (Vivienda y Compromisos)',
      desc: 'Arriendo, administración, educación y seguros',
      amount: categoryExpenses.fijo,
      percentage: getCatPercentage(categoryExpenses.fijo),
      colorBg: 'bg-tertiary',
      icon: 'home',
      iconColor: 'text-on-surface-variant',
    },
    {
      id: 'hormiga',
      title: '4) Hormiga (Antojos y Compras Menores)',
      desc: 'Cafecito, snacks, compras menores y pequeños gustos',
      amount: categoryExpenses.hormiga,
      percentage: getCatPercentage(categoryExpenses.hormiga),
      colorBg: 'bg-secondary-container',
      icon: 'icecream',
      iconColor: 'text-secondary',
    },
    {
      id: 'ocio',
      title: '5) Ocio (Salidas y Paseos Planeados)',
      desc: 'Salidas del fin de semana y paseos previstos en el mes',
      amount: categoryExpenses.ocio,
      percentage: getCatPercentage(categoryExpenses.ocio),
      colorBg: 'bg-teal-500',
      icon: 'local_activity',
      iconColor: 'text-teal-600',
    },
  ];

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto gap-6 sm:gap-8">
      {/* Encabezado y Acción de Impresión */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-surface-container-lowest p-5 sm:p-8 rounded-3xl border border-surface-container-high shadow-sm">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-primary font-semibold text-xs mb-2">
            <span className="material-symbols-outlined text-[16px]">sentiment_satisfied</span>
            <span>Vista Clara y Sencilla</span>
          </div>
          <h1 className="font-headline-lg text-xl sm:text-2xl md:text-3xl font-extrabold text-on-surface tracking-tight">
            Tu Resumen Financiero Fácil
          </h1>
          <p className="text-xs sm:text-base text-on-surface-variant mt-1 max-w-2xl leading-relaxed">
            Revisa cómo va tu dinero de forma clara, sin palabras raras ni complicaciones. Todas tus cuentas en pesos colombianos (COP).
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary hover:bg-primary-container text-on-primary px-4 sm:px-5 py-3 rounded-2xl font-bold text-sm sm:text-base shadow-sm hover:shadow-md transition-all active:scale-[0.98] shrink-0"
          type="button"
        >
          <span className="material-symbols-outlined text-[20px] sm:text-[24px]">print</span>
          <span>Imprimir / Descargar</span>
        </button>
      </div>

      {/* SECCIÓN 1: ¿CÓMO TE FUE ESTE MES? */}
      <div>
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm sm:text-base shrink-0">
            1
          </div>
          <h2 className="font-headline-md text-lg sm:text-xl font-bold text-on-surface">
            ¿Cómo te fue este mes?
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {/* Ingresaron */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-surface-container-high shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                Ingresaron a tu bolsillo
              </span>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px] sm:text-[24px]">arrow_downward_alt</span>
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl xl:text-3xl font-extrabold text-on-surface tracking-tight mb-1 whitespace-nowrap">
                {formatCOP(totalIncome)}
              </div>
              <p className="text-xs text-on-surface-variant">Sueldos, honorarios y dineros recibidos.</p>
            </div>
            <div className="mt-3 sm:mt-4 pt-2 border-t border-surface-container">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                <span className="material-symbols-outlined text-[15px]">check_circle</span>
                Dinero total que entró
              </span>
            </div>
          </div>

          {/* Gastaste */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-surface-container-high shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
                Gastaste en total
              </span>
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-error-container text-secondary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px] sm:text-[24px]">shopping_bag</span>
              </div>
            </div>
            <div>
              <div className="text-xl sm:text-2xl xl:text-3xl font-extrabold text-secondary tracking-tight mb-1 whitespace-nowrap">
                {formatCOP(totalExpense)}
              </div>
              <p className="text-xs text-on-surface-variant">Comida, facturas, compras y pasajes.</p>
            </div>
            <div className="mt-3 sm:mt-4 pt-2 border-t border-surface-container">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-secondary">
                <span className="material-symbols-outlined text-[15px]">info</span>
                Pagos y salidas realizadas
              </span>
            </div>
          </div>

          {/* Balance / Ahorro */}
          <div
            className={`rounded-3xl p-5 sm:p-6 border-2 shadow-sm flex flex-col justify-between bg-gradient-to-br from-surface-container-lowest via-surface-container-lowest to-surface-container-low sm:col-span-2 xl:col-span-1 ${
              isNegative ? 'border-secondary/40' : 'border-primary/40'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span
                className={`text-xs font-bold uppercase tracking-wide ${
                  isNegative ? 'text-secondary' : 'text-primary'
                }`}
              >
                {isNegative ? 'Balance en déficit' : 'Te sobraron (Tu balance)'}
              </span>
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center shadow-sm text-white shrink-0 ${
                  isNegative ? 'bg-secondary' : 'bg-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[22px] sm:text-[24px]">
                  {isNegative ? 'warning' : 'savings'}
                </span>
              </div>
            </div>
            <div>
              <div
                className={`text-xl sm:text-2xl xl:text-3xl font-extrabold tracking-tight mb-1 whitespace-nowrap ${
                  isNegative ? 'text-secondary' : 'text-primary'
                }`}
              >
                {formatCOP(balance)}
              </div>
              <div className="p-2.5 bg-surface-container-low rounded-xl mt-2">
                <p className="text-xs text-on-surface font-medium leading-relaxed">
                  {isNegative ? (
                    <strong className="text-secondary font-bold">
                      Atención: Has gastado más de lo que ingresaste.
                    </strong>
                  ) : (
                    <>
                      <strong className="text-primary font-bold">¡Buen manejo!</strong> Has retenido el{' '}
                      <strong>{savingsPercentage}%</strong> de tu dinero.
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="mt-3 sm:mt-4 pt-2 border-t border-surface-container">
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  isNegative ? 'text-secondary' : 'text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]">
                  {isNegative ? 'error' : 'thumb_up'}
                </span>
                {isNegative ? 'Requiere ajuste en gastos' : 'Excelente control contable'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SECCIÓN 2: ¿EN QUÉ SE TE FUE LA PLATA? (TUS 4 CATEGORÍAS) */}
      <div>
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm sm:text-base shrink-0">
            2
          </div>
          <div>
            <h2 className="font-headline-md text-lg sm:text-xl font-bold text-on-surface">
              ¿En qué se te fue la plata?
            </h2>
            <p className="text-xs text-on-surface-variant">
              Distribución de los {formatCOP(totalExpense)} COP gastados en el periodo
            </p>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 border border-surface-container-high shadow-sm">
          <div className="space-y-3 sm:space-y-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onOpenCategory(cat.id)}
                className="block w-full text-left p-2.5 sm:p-3 rounded-2xl cursor-pointer hover:bg-surface-container-low/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 sm:w-9 h-8 sm:h-9 rounded-xl bg-surface-container flex items-center justify-center font-bold shrink-0">
                      <span className={`material-symbols-outlined text-[18px] sm:text-[20px] ${cat.iconColor}`}>
                        {cat.icon}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="font-bold text-sm sm:text-base text-on-surface block truncate">{cat.title}</span>
                      <span className="text-[11px] sm:text-xs text-on-surface-variant truncate block">{cat.desc}</span>
                    </div>
                  </div>
                  <div className="text-left sm:text-right shrink-0 mt-1 sm:mt-0 flex items-center sm:block gap-2">
                    <span className="font-extrabold text-sm sm:text-lg text-on-surface">
                      {formatCOP(cat.amount)}
                    </span>
                    <span className="sm:ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-surface-container text-primary">
                      {cat.percentage}%
                    </span>
                  </div>
                </div>
                <div className="w-full bg-surface-container-high h-3 sm:h-3.5 rounded-full overflow-hidden">
                  <div
                    className={`${cat.colorBg} h-full rounded-full transition-all duration-500`}
                    style={{ width: `${cat.percentage}%` }}
                  />
                </div>
                <span className="sr-only">Ver los movimientos de esta categoría</span>
              </button>
            ))}
          </div>

          {uncategorizedExpense > 0 && (
            <div className="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] text-amber-700 shrink-0">
                warning
              </span>
              <span>
                Hay <strong>{formatCOP(uncategorizedExpense)}</strong> en gastos sin categoría.
                Edítalos y asígnales una de las 5 categorías para que el resumen cuadre.
              </span>
            </div>
          )}

          <div className="mt-5 pt-3 sm:pt-4 border-t border-surface-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs sm:text-sm text-on-surface-variant">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-primary text-[18px]">verified</span>
              <span>
                Total salidas: <strong>{formatCOP(totalExpense)}</strong>
              </span>
            </div>
            <span className="text-[11px] sm:text-xs font-semibold text-primary bg-surface-container px-2.5 py-1 rounded-full">
              5 categorías del MVP
            </span>
          </div>
        </div>
      </div>

      {/* GRÁFICOS VISUALES COMPLEMENTARIOS DE CHART.JS */}
      {showCharts && (
        <ChartOverview
          totalIncome={totalIncome}
          totalExpense={totalExpense}
          categoryExpenses={categoryExpenses}
          reduceMotion={reduceMotion}
        />
      )}

      {/* SECCIÓN 3: CONSEJOS SENCILLOS PARA CUIDAR TU BOLSILLO */}
      {(showHormigaTip || showFijosTip) && (
      <div>
        <div className="flex items-center gap-2 mb-3 sm:mb-4">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-sm sm:text-base shrink-0">
            3
          </div>
          <div>
            <h2 className="font-headline-md text-lg sm:text-xl font-bold text-on-surface">
              Consejos sencillos para cuidar tu bolsillo
            </h2>
            <p className="text-xs text-on-surface-variant">
              Ideas prácticas para mantener tu tranquilidad
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {/* Consejo 1 */}
          {showHormigaTip && (
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-surface-container-high shadow-sm flex flex-col justify-between">
            <div className="flex items-start gap-3 mb-2">
              <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px] sm:text-[28px]">savings</span>
              </div>
              <div>
                <span className="inline-block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary mb-0.5">
                  Tu tranquilidad
                </span>
                <h3 className="font-bold text-sm sm:text-base md:text-lg text-on-surface">
                  Control de gastos hormiga
                </h3>
              </div>
            </div>
            <div className="bg-surface-container-low p-3.5 sm:p-4 rounded-2xl my-2">
              <p className="text-xs sm:text-sm font-semibold text-on-surface leading-relaxed">
                Tus gastos hormiga suman{' '}
                <span className="text-primary font-bold">{formatCOP(categoryExpenses.hormiga)}</span>.
              </p>
              <p className="text-xs text-on-surface-variant mt-1 leading-normal">
                Son compras pequeñas de cafecitos o snacks que sumadas pueden hacer una gran diferencia al final de mes. Anotarlas todas te da visibilidad total.
              </p>
            </div>
          </div>
          )}

          {/* Consejo 2 */}
          {showFijosTip && (
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-surface-container-high shadow-sm flex flex-col justify-between">
            <div className="flex items-start gap-3 mb-2">
              <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-2xl bg-surface-container-low text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px] sm:text-[28px]">checklist</span>
              </div>
              <div>
                <span className="inline-block text-[11px] sm:text-xs font-bold uppercase tracking-wider text-primary mb-0.5">
                  Planificación
                </span>
                <h3 className="font-bold text-sm sm:text-base md:text-lg text-on-surface">
                  Puntualidad en facturas y fijos
                </h3>
              </div>
            </div>
            <div className="bg-surface-container-low p-3.5 sm:p-4 rounded-2xl my-2">
              <p className="text-xs sm:text-sm font-semibold text-on-surface leading-relaxed">
                Tus gastos fijos y facturas suman{' '}
                <span className="text-primary font-bold">
                  {formatCOP(categoryExpenses.fijo + categoryExpenses.factura)}
                </span>.
              </p>
              <p className="text-xs text-on-surface-variant mt-1 leading-normal">
                Tener presente el monto exacto de servicios y vivienda te permite apartar ese dinero tan pronto recibes tus ingresos.
              </p>
            </div>
          </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
