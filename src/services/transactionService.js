import { supabase, isSupabaseConfigured } from '../lib/supabaseClient.js';
import { validateTransaction } from '../utils/financialCalculations.js';

/**
 * PostgREST devuelve como máximo las filas indicadas en `db-max-rows`
 * (1.000 por defecto en Supabase). Se pagina de a 1.000 para no truncar
 * los totales cuando el historial crece.
 */
const PAGE_SIZE = 1000;
const MAX_PAGES = 100;

/**
 * Columnas que se piden a `transactions`. Incluye las relaciones con los
 * catálogos `transaction_types` y `transaction_categories` para traducir
 * `type_id` / `category_id` a los códigos (`income` / `expense` y
 * `fijo` / `nomina` / ...) que usa el resto de la app.
 */
const TRANSACTION_SELECT = '*, transaction_types(code), transaction_categories(code)';

/** Caché en memoria de `code -> id` del catálogo de tipos. */
let typeIdsPromise = null;
/** Caché en memoria de `code -> id` del catálogo de categorías. */
let categoryIdsPromise = null;

/**
 * Obtiene (y cachea) el mapa `income`/`expense` -> `id` de
 * `public.transaction_types`. La app nunca hardcodea los IDs.
 * @returns {Promise<Map<string, number>>}
 */
function getTypeIds() {
  if (!typeIdsPromise) {
    typeIdsPromise = supabase
      .from('transaction_types')
      .select('id, code')
      .then(({ data, error }) => {
        if (error) throw error;

        const map = new Map((data || []).map((row) => [row.code, row.id]));

        if (!map.has('income') || !map.has('expense')) {
          throw new Error(
            'El catálogo de tipos de movimiento no está completo (falta income o expense).'
          );
        }

        return map;
      })
      .catch((error) => {
        // Si falla, permitir reintentar en la siguiente operación.
        typeIdsPromise = null;
        console.error(
          '[transactionService] Error al cargar el catálogo de tipos:',
          error.message || error
        );
        throw error;
      });
  }

  return typeIdsPromise;
}

/**
 * Obtiene (y cachea) el mapa `code -> id` de
 * `public.transaction_categories` (9 categorías). La app nunca hardcodea
 * los IDs.
 * @returns {Promise<Map<string, number>>}
 */
function getCategoryIds() {
  if (!categoryIdsPromise) {
    categoryIdsPromise = supabase
      .from('transaction_categories')
      .select('id, code')
      .then(({ data, error }) => {
        if (error) throw error;

        const map = new Map((data || []).map((row) => [row.code, row.id]));
        const expected = [
          'fijo',
          'variable',
          'hormiga',
          'factura',
          'ocio',
          'nomina',
          'ocasional',
          'negocio',
          'rendimiento',
          'otro',
        ];

        const missing = expected.filter((code) => !map.has(code));
        if (missing.length > 0) {
          throw new Error(
            `El catálogo de categorías no está completo (falta: ${missing.join(', ')}).`
          );
        }

        return map;
      })
      .catch((error) => {
        // Si falla, permitir reintentar en la siguiente operación.
        categoryIdsPromise = null;
        console.error(
          '[transactionService] Error al cargar el catálogo de categorías:',
          error.message || error
        );
        throw error;
      });
  }

  return categoryIdsPromise;
}

/**
 * Traduce una fila de Supabase (`type_id` / `category_id` + relaciones) a
 * la forma que usa la app (`type` y `category` como códigos).
 * Tolerante a que PostgREST devuelva las relaciones como objeto o arreglo.
 * @param {Object} row
 * @returns {Object}
 */
function mapTransaction(row) {
  if (!row) return row;

  const {
    transaction_types: typeRow,
    transaction_categories: categoryRow,
    ...rest
  } = row;
  const typeCode = Array.isArray(typeRow) ? typeRow[0]?.code : typeRow?.code;
  const categoryCode = Array.isArray(categoryRow)
    ? categoryRow[0]?.code ?? null
    : categoryRow?.code ?? null;

  return { ...rest, type: typeCode ?? null, category: categoryCode };
}

