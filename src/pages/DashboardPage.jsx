import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { transactionService } from '../services/transactionService.js';
import { authService } from '../services/authService.js';
import { avatarService } from '../services/avatarService.js';
import { resolveDisplayName } from '../utils/profile.js';
import {
  validateAvatarFile,
  compressAvatar,
  blobToDataUrl,
} from '../utils/avatar.js';
import {
  DEFAULT_THEME,
  isValidTheme,
  resolveTheme,
  resolveEffectiveTheme,
  applyTheme,
} from '../utils/theme.js';
import {
  DEFAULT_HOME_VIEW,
  isValidHomeView,
  resolveHomeView,
} from '../utils/preferences.js';
import {
  normalizeInterfacePrefs,
  resolveInterfacePrefs,
  interfacePrefsToMetadata,
} from '../utils/interfacePrefs.js';
import {
  calculateTotalIncome,
  calculateTotalExpense,
  calculateBalance,
  calculateExpenseByCategory,
  filterTransactions,
} from '../utils/financialCalculations.js';
import {
  getCurrentMonthRange,
  getTodayDateString,
  setAmountsHidden,
  setDateFormatStyle,
} from '../utils/formatters.js';
import { applyAccessibility, getScrollBehavior } from '../utils/accessibility.js';
import { transactionsToCsv, downloadCsv, buildCsvFilename } from '../utils/csv.js';
import {
  loadDemoTransactions,
  saveDemoTransactions,
  resetDemoTransactions,
  nextDemoId,
  loadDemoHomeView,
  saveDemoHomeView,
  loadDemoAvatar,
  saveDemoAvatar,
  clearDemoAvatar,
  loadDemoTheme,
  saveDemoTheme,
  loadDemoInterfacePrefs,
  saveDemoInterfacePrefs,
} from '../services/demoService.js';
import Sidebar from '../components/Sidebar.jsx';
import Header from '../components/Header.jsx';
import BottomNav from '../components/BottomNav.jsx';
import PanelPrincipalView from '../components/views/PanelPrincipalView.jsx';
import MovimientosView from '../components/views/MovimientosView.jsx';
import NuevoRegistroView from '../components/views/NuevoRegistroView.jsx';
import BalanceYReportesView from '../components/views/BalanceYReportesView.jsx';
import ConfiguracionView from '../components/views/ConfiguracionView.jsx';

const REMINDER_DISMISSED_KEY = 'pocketcontrol:daily-reminder-dismissed:v1';

