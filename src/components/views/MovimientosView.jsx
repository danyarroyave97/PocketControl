import React, { useState, useMemo } from 'react';
import { formatCOP, formatDate, getCurrentMonthRange } from '../../utils/formatters.js';
import {
  calculateTotalIncome,
  calculateTotalExpense,
  calculateBalance,
  filterTransactions,
} from '../../utils/financialCalculations.js';

export default function MovimientosView({
  transactions,
  onOpenNew,
  onEdit,
  onDelete,
  initialFilters = null,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  // El periodo inicial es el mes actual (REQUISITOS.md §9), salvo que otra vista
  // pida abrir Movimientos con un filtro ya aplicado (p. ej. categoría + mes).
  const [pillFilter, setPillFilter] = useState(initialFilters?.pillFilter || 'current-month'); // 'all' | 'expense' | 'income' | 'current-month'
  const [categoryFilter, setCategoryFilter] = useState(initialFilters?.categoryFilter || 'all');
  const [startDate, setStartDate] = useState(initialFilters?.startDate || '');
  const [endDate, setEndDate] = useState(initialFilters?.endDate || '');

  const currentMonthRange = useMemo(() => getCurrentMonthRange(), []);

  // Filtrado reactivo de movimientos
  const filteredList = useMemo(() => {
    const type =
      pillFilter === 'expense' || pillFilter === 'income' ? pillFilter : 'all';

    const list = filterTransactions(transactions, {
      type,
      category: categoryFilter,
      startDate: pillFilter === 'current-month' ? currentMonthRange.startDate : startDate,
      endDate: pillFilter === 'current-month' ? currentMonthRange.endDate : endDate,
    });

    // Búsqueda por texto (descripción o categoría)
    if (!searchTerm.trim()) return list;
    const query = searchTerm.toLowerCase();
    return list.filter(
      (tx) =>
        tx.description.toLowerCase().includes(query) ||
        (tx.category || '').toLowerCase().includes(query)
    );
  }, [transactions, searchTerm, pillFilter, categoryFilter, startDate, endDate, currentMonthRange]);

  // Indicadores de la vista actual: siempre coinciden con la lista mostrada.
  const summaryIncome = useMemo(() => calculateTotalIncome(filteredList), [filteredList]);
  const summaryExpense = useMemo(() => calculateTotalExpense(filteredList), [filteredList]);
  const summaryBalance = useMemo(() => calculateBalance(filteredList), [filteredList]);

  const handleDeleteClick = (tx) => {
    const ok = window.confirm(
      `¿Deseas eliminar el movimiento "${tx.description}" por ${formatCOP(tx.amount)}?`
    );
    if (ok) {
      onDelete(tx.id);
    }
  };

  // Escapa celdas CSV y neutraliza fórmulas (=, +, -, @) para evitar CSV injection.
  const escapeCsvCell = (value) => {
    let text = String(value ?? '');
    if (/^[=+\-@\t\r]/.test(text)) {
      text = `'${text}`;
    }
    return `"${text.replace(/"/g, '""')}"`;
  };

  const exportToCSV = () => {
    if (filteredList.length === 0) {
      alert('No hay movimientos en la vista actual para exportar.');
      return;
    }

    const headers = ['Fecha', 'Tipo', 'Monto COP', 'Descripción', 'Categoría'];
    const rows = filteredList.map((t) =>
      [
        t.transaction_date,
        t.type === 'income' ? 'Ingreso' : 'Gasto',
        Number(t.amount).toFixed(2),
        t.description,
        t.category || '',
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csvContent =
      '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `pocketcontrol_movimientos_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getCategoryBadge = (category) => {
    switch (category) {
      case 'fijo':
        return { emoji: '🏠', label: 'Fijo', bg: 'bg-indigo-50 text-indigo-800' };
      case 'variable':
        return { emoji: '🛒', label: 'Variable', bg: 'bg-orange-50 text-orange-800' };
      case 'hormiga':
        return { emoji: '☕', label: 'Hormiga', bg: 'bg-amber-50 text-amber-800' };
      case 'factura':
        return { emoji: '💡', label: 'Factura', bg: 'bg-blue-50 text-blue-800' };
      case 'ocio':
        return { emoji: '🎟️', label: 'Ocio', bg: 'bg-teal-50 text-teal-800' };
      case 'nomina':
        return { emoji: '💼', label: 'Nómina', bg: 'bg-emerald-50 text-emerald-800' };
      case 'ocasional':
        return { emoji: '🎁', label: 'Ocasional', bg: 'bg-emerald-50 text-emerald-800' };
      case 'negocio':
        return { emoji: '🏪', label: 'Negocio', bg: 'bg-emerald-50 text-emerald-800' };
      case 'rendimiento':
        return { emoji: '📈', label: 'Rendimiento', bg: 'bg-emerald-50 text-emerald-800' };
      case 'otro':
        return { emoji: '✨', label: 'Otro ingreso', bg: 'bg-emerald-50 text-emerald-800' };
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto gap-5 sm:gap-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight font-headline-lg">
            Tus Movimientos y Cuentas
          </h1>
          <p className="text-sm sm:text-base text-on-surface-variant mt-1 font-medium">
            Revisa con calma cada entrada y salida de tu dinero
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
          <button
            onClick={exportToCSV}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-surface-container-lowest hover:bg-surface-container text-on-surface px-3.5 sm:px-4 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm border border-surface-container-high shadow-sm transition-all active:scale-95"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] sm:text-[20px] text-on-surface-variant">
              file_download
            </span>
            <span>Descargar CSV</span>
          </button>
          <button
            onClick={onOpenNew}
            className="flex-1 sm:flex-initial flex items-center justify-center gap-2 bg-primary hover:bg-primary-container text-on-primary px-4 sm:px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm shadow-md transition-all active:scale-95"
            type="button"
          >
            <span className="material-symbols-outlined text-[18px] sm:text-[20px]">add_circle</span>
            <span>Anotar</span>
          </button>
        </div>
      </div>

      {/* 3 Clear Summary Cards with COP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
        {/* Entró */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-3xl border border-emerald-100 shadow-sm flex items-start gap-3 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] sm:text-[28px]">arrow_downward_alt</span>
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs sm:text-sm font-semibold text-on-surface-variant">
              Total que entró
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-emerald-700 font-headline-lg tracking-tight mt-0.5 whitespace-nowrap">
              +{formatCOP(summaryIncome)}
            </span>
            <span className="text-[11px] sm:text-xs text-emerald-800 font-medium mt-0.5">Ingresos en la vista</span>
          </div>
        </div>

        {/* Salió */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-3xl border border-red-100 shadow-sm flex items-start gap-3 sm:gap-4">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] sm:text-[28px]">arrow_upward_alt</span>
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs sm:text-sm font-semibold text-on-surface-variant">
              Total que salió
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-rose-600 font-headline-lg tracking-tight mt-0.5 whitespace-nowrap">
              -{formatCOP(summaryExpense)}
            </span>
            <span className="text-[11px] sm:text-xs text-rose-700 font-medium mt-0.5">Gastos en la vista</span>
          </div>
        </div>

        {/* Disponible */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-3xl border border-primary/20 shadow-sm flex items-start gap-3 sm:gap-4 sm:col-span-2 xl:col-span-1">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-surface-container text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px] sm:text-[28px]">savings</span>
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs sm:text-sm font-semibold text-on-surface-variant">
              Te queda disponible
            </span>
            <span
              className={`text-xl sm:text-2xl font-extrabold font-headline-lg tracking-tight mt-0.5 whitespace-nowrap ${
                summaryBalance < 0 ? 'text-secondary' : 'text-primary'
              }`}
            >
              {formatCOP(summaryBalance)}
            </span>
            <span className="text-[11px] sm:text-xs text-on-surface-variant font-medium mt-0.5">
              {summaryBalance < 0 ? '⚠ Balance en déficit' : 'Saldo libre a favor'}
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar con buscador y filtros horizontales deslizables */}
      <div className="bg-surface-container-lowest rounded-3xl shadow-sm border border-surface-container-high p-4 sm:p-5 flex flex-col gap-3 sm:gap-4">
        {/* Barra de búsqueda */}
        <div className="relative w-full flex items-center">
          <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[22px]">
            search
          </span>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Buscar movimientos por descripción o categoría"
            placeholder="¿Buscas un pago en específico? Escribe aquí..."
            className="w-full h-11 sm:h-12 py-2.5 pl-11 pr-9 bg-surface-container-low rounded-2xl text-sm sm:text-base text-on-surface placeholder:text-on-surface-variant/75 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-surface-container-lowest transition-all"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 text-on-surface-variant hover:text-on-surface p-1"
              aria-label="Limpiar búsqueda"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>

        {/* Filtros de Píldoras: en móvil hacen wrap; desde sm se mantienen en una fila */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap sm:overflow-x-auto sm:no-scrollbar py-1 w-full">
          <button
            type="button"
            onClick={() => setPillFilter('all')}
            className={`px-3.5 py-1.5 rounded-full font-semibold text-xs sm:text-sm transition-all whitespace-nowrap shrink-0 ${
              pillFilter === 'all'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
            }`}
          >
            Todos ({transactions.length})
          </button>
          <button
            type="button"
            onClick={() => setPillFilter('expense')}
            className={`px-3.5 py-1.5 rounded-full font-semibold text-xs sm:text-sm transition-all whitespace-nowrap shrink-0 ${
              pillFilter === 'expense'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
            }`}
          >
            Solo Gastos
          </button>
          <button
            type="button"
            onClick={() => setPillFilter('income')}
            className={`px-3.5 py-1.5 rounded-full font-semibold text-xs sm:text-sm transition-all whitespace-nowrap shrink-0 ${
              pillFilter === 'income'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
            }`}
          >
            Solo Ingresos
          </button>
          <button
            type="button"
            onClick={() => {
              setPillFilter('current-month');
              setStartDate('');
              setEndDate('');
            }}
            className={`px-3.5 py-1.5 rounded-full font-semibold text-xs sm:text-sm transition-all whitespace-nowrap shrink-0 ${
              pillFilter === 'current-month'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
            }`}
          >
            Este Mes
          </button>

          {/* Selector de categoría */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filtrar por categoría"
            className="px-3 py-1.5 rounded-full bg-surface-container-low text-on-surface font-semibold text-xs sm:text-sm border-none focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer whitespace-nowrap shrink-0"
          >
            <option value="all">Todas las categorías</option>
            <optgroup label="Gastos">
              <option value="fijo">🏠 Fijo</option>
              <option value="variable">🛒 Variable</option>
              <option value="hormiga">☕ Hormiga</option>
              <option value="factura">💡 Factura</option>
              <option value="ocio">🎟️ Ocio</option>
            </optgroup>
            <optgroup label="Ingresos">
              <option value="nomina">💼 Nómina</option>
              <option value="ocasional">🎁 Ocasional</option>
              <option value="negocio">🏪 Negocio</option>
              <option value="rendimiento">📈 Rendimiento</option>
              <option value="otro">✨ Otro ingreso</option>
            </optgroup>
          </select>
        </div>

        {/* Rango de fechas personalizado */}
        <div className="flex flex-wrap items-end gap-2 sm:gap-3 pt-1">
          <div className="flex flex-col gap-1">
            <label
              htmlFor="mov-start-date"
              className="text-[11px] sm:text-xs font-semibold text-on-surface-variant uppercase tracking-wide"
            >
              Desde
            </label>
            <input
              id="mov-start-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPillFilter('all');
              }}
              className="h-10 px-3 rounded-xl bg-surface-container-low text-on-surface text-xs sm:text-sm font-semibold border border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor="mov-end-date"
              className="text-[11px] sm:text-xs font-semibold text-on-surface-variant uppercase tracking-wide"
            >
              Hasta
            </label>
            <input
              id="mov-end-date"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPillFilter('all');
              }}
              className="h-10 px-3 rounded-xl bg-surface-container-low text-on-surface text-xs sm:text-sm font-semibold border border-transparent focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className="h-10 px-3 rounded-xl bg-surface-container-high hover:bg-surface-dim text-on-surface-variant text-xs sm:text-sm font-semibold transition-colors"
            >
              Limpiar fechas
            </button>
          )}
          {pillFilter === 'current-month' && (
            <span className="text-[11px] sm:text-xs text-on-surface-variant font-medium">
              Mostrando el mes actual.
            </span>
          )}
        </div>
      </div>

      {/* Lista de Tarjetas de Movimientos */}
      <div className="flex flex-col gap-3">
        {filteredList.length === 0 ? (
          <div className="bg-surface-container-lowest rounded-3xl p-8 sm:p-10 text-center border border-dashed border-surface-container-high">
            <div className="w-14 h-14 rounded-full bg-surface-container-low mx-auto flex items-center justify-center text-on-surface-variant mb-3">
              <span className="material-symbols-outlined text-[28px]">search_off</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-on-surface">
              {transactions.length === 0
                ? 'Aún no tienes movimientos registrados'
                : 'No encontramos movimientos con esos filtros'}
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm mx-auto mt-1 mb-4">
              {transactions.length === 0
                ? 'Anota tu primer ingreso o gasto para empezar a ver tu balance.'
                : 'Prueba cambiando los filtros o anota un nuevo movimiento para comenzar.'}
            </p>
            <button
              onClick={() => {
                if (transactions.length === 0) {
                  onOpenNew();
                  return;
                }
                setSearchTerm('');
                setPillFilter('all');
                setCategoryFilter('all');
                setStartDate('');
                setEndDate('');
              }}
              className="bg-primary hover:bg-primary-container text-on-primary px-4 sm:px-5 py-2.5 rounded-2xl font-semibold text-xs sm:text-sm transition-all"
            >
              {transactions.length === 0
                ? 'Anotar mi primer movimiento'
                : 'Mostrar todos mis movimientos'}
            </button>
          </div>
        ) : (
          filteredList.map((tx) => {
            const isIncome = tx.type === 'income';
            const catBadge = getCategoryBadge(tx.category);

            return (
              <div
                key={tx.id}
                className="bg-surface-container-lowest rounded-3xl p-4 sm:p-5 border border-surface-container-high hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
              >
                {/* Lado izquierdo: Icono + Detalle */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <div
                    className={`w-12 sm:w-14 h-12 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 ${
                      isIncome
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[26px] sm:text-[30px]">
                      {isIncome ? 'payments' : 'shopping_bag'}
                    </span>
                  </div>
                  <div className="flex flex-col min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-lg font-bold text-on-surface line-clamp-2 sm:line-clamp-none sm:truncate max-w-full break-words">
                        {tx.description}
                      </h3>
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                        Registrado
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:gap-2 text-xs text-on-surface-variant mt-0.5 flex-wrap">
                      {catBadge && (
                        <span
                          className={`font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 ${catBadge.bg}`}
                        >
                          <span>{catBadge.emoji}</span>
                          <span>{catBadge.label}</span>
                        </span>
                      )}
                      {!isIncome && !catBadge && (
                        <span className="font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
                          ⚠ Sin categoría
                        </span>
                      )}
                      <span>•</span>
                      <span>{formatDate(tx.transaction_date)}</span>
                    </div>
                  </div>
                </div>

                {/* Lado derecho: Monto + Botones de Acción */}
                <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-surface-container-low">
                  <div className="text-left sm:text-right">
                    <div
                      className={`text-lg sm:text-2xl font-extrabold font-headline-lg tracking-tight whitespace-nowrap ${
                        isIncome ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {isIncome ? '+' : '-'} {formatCOP(tx.amount)}
                    </div>
                    <span className="text-[11px] sm:text-xs text-on-surface-variant">
                      {isIncome ? 'Entrada en cuenta' : 'Gasto descontado'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onEdit(tx)}
                      className="p-2 sm:p-2.5 rounded-xl text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
                      title="Editar movimiento"
                      aria-label={`Editar ${tx.description}`}
                    >
                      <span className="material-symbols-outlined text-[20px] sm:text-[22px]">edit</span>
                    </button>
                    <button
                      onClick={() => handleDeleteClick(tx)}
                      className="p-2 sm:p-2.5 rounded-xl text-on-surface-variant hover:bg-red-50 hover:text-rose-600 transition-colors"
                      title="Eliminar movimiento"
                      aria-label={`Eliminar ${tx.description}`}
                    >
                      <span className="material-symbols-outlined text-[20px] sm:text-[22px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pie de lista */}
      <div className="flex items-center justify-between text-xs sm:text-sm text-on-surface-variant px-2 py-2">
        <span>
          Mostrando <strong>{filteredList.length}</strong> de {transactions.length} movimientos
        </span>
      </div>
    </div>
  );
}
