import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { transactionService } from '../services/transactionService.js';
import {
  calculateTotalIncome,
  calculateTotalExpense,
  calculateBalance,
  calculateExpenseByCategory,
  filterTransactions,
} from '../utils/financialCalculations.js';
import { getCurrentMonthRange } from '../utils/formatters.js';
import Sidebar from '../components/Sidebar.jsx';
import Header from '../components/Header.jsx';
import BottomNav from '../components/BottomNav.jsx';
import PanelPrincipalView from '../components/views/PanelPrincipalView.jsx';
import MovimientosView from '../components/views/MovimientosView.jsx';
import NuevoRegistroView from '../components/views/NuevoRegistroView.jsx';
import BalanceYReportesView from '../components/views/BalanceYReportesView.jsx';

export default function DashboardPage({ user, onSignOut }) {
  const [activeView, setActiveView] = useState('panel-principal');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [editingTx, setEditingTx] = useState(null);
  const [toast, setToast] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  // Cargar transacciones
  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const data = await transactionService.getTransactions();
      setTransactions(data);
    } catch (err) {
      console.error('[DashboardPage] Error al cargar transacciones:', err?.message || err);
      setLoadError('No pudimos cargar tus movimientos. Revisa tu conexión e inténtalo de nuevo.');
      showToast('Error al cargar movimientos', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Periodo activo del panel: mes calendario actual (REQUISITOS.md §9).
  const currentMonthRange = useMemo(() => getCurrentMonthRange(), []);
  const periodTransactions = useMemo(
    () => filterTransactions(transactions, currentMonthRange),
    [transactions, currentMonthRange]
  );

  // Cálculos financieros del periodo
  const totalIncome = useMemo(() => calculateTotalIncome(periodTransactions), [periodTransactions]);
  const totalExpense = useMemo(() => calculateTotalExpense(periodTransactions), [periodTransactions]);
  const balance = useMemo(() => calculateBalance(periodTransactions), [periodTransactions]);
  const categoryExpenses = useMemo(
    () => calculateExpenseByCategory(periodTransactions),
    [periodTransactions]
  );

  // Saldo histórico: el formulario proyecta sobre el total real, no sobre el mes.
  const allTimeBalance = useMemo(() => calculateBalance(transactions), [transactions]);

  // Manejar creación / edición
  const handleSaveTransaction = async (formData) => {
    setIsSubmitting(true);
    try {
      if (editingTx && editingTx.id) {
        await transactionService.updateTransaction(editingTx.id, formData);
        showToast('Movimiento actualizado con éxito');
        setEditingTx(null);
        setActiveView('movimientos');
      } else {
        await transactionService.createTransaction(formData, user.id);
        showToast('Movimiento registrado con éxito');
        setActiveView('panel-principal');
      }
      await fetchTransactions();
    } catch (err) {
      showToast(err.message || 'Error al guardar', 'error');
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (tx) => {
    setEditingTx(tx);
    setActiveView('nuevo-registro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteTransaction = async (id) => {
    try {
      await transactionService.deleteTransaction(id);
      showToast('Movimiento eliminado');
      await fetchTransactions();
    } catch (err) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  const handleOpenNewRecord = () => {
    setEditingTx(null);
    setActiveView('nuevo-registro');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="app-viewport bg-surface flex flex-col">
      {/* Toast de notificación */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 px-4 sm:px-5 py-3 rounded-2xl shadow-xl font-semibold text-xs sm:text-sm flex items-center gap-2 max-w-[90vw] ${
            toast.type === 'error'
              ? 'bg-rose-700 text-white'
              : 'bg-on-surface text-surface'
          }`}
        >
          <span
            className={`material-symbols-outlined text-[20px] shrink-0 ${
              toast.type === 'error' ? 'text-white' : 'text-primary'
            }`}
          >
            {toast.type === 'error' ? 'error' : 'check_circle'}
          </span>
          <span className="truncate">{toast.message}</span>
        </div>
      )}

      {/* Barra lateral de Stitch (escritorio + cajón deslizable para móvil) */}
      <Sidebar
        activeView={activeView}
        onNavigate={(viewId) => {
          if (viewId !== 'nuevo-registro') {
            setEditingTx(null);
          }
          setActiveView(viewId);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onSignOut={onSignOut}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Encabezado superior fijo */}
      <Header
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onOpenNewRecord={handleOpenNewRecord}
        user={user}
      />

      {/* Contenido Principal según la vista activa */}
      <main className="app-main lg:pl-72 pt-20 sm:pt-24 pb-6 sm:pb-20 lg:pb-12 px-2.5 sm:px-6 lg:px-8">
        {isLoading ? (
          <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="flex flex-col items-center justify-center min-h-[50vh] gap-3 text-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[36px] animate-spin text-primary">
              progress_activity
            </span>
            <p className="font-semibold text-base">Cargando tus finanzas...</p>
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="max-w-lg mx-auto mt-8 sm:mt-12 bg-surface-container-lowest border-2 border-rose-200 rounded-3xl p-6 sm:p-8 text-center flex flex-col items-center gap-3"
          >
            <span className="material-symbols-outlined text-[40px] text-rose-600">cloud_off</span>
            <h2 className="text-lg sm:text-xl font-extrabold text-on-surface">
              No pudimos cargar tus movimientos
            </h2>
            <p className="text-sm text-on-surface-variant">{loadError}</p>
            <button
              type="button"
              onClick={fetchTransactions}
              className="mt-1 px-5 py-2.5 rounded-2xl bg-primary hover:bg-primary-container text-white font-bold text-sm shadow-md transition-all active:scale-95"
            >
              Reintentar
            </button>
          </div>
        ) : (
          <>
            {activeView === 'panel-principal' && (
              <PanelPrincipalView
                user={user}
                transactions={transactions}
                totalIncome={totalIncome}
                totalExpense={totalExpense}
                balance={allTimeBalance}
                monthBalance={balance}
                onNavigate={(v) => {
                  setActiveView(v);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeView === 'movimientos' && (
              <MovimientosView
                transactions={transactions}
                onOpenNew={handleOpenNewRecord}
                onEdit={handleStartEdit}
                onDelete={handleDeleteTransaction}
              />
            )}

            {activeView === 'nuevo-registro' && (
              <NuevoRegistroView
                currentBalance={allTimeBalance}
                onSubmitTransaction={handleSaveTransaction}
                editingTransaction={editingTx}
                onCancel={() => {
                  setEditingTx(null);
                  setActiveView('movimientos');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                isSubmitting={isSubmitting}
              />
            )}

            {activeView === 'balance-y-reportes' && (
              <BalanceYReportesView
                totalIncome={totalIncome}
                totalExpense={totalExpense}
                balance={balance}
                categoryExpenses={categoryExpenses}
              />
            )}
          </>
        )}
      </main>

      {/* Barra de navegación inferior exclusiva para móviles */}
      <BottomNav
        activeView={activeView}
        onNavigate={(viewId) => {
          if (viewId !== 'nuevo-registro') {
            setEditingTx(null);
          }
          setActiveView(viewId);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onOpenNewRecord={handleOpenNewRecord}
      />
    </div>
  );
}
