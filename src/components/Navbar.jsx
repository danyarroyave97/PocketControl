import React from 'react';
import styles from './Navbar.module.css';

export default function Navbar({ user, onSignOut }) {
  return (
    <header className={styles.header}>
      <div className={styles.navContainer}>
        <div className={styles.brand}>
          {/* Logo: billetera estilizada y simple */}
          <svg
            className={styles.logoIcon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
            <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
            <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
          </svg>
          <span>PocketControl</span>
        </div>

        {user && (
          <div className={styles.userInfo}>
            <span className={styles.userEmail} title={user.email}>
              {user.email}
            </span>
            <button
              onClick={onSignOut}
              className={styles.logoutBtn}
              type="button"
              aria-label="Cerrar sesión"
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