export default function DashboardPage({
  user,
  onSignOut,
  onSignOutEverywhere,
  isDemo = false,
  onExitDemo,
}) {
  // Vista inicial elegida en Configuración (o la última de la demo).
  const [homeView, setHomeView] = useState(() => {
    if (isDemo) {
      const demoView = loadDemoHomeView();
      return isValidHomeView(demoView) ? demoView : resolveHomeView(user);
    }
    return resolveHomeView(user);
  });
  const [activeView, setActiveView] = useState(homeView || DEFAULT_HOME_VIEW);
  // Preferencias de interfaz: modo discreto, recordatorio y resumen.
  const [interfacePrefs, setInterfacePrefs] = useState(() =>
    isDemo ? loadDemoInterfacePrefs() : resolveInterfacePrefs(user)
  );
  // null = sigue la preferencia guardada; true/false = cambio manual del ojo.
  const [amountsHiddenOverride, setAmountsHiddenOverride] = useState(null);
  // Vista previa de accesibilidad mientras se edita la pestaña Interfaz.
  const [accessibilityPreview, setAccessibilityPreview] = useState(null);
  const effectiveAccessibility = accessibilityPreview || {
    largeText: interfacePrefs.largeText,
    reduceMotion: interfacePrefs.reduceMotion,
  };
  const [reminderDismissedDate, setReminderDismissedDate] = useState(() => {
    try {
      return window.localStorage.getItem(REMINDER_DISMISSED_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // Perfil visible: se puede editar desde Configuración sin recargar la página.
  const [profileName, setProfileName] = useState(() => resolveDisplayName(user));
  const [avatarIcon, setAvatarIcon] = useState(
    () => user?.user_metadata?.avatar_icon || ''
  );
  const [avatarUrl, setAvatarUrl] = useState(() => (isDemo ? loadDemoAvatar() : ''));
  const [hasUploadedAvatar, setHasUploadedAvatar] = useState(() =>
    Boolean(isDemo ? loadDemoAvatar() : user?.user_metadata?.avatar_path)
  );
  // Tema de apariencia: metadatos de la cuenta o localStorage en la demo.
  const [theme, setTheme] = useState(() => {
    if (isDemo) {
      const saved = loadDemoTheme();
      return isValidTheme(saved) ? saved : DEFAULT_THEME;
    }
    return resolveTheme(user);
  });
  // Tema en vista previa mientras el usuario prueba una opción sin guardar.
  const [themePreview, setThemePreview] = useState(null);
  const [prefersDark, setPrefersDark] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  // En la demo los movimientos viven en el navegador; nunca en Supabase.
  const [transactions, setTransactions] = useState(() =>
    isDemo ? loadDemoTransactions() : []
  );
  const [isLoading, setIsLoading] = useState(!isDemo);
  const [loadError, setLoadError] = useState('');
  const [editingTx, setEditingTx] = useState(null);
  const [toast, setToast] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Filtro heredado cuando se abre Movimientos desde una tarjeta de categoría.
  const [movimientosFilter, setMovimientosFilter] = useState(null);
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
    if (isDemo) {
      // La demo no consulta Supabase: sus datos ya están en el navegador.
      setIsLoading(false);
      setLoadError('');
      return;
    }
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
  }, [showToast, isDemo]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // Carga la URL firmada de la foto de perfil guardada en Supabase Storage.
  const avatarPath = !isDemo ? user?.user_metadata?.avatar_path || '' : '';
  useEffect(() => {
    if (isDemo || !avatarPath) return undefined;
    let cancelled = false;
    avatarService
      .getSignedUrl(avatarPath)
      .then((url) => {
        if (cancelled) return;
        setAvatarUrl(url);
        setHasUploadedAvatar(Boolean(url));
      })
      .catch((err) => {
        console.error('[DashboardPage] Error al cargar la foto de perfil:', err?.message || err);
        if (!cancelled) {
          setAvatarUrl('');
          setHasUploadedAvatar(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isDemo, avatarPath]);

  // Aplica el tema elegido (claro, oscuro o sistema) a toda la app.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event) => setPrefersDark(event.matches);
    media.addEventListener?.('change', handleChange);
    return () => media.removeEventListener?.('change', handleChange);
  }, []);

  const activeTheme = isValidTheme(themePreview) ? themePreview : theme;
  const effectiveTheme = resolveEffectiveTheme(activeTheme, prefersDark);
  useEffect(() => {
    applyTheme(effectiveTheme);
  }, [effectiveTheme]);
  useEffect(() => () => applyTheme('light'), []);

  // Modo discreto: oculta todos los montos; el ojo del encabezado los revela
  // o vuelve a ocultarlos en cualquier momento.
  const amountsHidden =
    amountsHiddenOverride === null ? interfacePrefs.discreetMode : amountsHiddenOverride;
  setAmountsHidden(amountsHidden);
  useEffect(() => () => setAmountsHidden(false), []);

  // Accesibilidad visual y formato de fecha: se aplican a toda la app.
  useEffect(() => {
    applyAccessibility({
      largeText: effectiveAccessibility.largeText,
      reduceMotion: effectiveAccessibility.reduceMotion,
    });
  }, [effectiveAccessibility.largeText, effectiveAccessibility.reduceMotion]);
  useEffect(() => () => applyAccessibility({}), []);

  // Aplica accesibilidad solo como vista previa; no se guarda hasta confirmar.
  const handlePreviewAccessibility = useCallback((next) => {
    setAccessibilityPreview(
      next && typeof next === 'object'
        ? { largeText: Boolean(next.largeText), reduceMotion: Boolean(next.reduceMotion) }
        : null
    );
  }, []);

  useEffect(() => {
    setDateFormatStyle(interfacePrefs.dateFormat);
  }, [interfacePrefs.dateFormat]);
  useEffect(() => () => setDateFormatStyle('short'), []);

  // Recordatorio diario: solo si hoy no hay movimientos y no se descartó hoy.
  const todayDate = getTodayDateString();
  const hasMovementToday = useMemo(
    () => transactions.some((tx) => tx.transaction_date === todayDate),
    [transactions, todayDate]
  );
  const showDailyReminder =
    interfacePrefs.dailyReminder &&
    activeView === 'panel-principal' &&
    !hasMovementToday &&
    reminderDismissedDate !== todayDate;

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
      if (isDemo) {
        // Alta y edición solo en memoria + almacenamiento local del navegador.
        const amount = Number(formData.amount) || 0;
        const isEditing = Boolean(editingTx && editingTx.id);
        const next = isEditing
          ? transactions.map((tx) =>
              tx.id === editingTx.id ? { ...tx, ...formData, amount } : tx
            )
          : [{ id: nextDemoId(), ...formData, amount }, ...transactions];
        const sorted = [...next].sort((a, b) =>
          b.transaction_date.localeCompare(a.transaction_date)
        );
        setTransactions(sorted);
        saveDemoTransactions(sorted);
        if (isEditing) {
          showToast('Movimiento actualizado en la demo');
          setEditingTx(null);
          setActiveView('movimientos');
        } else {
          showToast('Movimiento agregado a la demo');
          setActiveView('panel-principal');
        }
        return;
      }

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
    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  };

  const handleDeleteTransaction = async (id) => {
    try {
      if (isDemo) {
        const next = transactions.filter((tx) => tx.id !== id);
        setTransactions(next);
        saveDemoTransactions(next);
        showToast('Movimiento eliminado de la demo');
        return;
      }
      await transactionService.deleteTransaction(id);
      showToast('Movimiento eliminado');
      await fetchTransactions();
    } catch (err) {
      showToast(err.message || 'Error al eliminar', 'error');
    }
  };

  // Restaura los movimientos de ejemplo originales antes de una presentación.
  const handleResetDemo = () => {
    setTransactions(resetDemoTransactions());
    setEditingTx(null);
    showToast('Datos de ejemplo restaurados');
  };

  const handleOpenNewRecord = () => {
    setEditingTx(null);
    setActiveView('nuevo-registro');
    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  };

  // Abre Movimientos con «Solo Gastos», la categoría tocada y el mes en curso,
  // para que la lista coincida con el monto que muestra el resumen.
  const handleOpenCategoryMovements = (categoryId) => {
    setMovimientosFilter({
      pillFilter: 'expense',
      categoryFilter: categoryId,
      startDate: currentMonthRange.startDate,
      endDate: currentMonthRange.endDate,
    });
    setActiveView('movimientos');
    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  };

  // Abre Configuración desde el avatar del encabezado o del menú lateral.
  const handleOpenSettings = () => {
    setEditingTx(null);
    setMovimientosFilter(null);
    setActiveView('configuracion');
    window.scrollTo({ top: 0, behavior: getScrollBehavior() });
  };

  // Guarda nombre y avatar en los metadatos de Supabase o solo en la demo.
  const handleSaveProfile = async ({ fullName, avatarIcon: nextIcon }) => {
    if (isDemo) {
      setProfileName(fullName);
      setAvatarIcon(nextIcon || '');
      showToast('Perfil de la demo actualizado');
      return;
    }

    await authService.updateProfile({
      full_name: fullName,
      avatar_icon: nextIcon || null,
    });
    setProfileName(fullName);
    setAvatarIcon(nextIcon || '');
    showToast('Datos del perfil actualizados');
  };

  // Sube o quita la foto de perfil (Supabase Storage o solo demo local).
  const handleUploadAvatar = async (file) => {
    const validation = validateAvatarFile(file);
    if (!validation.isValid) {
      throw new Error(validation.error);
    }

    if (isDemo) {
      const blob = await compressAvatar(file);
      const dataUrl = await blobToDataUrl(blob);
      if (!saveDemoAvatar(dataUrl)) {
        throw new Error('No pudimos guardar la foto en este navegador.');
      }
      setAvatarUrl(dataUrl);
      setHasUploadedAvatar(true);
      setAvatarIcon('');
      showToast('Foto de la demo actualizada');
      return;
    }

    const result = await avatarService.upload(user.id, file);
    setAvatarUrl(result.signedUrl);
    setHasUploadedAvatar(true);
    setAvatarIcon('');
    showToast('Foto de perfil actualizada');
  };

  const handleRemoveAvatar = async () => {
    if (isDemo) {
      clearDemoAvatar();
    } else {
      await avatarService.remove(user.id);
    }
    setAvatarUrl('');
    setHasUploadedAvatar(false);
    showToast('Foto de perfil eliminada');
  };

  // Guarda el tema de apariencia en los metadatos o en la demo.
  const handleSaveTheme = async (nextTheme) => {
    if (!isValidTheme(nextTheme)) {
      throw new Error('Tema inválido.');
    }
    if (isDemo) {
      saveDemoTheme(nextTheme);
      setTheme(nextTheme);
      setThemePreview(null);
      showToast('Tema de la demo actualizado');
      return;
    }
    await authService.updateProfile({ theme: nextTheme });
    setTheme(nextTheme);
    setThemePreview(null);
    showToast('Tema actualizado');
  };

  // Aplica un tema solo como vista previa; no se guarda hasta confirmar.
  const handlePreviewTheme = useCallback((nextTheme) => {
    setThemePreview(isValidTheme(nextTheme) ? nextTheme : null);
  }, []);

  // Guarda las preferencias de interfaz (modo discreto, recordatorio y resumen).
  const handleSaveInterfacePrefs = async (nextPrefs) => {
    const normalized = normalizeInterfacePrefs(nextPrefs);
    if (isDemo) {
      saveDemoInterfacePrefs(normalized);
      setInterfacePrefs(normalized);
      setAmountsHiddenOverride(null);
      showToast('Preferencias de interfaz actualizadas');
      return;
    }
    await authService.updateProfile(interfacePrefsToMetadata(normalized));
    setInterfacePrefs(normalized);
    setAmountsHiddenOverride(null);
    showToast('Preferencias de interfaz actualizadas');
  };

  const handleToggleAmountsVisibility = () => {
    setAmountsHiddenOverride(!amountsHidden);
  };

  // Guarda el formato de fecha elegido en Moneda y Formato.
  const handleSaveDateFormat = async (format) => {
    const normalized = normalizeInterfacePrefs({ ...interfacePrefs, dateFormat: format });
    if (isDemo) {
      saveDemoInterfacePrefs(normalized);
      setInterfacePrefs(normalized);
      showToast('Formato de fecha actualizado');
      return;
    }
    await authService.updateProfile({ date_format: normalized.dateFormat });
    setInterfacePrefs(normalized);
    showToast('Formato de fecha actualizado');
  };

  // Exporta todos los movimientos cargados a CSV, sin tocar la base de datos.
  const handleExportCsv = () => {
    const csv = transactionsToCsv(transactions);
    downloadCsv(buildCsvFilename(), csv);
    showToast('Archivo CSV descargado');
    return transactions.length;
  };

  // Elimina la cuenta del usuario autenticado mediante RPC y cierra la sesión.
  const handleDeleteAccount = async () => {
    await authService.deleteAccount();
    showToast('Tu cuenta se eliminó');
    onSignOut?.();
  };

  const handleDismissReminder = () => {
    const today = getTodayDateString();
    setReminderDismissedDate(today);
    try {
      window.localStorage.setItem(REMINDER_DISMISSED_KEY, today);
    } catch {
      // Sin almacenamiento el aviso solo se oculta en esta sesión.
    }
  };

  // Guarda la vista con la que se abrirá la app en el próximo ingreso.
  const handleSaveHomeView = async (viewId) => {
    if (!isValidHomeView(viewId)) {
      throw new Error('Vista inicial inválida.');
    }

    if (isDemo) {
      saveDemoHomeView(viewId);
      setHomeView(viewId);
      showToast('Vista inicial de la demo actualizada');
      return;
    }

    await authService.updateProfile({ home_view: viewId });
    setHomeView(viewId);
    showToast('Vista inicial actualizada');
  };

  // Reinicia los movimientos del mes en curso (no toca otros meses).
  const handleResetMonth = async () => {
    setEditingTx(null);

    if (isDemo) {
      const next = transactions.filter(
        (tx) =>
          tx.transaction_date < currentMonthRange.startDate ||
          tx.transaction_date > currentMonthRange.endDate
      );
      const removed = transactions.length - next.length;
      setTransactions(next);
      saveDemoTransactions(next);
      showToast(
        removed > 0
          ? `Se reinició el mes en la demo (${removed} movimientos)`
          : 'La demo no tenía movimientos este mes'
      );
      return removed;
    }

    const removed = await transactionService.deleteTransactionsBetween(
      currentMonthRange.startDate,
      currentMonthRange.endDate
    );
    await fetchTransactions();
    showToast(
      removed > 0
        ? `Se eliminaron ${removed} movimientos de este mes`
        : 'No había movimientos este mes'
    );
    return removed;
  };

  // Borra todo el historial financiero; la cuenta y el perfil se conservan.
  const handleResetAll = async () => {
    setEditingTx(null);

    if (isDemo) {
      const removed = transactions.length;
      setTransactions([]);
      saveDemoTransactions([]);
      showToast(
        removed > 0
          ? `Historial de la demo borrado (${removed} movimientos)`
          : 'La demo ya estaba vacía'
      );
      return removed;
    }

    const removed = await transactionService.deleteAllTransactions();
    await fetchTransactions();
    showToast(
      removed > 0
        ? `Se eliminaron ${removed} movimientos de todo el historial`
        : 'No había movimientos para borrar'
    );
    return removed;
  };

  // Cierra la sesión en todos los dispositivos (solo cuentas reales).
  const handleSignOutEverywhere = async () => {
    if (isDemo) {
      onExitDemo?.();
      return;
    }
    await onSignOutEverywhere?.();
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
          setMovimientosFilter(null);
          setActiveView(viewId);
          window.scrollTo({ top: 0, behavior: getScrollBehavior() });
        }}
        user={user}
        profileName={profileName}
        avatarIcon={avatarIcon}
        avatarUrl={avatarUrl}
        onOpenSettings={handleOpenSettings}
        onSignOut={isDemo ? onExitDemo : onSignOut}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Encabezado superior fijo */}
      <Header
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onOpenNewRecord={handleOpenNewRecord}
        onOpenSettings={handleOpenSettings}
        user={user}
        profileName={profileName}
        avatarIcon={avatarIcon}
        avatarUrl={avatarUrl}
      />

      {/* Contenido Principal según la vista activa */}
      <main className="app-main lg:pl-72 pt-20 sm:pt-24 pb-6 sm:pb-20 lg:pb-12 px-2.5 sm:px-6 lg:px-8">
        {isDemo && (
          <section
            aria-label="Modo invitado"
            className="max-w-6xl mx-auto mb-4 sm:mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900"
          >
            <p className="text-xs sm:text-sm font-semibold flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-700">visibility</span>
              <span>
                Modo invitado: estás viendo datos de ejemplo. Nada se guarda en Supabase;
                solo en este navegador.
              </span>
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetDemo}
                className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reiniciar datos</span>
              </button>
              <button
                type="button"
                onClick={onExitDemo}
                className="flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                <span>Salir de la demo</span>
              </button>
            </div>
          </section>
        )}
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
                profileName={profileName}
                transactions={transactions}
                totalIncome={totalIncome}
                totalExpense={totalExpense}
                balance={allTimeBalance}
                monthBalance={balance}
                amountsHidden={amountsHidden}
                onToggleAmountsHidden={handleToggleAmountsVisibility}
                showDailyReminder={showDailyReminder}
                onDismissReminder={handleDismissReminder}
                onNavigate={(v) => {
                  setMovimientosFilter(null);
                  setActiveView(v);
                  window.scrollTo({ top: 0, behavior: getScrollBehavior() });
                }}
              />
            )}

            {activeView === 'movimientos' && (
              <MovimientosView
                transactions={transactions}
                initialFilters={movimientosFilter}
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
                  window.scrollTo({ top: 0, behavior: getScrollBehavior() });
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
                showHormigaTip={interfacePrefs.showSummaryHormiga}
                showFijosTip={interfacePrefs.showSummaryFijos}
                showCharts={interfacePrefs.showSummaryCharts}
                reduceMotion={effectiveAccessibility.reduceMotion}
                onOpenCategory={handleOpenCategoryMovements}
              />
            )}

            {activeView === 'configuracion' && (
              <ConfiguracionView
                user={user}
                isDemo={isDemo}
                profileName={profileName}
                avatarIcon={avatarIcon}
                avatarUrl={avatarUrl}
                hasUploadedAvatar={hasUploadedAvatar}
                theme={theme}
                homeView={homeView}
                interfacePrefs={interfacePrefs}
                monthCount={periodTransactions.length}
                historyCount={transactions.length}
                onSaveProfile={handleSaveProfile}
                onUploadAvatar={handleUploadAvatar}
                onRemoveAvatar={handleRemoveAvatar}
                onSaveTheme={handleSaveTheme}
                onPreviewTheme={handlePreviewTheme}
                onPreviewAccessibility={handlePreviewAccessibility}
                onSaveHomeView={handleSaveHomeView}
                onSaveInterfacePrefs={handleSaveInterfacePrefs}
                onSaveDateFormat={handleSaveDateFormat}
                onExportCsv={handleExportCsv}
                onDeleteAccount={handleDeleteAccount}
                onResetMonth={handleResetMonth}
                onResetAll={handleResetAll}
                onSignOut={isDemo ? onExitDemo : onSignOut}
                onSignOutEverywhere={handleSignOutEverywhere}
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
          setMovimientosFilter(null);
          setActiveView(viewId);
          window.scrollTo({ top: 0, behavior: getScrollBehavior() });
        }}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        onOpenNewRecord={handleOpenNewRecord}
      />
    </div>
  );
}
