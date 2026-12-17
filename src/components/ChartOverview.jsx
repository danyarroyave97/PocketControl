import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { formatCOP } from '../utils/formatters.js';
import styles from './ChartOverview.module.css';

// Registrar componentes requeridos de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function ChartOverview({ totalIncome, totalExpense, categoryExpenses }) {
  const hasIncomeOrExpense = totalIncome > 0 || totalExpense > 0;
  const totalCategories =
    categoryExpenses.fijo +
    categoryExpenses.variable +
    categoryExpenses.hormiga +
    categoryExpenses.factura +
    categoryExpenses.ocio;

  // 1. Datos para gráfico de barras: Ingresos vs Gastos
  const barData = {
    labels: ['Ingresos', 'Gastos'],
    datasets: [
      {
        label: 'Monto COP',
        data: [totalIncome, totalExpense],
        backgroundColor: ['#10B981', '#EF4444'],
        borderRadius: 8,
        borderWidth: 0,
      },
    ],
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context) => ` ${formatCOP(context.raw)}`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => formatCOP(value),
        },
      },
    },
  };

  // 2. Datos para gráfico de dona: Gastos por Categoría
  const doughnutData = {
    labels: ['Fijo', 'Variable', 'Hormiga', 'Factura', 'Ocio'],
    datasets: [
      {
        data: [
          categoryExpenses.fijo,
          categoryExpenses.variable,
          categoryExpenses.hormiga,
          categoryExpenses.factura,
          categoryExpenses.ocio,
        ],
        backgroundColor: ['#3B82F6', '#8B5CF6', '#F59E0B', '#EF4444', '#14B8A6'],
        borderWidth: 2,
        borderColor: '#FFFFFF',
      },
    ],
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          boxWidth: 12,
          font: { size: 12 },
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => ` ${context.label}: ${formatCOP(context.raw)}`,
        },
      },
    },
  };

  return (
    <section className={styles.grid} aria-label="Visualizaciones financieras">
      {/* Gráfico 1: Comparativa Ingresos vs Gastos */}
      <div className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <h3 className={styles.chartTitle}>Comparativa: Ingresos vs. Gastos</h3>
          <p className={styles.chartSubtitle}>Proporción entre entradas y salidas del periodo</p>
        </div>
        <div className={styles.canvasWrapper}>
          {hasIncomeOrExpense ? (
            <Bar data={barData} options={barOptions} />
          ) : (
            <div className={styles.emptyChartMessage}>
              Sin datos financieros en el periodo seleccionado para generar la gráfica.
            </div>
          )}
        </div>
        <div className={styles.summaryText}>
          Resumen: Ingresos {formatCOP(totalIncome)} | Gastos {formatCOP(totalExpense)}
        </div>
      </div>

      {/* Gráfico 2: Gastos por Categoría */}
      <div className={styles.chartCard}>
        <div className={styles.chartHeader}>
          <h3 className={styles.chartTitle}>Distribución de Gastos por Categoría</h3>
          <p className={styles.chartSubtitle}>Clasificación: Fijo, Variable, Hormiga, Factura y Ocio</p>
        </div>
        <div className={styles.canvasWrapper}>
          {totalCategories > 0 ? (
            <Doughnut data={doughnutData} options={doughnutOptions} />
          ) : (
            <div className={styles.emptyChartMessage}>
              No hay gastos categorizados registrados en el periodo seleccionado.
            </div>
          )}
        </div>
        <div className={styles.summaryText}>
          Total en categorías: {formatCOP(totalCategories)}
        </div>
      </div>
    </section>
  );
}
