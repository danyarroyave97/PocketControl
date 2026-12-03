import React from 'react';
import { formatCOP } from '../utils/formatters.js';
import styles from './FinancialSummary.module.css';

export default function FinancialSummary({ totalIncome, totalExpense, balance }) {
  const isNegative = balance < 0;

  return (
    <section aria-label="Resumen financiero" className={styles.grid}>
      {/* 1. Saldo / Balance disponible */}
      <div
        className={`${styles.card} ${
          isNegative ? styles.balanceCardNegative : styles.balanceCard
        }`}
      >
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Balance Disponible</span>
          <div
            className={styles.iconBadge}
            style={{
              backgroundColor: isNegative ? 'var(--color-danger-surface)' : 'var(--color-primary-surface)',
              color: isNegative ? 'var(--color-danger)' : 'var(--color-primary)',
            }}
            aria-hidden="true"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect width="20" height="12" x="2" y="6" rx="2" />
              <circle cx="12" cy="12" r="2" />
              <path d="M6 12h.01M18 12h.01" />
            </svg>
          </div>
        </div>
        <div
          className={`${styles.amount} ${
            isNegative ? styles.balanceNegative : styles.balancePositive
          }`}
        >
          {formatCOP(balance)}
        </div>
        <div className={styles.metaText}>
          {isNegative
            ? '⚠ Saldo en déficit'
            : balance === 0
            ? 'Balance en cero'
            : '✓ Saldo positivo'}
        </div>
      </div>

      {/* 2. Total Ingresos */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Total Ingresos</span>
          <div
            className={styles.iconBadge}
            style={{ backgroundColor: 'var(--color-primary-surface)', color: 'var(--color-primary)' }}
            aria-hidden="true"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m18 15-6-6-6 6" />
            </svg>
          </div>
        </div>
        <div className={styles.amount} style={{ color: 'var(--color-primary)' }}>
          + {formatCOP(totalIncome)}
        </div>
        <div className={styles.metaText}>Entradas en el periodo</div>
      </div>

      {/* 3. Total Gastos */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardTitle}>Total Gastos</span>
          <div
            className={styles.iconBadge}
            style={{ backgroundColor: 'var(--color-danger-surface)', color: 'var(--color-danger)' }}
            aria-hidden="true"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
        </div>
        <div className={styles.amount} style={{ color: 'var(--color-danger)' }}>
          - {formatCOP(totalExpense)}
        </div>
        <div className={styles.metaText}>Salidas en el periodo</div>
      </div>
    </section>
  );
}
