import React, { useEffect, useState } from 'react';
import { resolveAvatar } from '../utils/profile.js';

/** Íconos disponibles para el avatar (Material Symbols). */
export const AVATAR_ICONS = [
  { id: 'savings', label: 'Alcancía' },
  { id: 'account_balance_wallet', label: 'Billetera' },
  { id: 'pets', label: 'Mascota' },
  { id: 'rocket_launch', label: 'Cohete' },
  { id: 'local_florist', label: 'Flor' },
  { id: 'sports_esports', label: 'Juegos' },
  { id: 'music_note', label: 'Música' },
  { id: 'eco', label: 'Hoja' },
  { id: 'star', label: 'Estrella' },
  { id: 'favorite', label: 'Corazón' },
];

const ICON_STYLES = [
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-amber-100 text-amber-700',
  'bg-violet-100 text-violet-700',
  'bg-rose-100 text-rose-700',
  'bg-teal-100 text-teal-700',
];

/** Color estable para cada ícono, sin depender del orden de la lista. */
export function avatarIconStyle(iconId) {
  const index = AVATAR_ICONS.findIndex((icon) => icon.id === iconId);
  return ICON_STYLES[(index < 0 ? 0 : index) % ICON_STYLES.length];
}

const SIZES = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  xl: 'w-20 h-20 text-2xl',
};

const ICON_SIZES = {
  sm: 'text-[20px]',
  md: 'text-[24px]',
  xl: 'text-[40px]',
};

/**
 * Muestra el avatar del usuario: foto de su cuenta, ícono elegido o iniciales.
 *
 * @param {{ user: object, name?: string, chosenIcon?: string, size?: 'sm'|'md'|'xl', className?: string }} props
 */
export default function UserAvatar({
  user,
  name = '',
  chosenIcon = '',
  avatarUrl = '',
  size = 'md',
  className = '',
}) {
  const metadata = user?.user_metadata || {};
  const resolved = resolveAvatar({
    avatarUrl: avatarUrl || metadata.avatar_url || metadata.picture || '',
    chosenIcon,
    displayName: name || metadata.full_name || metadata.name || '',
    email: user?.email || '',
  });

  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => {
    setImageFailed(false);
  }, [resolved.value, resolved.type]);

  const base = `rounded-full overflow-hidden shrink-0 border border-surface-container-high flex items-center justify-center font-bold ${SIZES[size] || SIZES.md} ${className}`;

  if (resolved.type === 'photo' && !imageFailed) {
    return (
      <img
        src={resolved.value}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImageFailed(true)}
        className={`${base} object-cover bg-surface-container`}
      />
    );
  }

  if (resolved.type === 'icon') {
    return (
      <span
        aria-hidden="true"
        className={`${base} ${avatarIconStyle(resolved.value)}`}
        title="Avatar elegido"
      >
        <span className={`material-symbols-outlined ${ICON_SIZES[size] || ICON_SIZES.md}`}>
          {resolved.value}
        </span>
      </span>
    );
  }

  const initials = imageFailed
    ? resolveAvatar({ displayName: name || metadata.full_name || '', email: user?.email || '' })
        .value
    : resolved.value;

  return (
    <span
      aria-hidden="true"
      className={`${base} bg-primary/10 text-primary border-primary/20`}
    >
      {initials}
    </span>
  );
}
