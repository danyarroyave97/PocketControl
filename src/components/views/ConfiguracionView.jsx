import React, { useEffect, useMemo, useRef, useState } from 'react';
import { authService } from '../../services/authService.js';
import { formatCOP, formatDateWithStyle, getTodayDateString } from '../../utils/formatters.js';
import {
  MAX_NAME_LENGTH,
  validateDisplayName,
  resolveAvatar,
} from '../../utils/profile.js';
import { HOME_VIEWS, DEFAULT_HOME_VIEW } from '../../utils/preferences.js';
import { THEMES, DEFAULT_THEME } from '../../utils/theme.js';
import {
  normalizeInterfacePrefs,
  areInterfacePrefsEqual,
  DATE_FORMAT_OPTIONS,
  DEFAULT_DATE_FORMAT,
} from '../../utils/interfacePrefs.js';
import { validateAvatarFile } from '../../utils/avatar.js';
import {
  validateNewPassword,
  passwordUpdateErrorMessage,
  validateEmailChange,
  emailUpdateErrorMessage,
} from '../../utils/authFlow.js';
import UserAvatar, { AVATAR_ICONS, avatarIconStyle } from '../UserAvatar.jsx';
import ConfirmDialog from '../ConfirmDialog.jsx';

const TABS = [
  {
    id: 'datos',
    label: 'Tus Datos Personales',
    shortLabel: 'Mis Datos',
    icon: 'person',
  },
  {
    id: 'moneda',
    label: 'Moneda y Formato',
    shortLabel: 'Moneda',
    icon: 'payments',
  },
  {
    id: 'interfaz',
    label: 'Interfaz',
    shortLabel: 'Interfaz',
    icon: 'palette',
  },
  {
    id: 'seguridad',
    label: 'Seguridad y Sesión',
    shortLabel: 'Seguridad',
    icon: 'shield_lock',
  },
  {
    id: 'historial',
    label: 'Datos y Movimientos',
    shortLabel: 'Historial',
    icon: 'database',
  },
];

const HOME_VIEW_ICONS = {
  'panel-principal': 'home',
  movimientos: 'receipt_long',
  'balance-y-reportes': 'pie_chart',
};

const PROVIDER_LABELS = {
  email: 'Correo y contraseña',
  google: 'Google',
  github: 'GitHub',
};

/** “1 movimiento” / “3 movimientos”. */
function pluralMovements(count) {
  return `${count} ${count === 1 ? 'movimiento' : 'movimientos'}`;
}

/**
 * Pantalla de configuración y perfil.
 *
 * - Datos personales: nombre visible (metadatos de Supabase) y avatar.
 * - Moneda y formato: información del MVP (COP, es-CO, sin decimales).
 * - Interfaz: vista inicial y preferencias de apariencia.
 * - Seguridad: cambio de contraseña y cierre de sesión.
 *
 * En el modo invitado todo es local: no hay cuenta que modificar.
 */
