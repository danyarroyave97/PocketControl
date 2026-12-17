import React, { useState, useEffect, useMemo } from 'react';
import { getTodayDateString, formatCOP } from '../../utils/formatters.js';
import { validateTransaction } from '../../utils/financialCalculations.js';

/**
 * Interpreta montos escritos en formato colombiano o internacional.
 * "1.500,50" y "1500.50" se convierten en 1500.5; "1.500" en 1500.
 * @param {string} text
 * @returns {number}
 */
function parseAmountFromText(text) {
  const cleaned = String(text || '').replace(/[^\d.,]/g, '').trim();
  if (!cleaned) return 0;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized = cleaned;

  if (lastComma > -1 && lastDot > -1) {
    normalized =
      lastComma > lastDot
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (lastComma > -1) {
    normalized = cleaned.replace(',', '.');
  } else if (lastDot > -1 && /^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
    normalized = cleaned.replace(/\./g, '');
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
}

export default function NuevoRegistroView({
  currentBalance,
  onSubmitTransaction,
  editingTransaction = null,
  onCancel,
  isSubmitting = false,
}) {
  const [type, setType] = useState('expense');
  const [rawAmount, setRawAmount] = useState(0);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('variable');
  const [transactionDate, setTransactionDate] = useState(getTodayDateString());
  const [errors, setErrors] = useState({});
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (editingTransaction) {
      const editType = editingTransaction.type || 'expense';
      setType(editType);
      setRawAmount(Number(editingTransaction.amount) || 0);
      setDescription(editingTransaction.description || '');
      setCategory(
        editType === 'income'
          ? editingTransaction.category || ''
          : editingTransaction.category || 'variable'
      );
      setTransactionDate(editingTransaction.transaction_date || getTodayDateString());
    }
  }, [editingTransaction]);

  // Manejo de monto
  const handleAmountChange = (e) => {
    const val = e.target.value.replace(/[^0-9]/g, '');
    const num = parseInt(val, 10) || 0;
    setRawAmount(num);
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: null }));
  };

  // Permite pegar montos con separadores ("1.500,50", "$ 1.500,50").
  const handleAmountPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData?.getData('text') || '';
    setRawAmount(parseAmountFromText(pasted));
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: null }));
  };

  const handleQuickAdd = (addVal) => {
    setRawAmount((prev) => prev + addVal);
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: null }));
  };

  const handleClearAmount = () => {
    setRawAmount(0);
  };

  // Selector rápido de fechas
  const setQuickDate = (mode) => {
    const d = new Date();
    if (mode === 'yesterday') {
      d.setDate(d.getDate() - 1);
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    setTransactionDate(`${year}-${month}-${day}`);
    if (errors.transaction_date) setErrors((prev) => ({ ...prev, transaction_date: null }));
  };

  // Cálculo del balance proyectado.
  // Al editar, primero se revierte el efecto del movimiento original para no
  // restarlo (o sumarlo) dos veces.
  const projectedBalance = useMemo(() => {
    let baseBalance = currentBalance;

    if (editingTransaction) {
      const originalAmount = Number(editingTransaction.amount) || 0;
      baseBalance += editingTransaction.type === 'expense' ? originalAmount : -originalAmount;
    }

    return type === 'expense' ? baseBalance - rawAmount : baseBalance + rawAmount;
  }, [currentBalance, rawAmount, type, editingTransaction]);

  // Envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = {
      type,
      amount: rawAmount,
      description: description.trim(),
      category: type === 'expense' ? category || 'variable' : category || null,
      transaction_date: transactionDate,
    };

    const validation = validateTransaction(data);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    try {
      await onSubmitTransaction(data);
      setSavedSuccess(true);
      if (!editingTransaction) {
        setRawAmount(0);
        setDescription('');
      }
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (err) {
      console.error('[NuevoRegistroView] Error al guardar:', err?.message || err);
    }
  };

  const categoryOptions = [
    { id: 'variable', emoji: '🛒', title: 'Variable', desc: 'Mercado, víveres y salidas' },
    { id: 'factura', emoji: '💡', title: 'Factura', desc: 'Servicios, luz, agua, internet' },
    { id: 'fijo', emoji: '🏠', title: 'Fijo', desc: 'Arriendo, vivienda, educación' },
    { id: 'hormiga', emoji: '☕', title: 'Hormiga', desc: 'Café, snacks, gastos pequeños' },
    { id: 'ocio', emoji: '🎟️', title: 'Ocio', desc: 'Salidas del fin de semana y paseos planeados' },
  ];

  const incomeCategoryOptions = [
    { id: '', emoji: '🚫', title: 'Sin categoría', desc: 'Ingreso sin clasificar' },
    { id: 'nomina', emoji: '💼', title: 'Nómina', desc: 'Salario y sueldo fijo' },
    { id: 'ocasional', emoji: '🎁', title: 'Ocasional', desc: 'Regalos, apoyos, extras' },
    { id: 'negocio', emoji: '🏪', title: 'Negocio', desc: 'Ventas o emprendimiento' },
    { id: 'rendimiento', emoji: '📈', title: 'Rendimiento', desc: 'Intereses o inversión' },
    { id: 'otro', emoji: '✨', title: 'Otro', desc: 'Otro ingreso' },
  ];

  const activeCategoryOptions = type === 'expense' ? categoryOptions : incomeCategoryOptions;

  const handleSelectType = (nextType) => {
    setType(nextType);
    if (errors.category) setErrors((prev) => ({ ...prev, category: null }));

    if (nextType === 'expense') {
      const validExpense = ['variable', 'factura', 'fijo', 'hormiga', 'ocio'].includes(category);
      if (!validExpense) setCategory('variable');
    } else {
      const validIncome = ['nomina', 'ocasional', 'negocio', 'rendimiento', 'otro'].includes(category);
      if (!validIncome) setCategory('');
    }
  };

  return (
    <div className="max-w-[1360px] mx-auto w-full flex flex-col gap-5 sm:gap-6">
      {/* Friendly Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 sm:p-6 rounded-3xl shadow-sm border border-surface-container">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] sm:text-[28px]">edit_calendar</span>
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-on-surface tracking-tight truncate">
              {editingTransaction ? 'Editar Movimiento' : 'Anotar Dinero'}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant font-medium truncate">
              Registra de forma fácil y clara tus entradas y salidas en COP.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-primary font-bold text-xs flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Modo Fácil Activo
          </span>
        </div>
      </div>

      {/* Main Grid: Formulario (7 cols), Resumen en Vivo (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Formulario */}
        <section className="lg:col-span-7 bg-surface-container-lowest rounded-3xl shadow-sm p-5 sm:p-8 flex flex-col gap-6 sm:gap-7 border border-surface-container/60">
          <form onSubmit={handleSubmit} className="flex flex-col gap-6 sm:gap-7">
            {/* PASO 1: Tipo de movimiento */}
            <div className="flex flex-col gap-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant">
                Paso 1: ¿Qué tipo de movimiento es?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectType('expense')}
                  aria-pressed={type === 'expense'}
                  className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 shadow-sm ${
                    type === 'expense'
                      ? 'border-secondary bg-red-50/70 shadow-sm'
                      : 'border-surface-container bg-surface-container-low hover:border-red-200'
                  }`}
                >
                  <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-2xl bg-secondary text-white flex items-center justify-center font-bold text-xl sm:text-2xl shrink-0 shadow-sm">
                    🔴
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span
                      className={`text-base sm:text-lg font-extrabold leading-tight ${
                        type === 'expense' ? 'text-secondary' : 'text-on-surface'
                      }`}
                    >
                      Es un GASTO
                    </span>
                    <span className="text-xs text-on-surface-variant truncate">
                      Plata que salió de tu bolsillo
                    </span>
                  </div>
                  <span
                    className={`material-symbols-outlined ml-auto text-xl sm:text-2xl shrink-0 ${
                      type === 'expense' ? 'text-secondary' : 'text-transparent'
                    }`}
                  >
                    check_circle
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectType('income')}
                  aria-pressed={type === 'income'}
                  className={`p-3.5 sm:p-4 rounded-2xl border-2 text-left transition-all flex items-center gap-3 shadow-sm ${
                    type === 'income'
                      ? 'border-primary bg-emerald-50/80 shadow-sm'
                      : 'border-surface-container bg-surface-container-low hover:border-emerald-200'
                  }`}
                >
                  <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xl sm:text-2xl shrink-0 shadow-sm">
                    🟢
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span
                      className={`text-base sm:text-lg font-extrabold leading-tight ${
                        type === 'income' ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      Es un INGRESO
                    </span>
                    <span className="text-xs text-on-surface-variant truncate">
                      Plata que te entró o ganaste
                    </span>
                  </div>
                  <span
                    className={`material-symbols-outlined ml-auto text-xl sm:text-2xl shrink-0 ${
                      type === 'income' ? 'text-primary' : 'text-transparent'
                    }`}
                  >
                    check_circle
                  </span>
                </button>
              </div>
            </div>

            {/* PASO 2: Monto en COP con botones de suma rápida */}
            <div className="flex flex-col gap-2 p-4 sm:p-6 bg-surface-container-low/70 rounded-3xl border border-surface-container">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="amount-input"
                  className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                >
                  Paso 2: ¿Cuánta plata fue? *
                </label>
                <span className="text-xs font-bold text-primary bg-emerald-100/80 px-2 py-0.5 rounded-full">
                  COP
                </span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 bg-white px-3 sm:px-4 py-2.5 sm:py-3 rounded-2xl border-2 border-primary/40 focus-within:border-primary shadow-inner">
                <span
                  className={`text-2xl sm:text-4xl font-extrabold select-none shrink-0 ${
                    type === 'expense' ? 'text-secondary' : 'text-primary'
                  }`}
                >
                  {type === 'expense' ? '-' : '+'}
                </span>
                <span className="text-2xl sm:text-4xl font-extrabold text-on-surface select-none shrink-0">
                  $
                </span>
                <input
                  id="amount-input"
                  type="text"
                  inputMode="decimal"
                  value={rawAmount ? rawAmount.toLocaleString('es-CO', { maximumFractionDigits: 2 }) : ''}
                  onChange={handleAmountChange}
                  onPaste={handleAmountPaste}
                  placeholder="0"
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? 'amount-error' : undefined}
                  className="w-full min-w-0 bg-transparent text-2xl sm:text-4xl font-extrabold text-on-surface tracking-tight focus:outline-none placeholder:text-gray-300"
                />
                <span className="text-sm sm:text-xl font-black text-on-surface-variant select-none tracking-wide bg-surface-container px-2 sm:px-3 py-1 rounded-xl shrink-0">
                  COP
                </span>
              </div>
              {errors.amount && (
                <p id="amount-error" role="alert" className="text-xs font-bold text-secondary">
                  {errors.amount}
                </p>
              )}

              {/* Botones de suma rápida */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-1">
                <span className="text-xs font-bold text-on-surface-variant mr-1">
                  Sumar rápido:
                </span>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(10000)}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-surface-container hover:bg-emerald-50 hover:border-primary text-xs sm:text-sm font-bold text-on-surface transition-all active:scale-95"
                >
                  +$10.000
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(20000)}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-surface-container hover:bg-emerald-50 hover:border-primary text-xs sm:text-sm font-bold text-on-surface transition-all active:scale-95"
                >
                  +$20.000
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(50000)}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-surface-container hover:bg-emerald-50 hover:border-primary text-xs sm:text-sm font-bold text-on-surface transition-all active:scale-95"
                >
                  +$50.000
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickAdd(100000)}
                  className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-surface-container hover:bg-emerald-50 hover:border-primary text-xs sm:text-sm font-bold text-on-surface transition-all active:scale-95"
                >
                  +$100.000
                </button>
                <button
                  type="button"
                  onClick={handleClearAmount}
                  className="px-2.5 py-1.5 rounded-xl bg-surface-container-high hover:bg-surface-dim text-xs font-semibold text-on-surface-variant transition-all ml-auto"
                >
                  Borrar
                </button>
              </div>
            </div>

            {/* PASO 3: Descripción */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="concept-input"
                className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
              >
                Paso 3: ¿En qué consistió? (Descripción) *
              </label>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[22px]">
                  notes
                </span>
                <input
                  id="concept-input"
                  type="text"
                  maxLength="150"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (errors.description) setErrors((prev) => ({ ...prev, description: null }));
                  }}
                  placeholder="Ej. Mercado de la semana, Pago de nómina, Recibo de luz"
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={errors.description ? 'description-error' : undefined}
                  className="w-full h-12 sm:h-14 pl-11 pr-4 bg-white border-2 border-surface-container rounded-2xl text-sm sm:text-base md:text-lg font-semibold text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all shadow-sm"
                />
              </div>
              <div className="flex justify-between items-center text-xs text-on-surface-variant font-medium">
                <span className="truncate">Escribe algo que recuerdes al revisar tus cuentas.</span>
                <span className="shrink-0 ml-2">{description.length}/150</span>
              </div>
              {errors.description && (
                <p id="description-error" role="alert" className="text-xs font-bold text-secondary">
                  {errors.description}
                </p>
              )}
            </div>

            {/* PASO 4: Categoría (Obligatoria para gastos, opcional para ingresos) */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <label
                  id="category-label"
                  className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                >
                  {type === 'expense'
                    ? 'Paso 4: Elige la categoría de gasto *'
                    : 'Paso 4: Elige la categoría de ingreso (opcional)'}
                </label>
                {category ? (
                  <span className="text-xs font-semibold text-on-surface-variant">
                    Elegida:{' '}
                    <strong className="text-primary font-bold capitalize">
                      {type === 'income' && category === 'nomina' ? 'Nómina' : category}
                    </strong>
                  </span>
                ) : type === 'income' ? (
                  <span className="text-xs font-semibold text-on-surface-variant">Sin categoría</span>
                ) : null}
              </div>

              <div
                className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5"
                role="group"
                aria-labelledby="category-label"
                aria-describedby={errors.category ? 'category-error' : undefined}
              >
                {activeCategoryOptions.map((cat) => {
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategory(cat.id);
                          if (errors.category) setErrors((prev) => ({ ...prev, category: null }));
                        }}
                        aria-pressed={isSelected}
                        className={`p-2.5 sm:p-3 rounded-2xl border-2 text-left flex flex-col gap-1 transition-all ${
                          isSelected
                            ? 'border-primary bg-emerald-50/70 shadow-sm'
                            : 'border-surface-container bg-surface-container-low hover:border-emerald-300'
                        }`}
                      >
                        <span className="text-xl sm:text-2xl">{cat.emoji}</span>
                        <span
                          className={`text-xs sm:text-sm font-bold leading-tight ${
                            isSelected ? 'text-primary' : 'text-on-surface'
                          }`}
                        >
                          {cat.title}
                        </span>
                        <span className="text-[10px] sm:text-[11px] text-on-surface-variant leading-tight line-clamp-2">
                          {cat.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {errors.category && (
                  <p id="category-error" role="alert" className="text-xs font-bold text-secondary">
                    {errors.category}
                  </p>
                )}
              </div>

            {/* PASO 5: Fecha del movimiento */}
            <div className="flex flex-col gap-2">
              <label
                htmlFor="transaction-date"
                className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
              >
                Paso 5: Fecha contable *
              </label>
              <div className="flex items-center gap-1.5 p-1 bg-surface-container-low rounded-2xl">
                <button
                  type="button"
                  onClick={() => setQuickDate('today')}
                  className={`flex-1 py-1.5 sm:py-2 text-center rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    transactionDate === getTodayDateString()
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Hoy
                </button>
                <button
                  type="button"
                  onClick={() => setQuickDate('yesterday')}
                  className="flex-1 py-1.5 sm:py-2 text-center rounded-xl text-xs sm:text-sm font-semibold text-on-surface-variant hover:text-on-surface"
                >
                  Ayer
                </button>
              </div>
              <div className="relative mt-0.5">
                <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                  calendar_today
                </span>
                <input
                  id="transaction-date"
                  type="date"
                  value={transactionDate}
                  onChange={(e) => {
                    setTransactionDate(e.target.value);
                    if (errors.transaction_date) setErrors((prev) => ({ ...prev, transaction_date: null }));
                  }}
                  aria-invalid={Boolean(errors.transaction_date)}
                  aria-describedby={errors.transaction_date ? 'date-error' : undefined}
                  className="w-full h-11 sm:h-12 pl-10 pr-3 bg-white border-2 border-surface-container rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:border-primary"
                />
              </div>
              {errors.transaction_date && (
                <p id="date-error" role="alert" className="text-xs font-bold text-secondary">
                  {errors.transaction_date}
                </p>
              )}
            </div>

            {/* Botones de acción */}
            <div className="pt-3 border-t border-surface-container flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 sm:gap-3">
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-surface-container text-on-surface hover:bg-surface-container-high font-bold text-sm sm:text-base transition-colors"
                  disabled={isSubmitting}
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full sm:w-auto px-7 py-3 rounded-2xl font-extrabold text-sm sm:text-base md:text-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 active:scale-95 text-white ${
                  savedSuccess ? 'bg-emerald-600' : 'bg-primary hover:bg-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-[22px] sm:text-[24px]">check_circle</span>
                <span>
                  {isSubmitting
                    ? 'Guardando...'
                    : savedSuccess
                    ? '¡Guardado con éxito!'
                    : editingTransaction
                    ? '✓ Actualizar Movimiento'
                    : '✓ Guardar Movimiento'}
                </span>
              </button>
            </div>
          </form>
        </section>

        {/* Resumen en Vivo (Stitch Live Summary) */}
        <aside className="lg:col-span-5 flex flex-col gap-4 sm:gap-5 lg:sticky lg:top-24">
          <div className="bg-surface-container-lowest rounded-3xl shadow-sm p-5 sm:p-7 border border-surface-container flex flex-col gap-4 sm:gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-surface-container">
              <div className="flex items-center gap-2">
                <span className="text-xl sm:text-2xl">📋</span>
                <span className="font-extrabold text-sm sm:text-base text-on-surface">
                  Resumen de tu Movimiento
                </span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-wide uppercase ${
                  type === 'expense' ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {type === 'expense' ? 'Gasto (-)' : 'Ingreso (+)'}
              </span>
            </div>

            {/* Explicación en lenguaje claro */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface-container-low/80 border border-surface-container flex flex-col gap-3">
              <span className="text-xs uppercase font-extrabold text-on-surface-variant tracking-wider">
                Así quedará registrado:
              </span>
              <p className="text-base sm:text-lg md:text-xl font-bold text-on-surface leading-snug">
                {editingTransaction ? 'Estás editando' : 'Estás anotando'} un{' '}
                <span
                  className={type === 'expense' ? 'text-secondary font-black' : 'text-primary font-black'}
                >
                  {type === 'expense' ? 'gasto' : 'ingreso'}
                </span>{' '}
                de{' '}
                <span className="font-extrabold text-on-surface underline">
                  {formatCOP(rawAmount)}
                </span>
                {category && (
                  <>
                    {' '}
                    en <span className="text-primary font-black capitalize">{category === 'nomina' ? 'Nómina' : category}</span>
                  </>
                )}
                .
              </p>

              <div className="p-3 bg-white rounded-xl border border-surface-container/70 flex items-center gap-2.5 sm:gap-3 mt-1">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-emerald-50 text-primary flex items-center justify-center font-bold text-lg sm:text-xl shrink-0">
                  💰
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] sm:text-xs text-on-surface-variant font-medium">
                    Plata restante estimada:
                  </span>
                  <span
                    className={`text-xs sm:text-sm md:text-base font-extrabold truncate ${
                      projectedBalance >= 0 ? 'text-primary' : 'text-secondary'
                    }`}
                  >
                    {projectedBalance >= 0
                      ? `Te quedarán ${formatCOP(projectedBalance)} COP en tu balance.`
                      : `Quedarás en saldo negativo por ${formatCOP(Math.abs(projectedBalance))} COP.`}
                  </span>
                </div>
              </div>
            </div>

            {/* Apariencia de comprobante */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-white border-2 border-dashed border-surface-container-highest flex flex-col gap-2.5">
              <div className="flex justify-between items-center text-xs sm:text-sm font-semibold text-on-surface-variant">
                <span>Detalle:</span>
                <span className="font-bold text-on-surface truncate max-w-[180px]">
                  {description || 'Sin descripción aún'}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs sm:text-sm font-semibold text-on-surface-variant">
                <span>Fecha:</span>
                <span className="font-bold text-on-surface">{transactionDate}</span>
              </div>
              <div className="pt-2 border-t border-surface-container flex justify-between items-baseline">
                <span className="text-xs sm:text-sm font-black text-on-surface">TOTAL EN COP:</span>
                <span
                  className={`text-xl sm:text-2xl font-black ${
                    type === 'expense' ? 'text-secondary' : 'text-primary'
                  }`}
                >
                  {type === 'expense' ? '-' : '+'} {formatCOP(rawAmount)}
                </span>
              </div>
            </div>

            {/* Mensaje de tranquilidad */}
            <div className="flex items-start gap-2.5 p-3.5 sm:p-4 rounded-2xl bg-amber-50 text-amber-900 border border-amber-200">
              <span className="material-symbols-outlined text-[22px] sm:text-[24px] text-amber-700 shrink-0">
                lightbulb
              </span>
              <p className="text-xs sm:text-sm font-medium leading-relaxed">
                <strong className="font-bold">¡Tranquilo/a!</strong> Si te equivocas de número o de
                nombre, puedes editar o borrar cualquier movimiento desde <em>Cuentas</em>.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
