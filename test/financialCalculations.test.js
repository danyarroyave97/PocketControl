/**
 * Test unitario para funciones financieras y validaciones de PocketControl
 * Ejecutable directamente con: node test/financialCalculations.test.js
 */

import assert from 'node:assert';
import {
  calculateTotalIncome,
  calculateTotalExpense,
  calculateBalance,
  calculateExpenseByCategory,
  filterTransactions,
  validateTransaction,
  ALLOWED_EXPENSE_CATEGORIES,
} from '../src/utils/financialCalculations.js';
import {
  getCurrentMonthRange,
  formatCOP,
  formatDate,
  formatDateWithStyle,
  setDateFormatStyle,
  getShortMonthLabel,
  setAmountsHidden,
} from '../src/utils/formatters.js';
import { applyAccessibility, areAnimationsReduced, getScrollBehavior } from '../src/utils/accessibility.js';
import {
  csvEscape,
  transactionsToCsv,
  buildCsvFilename,
} from '../src/utils/csv.js';
import {
  DEFAULT_INTERFACE_PREFS,
  normalizeInterfacePrefs,
  resolveInterfacePrefs,
  interfacePrefsToMetadata,
  areInterfacePrefsEqual,
} from '../src/utils/interfacePrefs.js';
import {
  createDemoTransactions,
  loadDemoTransactions,
  resetDemoTransactions,
} from '../src/services/demoService.js';
import {
  parseAuthRedirect,
  recoveryLinkErrorMessage,
  validateNewPassword,
  passwordUpdateErrorMessage,
  validateEmailChange,
  emailUpdateErrorMessage,
} from '../src/utils/authFlow.js';
import {
  validateDisplayName,
  resolveAvatar,
  MAX_NAME_LENGTH,
} from '../src/utils/profile.js';
import {
  isValidTheme,
  resolveTheme,
  resolveEffectiveTheme,
} from '../src/utils/theme.js';
import {
  validateAvatarFile,
  avatarObjectPath,
  MAX_AVATAR_BYTES,
} from '../src/utils/avatar.js';

console.log('--- INICIANDO PRUEBAS UNITARIAS DE POCKETCONTROL ---');

// 1. Verificación de cálculo de ingresos, gastos y balance
{
  const mockTransactions = [
    { type: 'income', amount: 1500000, category: null, transaction_date: '2026-11-01' },
    { type: 'income', amount: 500000, category: null, transaction_date: '2026-11-02' },
    { type: 'expense', amount: 300000, category: 'fijo', transaction_date: '2026-11-03' },
    { type: 'expense', amount: 100000, category: 'variable', transaction_date: '2026-11-04' },
    { type: 'expense', amount: 50000, category: 'hormiga', transaction_date: '2026-11-05' },
    { type: 'expense', amount: 150000, category: 'factura', transaction_date: '2026-11-06' },
  ];

  const income = calculateTotalIncome(mockTransactions);
  assert.strictEqual(income, 2000000, 'El total de ingresos debe ser 2.000.000');

  const expense = calculateTotalExpense(mockTransactions);
  assert.strictEqual(expense, 600000, 'El total de gastos debe ser 600.000');

  const balance = calculateBalance(mockTransactions);
  assert.strictEqual(balance, 1400000, 'El balance debe ser 1.400.000 (2.000.000 - 600.000)');

  const byCategory = calculateExpenseByCategory(mockTransactions);
  assert.deepStrictEqual(
    byCategory,
    { fijo: 300000, variable: 100000, hormiga: 50000, factura: 150000, ocio: 0 },
    'El desglose por categorías debe coincidir exactamente'
  );
  console.log('✓ Prueba 1 superada: Cálculo de ingresos, gastos, balance y categorías');
}

// 2. Verificación de saldo negativo
{
  const negativeTxs = [
    { type: 'income', amount: 200000, category: null, transaction_date: '2026-11-01' },
    { type: 'expense', amount: 500000, category: 'fijo', transaction_date: '2026-11-02' },
  ];
  const balance = calculateBalance(negativeTxs);
  assert.strictEqual(balance, -300000, 'El balance debe ser negativo (-300.000)');
  assert(balance < 0, 'La condición de alerta visual de saldo negativo debe activarse');
  console.log('✓ Prueba 2 superada: Detección de balance negativo');
}