function PrefSwitch({ id, label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-2xl border border-surface-container-high bg-surface-container-low/50 p-3.5">
      <div className="min-w-0">
        <p id={`${id}-label`} className="text-xs sm:text-sm font-bold text-on-surface">
          {label}
        </p>
        <p className="text-[11px] sm:text-xs text-on-surface-variant leading-snug">
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
          checked
            ? 'border-primary bg-primary'
            : 'border-surface-container-highest bg-surface-container-high'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export default function ConfiguracionView({
  user,
  isDemo = false,
  profileName = '',
  avatarIcon = '',
  avatarUrl = '',
  hasUploadedAvatar = false,
  theme = DEFAULT_THEME,
  homeView = DEFAULT_HOME_VIEW,
  interfacePrefs,
  monthCount = 0,
  historyCount = 0,
  onSaveProfile,
  onUploadAvatar,
  onRemoveAvatar,
  onSaveTheme,
  onPreviewTheme,
  onPreviewAccessibility,
  onSaveHomeView,
  onSaveInterfacePrefs,
  onSaveDateFormat,
  onExportCsv,
  onDeleteAccount,
  onResetMonth,
  onResetAll,
  onSignOut,
  onSignOutEverywhere,
}) {
  const [activeTab, setActiveTab] = useState('datos');

  // Datos personales
  const [name, setName] = useState(profileName);
  const [icon, setIcon] = useState(avatarIcon);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarMessage, setAvatarMessage] = useState('');
  const avatarInputRef = useRef(null);

  // Correo electrónico
  const [emailDraft, setEmailDraft] = useState(user?.email || '');
  const [changingEmail, setChangingEmail] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [emailMessage, setEmailMessage] = useState('');

  // Preferencias de interfaz: tema, vista inicial y opciones (un solo guardado)
  const [themeDraft, setThemeDraft] = useState(theme || DEFAULT_THEME);
  const [homeViewDraft, setHomeViewDraft] = useState(homeView || DEFAULT_HOME_VIEW);
  const [prefsDraft, setPrefsDraft] = useState(() => normalizeInterfacePrefs(interfacePrefs));
  const [savingInterface, setSavingInterface] = useState(false);
  const [interfaceError, setInterfaceError] = useState('');
  const [interfaceMessage, setInterfaceMessage] = useState('');

  // Formato de fecha (Moneda y Formato)
  const [dateFormatDraft, setDateFormatDraft] = useState(
    interfacePrefs?.dateFormat || DEFAULT_DATE_FORMAT
  );
  const [savingDateFormat, setSavingDateFormat] = useState(false);
  const [dateFormatError, setDateFormatError] = useState('');
  const [dateFormatMessage, setDateFormatMessage] = useState('');

  // Datos y movimientos: acciones destructivas
  const [confirmAction, setConfirmAction] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [dataMessage, setDataMessage] = useState('');
  const [dataError, setDataError] = useState('');

  // Seguridad
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setName(profileName);
  }, [profileName]);

  useEffect(() => {
    setIcon(avatarIcon);
  }, [avatarIcon]);

  useEffect(() => {
    setHomeViewDraft(homeView || DEFAULT_HOME_VIEW);
  }, [homeView]);

  useEffect(() => {
    setThemeDraft(theme || DEFAULT_THEME);
  }, [theme]);

  useEffect(() => {
    setPrefsDraft(normalizeInterfacePrefs(interfacePrefs));
  }, [interfacePrefs]);

  useEffect(() => {
    setDateFormatDraft(interfacePrefs?.dateFormat || DEFAULT_DATE_FORMAT);
  }, [interfacePrefs?.dateFormat]);

  useEffect(() => {
    setEmailDraft(user?.email || '');
    setEmailError('');
    setEmailMessage('');
  }, [user?.email]);

  // Vista previa del tema mientras se está en la pestaña Interfaz:
  // se aplica al instante y se revierte al salir si no se guardó.
  const onPreviewThemeRef = useRef(onPreviewTheme);
  useEffect(() => {
    onPreviewThemeRef.current = onPreviewTheme;
  }, [onPreviewTheme]);

  useEffect(() => {
    if (activeTab === 'interfaz') {
      onPreviewThemeRef.current?.(themeDraft);
    } else {
      onPreviewThemeRef.current?.(null);
    }
  }, [activeTab, themeDraft]);

  useEffect(
    () => () => {
      onPreviewThemeRef.current?.(null);
    },
    []
  );

  // Vista previa de accesibilidad (texto grande y reducir animaciones):
  // se aplica al instante y se revierte al salir si no se guardó.
  const onPreviewAccessibilityRef = useRef(onPreviewAccessibility);
  useEffect(() => {
    onPreviewAccessibilityRef.current = onPreviewAccessibility;
  }, [onPreviewAccessibility]);

  useEffect(() => {
    if (activeTab === 'interfaz') {
      onPreviewAccessibilityRef.current?.({
        largeText: prefsDraft.largeText,
        reduceMotion: prefsDraft.reduceMotion,
      });
    } else {
      onPreviewAccessibilityRef.current?.(null);
    }
  }, [activeTab, prefsDraft.largeText, prefsDraft.reduceMotion]);

  useEffect(
    () => () => {
      onPreviewAccessibilityRef.current?.(null);
    },
    []
  );

  // Al salir de Interfaz se descartan los cambios no guardados.
  useEffect(() => {
    if (activeTab !== 'interfaz') {
      setThemeDraft(theme || DEFAULT_THEME);
      setHomeViewDraft(homeView || DEFAULT_HOME_VIEW);
      setPrefsDraft(normalizeInterfacePrefs(interfacePrefs));
      setInterfaceError('');
      setInterfaceMessage('');
    }
  }, [activeTab, theme, homeView, interfacePrefs]);

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('es-CO', {
        month: 'long',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const email = user?.email || '';
  const metadata = user?.user_metadata || {};
  const hasAccountPhoto = useMemo(
    () =>
      resolveAvatar({
        avatarUrl: avatarUrl || metadata.avatar_url || metadata.picture || '',
        displayName: name,
        email,
      }).type === 'photo',
    [avatarUrl, metadata.avatar_url, metadata.picture, name, email]
  );
  const isEmailVerified = Boolean(user?.email_confirmed_at || user?.confirmed_at);
  const provider = user?.app_metadata?.provider || 'email';
  const profileDirty = name !== profileName || icon !== avatarIcon;

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setProfileError('');
    setProfileMessage('');

    const validation = validateDisplayName(name);
    if (!validation.isValid) {
      setProfileError(validation.error);
      return;
    }

    setSavingProfile(true);
    try {
      await onSaveProfile({ fullName: validation.value, avatarIcon: icon });
      setName(validation.value);
      setProfileError('');
      setProfileMessage('Tus datos se guardaron correctamente.');
    } catch (err) {
      console.error('[ConfiguracionView] Error al guardar el perfil:', err?.message || err);
      setProfileError(err?.message || 'No pudimos guardar tus datos. Inténtalo de nuevo.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    const validation = validateNewPassword(password, confirmation);
    setPasswordErrors(validation.errors);
    if (!validation.isValid) return;

    setSavingPassword(true);
    try {
      await authService.updatePassword(password);
      setPassword('');
      setConfirmation('');
      setPasswordErrors({});
      setPasswordMessage('Contraseña actualizada. Úsala la próxima vez que entres.');
    } catch (err) {
      console.error('[ConfiguracionView] Error al cambiar la contraseña:', err?.message || err);
      setPasswordError(passwordUpdateErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const chooseIcon = (iconId) => {
    setIcon(iconId);
    setProfileMessage('');
  };

  const handleAvatarChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setAvatarError('');
    setAvatarMessage('');
    const validation = validateAvatarFile(file);
    if (!validation.isValid) {
      setAvatarError(validation.error);
      return;
    }
    setAvatarBusy(true);
    try {
      await onUploadAvatar?.(file);
      setAvatarError('');
      setAvatarMessage('Tu foto de perfil se actualizó correctamente.');
    } catch (err) {
      console.error('[ConfiguracionView] Error al subir la foto:', err?.message || err);
      setAvatarError(err?.message || 'No pudimos guardar la foto. Inténtalo de nuevo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarError('');
    setAvatarMessage('');
    setAvatarBusy(true);
    try {
      await onRemoveAvatar?.();
      setAvatarMessage('La foto de perfil se eliminó.');
    } catch (err) {
      console.error('[ConfiguracionView] Error al quitar la foto:', err?.message || err);
      setAvatarError(err?.message || 'No pudimos quitar la foto. Inténtalo de nuevo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleChangeEmail = async () => {
    if (isDemo) return;
    setEmailError('');
    setEmailMessage('');
    const validation = validateEmailChange(email, emailDraft);
    if (!validation.isValid) {
      setEmailError(validation.error);
      return;
    }
    setChangingEmail(true);
    try {
      await authService.updateEmail(validation.value);
      setEmailDraft(validation.value);
      setEmailMessage(
        'Te enviamos un enlace de confirmación al nuevo correo. Revisa tu bandeja de entrada (y spam) para completar el cambio.'
      );
    } catch (err) {
      console.error('[ConfiguracionView] Error al cambiar el correo:', err?.message || err);
      setEmailError(emailUpdateErrorMessage(err));
    } finally {
      setChangingEmail(false);
    }
  };

  const prefsDirty = !areInterfacePrefsEqual(prefsDraft, interfacePrefs);
  const interfaceDirty =
    themeDraft !== theme || homeViewDraft !== homeView || prefsDirty;

  const updatePref = (key, value) => {
    setPrefsDraft((prev) => normalizeInterfacePrefs({ ...prev, [key]: value }));
    setInterfaceError('');
    setInterfaceMessage('');
  };

  const handleSaveInterface = async () => {
    setInterfaceError('');
    setInterfaceMessage('');
    if (!interfaceDirty) return;
    if (!themeDraft || !homeViewDraft) return;

    setSavingInterface(true);
    try {
      if (themeDraft !== theme) {
        await onSaveTheme?.(themeDraft);
      }
      if (homeViewDraft !== homeView) {
        await onSaveHomeView?.(homeViewDraft);
      }
      if (prefsDirty) {
        await onSaveInterfacePrefs?.(prefsDraft);
      }
      setInterfaceMessage('Tus preferencias de interfaz se guardaron correctamente.');
    } catch (err) {
      console.error('[ConfiguracionView] Error al guardar la interfaz:', err?.message || err);
      setInterfaceError(err?.message || 'No pudimos guardar los cambios. Inténtalo de nuevo.');
    } finally {
      setSavingInterface(false);
    }
  };

  const handleSaveDateFormat = async () => {
    setDateFormatError('');
    setDateFormatMessage('');
    if (dateFormatDraft === (interfacePrefs?.dateFormat || DEFAULT_DATE_FORMAT)) return;

    setSavingDateFormat(true);
    try {
      await onSaveDateFormat?.(dateFormatDraft);
      setDateFormatMessage('El formato de fecha se guardó correctamente.');
    } catch (err) {
      console.error('[ConfiguracionView] Error al guardar el formato de fecha:', err?.message || err);
      setDateFormatError(err?.message || 'No pudimos guardar el formato de fecha. Inténtalo de nuevo.');
    } finally {
      setSavingDateFormat(false);
    }
  };

  const openConfirm = (type) => {
    setActionError('');
    setDataMessage('');
    setDataError('');
    setConfirmAction(type);
  };

  const closeConfirm = () => {
    if (actionBusy) return;
    setConfirmAction(null);
    setActionError('');
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    setActionError('');
    setDataMessage('');
    setDataError('');

    try {
      if (confirmAction === 'month') {
        const removed = await onResetMonth?.();
        setDataMessage(
          removed > 0
            ? `Se reiniciaron los movimientos de ${monthLabel}.`
            : `No había movimientos en ${monthLabel}.`
        );
      } else if (confirmAction === 'all') {
        const removed = await onResetAll?.();
        setDataMessage(
          removed > 0
            ? `Se borró todo el historial (${pluralMovements(removed)}).`
            : 'No había movimientos para borrar.'
        );
      } else if (confirmAction === 'signout-all') {
        await onSignOutEverywhere?.();
      } else if (confirmAction === 'export') {
        const exported = await onExportCsv?.();
        setDataMessage(
          `Se descargó un archivo CSV con ${pluralMovements(exported || 0)}.`
        );
      } else if (confirmAction === 'delete-account') {
        await onDeleteAccount?.();
      }
      setConfirmAction(null);
    } catch (err) {
      console.error('[ConfiguracionView] Error en la acción de configuración:', err?.message || err);
      setActionError(err?.message || 'No pudimos completar la acción. Inténtalo de nuevo.');
    } finally {
      setActionBusy(false);
    }
  };

  const confirmCopy = useMemo(() => {
    if (confirmAction === 'month') {
      return {
        title: '¿Reiniciar los movimientos de este mes?',
        description: `Se eliminarán ${pluralMovements(monthCount)} de ${monthLabel}. Los demás meses no se tocan.`,
        confirmLabel: 'Reiniciar este mes',
        tone: 'danger',
        requireText: '',
      };
    }
    if (confirmAction === 'all') {
      return {
        title: '¿Borrar todo el historial?',
        description: `Se eliminarán ${pluralMovements(historyCount)} de todos los meses. Esta acción no se puede deshacer.`,
        confirmLabel: 'Borrar todo el historial',
        tone: 'danger',
        requireText: 'BORRAR',
      };
    }
    if (confirmAction === 'signout-all') {
      return {
        title: '¿Cerrar sesión en todos los dispositivos?',
        description:
          'Se cerrarán las sesiones abiertas de tu cuenta en otros navegadores y equipos.',
        confirmLabel: 'Cerrar en todos',
        tone: 'danger',
        requireText: '',
      };
    }
    if (confirmAction === 'export') {
      return {
        title: '¿Exportar todos tus movimientos?',
        description: `Se descargará en este dispositivo un archivo CSV con ${pluralMovements(historyCount)} (fecha, tipo, categoría, descripción y monto). Tus datos no se modifican.`,
        confirmLabel: 'Descargar CSV',
        tone: 'primary',
        requireText: '',
      };
    }
    if (confirmAction === 'delete-account') {
      return {
        title: '¿Eliminar tu cuenta definitivamente?',
        description:
          'Se borrarán tu cuenta, tu perfil, tu foto y todos tus movimientos. Esta acción no se puede deshacer.',
        confirmLabel: 'Eliminar mi cuenta',
        tone: 'danger',
        requireText: 'ELIMINAR',
      };
    }
    return null;
  }, [confirmAction, monthCount, historyCount, monthLabel]);

  return (
    <div className="flex flex-col gap-5 sm:gap-7 max-w-6xl mx-auto w-full">
      {/* Encabezado */}
      <section className="bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-sm p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-3 py-1 text-[11px] sm:text-xs font-extrabold uppercase tracking-wider">
              <span className="material-symbols-outlined text-[16px]">auto_awesome</span>
              Ajustes Sencillos y Claros
            </span>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-on-surface font-headline-lg tracking-tight">
              Configuración y Tu Perfil
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-on-surface-variant max-w-2xl leading-relaxed">
              Personaliza tu cuenta, ajusta cómo ves tus números en pesos colombianos
              ($ COP) y administra tu seguridad sin enredos.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 shrink-0">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">verified_user</span>
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-primary uppercase tracking-wider">
                Protección activa
              </p>
              <p className="text-[11px] sm:text-xs text-on-surface-variant leading-snug">
                Tus datos viven en Supabase con RLS; la demo nunca sale de este navegador.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pestañas */}
      <div
        role="tablist"
        aria-label="Secciones de configuración"
        className="flex gap-2 overflow-x-auto no-scrollbar -mx-0.5 px-0.5"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`config-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`config-panel-${tab.id}`}
              aria-label={tab.label}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors shrink-0 ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container-lowest text-on-surface-variant border border-surface-container-high hover:text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-[18px] sm:text-[20px]">
                {tab.icon}
              </span>
              <span className="sm:hidden">{tab.shortLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tus Datos Personales */}
      {activeTab === 'datos' && (
        <section
          role="tabpanel"
          id="config-panel-datos"
          aria-labelledby="config-tab-datos"
          className="bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-sm p-5 sm:p-7 flex flex-col gap-5"
        >
          <header className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">badge</span>
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-on-surface">
                Tus Datos Personales
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Información para saludarte y mantener tu libreta al día.
              </p>
            </div>
          </header>

          {isDemo && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 text-xs sm:text-sm font-medium flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-700">
                visibility
              </span>
              <span>
                Estás en modo invitado: los cambios se ven solo en esta pestaña y no se
                guardan en Supabase.
              </span>
            </div>
          )}

          {/* Avatar */}
          <div className="rounded-2xl border border-surface-container-high bg-surface-container-low/60 p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <UserAvatar
                user={user}
                name={name}
                chosenIcon={icon}
                avatarUrl={avatarUrl}
                size="xl"
                className="mx-auto sm:mx-0"
              />
              <div className="min-w-0 flex-1 text-center sm:text-left">
                <p className="text-sm sm:text-base font-extrabold text-on-surface truncate">
                  {name || 'Tu nombre'}
                </p>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-snug">
                  {hasUploadedAvatar
                    ? 'Tu foto se guarda en tu cuenta y aparece en el encabezado y en el menú.'
                    : hasAccountPhoto && !icon
                      ? 'Se muestra la foto de tu cuenta. Puedes cambiarla por un ícono o subir tu propia foto.'
                      : 'Tu imagen aparece en el encabezado y en el menú de la app.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
                {hasAccountPhoto && icon && (
                  <button
                    type="button"
                    onClick={() => chooseIcon('')}
                    className="flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors"
                    title="Quitar el ícono y volver a la foto"
                  >
                    <span className="material-symbols-outlined text-[18px]">undo</span>
                    Volver a mi foto
                  </button>
                )}
                <input
                  ref={avatarInputRef}
                  id="config-avatar-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleAvatarChange}
                  disabled={avatarBusy}
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={avatarBusy}
                  className="flex items-center gap-1.5 rounded-xl bg-primary hover:bg-primary-container text-white px-3 py-2 text-xs font-bold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <span className={`material-symbols-outlined text-[18px] ${avatarBusy ? 'animate-spin' : ''}`}>
                    {avatarBusy ? 'progress_activity' : 'photo_camera'}
                  </span>
                  {avatarBusy ? 'Guardando...' : hasUploadedAvatar ? 'Cambiar foto' : 'Subir foto'}
                </button>
                {hasUploadedAvatar && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={avatarBusy}
                    className="flex items-center gap-1.5 rounded-xl border border-surface-container-high bg-white px-3 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container-low transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                    Quitar foto
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowIconPicker((open) => !open)}
                  aria-expanded={showIconPicker}
                  aria-controls="config-icon-picker"
                  className="flex items-center gap-1.5 rounded-xl border border-surface-container-high bg-white px-3 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container-low transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">interests</span>
                  Elegir un ícono
                </button>
              </div>
            </div>
            <p className="text-[11px] text-on-surface-variant text-center sm:text-left">
              {isDemo
                ? 'En la demo la foto se guarda solo en esta pestaña. JPG, PNG o WebP · máximo 2 MB.'
                : 'JPG, PNG o WebP · máximo 2 MB. La foto se optimiza en tu navegador antes de subirla.'}
            </p>
            {avatarError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-rose-600">error</span>
                <span>{avatarError}</span>
              </div>
            )}
            {avatarMessage && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">check_circle</span>
                <span>{avatarMessage}</span>
              </div>
            )}
          </div>

          {showIconPicker && (
            <div
              id="config-icon-picker"
              className="rounded-2xl border border-surface-container-high p-4"
            >
              <p className="text-xs font-bold uppercase tracking-wider text-on-surface-variant mb-3">
                Elige tu ícono
              </p>
              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {AVATAR_ICONS.map((option) => {
                  const selected = icon === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => chooseIcon(option.id)}
                      aria-pressed={selected}
                      aria-label={`Usar ícono ${option.label}`}
                      title={option.label}
                      className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all ${avatarIconStyle(
                        option.id
                      )} ${
                        selected
                          ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container-lowest'
                          : 'hover:scale-105'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{option.id}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="config-name"
                  className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                >
                  Nombre completo
                  <span className="ml-1 normal-case font-semibold tracking-normal text-on-surface-variant/70">
                    (visto en la libreta)
                  </span>
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                    person
                  </span>
                  <input
                    id="config-name"
                    type="text"
                    autoComplete="name"
                    maxLength={MAX_NAME_LENGTH}
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value);
                      setProfileMessage('');
                    }}
                    aria-invalid={Boolean(profileError)}
                    aria-describedby={profileError ? 'config-name-error' : undefined}
                    className="w-full h-12 pl-10 pr-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
                  />
                </div>
                {profileError && (
                  <p id="config-name-error" className="text-xs font-semibold text-rose-700">
                    {profileError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="config-email"
                    className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                  >
                    Correo electrónico
                  </label>
                  {isEmailVerified && !isDemo && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                      <span className="material-symbols-outlined text-[14px]">check_circle</span>
                      Verificado
                    </span>
                  )}
                </div>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">
                    mail
                  </span>
                  <input
                    id="config-email"
                    type="email"
                    autoComplete="email"
                    value={isDemo ? 'Modo invitado (sin correo)' : emailDraft}
                    readOnly={isDemo}
                    onChange={(event) => {
                      if (isDemo) return;
                      setEmailDraft(event.target.value);
                      setEmailError('');
                      setEmailMessage('');
                    }}
                    aria-describedby="config-email-help"
                    aria-invalid={Boolean(emailError)}
                    className={`w-full h-12 pl-10 pr-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold border border-transparent transition-all ${
                      isDemo
                        ? 'text-on-surface-variant cursor-default'
                        : 'text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white focus:border-primary/40'
                    }`}
                  />
                </div>
                <p id="config-email-help" className="text-[11px] text-on-surface-variant">
                  {isDemo
                    ? 'La demo no crea cuentas ni pide correo. El cambio de correo está disponible al iniciar sesión con una cuenta real.'
                    : 'Al cambiarlo, Supabase te enviará un enlace de confirmación.'}
                </p>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleChangeEmail}
                      disabled={changingEmail || isDemo}
                      title={isDemo ? 'Inicia sesión con una cuenta real para cambiar tu correo' : undefined}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className={`material-symbols-outlined text-[18px] ${changingEmail ? 'animate-spin' : ''}`}>
                        {changingEmail ? 'progress_activity' : 'mail_lock'}
                      </span>
                      {changingEmail ? 'Enviando...' : 'Cambiar correo'}
                    </button>
                  </div>
                    {emailError && (
                      <div
                        role="alert"
                        className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2"
                      >
                        <span className="material-symbols-outlined text-[18px] shrink-0 text-rose-600">error</span>
                        <span>{emailError}</span>
                      </div>
                    )}
                    {emailMessage && (
                      <div
                        role="status"
                        aria-live="polite"
                        className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2"
                      >
                        <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">mark_email_read</span>
                        <span>{emailMessage}</span>
                      </div>
                    )}
                  </div>
              </div>
            </div>

            {profileMessage && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">
                  check_circle
                </span>
                <span>{profileMessage}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile || !profileDirty}
                className="flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm px-5 py-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingProfile ? (
                  <span className="material-symbols-outlined text-[18px] animate-spin">
                    progress_activity
                  </span>
                ) : (
                  <span className="material-symbols-outlined text-[18px]">save</span>
                )}
                <span>{savingProfile ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Moneda y Formato */}
      {activeTab === 'moneda' && (
        <section
          role="tabpanel"
          id="config-panel-moneda"
          aria-labelledby="config-tab-moneda"
          className="bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-sm p-5 sm:p-7 flex flex-col gap-5"
        >
          <header className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">payments</span>
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-on-surface">
                Moneda y Formato
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Así se muestran tus números en toda la app.
              </p>
            </div>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Moneda', value: 'Peso colombiano (COP)', icon: 'language' },
              { label: 'Formato local', value: 'es-CO (Colombia)', icon: 'public' },
              { label: 'Decimales', value: 'Sin decimales (redondeo al peso)', icon: 'calculate' },
              { label: 'Zona horaria', value: 'America/Bogota', icon: 'schedule' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-surface-container-high bg-surface-container-low/50 p-4 flex items-start gap-3"
              >
                <span className="material-symbols-outlined text-[20px] text-primary shrink-0">
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                    {item.label}
                  </p>
                  <p className="text-sm font-bold text-on-surface">{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-surface-container-high p-4">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
              Ejemplo
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-on-surface font-display-currency">
              {formatCOP(1234567)}
            </p>
            <p className="mt-2 text-xs text-on-surface-variant leading-relaxed">
              El MVP trabaja solo en pesos colombianos y no hace conversión de moneda.
              Si más adelante quieres elegir otro formato, se define aquí.
            </p>
          </div>

          <div className="rounded-2xl border border-surface-container-high p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-0.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                Formato de fecha
              </h3>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Así se muestran las fechas de tus movimientos en toda la app.
              </p>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
              role="radiogroup"
              aria-label="Formato de fecha"
            >
              {DATE_FORMAT_OPTIONS.map((option) => {
                const selected = dateFormatDraft === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setDateFormatDraft(option.id);
                      setDateFormatError('');
                      setDateFormatMessage('');
                    }}
                    className={`p-3 rounded-2xl border-2 text-left flex flex-col gap-1 transition-all ${
                      selected
                        ? 'border-primary bg-emerald-50/70 shadow-sm'
                        : 'border-surface-container-high bg-surface-container-low/50 hover:border-emerald-300'
                    }`}
                  >
                    <span
                      className={`text-base font-extrabold ${
                        selected ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {formatDateWithStyle(getTodayDateString(), option.id)}
                    </span>
                    <span className="text-[11px] sm:text-xs text-on-surface-variant">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {dateFormatError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-rose-600">
                  error
                </span>
                <span>{dateFormatError}</span>
              </div>
            )}

            {dateFormatMessage && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">
                  check_circle
                </span>
                <span>{dateFormatMessage}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveDateFormat}
                disabled={
                  savingDateFormat ||
                  dateFormatDraft === (interfacePrefs?.dateFormat || DEFAULT_DATE_FORMAT)
                }
                className="flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm px-5 py-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">
                  {savingDateFormat ? 'progress_activity' : 'event'}
                </span>
                <span>{savingDateFormat ? 'Guardando...' : 'Guardar formato de fecha'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Interfaz */}
      {activeTab === 'interfaz' && (
        <section
          role="tabpanel"
          id="config-panel-interfaz"
          aria-labelledby="config-tab-interfaz"
          className="bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-sm p-5 sm:p-7 flex flex-col gap-5"
        >
          <header className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">palette</span>
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-on-surface">
                Interfaz
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Personaliza cómo se ve y cómo se abre PocketControl.
              </p>
            </div>
          </header>

          <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                    Tema
                  </h3>
                  {themeDraft !== theme && (
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      Vista previa
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Elige cómo se ve PocketControl. Se aplica al instante como vista previa; «Sistema» sigue la configuración de tu dispositivo.
                </p>
              </div>

              <div
                className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                role="radiogroup"
                aria-label="Tema de la aplicación"
              >
                {THEMES.map((option) => {
                  const selected = themeDraft === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setThemeDraft(option.id);
                        setInterfaceError('');
                        setInterfaceMessage('');
                      }}
                      className={`p-3 rounded-2xl border-2 text-left flex flex-col gap-1.5 transition-all ${
                        selected
                          ? 'border-primary bg-emerald-50/70 shadow-sm'
                          : 'border-surface-container-high bg-surface-container-low/50 hover:border-emerald-300'
                      }`}
                    >
                      <span
                        className={`material-symbols-outlined text-[22px] ${
                          selected ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      >
                        {option.icon}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-bold leading-tight ${
                          selected ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {option.label}
                      </span>
                      <span className="text-[11px] text-on-surface-variant leading-snug">
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>

            <div className="border-t border-surface-container pt-5 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">home</span>
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-on-surface">
                  Vista inicial
                </h3>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Elige qué quieres ver al abrir PocketControl.
                </p>
              </div>
            </div>

            <div
              className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              role="radiogroup"
              aria-label="Vista inicial"
            >
              {HOME_VIEWS.map((view) => {
                const selected = homeViewDraft === view.id;
                return (
                  <button
                    key={view.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => {
                      setHomeViewDraft(view.id);
                      setInterfaceError('');
                      setInterfaceMessage('');
                    }}
                    className={`p-3 rounded-2xl border-2 text-left flex flex-col gap-1.5 transition-all ${
                      selected
                        ? 'border-primary bg-emerald-50/70 shadow-sm'
                        : 'border-surface-container-high bg-surface-container-low/50 hover:border-emerald-300'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[22px] ${
                        selected ? 'text-primary' : 'text-on-surface-variant'
                      }`}
                    >
                      {HOME_VIEW_ICONS[view.id] || 'dashboard'}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-bold leading-tight ${
                        selected ? 'text-primary' : 'text-on-surface'
                      }`}
                    >
                      {view.label}
                    </span>
                    <span className="text-[11px] text-on-surface-variant leading-snug">
                      {view.description}
                    </span>
                  </button>
                );
              })}
            </div>

            </div>

            <div className="border-t border-surface-container pt-5 flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                  Privacidad y recordatorio
                </h3>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Controla la visibilidad de tus montos y si quieres un recordatorio dentro de la app.
                </p>
              </div>
              <PrefSwitch
                id="pref-discreet"
                label="Modo discreto (ocultar montos)"
                description="Al guardar, los montos inician ocultos como $ ••••••. El botón del ojo en el encabezado siempre permite mostrarlos u ocultarlos."
                checked={prefsDraft.discreetMode}
                onChange={(value) => updatePref('discreetMode', value)}
              />
              <PrefSwitch
                id="pref-reminder"
                label="Recordarme anotar movimientos"
                description="Si hoy no tienes movimientos, muestra un aviso en Mi Plata. Solo aparece dentro de la app, sin notificaciones externas."
                checked={prefsDraft.dailyReminder}
                onChange={(value) => updatePref('dailyReminder', value)}
              />
            </div>

            <div className="border-t border-surface-container pt-5 flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                  Resumen del Mes
                </h3>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Elige qué tarjetas complementarias quieres ver en tu resumen.
                </p>
              </div>
              <PrefSwitch
                id="pref-summary-hormiga"
                label="Consejo de gastos hormiga"
                description="Muestra u oculta la tarjeta «Control de gastos hormiga»."
                checked={prefsDraft.showSummaryHormiga}
                onChange={(value) => updatePref('showSummaryHormiga', value)}
              />
              <PrefSwitch
                id="pref-summary-fijos"
                label="Consejo de facturas y fijos"
                description="Muestra u oculta la tarjeta «Puntualidad en facturas y fijos»."
                checked={prefsDraft.showSummaryFijos}
                onChange={(value) => updatePref('showSummaryFijos', value)}
              />
              <PrefSwitch
                id="pref-summary-charts"
                label="Gráficos visuales"
                description="Muestra u oculta los gráficos de ingresos, gastos y categorías."
                checked={prefsDraft.showSummaryCharts}
                onChange={(value) => updatePref('showSummaryCharts', value)}
              />
            </div>

            <div className="border-t border-surface-container pt-5 flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-on-surface-variant">
                    Accesibilidad visual
                  </h3>
                  {(prefsDraft.largeText !== interfacePrefs?.largeText ||
                    prefsDraft.reduceMotion !== interfacePrefs?.reduceMotion) && (
                    <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
                      Vista previa
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Ajusta la comodidad de lectura y el movimiento de la interfaz.
                </p>
              </div>
              <PrefSwitch
                id="pref-large-text"
                label="Texto más grande"
                description="Aumenta el tamaño de la tipografía en toda la app."
                checked={prefsDraft.largeText}
                onChange={(value) => updatePref('largeText', value)}
              />
              <PrefSwitch
                id="pref-reduce-motion"
                label="Reducir animaciones"
                description="Desactiva transiciones y animaciones para una interfaz más tranquila."
                checked={prefsDraft.reduceMotion}
                onChange={(value) => updatePref('reduceMotion', value)}
              />
            </div>

            {interfaceError && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-rose-600">error</span>
                <span>{interfaceError}</span>
              </div>
            )}

            {interfaceMessage && (
              <div
                role="status"
                aria-live="polite"
                className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">check_circle</span>
                <span>{interfaceMessage}</span>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSaveInterface}
                disabled={savingInterface || !interfaceDirty}
                className="flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm px-5 py-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingInterface ? (
                  <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                ) : (
                  <span className="material-symbols-outlined text-[18px]">save</span>
                )}
                <span>{savingInterface ? 'Guardando...' : 'Guardar cambios'}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Seguridad y Sesión */}
      {activeTab === 'seguridad' && (
        <section
          role="tabpanel"
          id="config-panel-seguridad"
          aria-labelledby="config-tab-seguridad"
          className="bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-sm p-5 sm:p-7 flex flex-col gap-5"
        >
          <header className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">shield_lock</span>
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-on-surface">
                Seguridad y Sesión
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Tu cuenta, tu contraseña y la sesión de este equipo.
              </p>
            </div>
          </header>

          {isDemo ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-amber-900 text-xs sm:text-sm font-medium flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-700">
                info
              </span>
              <span>
                En el modo invitado no hay cuenta que proteger: no existen correo ni
                contraseña. Puedes salir de la demo con el botón de abajo.
              </span>
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-surface-container-high bg-surface-container-low/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                    Sesión actual
                  </p>
                  <p className="text-sm font-bold text-on-surface truncate">{email}</p>
                  <p className="text-xs text-on-surface-variant">
                    Acceso con {PROVIDER_LABELS[provider] || provider}
                    {isEmailVerified ? ' · correo verificado' : ''}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 w-fit">
                  <span className="material-symbols-outlined text-[16px]">lock</span>
                  Protegida
                </span>
              </div>

              <form onSubmit={handleSavePassword} className="flex flex-col gap-4" noValidate>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-on-surface">Cambiar contraseña</p>
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    {showPassword ? 'Ocultar' : 'Mostrar'}
                  </button>
                </div>

                {provider !== 'email' && (
                  <p className="text-xs text-on-surface-variant">
                    Entras con {PROVIDER_LABELS[provider] || provider}. Definir una
                    contraseña te permite entrar también con tu correo.
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="config-new-password"
                      className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                    >
                      Nueva contraseña
                    </label>
                    <input
                      id="config-new-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      aria-invalid={Boolean(passwordErrors.password)}
                      aria-describedby={
                        passwordErrors.password ? 'config-password-error' : undefined
                      }
                      className="w-full h-12 px-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
                    />
                    {passwordErrors.password && (
                      <p
                        id="config-password-error"
                        className="text-xs font-semibold text-rose-700"
                      >
                        {passwordErrors.password}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="config-confirm-password"
                      className="text-xs uppercase font-extrabold tracking-wider text-on-surface-variant"
                    >
                      Repite la contraseña
                    </label>
                    <input
                      id="config-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Escríbela otra vez"
                      value={confirmation}
                      onChange={(event) => setConfirmation(event.target.value)}
                      aria-invalid={Boolean(passwordErrors.confirmation)}
                      aria-describedby={
                        passwordErrors.confirmation ? 'config-confirm-error' : undefined
                      }
                      className="w-full h-12 px-3.5 bg-surface-container-low rounded-2xl text-sm font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:bg-white border border-transparent focus:border-primary/40 transition-all"
                    />
                    {passwordErrors.confirmation && (
                      <p id="config-confirm-error" className="text-xs font-semibold text-rose-700">
                        {passwordErrors.confirmation}
                      </p>
                    )}
                  </div>
                </div>

                {passwordError && (
                  <div
                    role="alert"
                    className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px] shrink-0 text-rose-600">
                      error
                    </span>
                    <span>{passwordError}</span>
                  </div>
                )}

                {passwordMessage && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2"
                  >
                    <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">
                      check_circle
                    </span>
                    <span>{passwordMessage}</span>
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary-container text-white font-extrabold text-sm px-5 py-3 shadow-sm transition-all active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {savingPassword ? (
                      <span className="material-symbols-outlined text-[18px] animate-spin">
                        progress_activity
                      </span>
                    ) : (
                      <span className="material-symbols-outlined text-[18px]">lock_reset</span>
                    )}
                    <span>{savingPassword ? 'Guardando...' : 'Guardar contraseña'}</span>
                  </button>
                </div>
              </form>
            </>
          )}

          <div className="border-t border-surface-container pt-4 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-on-surface-variant">
                ¿Salir de la cuenta en este equipo?
              </p>
              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center justify-center gap-2 rounded-2xl border border-secondary/30 text-secondary hover:bg-secondary-fixed/30 font-bold text-sm px-4 py-2.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">logout</span>
                <span>{isDemo ? 'Salir de la demo' : 'Cerrar sesión'}</span>
              </button>
            </div>

            {!isDemo && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-on-surface-variant">
                  ¿Cerrar la sesión en todos tus dispositivos?
                </p>
                <button
                  type="button"
                  onClick={() => openConfirm('signout-all')}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-surface-container-high bg-white text-on-surface-variant hover:bg-surface-container-low font-bold text-sm px-4 py-2.5 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">devices</span>
                  <span>Cerrar sesión en todos los dispositivos</span>
                </button>
              </div>
            )}
          </div>

          {!isDemo && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]">person_remove</span>
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-on-surface">
                    Eliminar cuenta
                  </h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    Borra tu cuenta, tu perfil, tu foto y todos tus movimientos de forma
                    permanente. Antes de continuar, puedes exportar tus movimientos desde
                    «Datos y Movimientos».
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openConfirm('delete-account')}
                className="self-start flex items-center justify-center gap-2 rounded-2xl border border-rose-300 bg-white text-rose-700 hover:bg-rose-100 font-extrabold text-sm px-4 py-2.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                <span>Eliminar mi cuenta</span>
              </button>
            </div>
          )}
        </section>
      )}

      {/* Datos y Movimientos */}
      {activeTab === 'historial' && (
        <section
          role="tabpanel"
          id="config-panel-historial"
          aria-labelledby="config-tab-historial"
          className="bg-surface-container-lowest rounded-3xl border border-surface-container-high shadow-sm p-5 sm:p-7 flex flex-col gap-5"
        >
          <header className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]">database</span>
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-on-surface">
                Datos y Movimientos
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Tu actividad registrada y las acciones para reiniciar el historial.
              </p>
            </div>
          </header>

          {isDemo && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900 text-xs sm:text-sm font-medium flex items-start gap-2">
              <span className="material-symbols-outlined text-[20px] shrink-0 text-amber-700">
                visibility
              </span>
              <span>
                En modo invitado, reiniciar solo afecta los datos de ejemplo guardados en
                este navegador. No se toca ninguna cuenta real.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl border border-surface-container-high bg-surface-container-low/50 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Este mes ({monthLabel})
              </p>
              <p className="mt-1 text-2xl font-extrabold text-on-surface">
                {pluralMovements(monthCount)}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Movimientos registrados en el mes en curso.
              </p>
            </div>
            <div className="rounded-2xl border border-surface-container-high bg-surface-container-low/50 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-on-surface-variant">
                Historial completo
              </p>
              <p className="mt-1 text-2xl font-extrabold text-on-surface">
                {pluralMovements(historyCount)}
              </p>
              <p className="mt-1 text-xs text-on-surface-variant">
                Todos los meses registrados en tu cuenta.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-surface-container-high bg-surface-container-low/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">download</span>
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-on-surface">
                  Exportar movimientos
                </h3>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  Descarga un archivo CSV compatible con Excel con fecha, tipo, categoría,
                  descripción y monto de todos tus movimientos.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openConfirm('export')}
              disabled={historyCount === 0}
              className="flex items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 font-extrabold text-sm px-4 py-2.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]">table_view</span>
              <span>Exportar a CSV</span>
            </button>
          </div>

          {dataMessage && (
            <div
              role="status"
              aria-live="polite"
              className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 text-emerald-600">
                check_circle
              </span>
              <span>{dataMessage}</span>
            </div>
          )}

          {dataError && (
            <div
              role="alert"
              className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-start gap-2"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0 text-rose-600">
                error
              </span>
              <span>{dataError}</span>
            </div>
          )}

          <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">warning</span>
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-on-surface">
                  Zona de reinicio
                </h3>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  Estas acciones borran movimientos y no se pueden deshacer. Tu cuenta y
                  tu perfil se conservan.
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => openConfirm('month')}
                disabled={monthCount === 0}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl border border-rose-300 bg-white text-rose-700 hover:bg-rose-100 font-extrabold text-sm px-4 py-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reiniciar solo este mes</span>
              </button>
              <button
                type="button"
                onClick={() => openConfirm('all')}
                disabled={historyCount === 0}
                className="flex-1 flex items-center justify-center gap-2 rounded-2xl bg-secondary hover:bg-secondary-container text-white font-extrabold text-sm px-4 py-3 shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-[18px]">delete_forever</span>
                <span>Borrar todo el historial</span>
              </button>
            </div>

            <p className="text-[11px] sm:text-xs text-on-surface-variant leading-relaxed">
              «Reiniciar solo este mes» borra únicamente los movimientos de {monthLabel}.
              «Borrar todo el historial» elimina los movimientos de todos los meses.
            </p>
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(confirmCopy)}
        title={confirmCopy?.title || ''}
        description={confirmCopy?.description || ''}
        confirmLabel={confirmCopy?.confirmLabel}
        tone={confirmCopy?.tone}
        requireText={confirmCopy?.requireText || ''}
        busy={actionBusy}
        error={actionError}
        onConfirm={handleConfirmAction}
        onCancel={closeConfirm}
      />
    </div>
  );
}
