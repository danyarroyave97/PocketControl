import React from 'react';
import { getCurrentMonthRange } from '../utils/formatters.js';
import styles from './FilterBar.module.css';

export default function FilterBar({ filters, onFilterChange, onReset }) {
  const currentMonthRange = getCurrentMonthRange();

  const handleSelectCurrentMonth = () => {
    onFilterChange({
      ...filters,
      startDate: currentMonthRange.startDate,
      endDate: currentMonthRange.endDate,
    });
  };

  const handleSelectAllTime = () => {
    onFilterChange({
      ...filters,
      startDate: '',
      endDate: '',
    });
  };

  return (
    <section className={styles.filterCard} aria-label="Filtros de movimientos">
      <div className={styles.titleRow}>
        <div className={styles.title}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>Filtros y Periodo</span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={handleSelectCurrentMonth}
            className={styles.resetBtn}
            title="Filtrar por el mes actual"
          >
            Mes actual
          </button>
          <button
            type="button"
            onClick={handleSelectAllTime}
            className={styles.resetBtn}
            title="Ver todo el historial"
          >
            Todo el historial
          </button>
          <button
            type="button"
            onClick={onReset}
            className={styles.resetBtn}
            title="Limpiar todos los filtros"
          >
            Restablecer
          </button>
        </div>
      </div>

      <div className={styles.controlsGrid}>
        {/* Filtro por Tipo */}
        <div className={styles.controlGroup}>
          <label htmlFor="filter-type" className={styles.label}>
            Tipo
          </label>
          <select
            id="filter-type"
            value={filters.type}
            onChange={(e) => onFilterChange({ ...filters, type: e.target.value })}
            className={styles.select}
          >
            <option value="all">Todos los tipos</option>
            <option value="income">Solo Ingresos (+)</option>
            <option value="expense">Solo Gastos (-)</option>
          </select>
        </div>

        {/* Filtro por Categoría */}
        <div className={styles.controlGroup}>
          <label htmlFor="filter-category" className={styles.label}>
            Categoría (Gastos)
          </label>
          <select
            id="filter-category"
            value={filters.category}
            onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
            className={styles.select}
            disabled={filters.type === 'income'}
          >
            <option value="all">Todas las categorías</option>
            <option value="fijo">Fijo</option>
            <option value="variable">Variable</option>
            <option value="hormiga">Hormiga</option>
            <option value="factura">Factura</option>
            <option value="ocio">Ocio</option>
          </select>
        </div>

        {/* Fecha Desde */}
        <div className={styles.controlGroup}>
          <label htmlFor="filter-start-date" className={styles.label}>
            Desde
          </label>
          <input
            id="filter-start-date"
            type="date"
            value={filters.startDate}
            onChange={(e) => onFilterChange({ ...filters, startDate: e.target.value })}
            className={styles.dateInput}
          />
        </div>

        {/* Fecha Hasta */}
        <div className={styles.controlGroup}>
          <label htmlFor="filter-end-date" className={styles.label}>
            Hasta
          </label>
          <input
            id="filter-end-date"
            type="date"
            value={filters.endDate}
            onChange={(e) => onFilterChange({ ...filters, endDate: e.target.value })}
            className={styles.dateInput}
          />
        </div>
      </div>
    </section>
  );
}