// 3. Verificación de validaciones de reglas de negocio
{
  // A: Gasto válido
  const validExpense = validateTransaction({
    type: 'expense',
    amount: 85000,
    description: 'Pago de internet',
    category: 'factura',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(validExpense.isValid, true, 'Un gasto bien formado debe ser válido');

  const validOcioExpense = validateTransaction({
    type: 'expense',
    amount: 90000,
    description: 'Salida del fin de semana',
    category: 'ocio',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(validOcioExpense.isValid, true, 'Un gasto de Ocio debe ser válido');

  // B: Ingreso válido
  const validIncome = validateTransaction({
    type: 'income',
    amount: 1200000,
    description: 'Honorarios consultoría',
    category: null,
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(validIncome.isValid, true, 'Un ingreso bien formado debe ser válido');

  // C: Rechazo de monto cero y negativo
  const zeroAmount = validateTransaction({
    type: 'income',
    amount: 0,
    description: 'Cero',
    category: null,
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(zeroAmount.isValid, false, 'Monto 0 debe ser rechazado');
  assert(zeroAmount.errors.amount, 'Debe reportar error en amount');

  const negAmount = validateTransaction({
    type: 'expense',
    amount: -50,
    description: 'Negativo',
    category: 'hormiga',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(negAmount.isValid, false, 'Monto negativo debe ser rechazado');

  // D: Rechazo de gasto sin categoría
  const noCatExpense = validateTransaction({
    type: 'expense',
    amount: 25000,
    description: 'Taxi',
    category: '',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(noCatExpense.isValid, false, 'Gasto sin categoría debe ser rechazado');
  assert(noCatExpense.errors.category, 'Debe indicar error de categoría');

  // E: Rechazo de categoría no permitida
  const invalidCatExpense = validateTransaction({
    type: 'expense',
    amount: 25000,
    description: 'Otro',
    category: 'lujo',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(invalidCatExpense.isValid, false, 'Categoría no permitida debe ser rechazada');

  // F: Las categorías de ingreso son opcionales (migración 0008)
  const incomeWithCategory = validateTransaction({
    type: 'income',
    amount: 50000,
    description: 'Nómina',
    category: 'nomina',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(incomeWithCategory.isValid, true, 'Ingreso con categoría de ingreso válida debe ser válido');

  const incomeWithoutCategory = validateTransaction({
    type: 'income',
    amount: 50000,
    description: 'Otro ingreso',
    category: null,
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(incomeWithoutCategory.isValid, true, 'Ingreso sin categoría debe seguir siendo válido');

  const incomeWithExpenseCategory = validateTransaction({
    type: 'income',
    amount: 50000,
    description: 'Ingreso mal categorizado',
    category: 'fijo',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(incomeWithExpenseCategory.isValid, false, 'Ingreso con categoría de gasto debe ser rechazado');
  assert(incomeWithExpenseCategory.errors.category, 'Debe indicar error de categoría en ingresos');

  // G: Rechazo de descripción vacía
  const emptyDesc = validateTransaction({
    type: 'income',
    amount: 10000,
    description: '   ',
    category: null,
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(emptyDesc.isValid, false, 'Descripción vacía debe ser rechazada');

  // H: Rechazo de fechas inexistentes o con formato incorrecto
  const invalidDate = validateTransaction({
    type: 'expense',
    amount: 10000,
    description: 'Fecha inválida',
    category: 'fijo',
    transaction_date: '2026-02-31',
  });
  assert.strictEqual(invalidDate.isValid, false, 'Una fecha inexistente debe ser rechazada');
  assert(invalidDate.errors.transaction_date, 'Debe indicar error de fecha');

  // I: Rechazo de más de dos decimales (NUMERIC(14,2))
  const tooManyDecimals = validateTransaction({
    type: 'expense',
    amount: 10000.555,
    description: 'Decimales',
    category: 'variable',
    transaction_date: '2026-11-03',
  });
  assert.strictEqual(tooManyDecimals.isValid, false, 'Más de dos decimales debe ser rechazado');

  console.log('✓ Prueba 3 superada: Validaciones críticas de negocio');
}

// 4. Verificación de filtros
{
  const txs = [
    { type: 'income', amount: 100, category: null, transaction_date: '2026-10-15' },
    { type: 'income', amount: 200, category: null, transaction_date: '2026-11-01' },
    { type: 'expense', amount: 50, category: 'fijo', transaction_date: '2026-11-02' },
    { type: 'expense', amount: 30, category: 'hormiga', transaction_date: '2026-11-15' },
  ];

  const onlyExpenses = filterTransactions(txs, { type: 'expense' });
  assert.strictEqual(onlyExpenses.length, 2, 'Debe retornar solo los 2 gastos');

  const onlyHormiga = filterTransactions(txs, { category: 'hormiga' });
  assert.strictEqual(onlyHormiga.length, 1, 'Debe retornar solo 1 de categoría hormiga');

  const txsWithIncomeCat = [
    { type: 'income', amount: 100, category: 'nomina', transaction_date: '2026-11-01' },
    { type: 'income', amount: 200, category: null, transaction_date: '2026-11-01' },
    { type: 'expense', amount: 50, category: 'fijo', transaction_date: '2026-11-02' },
  ];
  const onlyNomina = filterTransactions(txsWithIncomeCat, { category: 'nomina' });
  assert.strictEqual(onlyNomina.length, 1, 'Debe retornar solo 1 de categoría nómina');
  assert.strictEqual(onlyNomina[0].type, 'income', 'El filtro por categoría de ingreso debe funcionar en ingresos');

  const novOnly = filterTransactions(txs, { startDate: '2026-11-01', endDate: '2026-11-30' });
  assert.strictEqual(novOnly.length, 3, 'Debe retornar solo los 3 movimientos de noviembre');

  console.log('✓ Prueba 4 superada: Filtrado por tipo, categoría y rango de fechas');
}

// 5. Verificación del periodo por defecto (mes calendario actual)
{
  const range = getCurrentMonthRange();
  const [year, month] = range.startDate.split('-').map(Number);
  const inMonth = `${year}-${String(month).padStart(2, '0')}-15`;

  const previous = new Date(year, month - 1, 1);
  previous.setMonth(previous.getMonth() - 1);
  const previousMonth = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}-10`;

  const txs = [
    { type: 'income', amount: 1000, category: null, transaction_date: inMonth },
    { type: 'expense', amount: 400, category: 'fijo', transaction_date: inMonth },
    { type: 'income', amount: 9000, category: null, transaction_date: previousMonth },
  ];

  const period = filterTransactions(txs, range);
  assert.strictEqual(period.length, 2, 'El periodo debe incluir solo el mes actual');
  assert.strictEqual(calculateTotalIncome(period), 1000, 'Ingresos del mes actual');
  assert.strictEqual(calculateTotalExpense(period), 400, 'Gastos del mes actual');
  assert.strictEqual(calculateBalance(period), 600, 'Balance del mes actual');

  console.log('✓ Prueba 5 superada: Los indicadores usan el mes calendario actual');
}

// 6. Formato COP sin decimales (las cifras deben ser legibles en móvil)
{
  const formatted = formatCOP(3200000);
  assert.ok(formatted.includes('3.200.000'), 'Debe usar separador de miles colombiano');
  assert.ok(!formatted.includes(','), 'No debe mostrar decimales con coma');

  const rounded = formatCOP('470500.75');
  assert.ok(!rounded.includes(','), 'Los centavos no deben mostrarse en pantalla');

  console.log('✓ Prueba 6 superada: Formato COP sin decimales');
}

// 7. Etiqueta corta del mes para móvil (ahorra espacio junto al botón)
{
  const label = getShortMonthLabel(new Date(2026, 10, 11));
  assert.strictEqual(label, 'Nov 26', 'Debe mostrar mes abreviado y año de dos cifras');
  assert.ok(!label.includes('.'), 'No debe incluir el punto de la abreviatura');

  console.log('✓ Prueba 7 superada: Etiqueta corta del mes (Nov 26)');
}

// 8. Modo invitado: datos de ejemplo válidos y persistencia local aislada
{
  const reference = new Date(2026, 11, 11); // 11 de diciembre de 2026
  const demo = createDemoTransactions(reference);

  assert.ok(demo.length >= 10, 'La demo debe traer suficientes movimientos de ejemplo');
  assert.strictEqual(new Set(demo.map((t) => t.id)).size, demo.length, 'Los IDs deben ser únicos');

  demo.forEach((transaction) => {
    const validation = validateTransaction(transaction);
    assert.strictEqual(
      validation.isValid,
      true,
      `El movimiento de demo "${transaction.description}" debe ser válido`
    );
    assert.ok(
      transaction.transaction_date <= '2026-12-11',
      'Ningún movimiento de demo puede quedar en el futuro'
    );
  });

  // Las cinco categorías de gasto deben tener datos en el mes actual,
  // porque son las tarjetas del resumen que abren Movimientos filtrado.
  const currentMonth = filterTransactions(demo, {
    startDate: '2026-12-01',
    endDate: '2026-12-31',
  });
  const byCategory = calculateExpenseByCategory(currentMonth);
  ALLOWED_EXPENSE_CATEGORIES.forEach((category) => {
    assert.ok(byCategory[category] > 0, `La demo debe tener gastos en "${category}" este mes`);
  });
  assert.ok(calculateTotalIncome(currentMonth) > 0, 'La demo debe tener ingresos este mes');
  assert.ok(
    calculateBalance(demo) !== calculateBalance(currentMonth),
    'El saldo acumulado debe diferenciarse del saldo del mes'
  );

  // Orden: del más reciente al más antiguo (como el listado real).
  const dates = demo.map((t) => t.transaction_date);
  assert.deepStrictEqual(dates, [...dates].sort().reverse(), 'La demo debe venir ordenada por fecha');

  // Persistencia: almacenamiento simulado por equipo/navegador.
  const store = new Map();
  const fakeStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  };

  const first = loadDemoTransactions({ storage: fakeStorage, referenceDate: reference });
  assert.strictEqual(first.length, demo.length, 'La primera carga debe sembrar los datos de ejemplo');
  assert.ok(store.size > 0, 'La demo debe guardarse en el almacenamiento local');

  const second = loadDemoTransactions({ storage: fakeStorage, referenceDate: reference });
  assert.deepStrictEqual(
    second.map((t) => t.id),
    first.map((t) => t.id),
    'Al recargar debe recuperar los mismos movimientos guardados'
  );

  // Un dato corrupto no debe romper la demo: se vuelve a sembrar.
  fakeStorage.setItem('pocketcontrol:demo-transactions:v1', '{no-es-json');
  const recovered = loadDemoTransactions({ storage: fakeStorage, referenceDate: reference });
  assert.strictEqual(recovered.length, demo.length, 'Con datos corruptos debe resembrar la demo');

  const restored = resetDemoTransactions({ storage: fakeStorage, referenceDate: reference });
  assert.strictEqual(restored.length, demo.length, 'Reiniciar debe devolver los datos originales');

  console.log('✓ Prueba 8 superada: Modo invitado con datos válidos y guardado local');
}

// 9. Enlaces de correo: detección del retorno y nueva contraseña
{
  const base = 'https://danyarroyave97.github.io/PocketControl/';

  // Enlace de recuperación (flujo implícito: datos en el hash).
  const recovery = parseAuthRedirect(
    `${base}#access_token=abc123&refresh_token=def456&expires_in=3600&token_type=bearer&type=recovery`
  );
  assert.strictEqual(recovery.kind, 'recovery', 'El enlace del correo debe reconocerse como recuperación');
  assert.strictEqual(recoveryLinkErrorMessage(recovery), '', 'Un enlace válido no debe mostrar error');

  // Inicio de sesión normal (OAuth) y flujo PKCE.
  assert.strictEqual(
    parseAuthRedirect(`${base}#access_token=abc&expires_in=3600&token_type=bearer`).kind,
    'session',
    'Un retorno de OAuth debe reconocerse como sesión'
  );
  assert.strictEqual(
    parseAuthRedirect(`${base}?code=123e4567`).kind,
    'session',
    'Un código PKCE debe reconocerse como sesión'
  );
  assert.strictEqual(parseAuthRedirect(base).kind, 'none', 'Una URL limpia no debe activar la recuperación');
  assert.strictEqual(parseAuthRedirect('no-es-una-url').kind, 'none', 'Una URL inválida no debe romper la app');

  // Enlace vencido o ya usado.
  const expired = parseAuthRedirect(
    `${base}#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`
  );
  assert.strictEqual(expired.kind, 'recovery_error', 'Un enlace vencido debe detectarse');
  assert.ok(
    recoveryLinkErrorMessage(expired).includes('expiró'),
    'El aviso de enlace vencido debe explicar qué pasó'
  );

  // Validación de la nueva contraseña.
  const cases = [
    ['', '', ['password', 'confirmation']],
    ['12345', '12345', ['password']],
    ['123456', '654321', ['confirmation']],
    ['a'.repeat(73), 'a'.repeat(73), ['password']],
  ];
  cases.forEach(([password, confirmation, expectedKeys]) => {
    const result = validateNewPassword(password, confirmation);
    assert.strictEqual(result.isValid, false, `Debe rechazar la contraseña ${password.length} (${expectedKeys})`);
    expectedKeys.forEach((key) => {
      assert.ok(result.errors[key], `Debe indicar error en "${key}"`);
    });
  });

  const validPassword = validateNewPassword('clave-segura-2026', 'clave-segura-2026');
  assert.strictEqual(validPassword.isValid, true, 'Una contraseña válida y confirmada debe aceptarse');
  assert.deepStrictEqual(validPassword.errors, {}, 'Sin errores cuando la contraseña es válida');

  // Mensajes de error de Supabase traducidos.
  assert.ok(
    passwordUpdateErrorMessage({ message: 'Auth session missing!' }).includes('expiró'),
    'La sesión temporal vencida debe explicarse como enlace expirado'
  );
  assert.ok(
    passwordUpdateErrorMessage({ message: 'New password should be different from the old password.' })
      .includes('diferente'),
    'Reutilizar la misma contraseña debe explicarse'
  );

  console.log('✓ Prueba 9 superada: Enlaces de correo y nueva contraseña');
}

// 10. Perfil: nombre visible y prioridad del avatar
{
  // Limpieza y validación del nombre
  const cleaned = validateDisplayName('   Ana    María   ');
  assert.strictEqual(cleaned.isValid, true, 'Un nombre normal debe aceptarse');
  assert.strictEqual(cleaned.value, 'Ana María', 'Los espacios repetidos deben normalizarse');

  const emptyName = validateDisplayName('   ');
  assert.strictEqual(emptyName.isValid, false, 'Un nombre vacío debe rechazarse');
  assert.ok(emptyName.error.length > 0, 'Debe explicar por qué el nombre no sirve');

  const longName = validateDisplayName('a'.repeat(MAX_NAME_LENGTH + 1));
  assert.strictEqual(longName.isValid, false, 'Un nombre demasiado largo debe rechazarse');
  assert.strictEqual(
    validateDisplayName('a'.repeat(MAX_NAME_LENGTH)).isValid,
    true,
    'El límite exacto debe aceptarse'
  );

  // Prioridad: ícono elegido > foto de la cuenta > iniciales
  assert.deepStrictEqual(
    resolveAvatar({
      chosenIcon: 'savings',
      avatarUrl: 'https://lh3.googleusercontent.com/foto.jpg',
      displayName: 'Daniel',
    }),
    { type: 'icon', value: 'savings' },
    'El ícono elegido debe mandar sobre la foto'
  );

  assert.deepStrictEqual(
    resolveAvatar({
      avatarUrl: 'https://lh3.googleusercontent.com/foto.jpg',
      displayName: 'Daniel',
    }),
    { type: 'photo', value: 'https://lh3.googleusercontent.com/foto.jpg' },
    'Sin ícono elegido debe mostrarse la foto de la cuenta'
  );

  assert.deepStrictEqual(
    resolveAvatar({ avatarUrl: 'javascript:alert(1)' }),
    { type: 'initials', value: 'PC' },
    'Una URL no http(s) no debe mostrarse como foto'
  );

  assert.deepStrictEqual(
    resolveAvatar({ displayName: 'Daniel Arroyave' }),
    { type: 'initials', value: 'DA' },
    'Sin foto ni ícono deben verse las iniciales del nombre'
  );

  assert.deepStrictEqual(
    resolveAvatar({ email: 'ana@correo.com' }),
    { type: 'initials', value: 'AN' },
    'Sin nombre deben usarse las iniciales del correo'
  );

  console.log('✓ Prueba 10 superada: Nombre visible y prioridad del avatar');
}

// 11. Foto de perfil, cambio de correo y tema
{
  // Foto: tipo, tamaño y ruta fija por usuario
  assert.strictEqual(validateAvatarFile(null).isValid, false, 'Sin archivo debe rechazarse');
  assert.strictEqual(
    validateAvatarFile({ type: 'text/plain', size: 100 }).isValid,
    false,
    'Un tipo que no es imagen debe rechazarse'
  );
  assert.strictEqual(
    validateAvatarFile({ type: 'image/jpeg', size: MAX_AVATAR_BYTES + 1 }).isValid,
    false,
    'Una foto de más de 2 MB debe rechazarse'
  );
  assert.strictEqual(
    validateAvatarFile({ type: 'image/png', size: MAX_AVATAR_BYTES }).isValid,
    true,
    'Una foto de 2 MB exactos debe aceptarse'
  );
  assert.strictEqual(avatarObjectPath('user-123'), 'user-123/avatar.webp');
  assert.strictEqual(avatarObjectPath(''), '', 'Sin usuario no hay ruta de foto');
  assert.deepStrictEqual(
    resolveAvatar({ avatarUrl: 'data:image/webp;base64,AAAA' }),
    { type: 'photo', value: 'data:image/webp;base64,AAAA' },
    'La foto local de la demo debe poder mostrarse'
  );

  // Correo: validación y mensajes de error
  const emailOk = validateEmailChange('ana@correo.com', '  NUEVA@Correo.com ');
  assert.strictEqual(emailOk.isValid, true, 'Un correo nuevo válido debe aceptarse');
  assert.strictEqual(emailOk.value, 'nueva@correo.com', 'El correo debe normalizarse');
  assert.strictEqual(
    validateEmailChange('ana@correo.com', 'ana@correo.com').isValid,
    false,
    'El mismo correo actual debe rechazarse'
  );
  assert.strictEqual(
    validateEmailChange('ana@correo.com', 'correo-malo').isValid,
    false,
    'Un correo con formato inválido debe rechazarse'
  );
  assert.ok(
    emailUpdateErrorMessage({ message: 'A user with this email address has already been registered' })
      .toLowerCase()
      .includes('registrado'),
    'El error de correo ya registrado debe traducirse'
  );

  // Tema: validación y resolución
  assert.strictEqual(isValidTheme('dark'), true);
  assert.strictEqual(isValidTheme('midnight'), false, 'Un tema desconocido debe rechazarse');
  assert.strictEqual(resolveEffectiveTheme('system', true), 'dark');
  assert.strictEqual(resolveEffectiveTheme('system', false), 'light');
  assert.strictEqual(resolveEffectiveTheme('dark', false), 'dark');
  assert.strictEqual(resolveTheme({ user_metadata: { theme: 'dark' } }), 'dark');
  assert.strictEqual(resolveTheme({ user_metadata: {} }), 'light');

  console.log('✓ Prueba 11 superada: Foto de perfil, cambio de correo y tema');
}

// 12. Preferencias de interfaz y modo discreto
{
  assert.deepStrictEqual(normalizeInterfacePrefs(null), DEFAULT_INTERFACE_PREFS);
  const resolved = resolveInterfacePrefs({
    user_metadata: { discreet_mode: true, show_summary_charts: false },
  });
  assert.strictEqual(resolved.discreetMode, true);
  assert.strictEqual(resolved.showSummaryCharts, false);
  assert.strictEqual(resolved.dailyReminder, false, 'El recordatorio inicia apagado');
  assert.strictEqual(resolved.showSummaryHormiga, true, 'El consejo inicia visible');
  assert.deepStrictEqual(interfacePrefsToMetadata(resolved), {
    discreet_mode: true,
    daily_reminder: false,
    show_summary_hormiga: true,
    show_summary_fijos: true,
    show_summary_charts: false,
    large_text: false,
    reduce_motion: false,
    date_format: 'short',
  });
  const accessible = resolveInterfacePrefs({
    user_metadata: {
      large_text: true,
      reduce_motion: true,
      date_format: 'numeric',
    },
  });
  assert.strictEqual(accessible.largeText, true);
  assert.strictEqual(accessible.reduceMotion, true);
  assert.strictEqual(accessible.dateFormat, 'numeric');
  assert.strictEqual(
    normalizeInterfacePrefs({ dateFormat: 'invalido' }).dateFormat,
    'short'
  );
  assert.strictEqual(
    areInterfacePrefsEqual(resolved, { ...resolved, extra: 'ignorado' }),
    true
  );
  assert.strictEqual(
    areInterfacePrefsEqual(resolved, { ...resolved, discreetMode: false }),
    false
  );

  setAmountsHidden(true);
  assert.strictEqual(formatCOP(1234567), '$ ••••••', 'El modo discreto oculta montos');
  setAmountsHidden(false);
  assert.ok(formatCOP(1234567).includes('1.234.567'), 'Al revelar vuelve el formato COP');

  console.log('✓ Prueba 12 superada: Preferencias de interfaz y modo discreto');
}

// 13. Formato de fecha, exportación CSV y accesibilidad visual
{
  assert.strictEqual(formatDateWithStyle('2026-12-17', 'short'), '17 dic 2026');
  assert.strictEqual(formatDateWithStyle('2026-12-17', 'numeric'), '17/12/2026');
  assert.strictEqual(formatDateWithStyle('', 'short'), '');
  setDateFormatStyle('numeric');
  assert.strictEqual(formatDate('2026-12-17'), '17/12/2026');
  setDateFormatStyle('short');
  assert.strictEqual(formatDate('2026-12-17'), '17 dic 2026');

  assert.strictEqual(csvEscape('Hola "mundo"; x'), '"Hola ""mundo""; x"');
  assert.strictEqual(csvEscape('=SUM(A1:A2)'), '"\'=SUM(A1:A2)"');
  const csv = transactionsToCsv([
    {
      transaction_date: '2026-12-17',
      type: 'expense',
      category: 'hormiga',
      description: 'Café "tinto"',
      amount: '4500',
    },
    {
      transaction_date: '2026-12-16',
      type: 'income',
      category: null,
      description: 'Nómina',
      amount: 2500000,
    },
  ]);
  assert.ok(csv.startsWith('\uFEFF"Fecha";"Tipo";"Categoría";"Descripción";"Monto (COP)"'));
  assert.ok(csv.includes('"2026-12-17";"Gasto";"Gasto Hormiga";"Café ""tinto""";"4500.00"'));
  assert.ok(csv.includes('"2026-12-16";"Ingreso";"Ingreso";"Nómina";"2500000.00"'));
  assert.strictEqual(
    buildCsvFilename(new Date(2026, 11, 5)),
    'pocketcontrol-movimientos-2026-12-05.csv'
  );

  const classes = new Set();
  const fakeDoc = {
    documentElement: {
      classList: {
        toggle(name, force) {
          if (force) classes.add(name);
          else classes.delete(name);
        },
      },
    },
  };
  applyAccessibility({ largeText: true, reduceMotion: true }, fakeDoc);
  assert.ok(classes.has('pc-large-text'));
  assert.ok(classes.has('pc-reduce-motion'));
  assert.strictEqual(areAnimationsReduced(), true);
  assert.strictEqual(getScrollBehavior(), 'auto');
  applyAccessibility({ largeText: false, reduceMotion: false }, fakeDoc);
  assert.strictEqual(classes.size, 0);
  assert.strictEqual(areAnimationsReduced(), false);
  assert.strictEqual(getScrollBehavior(), 'smooth');

  console.log('✓ Prueba 13 superada: Formato de fecha, exportación CSV y accesibilidad');
}

console.log('--- TODAS LAS PRUEBAS UNITARIAS PASARON EXITOSAMENTE ---');
