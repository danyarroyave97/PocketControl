import React, { useState, useEffect } from 'react';
import { getTodayDateString } from '../utils/formatters.js';
import { validateTransaction } from '../utils/financialCalculations.js';
import styles from './TransactionForm.module.css';

export default function TransactionForm({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  isSubmitting = false,
}) {
  const [formData, setFormData] = useState({
    type: 'expense',
    amount: '',
    description: '',
    category: 'variable',
    transaction_date: getTodayDateString(),
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData({
        type: initialData.type || 'expense',
        amount: initialData.amount || '',
        description: initialData.description || '',
        category: initialData.category || (initialData.type === 'expense' ? 'variable' : ''),
        transaction_date: initialData.transaction_date || getTodayDateString(),
      });
    } else {
      setFormData({
        type: 'expense',
        amount: '',
        description: '',
        category: 'variable',
        transaction_date: getTodayDateString(),
      });
    }
    setErrors({});
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleTypeChange = (newType) => {
    setFormData((prev) => ({
      ...prev,
      type: newType,
      category: newType === 'expense' ? (prev.category || 'variable') : '',
    }));
    // Limpiar errores asociados a tipo/categoría
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.type;
      delete copy.category;
      return copy;
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    const validation = validateTransaction(formData);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    onSubmit(formData);
  };

  const isEditing = Boolean(initialData && initialData.id);

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="form-modal-title">
      <div className={styles.modal}>
        <div className={styles.modalHeader}>
          <h2 id="form-modal-title" className={styles.modalTitle}>
            {isEditing ? 'Editar Movimiento' : 'Registrar Nuevo Movimiento'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className={styles.closeBtn}
            aria-label="Cerrar ventana"
            disabled={isSubmitting}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form} noValidate>
          {/* Selector de Tipo: Ingreso o Gasto */}
          <div className={styles.formGroup}>
            <label className={styles.label}>Tipo de movimiento</label>
            <div className={styles.typeSelector} role="radiogroup" aria-label="Tipo de movimiento">
              <button
                type="button"
                className={`${styles.typeBtn} ${
                  formData.type === 'expense' ? styles.typeBtnActiveExpense : ''
                }`}
                onClick={() => handleTypeChange('expense')}
                role="radio"
                aria-checked={formData.type === 'expense'}
              >
                - Gasto
              </button>
              <button
                type="button"
                className={`${styles.typeBtn} ${
                  formData.type === 'income' ? styles.typeBtnActiveIncome : ''
                }`}
                onClick={() => handleTypeChange('income')}
                role="radio"
                aria-checked={formData.type === 'income'}
              >
                + Ingreso
              </button>
            </div>
          </div>

          {/* Monto */}
          <div className={styles.formGroup}>
            <label htmlFor="amount" className={styles.label}>
              Monto (COP) <span aria-hidden="true">*</span>
            </label>
            <div className={styles.inputWrapper}>
              <span className={styles.inputPrefix}>$</span>
              <input
                id="amount"
                name="amount"
                type="number"
                step="any"
                min="0.01"
                placeholder="0"
                value={formData.amount}
                onChange={handleChange}
                className={`${styles.input} ${styles.inputWithPrefix} ${
                  errors.amount ? styles.inputError : ''
                }`}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={errors.amount ? 'amount-error' : undefined}
                required
              />
            </div>
            {errors.amount && (
              <span id="amount-error" className={styles.errorText} role="alert">
                {errors.amount}
              </span>
            )}
          </div>

          {/* Categoría (Solo obligatoria para gastos) */}
          <div className={styles.formGroup}>
            <label htmlFor="category" className={styles.label}>
              Categoría {formData.type === 'expense' && <span aria-hidden="true">*</span>}
            </label>
            {formData.type === 'expense' ? (
              <>
                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className={`${styles.input} ${errors.category ? styles.inputError : ''}`}
                  aria-invalid={Boolean(errors.category)}
                  aria-describedby={errors.category ? 'category-error' : undefined}
                  required
                >
                  <option value="">Selecciona una categoría</option>
                  <option value="fijo">Fijo (arriendo, educación, seguros)</option>
                  <option value="variable">Variable (mercado, ropa, entretenimiento)</option>
                  <option value="hormiga">Hormiga (cafés, snacks, compras menores)</option>
                  <option value="factura">Factura (servicios públicos, suscripciones)</option>
                  <option value="ocio">Ocio (salidas y paseos planeados)</option>
                </select>
                {errors.category && (
                  <span id="category-error" className={styles.errorText} role="alert">
                    {errors.category}
                  </span>
                )}
              </>
            ) : (
              <p className={styles.helpText}>
                Los ingresos no requieren categoría en esta versión.
              </p>
            )}
          </div>

          {/* Descripción */}
          <div className={styles.formGroup}>
            <label htmlFor="description" className={styles.label}>
              Descripción <span aria-hidden="true">*</span>
            </label>
            <input
              id="description"
              name="description"
              type="text"
              maxLength="150"
              placeholder="Ej. Mercado de la semana, Pago de nómina"
              value={formData.description}
              onChange={handleChange}
              className={`${styles.input} ${errors.description ? styles.inputError : ''}`}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={errors.description ? 'desc-error' : undefined}
              required
            />
            <div className={styles.charCount}>
              {formData.description.length}/150 caracteres
            </div>
            {errors.description && (
              <span id="desc-error" className={styles.errorText} role="alert">
                {errors.description}
              </span>
            )}
          </div>

          {/* Fecha del movimiento */}
          <div className={styles.formGroup}>
            <label htmlFor="transaction_date" className={styles.label}>
              Fecha contable <span aria-hidden="true">*</span>
            </label>
            <input
              id="transaction_date"
              name="transaction_date"
              type="date"
              value={formData.transaction_date}
              onChange={handleChange}
              className={`${styles.input} ${errors.transaction_date ? styles.inputError : ''}`}
              aria-invalid={Boolean(errors.transaction_date)}
              aria-describedby={errors.transaction_date ? 'date-error' : undefined}
              required
            />
            {errors.transaction_date && (
              <span id="date-error" className={styles.errorText} role="alert">
                {errors.transaction_date}
              </span>
            )}
          </div>

          {/* Botones de acción */}
          <div className={styles.modalFooter}>
            <button
              type="button"
              onClick={onClose}
              className={styles.btnSecondary}
              disabled={isSubmitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={styles.btnPrimary}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Guardando...' : isEditing ? 'Actualizar' : 'Guardar movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
