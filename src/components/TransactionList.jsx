import React from 'react';
import { formatCOP, formatDate } from '../utils/formatters.js';
import styles from './TransactionList.module.css';

export default function TransactionList({
  transactions,
  isLoading,
  onOpenCreate,
  onEdit,
  onDelete,
}) {
  const handleDeleteClick = (transaction) => {
    const confirmed = window.confirm(
      `¿Confirmas que deseas eliminar el movimiento "${transaction.description}" por valor de ${formatCOP(
        transaction.amount
      )}?`
    );
    if (confirmed) {
      onDelete(transaction.id);
    }
  };

  const getCategoryBadge = (category) => {
    if (!category) return null;
    return <span className="badge badge-category">{category}</span>;
  };

  return (
    <section className={styles.container} aria-label="Historial de movimientos">
      <div className={styles.headerRow}>
        <h2 className={styles.title}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="8" y1="6" x2="21" y2="6" />
            <line x1="8" y1="12" x2="21" y2="12" />
            <line x1="8" y1="18" x2="21" y2="18" />
            <line x1="3" y1="6" x2="3.01" y2="6" />
            <line x1="3" y1="12" x2="3.01" y2="12" />
            <line x1="3" y1="18" x2="3.01" y2="18" />
          </svg>
          <span>Movimientos Registrados ({transactions.length})</span>
        </h2>
        <button
          type="button"
          onClick={onOpenCreate}
          className={styles.newBtn}
          aria-label="Registrar nuevo movimiento"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Nuevo Movimiento</span>
        </button>
      </div>

      {isLoading ? (
        <div className={styles.loadingState}>
          <p>Cargando movimientos...</p>
        </div>
      ) : transactions.length === 0 ? (
        <div className={styles.emptyState}>
          <svg
            className={styles.emptyIcon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <rect width="20" height="16" x="2" y="4" rx="2" />
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
          </svg>
          <h3 className={styles.emptyTitle}>No hay movimientos registrados</h3>
          <p className={styles.emptyText}>
            No se encontraron movimientos para el filtro seleccionado. Comienza registrando tu primer ingreso o gasto con el botón «Nuevo Movimiento».
          </p>
          <button
            type="button"
            onClick={onOpenCreate}
            className={styles.newBtn}
            style={{ marginTop: '8px' }}
          >
            Registrar mi primer movimiento
          </button>
        </div>
      ) : (
        <>
          {/* Vista Tabla para pantallas medianas y grandes */}
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Fecha</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Descripción</th>
                  <th scope="col">Categoría</th>
                  <th scope="col" style={{ textAlign: 'right' }}>Monto</th>
                  <th scope="col" style={{ textAlign: 'center' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr key={tx.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDate(tx.transaction_date)}</td>
                      <td>
                        <span
                          className={`badge ${
                            isIncome ? 'badge-income' : 'badge-expense'
                          }`}
                        >
                          {isIncome ? '+ Ingreso' : '- Gasto'}
                        </span>
                      </td>
                      <td style={{ fontWeight: 500 }}>{tx.description}</td>
                      <td>{getCategoryBadge(tx.category) || <span style={{ color: '#94A3B8' }}>—</span>}</td>
                      <td
                        style={{ textAlign: 'right', whiteSpace: 'nowrap' }}
                        className={isIncome ? styles.incomeText : styles.expenseText}
                      >
                        {isIncome ? '+ ' : '- '}
                        {formatCOP(tx.amount)}
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            className={styles.actionBtn}
                            aria-label={`Editar ${tx.description}`}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(tx)}
                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                            aria-label={`Eliminar ${tx.description}`}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Vista Tarjetas para pantallas móviles */}
          <div className={styles.mobileCards}>
            {transactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div key={tx.id} className={styles.cardItem}>
                  <div className={styles.cardHeader}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{tx.description}</div>
                      <div className={styles.cardMeta}>
                        <span>{formatDate(tx.transaction_date)}</span>
                        <span
                          className={`badge ${
                            isIncome ? 'badge-income' : 'badge-expense'
                          }`}
                        >
                          {isIncome ? '+ Ingreso' : '- Gasto'}
                        </span>
                        {getCategoryBadge(tx.category)}
                      </div>
                    </div>
                    <div
                      className={isIncome ? styles.incomeText : styles.expenseText}
                      style={{ fontSize: '1.05rem', whiteSpace: 'nowrap' }}
                    >
                      {isIncome ? '+ ' : '- '}
                      {formatCOP(tx.amount)}
                    </div>
                  </div>
                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      onClick={() => onEdit(tx)}
                      className={styles.actionBtn}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(tx)}
                      className={`${styles.actionBtn} ${styles.deleteBtn}`}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
