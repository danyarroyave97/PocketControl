import React, { useEffect, useMemo, useState } from 'react';
import { authService } from '../../services/authService.js';
import { formatCOP } from '../../utils/formatters.js';
import {
  MAX_NAME_LENGTH,
  validateDisplayName,
  resolveAvatar,
} from '../../utils/profile.js';
import {
  validateNewPassword,
  passwordUpdateErrorMessage,
} from '../../utils/authFlow.js';
import UserAvatar, { AVATAR_ICONS, avatarIconStyle } from '../UserAvatar.jsx';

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
    id: 'seguridad',
    label: 'Seguridad y Sesión',
    shortLabel: 'Seguridad',
    icon: 'shield_lock',
  },
];

const PROVIDER_LABELS = {
  email: 'Correo y contraseña',
  google: 'Google',
  github: 'GitHub',
};

/**
 * Pantalla de configuración y perfil.
 *
 * - Datos personales: nombre visible (metadatos de Supabase) y avatar.
 * - Moneda y formato: información del MVP (COP, es-CO, sin decimales).
 * - Seguridad: cambio de contraseña y cierre de sesión.
 *
 * En el modo invitado todo es local: no hay cuenta que modificar.
 */
export default function ConfiguracionView({
  user,
  isDemo = false,
  profileName = '',
  avatarIcon = '',
  onSaveProfile,
  onSignOut,
}) {
  const [activeTab, setActiveTab] = useState('datos');

  // Datos personales
  const [name, setName] = useState(profileName);
  const [icon, setIcon] = useState(avatarIcon);
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');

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

  const email = user?.email || '';
  const metadata = user?.user_metadata || {};
  const hasAccountPhoto = useMemo(
    () =>
      resolveAvatar({
        avatarUrl: metadata.avatar_url || metadata.picture || '',
        displayName: name,
        email,
      }).type === 'photo',
    [metadata.avatar_url, metadata.picture, name, email]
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
          <div className="rounded-2xl border border-surface-container-high bg-surface-container-low/60 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <UserAvatar
              user={user}
              name={name}
              chosenIcon={icon}
              size="xl"
              className="mx-auto sm:mx-0"
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <p className="text-sm sm:text-base font-extrabold text-on-surface truncate">
                {name || 'Tu nombre'}
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant leading-snug">
                {hasAccountPhoto && !icon
                  ? 'Se muestra la foto de tu cuenta. Puedes cambiarla por un ícono cuando quieras.'
                  : 'Tu imagen aparece en el encabezado y en el menú de la app.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 shrink-0">
              {hasAccountPhoto && icon && (
                <button
                  type="button"
                  onClick={() => chooseIcon('')}
                  className="flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/5 px-3 py-2 text-xs font-bold text-primary hover:bg-primary/10 transition-colors"
                  title="Quitar el ícono y volver a la foto de tu cuenta"
                >
                  <span className="material-symbols-outlined text-[18px]">undo</span>
                  Volver a mi foto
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
                    value={isDemo ? 'Modo invitado (sin correo)' : email}
                    readOnly
                    aria-describedby="config-email-help"
                    className="w-full h-12 pl-10 pr-3.5 bg-surface-container-low/60 rounded-2xl text-sm font-semibold text-on-surface-variant border border-transparent cursor-default"
                  />
                </div>
                <p id="config-email-help" className="text-[11px] text-on-surface-variant">
                  {isDemo
                    ? 'La demo no crea cuentas ni pide correo.'
                    : 'Por seguridad, el correo no se cambia desde aquí.'}
                </p>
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

          <div className="border-t border-surface-container pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
        </section>
      )}
    </div>
  );
}