export const transactionService = {
  /**
   * Consulta los movimientos del usuario autenticado ordenados por fecha desc y creación desc.
   * @returns {Promise<Array>}
   */
  async getTransactions() {
    if (!isSupabaseConfigured) {
      // Retorna array vacío con advertencia amigable si aún no se han configurado credenciales
      return [];
    }

    const transactions = [];

    for (let page = 0; page < MAX_PAGES; page += 1) {
      const from = page * PAGE_SIZE;
      const { data, error } = await supabase
        .from('transactions')
        .select(TRANSACTION_SELECT)
        .order('transaction_date', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.error(
          '[transactionService] Error al obtener transacciones:',
          error.message || error
        );
        throw error;
      }

      const rows = data || [];
      transactions.push(...rows.map(mapTransaction));

      // Última página: menos filas que el tamaño solicitado.
      if (rows.length < PAGE_SIZE) break;
    }

    return transactions;
  },

  /**
   * Crea un nuevo movimiento validado.
   * @param {Object} transactionData
   * @param {string} userId
   * @returns {Promise<Object>}
   */
  async createTransaction(transactionData, userId) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado. Por favor ingresa tus credenciales en .env.local.');
    }

    // Validar reglas de negocio
    const validation = validateTransaction(transactionData);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      throw new Error(firstError);
    }

    const [typeIds, categoryIds] = await Promise.all([getTypeIds(), getCategoryIds()]);
    const typeId = typeIds.get(transactionData.type);

    if (!typeId) {
      throw new Error('Tipo de movimiento inválido.');
    }

    let categoryId = null;
    if (transactionData.category) {
      categoryId = categoryIds.get(transactionData.category);
      if (!categoryId) {
        throw new Error('Categoría de movimiento inválida.');
      }
    }

    const payload = {
      user_id: userId,
      type_id: typeId,
      amount: parseFloat(transactionData.amount),
      description: transactionData.description.trim(),
      category_id: categoryId,
      transaction_date: transactionData.transaction_date,
    };

    const { data, error } = await supabase
      .from('transactions')
      .insert([payload])
      .select(TRANSACTION_SELECT)
      .single();

    if (error) {
      console.error('[transactionService] Error al crear transacción:', error.message || error);
      throw error;
    }

    return mapTransaction(data);
  },

  /**
   * Actualiza un movimiento existente del usuario autenticado.
   * @param {string} id
   * @param {Object} transactionData
   * @returns {Promise<Object>}
   */
  async updateTransaction(id, transactionData) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }

    const validation = validateTransaction(transactionData);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      throw new Error(firstError);
    }

    const [typeIds, categoryIds] = await Promise.all([getTypeIds(), getCategoryIds()]);
    const typeId = typeIds.get(transactionData.type);

    if (!typeId) {
      throw new Error('Tipo de movimiento inválido.');
    }

    let categoryId = null;
    if (transactionData.category) {
      categoryId = categoryIds.get(transactionData.category);
      if (!categoryId) {
        throw new Error('Categoría de movimiento inválida.');
      }
    }

    const payload = {
      type_id: typeId,
      amount: parseFloat(transactionData.amount),
      description: transactionData.description.trim(),
      category_id: categoryId,
      transaction_date: transactionData.transaction_date,
    };

    const { data, error } = await supabase
      .from('transactions')
      .update(payload)
      .eq('id', id)
      .select(TRANSACTION_SELECT)
      .single();

    if (error) {
      console.error('[transactionService] Error al actualizar transacción:', error.message || error);
      throw error;
    }

    return mapTransaction(data);
  },

  /**
   * Elimina un movimiento existente del usuario.
   * @param {string} id
   * @returns {Promise<void>}
   */
  async deleteTransaction(id) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[transactionService] Error al eliminar transacción:', error.message || error);
      throw error;
    }
  },

  /**
   * Elimina en bloque los movimientos de un rango de fechas inclusivo.
   * RLS limita la operación a las filas del usuario autenticado.
   *
   * @param {string} startDate Fecha inicial `YYYY-MM-DD`.
   * @param {string} endDate Fecha final `YYYY-MM-DD`.
   * @returns {Promise<number>} Cantidad de movimientos eliminados.
   */
  async deleteTransactionsBetween(startDate, endDate) {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }
    if (!startDate || !endDate) {
      throw new Error('El rango de fechas no es válido.');
    }

    const { error, count } = await supabase
      .from('transactions')
      .delete({ count: 'exact' })
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate);

    if (error) {
      console.error(
        '[transactionService] Error al reiniciar el mes:',
        error.message || error
      );
      throw error;
    }

    return count ?? 0;
  },

  /**
   * Elimina todos los movimientos del usuario autenticado. La cuenta y el
   * perfil se conservan; solo se borra el historial financiero.
   *
   * @returns {Promise<number>} Cantidad de movimientos eliminados.
   */
  async deleteAllTransactions() {
    if (!isSupabaseConfigured) {
      throw new Error('Supabase no está configurado.');
    }

    // `not id is null` es un filtro que abarca todas las filas y deja la
    // intención explícita; RLS restringe el borrado al usuario de la sesión.
    const { error, count } = await supabase
      .from('transactions')
      .delete({ count: 'exact' })
      .not('id', 'is', null);

    if (error) {
      console.error(
        '[transactionService] Error al borrar el historial:',
        error.message || error
      );
      throw error;
    }

    return count ?? 0;
  },
};
