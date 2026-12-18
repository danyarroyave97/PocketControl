# TAREAS.md --- Plan de trabajo de PocketControl

Estados: `[ ]` pendiente · `[-]` en progreso · `[x]` completada. No
marcar tareas completadas sin ejecutar las pruebas correspondientes.

## Fase 0 --- Preparación y decisiones

-   [x] **P0** Revisar `README.md`, `AGENTS.md`, `DESIGN.md`,
    `REQUISITOS.md` y `DATABASE.md`.
-   [x] **P0** Confirmar alcance del MVP y supuestos configurables.
-   [x] **P0** Crear repositorio Git y proyecto React + Vite +
    JavaScript.
-   [x] **P1** Definir estructura de carpetas y convenciones.

**Criterio de salida:** Proyecto Vite configurado, arquitectura desacoplada y documentación verificada consistente.

## Fase 1 --- Supabase y seguridad

-   [x] **P0** Configurar `.env.example`, `.env.local` y `.gitignore`.
-   [x] **P0** Crear cliente Supabase centralizado (`src/lib/supabaseClient.js`).
-   [x] **P0** Crear migración inicial de `transactions` (`supabase/migrations/0001_schema.sql`).
-   [x] **P0** Habilitar RLS y crear políticas por usuario (`supabase/migrations/0002_security.sql`).
-   [x] **P0** Probar restricciones de monto, tipo, descripción y categoría (`test/financialCalculations.test.js`).
-   [x] **P0** Documentar aislamiento con dos usuarios diferentes y consultas de verificación (`supabase/README_SQL.md`).
-   [x] **P1** Documentar URLs permitidas y ajustes de Auth en `README.md` y `supabase/README_SQL.md`.

**Criterio de salida:** persistencia funcional, RLS estricto configurado y ningún usuario puede acceder a movimientos ajenos.

## Fase 2 --- Autenticación

-   [x] **P0** Crear pantalla de registro (`src/pages/AuthPage.jsx`).
-   [x] **P0** Crear pantalla de inicio de sesión (`src/pages/AuthPage.jsx`).
-   [x] **P0** Implementar cierre de sesión (`src/components/Navbar.jsx` y `authService.js`).
-   [x] **P0** Mantener y recuperar sesión al recargar (`src/App.jsx`).
-   [x] **P1** Implementar recuperación de contraseña (`src/pages/AuthPage.jsx` y `authService.resetPassword`).
-   [x] **P0** Proteger las rutas privadas (aislamiento en `src/App.jsx`).
-   [x] **P1** Implementar inicio de sesión con proveedores OAuth (Google y GitHub en `authService.js` y `AuthPage.jsx`).
-   [x] **P1** Implementar barra de navegación inferior móvil (`src/components/BottomNav.jsx`) y diseño adaptativo en todas las vistas.

**Pruebas:** Registro, acceso, sesión persistente, cierre de sesión y protección de vistas sin sesión.

## Fase 3 --- Diseño base y componentes

-   [x] **P1** Definir tokens CSS de color, tipografía, espaciado y bordes (`src/styles/variables.css`).
-   [x] **P1** Crear estructura responsive del dashboard (`src/styles/global.css` y `DashboardPage.module.css`).
-   [x] **P1** Crear componentes de botones, campos, tarjetas y alertas (`FinancialSummary`, `Alert`, `Navbar`).
-   [x] **P1** Crear formato COP y utilidades de fecha (`src/utils/formatters.js`).
-   [x] **P1** Revisar navegación por teclado y contraste.

**Criterio de salida:** componentes reutilizables alineados con `DESIGN.md`.

## Fase 4 --- Movimientos (CRUD)

-   [x] **P0** Crear servicio de consulta de movimientos (`src/services/transactionService.js`).
-   [x] **P0** Crear formulario de ingreso (`src/components/TransactionForm.jsx`).
-   [x] **P0** Crear formulario de gasto con categoría obligatoria (`src/components/TransactionForm.jsx`).
-   [x] **P0** Implementar validación frontend (`src/utils/financialCalculations.js`).
-   [x] **P0** Guardar movimientos en Supabase (`transactionService.createTransaction`).
-   [x] **P0** Listar movimientos del usuario (`src/components/TransactionList.jsx`).
-   [x] **P0** Editar movimientos propios (`transactionService.updateTransaction`).
-   [x] **P0** Eliminar movimientos con confirmación (`transactionService.deleteTransaction`).
-   [x] **P1** Manejar errores de red y restricciones de base de datos.
-   [x] **P1** Implementar estados vacíos y de carga.

**Pruebas:** CRUD completo, persistencia tras recarga y validaciones críticas ejecutadas en suite de pruebas.

## Fase 5 --- Balance, filtros y gráficos

-   [x] **P0** Implementar función pura para sumar ingresos (`calculateTotalIncome`).
-   [x] **P0** Implementar función pura para sumar gastos (`calculateTotalExpense`).
-   [x] **P0** Calcular balance como ingresos menos gastos (`calculateBalance`).
-   [x] **P0** Aplicar periodo predeterminado del mes actual (`getCurrentMonthRange`).
-   [x] **P0** Implementar filtros por tipo, categoría y rango de fechas (`MovimientosView.jsx` y `filterTransactions`).
-   [x] **P0** Mostrar alerta visual y textual para balance negativo (`Alert` en `DashboardPage.jsx`).
-   [x] **P1** Crear gráfico de ingresos frente a gastos (`ChartOverview.jsx`).
-   [x] **P1** Crear gráfico de gastos por categoría (`ChartOverview.jsx`).
-   [x] **P1** Comprobar consistencia de cifras entre filtros, tarjetas y gráficos.

**Pruebas:** Conjunto sin movimientos, solo ingresos, solo gastos, balance cero, balance negativo y filtros combinados.

## Fase 6 --- QA, accesibilidad y seguridad

-   [x] **P0** Ejecutar pruebas de validaciones de formulario.
-   [x] **P0** Ejecutar pruebas de reglas financieras en test unitario (`test/financialCalculations.test.js`).
-   [x] **P0** Verificar que no haya secretos en el bundle ni en Git (solo `VITE_SUPABASE_ANON_KEY`, `.env.local` en `.gitignore`).
-   [x] **P0** Verificar que rutas privadas no filtren datos (protección en cliente + RLS en base de datos).
-   [x] **P1** Probar móvil, tablet y escritorio (CSS Grid + Flexbox responsive).
-   [x] **P1** Probar teclado, foco, etiquetas y mensajes de error (WCAG AA, etiquetas vinculadas, aria-invalid).
-   [x] **P1** Revisar estados de carga, error, vacío y éxito.
-   [x] **P0** Ejecutar `npm run build` en el entorno local del usuario (2026-11-06: compila en 5,5 s; queda advertencia de chunk >500 kB).

## Fase 7 --- Despliegue

-   [ ] **P0** Preparar repositorio remoto.
-   [x] **P0** Configurar redirects SPA (`public/_redirects`).
-   [x] **P0** Registrar variables de entorno en Netlify (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
-   [x] **P0** Registrar dominio de producción en Supabase Auth.
-   [x] **P0** Desplegar y probar en producción.
-   [x] **P1** Actualizar `README.md` con URLs finales.

**Evidencia (2026-11-11):** la app quedó publicada en <https://pocketcontrol97.netlify.app>. Verificación de la página cargada en el navegador (2026-11-11): `document.title = "PocketControl - Mi Plata"`, la pantalla de registro/inicio de sesión se renderiza completa (logo, botones Google/GitHub y formulario de correo), Tailwind compilado aplicado (sin `cdn.tailwindcss.com`), fuentes e iconos cargando (`Material Symbols Outlined` detectada) y fondo propio `#faf8ff`. El usuario confirmó que el correo de restablecimiento de contraseña llega en producción y que puede crear y editar movimientos reflejándose en Supabase; las URLs de Supabase Auth (Site URL/Redirect URLs) quedaron registradas en el primer despliegue y siguen válidas tras el re-despliegue al mismo dominio. `README.md` actualizado con la URL de producción. Queda sin marcar «Preparar repositorio remoto»: no hay evidencia aún de que exista un repositorio remoto (el despliegue se hizo subiendo `dist`); si el usuario confirma uno (GitHub/GitLab conectado a Netlify), se marcará.

## Fase 8 --- Correcciones post-QA

-   [x] **P0** Reparar instalación de dependencias (`node_modules` y `package-lock.json` corruptos) con `npm install`; `npm run dev` y `npm run build` funcionan.
-   [x] **P0** Calcular los indicadores del panel con el mes calendario actual (`getCurrentMonthRange` + `filterTransactions`).
-   [x] **P0** Paginar `transactionService.getTransactions` de 1.000 en 1.000 para no truncar totales.
-   [x] **P0** Alinear la regla de categorías de ingreso con la documentación (`0006_income_category_strict.sql`, validación y pruebas).
-   [x] **P0** Añadir rango de fechas personalizado y coherencia entre filtros, lista y tarjetas en `MovimientosView`.
-   [x] **P1** Mostrar estado de error persistente con botón «Reintentar» cuando falla la carga.
-   [x] **P1** Sanear la exportación CSV (escape de celdas y neutralización de fórmulas).
-   [x] **P1** Asociar etiquetas y mensajes de error en autenticación y formulario de movimiento; `aria-live` en toasts y carga.
-   [x] **P1** Corregir clases Tailwind inexistentes (`shadow-xs`, `w-13`, `duration-250`, `scale-98`, `backdrop-blur-xs`, `xs:`).
-   [x] **P1** Mostrar «Sin categoría» en gastos antiguos sin categoría y avisar en Reportes cuánto dinero queda sin clasificar.
-   [x] **P1** Hacer que `0006_income_category_strict.sql` no falle si existen gastos antiguos inválidos: crea la restricción como `NOT VALID` y deja instrucciones para validarla.
-   [x] **P1** Corregir el saldo proyectado al editar (no descontar dos veces el movimiento original) y conservar los decimales del monto.

**Evidencia:** `node test/financialCalculations.test.js` (5 pruebas, todas pasan), `npm run build` correcto (5,7 s; advierte chunk >500 kB) y pruebas manuales con una sesión real de Supabase (8 movimientos): panel, búsqueda, filtros por tipo/categoría/fechas, resumen, exportación CSV, reportes, validaciones del formulario, edición/cancelación y confirmación de borrado; sin errores de consola (2026-11-06).

## Fase 9 --- Normalización del tipo de movimiento

-   [x] **P0** Crear `0007_transaction_types.sql`: catálogo `public.transaction_types(id smallint, code, name)` con IDs `1` ingreso y `2` gasto.
-   [x] **P0** Migrar `transactions.type` a `transactions.type_id` (FK numérica), con `NOT NULL`, `ON UPDATE CASCADE` y `ON DELETE RESTRICT`, y eliminar la columna antigua.
-   [x] **P0** Mover la regla de categorías al trigger `validate_transaction_category_before_write`, que valida según el `code` del tipo y no según IDs hardcodeados.
-   [x] **P0** Activar RLS en `transaction_types` con lectura para usuarios autenticados y sin permisos de escritura desde el cliente.
-   [x] **P0** Adaptar `transactionService` para leer `transaction_types(code)` y traducirlo a `type`, y para enviar `type_id` en create/update.
-   [x] **P1** Actualizar `DATABASE.md`, `supabase/README_SQL.md` y `README.md` con el nuevo modelo y el rango `0001`–`0007`.
-   [x] **P0** Aplicar `supabase/migrations/0007_transaction_types.sql` en el proyecto real de Supabase (aplicada; el usuario confirmó el 2026-11-06 que quedó funcional y volvió a confirmar el 2026-11-11 que la base de datos funciona correctamente con la app).
-   [x] **P0** Tras aplicar `0007`, reiniciar la app y verificar panel, movimientos, reportes y CRUD con datos reales (verificado por el usuario: la creación y edición de movimientos desde la app se reflejan en Supabase, 2026-11-11).
-   [x] **P0** Verificar en base de datos que el trigger rechaza ingresos con categoría de gasto y con categoría de ingreso cruzada, gastos sin categoría, `type_id` inexistente, y acepta los casos válidos (ejecutado el 2026-11-11 en el SQL Editor de Supabase: 7 pruebas de control positivo/negativo, todas con el resultado esperado; la tabla temporal `resultados_fase9` recogió los resultados y las filas de prueba se borraron solas al terminar).

**Evidencia:** `node test/financialCalculations.test.js` (5 pruebas, todas pasan) y `npm run build` correcto (2026-11-06); aplicación y funcionamiento verificados por el usuario contra la base de datos real (creación y reescritura de movimientos reflejados en Supabase, 2026-11-11); prueba del trigger ejecutada contra producción vía SQL Editor (2026-11-11): ingresos con categoría de gasto rechazados, gastos sin categoría rechazados, gasto con categoría de ingreso rechazado, `type_id` inexistente rechazado, y gasto con categoría válida, ingreso con categoría de ingreso e ingreso sin categoría aceptados. Fase 9 verificada por completo.

## Fase 10 --- Reactivación de categorías de ingreso

-   [x] **P0** Crear `0008_income_categories_reactivation.sql`: amplía `transactions_category_values_check` para aceptar `nomina`, `ocasional`, `negocio`, `rendimiento` y `otro`, y actualiza el trigger `validate_transaction_category`.
-   [x] **P0** Añadir `ALLOWED_INCOME_CATEGORIES` en `financialCalculations.js`, permitir ingreso sin categoría o con categoría válida, y rechazar categorías de gasto en ingresos.
-   [x] **P0** Mostrar el selector de categoría también para ingresos (opcional, con «Sin categoría») en `NuevoRegistroView.jsx`, incluyendo edición y resumen.
-   [x] **P1** Mostrar badges de ingresos con categoría en `MovimientosView.jsx`, agrupar el filtro por tipo (Gastos/Ingresos) y permitir filtrar por categoría de ingreso.
-   [x] **P1** Mostrar iconos/etiquetas por categoría de ingreso en `PanelPrincipalView.jsx`.
-   [x] **P1** Actualizar `test/financialCalculations.test.js`, `DATABASE.md`, `README.md`, `supabase/README_SQL.md` y `REQUISITOS.md` (§5.7) con la regla reactivada.
-   [x] **P0** Aplicar `supabase/migrations/0008_income_categories_reactivation.sql` en Supabase y verificar CRUD, filtros y trigger con datos reales (aplicada y funcional; verificado por el usuario de punta a punta contra Supabase, 2026-11-11: alta y edición de movimientos reflejados en la base).

**Evidencia:** `node test/financialCalculations.test.js` (5 pruebas, todas pasan) y `npm run build` correcto (2026-11-06); aplicación y funcionamiento verificados por el usuario contra la base de datos real (2026-11-11). La prueba negativa del trigger se deja abierta en la Fase 9.

## Fase 11 --- Normalización de categorías de movimiento

-   [x] **P0** Crear `0009_transaction_categories.sql`: catálogo `public.transaction_categories(id smallint, code, name, type_id)` con IDs `1`–`4` para gastos y `5`–`9` para ingresos.
-   [x] **P0** Migrar `transactions.category` a `transactions.category_id` (FK numérica), con `ON UPDATE CASCADE` y `ON DELETE RESTRICT`, y eliminar la columna antigua.
-   [x] **P0** Actualizar el trigger `validate_transaction_category_before_write` para validar que la categoría pertenezca al mismo `type_id` del movimiento.
-   [x] **P0** Activar RLS en `transaction_categories` con lectura para usuarios autenticados y sin permisos de escritura desde el cliente.
-   [x] **P0** Adaptar `transactionService` para leer `transaction_categories(code)`, traducirlo a `category` y enviar `category_id` en create/update.
-   [x] **P1** Actualizar `DATABASE.md`, `supabase/README_SQL.md` y `README.md` con el nuevo modelo y el rango `0001`–`0009`.
-   [x] **P0** Aplicar `supabase/migrations/0009_transaction_categories.sql` en Supabase y verificar CRUD, filtros y trigger con datos reales (aplicada y funcional; verificado por el usuario de punta a punta contra Supabase, 2026-11-11: alta y edición de movimientos reflejados en la base).

**Evidencia:** `node test/financialCalculations.test.js` (5 pruebas, todas pasan) y `npm run build` correcto (2026-11-06); aplicación y funcionamiento verificados por el usuario contra la base de datos real (2026-11-11). La prueba negativa del trigger se deja abierta en la Fase 9.

## Fase 12 --- Parche post-despliegue (móvil y saldo)

-   [x] **P0** Compilar Tailwind en el build (`tailwind.config.js`, `postcss.config.js`, `src/styles/global.css`) y retirar el CDN de index.html, para que la app no quede sin estilos cuando falla cdn.tailwindcss.com.
-   [x] **P0** Rehacer el encabezado móvil: el chip del mes se abrevia como `Nov 2026` (sin puntos suspensivos y sin superponerse con el botón), el botón conserva el texto `+ Anotar` / `+ Anotar Movimiento` y se ajustan tamaños del logo, avatar y botón en pantallas pequeñas.
-   [x] **P0** Mostrar en la tarjeta «Dinero Disponible» el saldo acumulado de todos los movimientos (antes solo el mes actual) y añadir debajo el balance del mes en curso, abreviado en móvil (`Balance de Nov 2026: $ X`), para que un ingreso con fecha de otro mes sí cuente.
-   [x] **P1** Actualizar README.md (estilos) y REQUISITOS.md (§9) con el nuevo cálculo del panel.

**Evidencia (2026-11-11):** `npm install` en copia sobre SSD (140 paquetes, 42 s; `F:` es una unidad USB y bloquea la extracción de `node_modules`), `node test/financialCalculations.test.js` (5/5) y `npm run build` final correcto (8,22 s; CSS Tailwind 42,06 kB, JS 626,38 kB, solo advertencia de chunk >500 kB). `dist` copiado a `F:`: `index.html` sin `cdn.tailwindcss.com` y CSS propio en `dist/assets/`. Verificación responsive automatizada a 320/360/414 px: `Nov 2026`, `+ Anotar` y balance `Balance de Nov 2026: $ 470.500` en una línea, sin solapamientos ni scroll horizontal. En 1024/1280/1440 px se restauró el comportamiento original de escritorio: chip `Noviembre de 2026`, botón `+ Anotar Movimiento`, badge `🇨🇴 Pesos Colombianos (COP)` completo (sin truncar) y tarjeta verde en fila desde `sm`, sin cambios de escritorio distintos a los previos al parche. También se eliminaron del build los archivos temporales del arnés de pruebas para que no aporten clases al CSS de producción. Pruebas de CRUD/sesión real verificadas por el usuario contra la base de datos real (2026-11-11): alta y edición de movimientos se reflejan en Supabase.

## Fase 13 --- Legibilidad de cifras y títulos en móvil

-   [x] **P0** Mostrar todas las cifras COP sin decimales desde `formatCOP`: en Colombia no se usan centavos y los montos ocupan menos espacio. La base de datos conserva `NUMERIC(14,2)` y la validación de hasta dos decimales; solo cambia la presentación.
-   [x] **P0** Priorizar los títulos de los movimientos en pantallas pequeñas: en el panel, el monto baja debajo del título en móvil y la descripción admite hasta dos líneas; en el listado de movimientos se oculta la etiqueta «Registrado» en móvil y el título puede ocupar dos líneas. En escritorio se mantiene el diseño anterior.
-   [x] **P1** Actualizar README.md (estilos) y REQUISITOS.md (§9) con el formato sin decimales y la regla de títulos móviles.

**Evidencia (2026-11-11):** prueba nueva `✓ Prueba 6 superada: Formato COP sin decimales` (6/6 en total) y verificación automatizada a 320/360/414 px: todos los títulos de «Tus últimos movimientos» y del listado se muestran completos en una línea (o hasta dos sin recorte), sin scroll horizontal; montos como `$ 3.200.000` y `$ 470.500`, sin `,00`. En 1280 px el panel y la lista conservan el comportamiento de escritorio.

## Fase 14 --- Chip del mes y botón de anotar en móvil

-   [x] **P1** Abreviar el año en el chip del mes en móvil: `Nov 26` en lugar de `Nov 2026`, y aumentar la separación respecto al botón de anotar (`gap-3` en el encabezado).
-   [x] **P1** Quitar el `+` redundante del texto de los botones que ya muestran el icono `add_circle`: el encabezado queda con `Anotar` (móvil) / `Anotar Movimiento` (escritorio), y se aplica la misma regla a los botones de la tarjeta principal y del listado de movimientos. Los botones de estado vacío sin icono conservan su `+`.
-   [x] **P1** Centralizar la etiqueta corta del mes en `getShortMonthLabel` (`src/utils/formatters.js`) en lugar de duplicarla en `Header.jsx` y `PanelPrincipalView.jsx`.
-   [x] **P1** Actualizar README.md (estilos) con la nueva etiqueta y la regla del icono `add_circle`.

**Evidencia (2026-11-11):** `node test/financialCalculations.test.js` → 7/7 (`✓ Prueba 7 superada: Etiqueta corta del mes (Nov 26)`). `npm run build` correcto (8,73 s; CSS 42,24 kB, JS 626,36 kB — solo advertencia de chunk >500 kB); bundle `index-CI3hNUpH.js` contiene la lógica de año de dos cifras (`slice(-2)`). Medición automatizada en el encabezado: a 320 px el chip muestra `Nov 26`, el botón `add_circle` + `Anotar`, la separación chip→botón es de 26 px (antes ~8 px) y el avatar termina en 312 px, dentro de los 320 px; a 360 px la separación es 66 px y a 414 px es 101 px; sin scroll horizontal (`scrollWidth === clientWidth`). La línea de balance móvil muestra `Balance de Nov 26: $ 470.500`. En 1280 px no cambia nada: chip `Noviembre de 2026`, botón `add_circle` + `Anotar Movimiento` y balance `Balance de Noviembre de 2026: $ 470.500 COP`. `dist` copiado a `F:` y arnés de pruebas eliminado.

## Fase 15 --- Textos largos que se encogen en una sola línea

-   [x] **P1** Evitar que el saludo `¡Hola, …!` de la tarjeta principal se parta en dos líneas o se recorte: crear el hook `useFitText` (`src/hooks/useFitText.js`) que mide el ancho real del texto con `Range.getBoundingClientRect()` y reduce la letra por pasos hasta que quepa, con un mínimo (`minScale`) y `truncate` solo como último recurso.
-   [x] **P1** Aplicar la misma regla a la línea de balance del mes: se parte del tamaño de las clases y se reduce hasta que quepa; por debajo de `xl` usa la etiqueta corta (`Balance de Nov 26: $ X`) y desde `xl` muestra el mes completo con `COP`.
-   [x] **P1** Ajustar los puntos de quiebre para evitar rejillas apretadas en tablet: la fila del saludo pasa a `md`, la fila de la tarjeta verde a `lg`, las rejillas de tres columnas (panel, movimientos y reportes) a `xl` y el badge «Pesos Colombianos (COP)» del encabezado a `lg`, de modo que el chip del mes completo nunca se recorte a 768 px.
-   [x] **P1** Impedir que las cifras se dividan a mitad de número: los montos usan `whitespace-nowrap` (se retira `break-words`) y conservan la línea completa en cualquier ancho.
-   [x] **P1** Documentar el hook y los breakpoints en README.md (estilos).

**Evidencia (2026-11-11):** `node test/financialCalculations.test.js` → 7/7. `npm run build` correcto (8,74 s; CSS 42,60 kB, JS 627,66 kB — solo advertencia de chunk >500 kB); artefactos `index-HZYRFDKL.css` e `index-Db8Y05SG.js`, sin `cdn.tailwindcss.com` en `dist/index.html`, y `dist` copiado a `F:`. Medición automatizada en 320/360/390/414/480/600/640/700/768/900/1024/1280/1440 px: el saludo queda siempre en una línea y sin recorte, con 23 px a 320, 24 px entre 360 y 600, 30 px a 640 y 700, 31–32 px a 768 y 1024, y 36 px desde 1280; la línea de balance también queda en una sola línea y sin recorte (`Balance de Nov 26: $ 3.572.500` por debajo de `xl`; `Balance de Noviembre de 2026: $ 3.572.500 COP` desde `xl`), con 11 px en móvil y 14 px desde 768. En todos los anchos `document.documentElement.scrollWidth === window.innerWidth` (sin scroll horizontal) y ningún monto se parte. La causa del problema era que `break-words` partía la frase y que las rejillas de tres columnas se activaban desde `lg`; ambas se corrigieron con el hook y con los breakpoints `xl`/`lg` descritos.

## Fase 16 --- Margen lateral del contenido en móvil

-   [x] **P2** Dar al contenido principal (títulos, tarjetas y listas) un margen horizontal de 20 px en móvil (`px-5`) en lugar de 12 px (`px-3`), para que no quede pegado al borde izquierdo. Desde `sm` se mantiene `px-6` y en escritorio `lg:px-8`; las demás versiones no cambian.

**Evidencia (2026-11-11):** `node test/financialCalculations.test.js` → 7/7 y `npm run build` correcto (7,66 s; CSS 42,60 kB, JS 627,66 kB — solo advertencia de chunk >500 kB); artefactos `index-HZYRFDKL.css` e `index-Dm6B_tCV.js`, sin `cdn.tailwindcss.com`, y `dist` copiado a `F:`. Verificación automatizada en 320/360/390 px con datos de ejemplo (las cuatro vistas): los títulos y las tarjetas tienen 20 px de margen, el saludo sigue en una línea (21 px a 320, 24 px a 360 y 390), el balance del mes cabe en una línea (`Balance de Nov 26: $ 2.504.200`) y no hay `docOverflow` positivo (queda en −20: nada se sale). Tablet y escritorio conservan exactamente `px-6`/`lg:px-8`.

## Fase 17 --- Filtros que envuelven y fondo parejo en móvil

-   [x] **P1** Corregir la causa raíz del contenido pegado al borde izquierdo: `pl-0` (pensado para el espacio del sidebar) anulaba el margen izquierdo de `px-5`, dejando solo el derecho. Se retiró `pl-0` del contenedor principal; `lg:pl-72` conserva el margen del sidebar en escritorio.
-   [x] **P2** Cambiar las píldoras de filtro de Movimientos de deslizamiento horizontal (`overflow-x-auto` en móvil) a `flex-wrap`, de modo que todas sean visibles sin deslizar; desde `sm` se conserva el comportamiento anterior (`sm:overflow-x-auto`).
-   [x] **P2** Tomar en el `html` el mismo color de fondo (`#faf8ff`, token `surface`) que el cuerpo, para que nunca quede una franja de color por defecto en el margen derecho cuando el navegador muestra scrollbar clásica.
-   [x] **P2** Repartir en móvil (`max-width: 639.98px`) el espacio reservado para la barra de desplazamiento en ambos lados (`scrollbar-gutter: stable both-edges`): el contenido queda centrado con el mismo margen a izquierda y derecha incluso con scrollbar clásica. En overlay (celular) no tiene efecto; en escritorio no se aplica.

**Evidencia (2026-11-11):** `node test/financialCalculations.test.js` → 7/7 y `npm run build` correcto (8,45 s; CSS 42,68 kB, JS 627,69 kB — solo advertencia de chunk >500 kB); artefactos `index-B4yjpoIZ.css` e `index-BDO1srOS.js`, sin `cdn.tailwindcss.com`, y `dist` copiado a `F:`. Medición en contexto con scrollbar clásica (320/360/390 px): `main` queda con 20 px a cada lado y las tarjetas/títulos con 40 px a cada lado, simétricos; el saludo sigue en una línea, y en 320/360/390 px `documentElement.scrollWidth === window.innerWidth` (sin desborde). Causa raíz confirmada midiendo `main.paddingLeft = 0px` (antes, pese a `px-5`, `pl-0` ganaba por el orden de las utilidades); tras retirarlo, los márgenes son idénticos a ambos lados. Tablet y escritorio sin cambios.

## Fase 18 --- Márgenes laterales de móvil reducidos a la mitad

-   [x] **P2** Reducir el margen lateral del contenido principal en móvil de 20 px (`px-5`) a 10 px (`px-2.5`), manteniendo la simetría a ambos lados; desde `sm` se conservan `px-6` (tablet) y `lg:px-8` (escritorio).

**Evidencia (2026-11-11):** `node test/financialCalculations.test.js` → 7/7 y `npm run build` correcto (8,56 s; CSS 42,68 kB, JS 627,69 kB — solo advertencia de chunk >500 kB); artefactos `index-B4yjpoIZ.css` e `index-DpCcEfv3.js`, sin `cdn.tailwindcss.com`, y `dist` copiado a `F:`. Medición en contexto con scrollbar clásica (360 px): `main` con 10 px de relleno a cada lado y el contenedor de la vista con 30 px a cada lado, simétrico; en celular sin scrollbar, 10 px a cada lado. Tablet y escritorio sin cambios.

## Fase 19 --- Barra inferior fija al borde real de la pantalla (móvil)

-   [x] **P1** Eliminar definitivamente el espacio bajo la barra de navegación inferior en móviles con barra de gestos de Android Chrome, **solo en móvil (<640 px)**: la solución definitiva no podía ser `fixed` + rellenos, sino una arquitectura de carcasa a pantalla completa — `viewport-fit=cover` y `theme-color` en `index.html`, `.app-viewport` con `height: 100dvh` (respaldo `100vh`), contenido en `.app-main` con `overflow-y: auto` y la barra inferior en flujo normal (`relative` en móvil; `sm:fixed` desde 640 px), sin `position: fixed` en móvil. Así, no existe variación de viewport capaz de separar la barra del borde físico. Tablet y escritorio conservan exactamente el comportamiento anterior.
-   [x] **P2** Mantener un relleno inferior seguro en la barra (`pb` con `env(safe-area-inset-bottom)` limitado a 2,25 rem) por si se muestra en dispositivos con indicador de iPhone.
-   [x] **P2** Documentar en README.md (estilos) el comportamiento de la barra inferior y su alcance móvil.

**Evidencia (2026-11-11):** `node test/financialCalculations.test.js` → 7/7 y `npm run build` correcto (10,74 s; CSS 43,42 kB, JS 627,82 kB — solo advertencia de chunk >500 kB); artefactos `index-BBdazDUS.css` e `index-BQecyFGb.js`. Mediciones: en viewport de 360 px, `.app-viewport` ocupa el 100 % (`overflow: hidden`), `main` termina donde empieza la barra, la barra inferior se dibuja de 632 a 700 px — pegada al borde — en flujo normal; en viewport de 768 px (tablet), la app vuelve al comportamiento anterior: `.app-viewport` con el contenido natural (altura 2174 px), scroll de ventana y barra inferior `fixed` al fondo de la ventana (552–620 px). Tablet y escritorio sin cambios. La verificación visual final la hace el usuario en su celular tras re-desplegar `dist/`.

## Fase 20 --- Preparación del repositorio público

-   [x] **P1** Auditar la raíz y las carpetas del proyecto: no se encontraron archivos `*copia*`, `*old*`, `*backup*` ni logs sueltos; `dist/` es un artefacto generado y `stitch/` contenía mockups de diseño no referenciados por la app.
-   [x] **P1** Eliminar `stitch/` (17 archivos, 2,87 MB) con aprobación del usuario; no había rutas que actualizar porque ningún archivo de `src/` lo importaba.
-   [x] **P0** Actualizar `.gitignore` para excluir dependencias, builds, variables de entorno, logs, archivos del sistema operativo y editores, manteniendo `.env.example` versionado.
-   [x] **P0** Reescribir `README.md` en español con demo, funcionalidades, tecnologías, estructura, instalación local, configuración de Supabase, scripts, despliegue en Netlify, seguridad y documentación.
-   [x] **P0** Inicializar el repositorio local en la rama `main` y verificar que `.env.local`, `dist/` y `node_modules/` quedan ignorados por Git.
-   [x] **P1** Limitar el servidor de desarrollo a `localhost` por defecto (`host: 'localhost'`) y documentar `npm run dev -- --host` para pruebas en móviles de la misma red.
-   [ ] **P0** Crear el repositorio remoto en GitHub, configurar `origin` y ejecutar el primer `git push`.

**Evidencia (2026-12-02):** auditoría de credenciales sin hallazgos de `service_role`, claves privadas ni tokens; `.env.local` solo contiene la URL del proyecto y la clave pública `sb_publishable_…`, y está ignorado por `.gitignore`. `npm test` → 7/7 y `npm run build` correcto (9,81 s; CSS 43,42 kB, JS 627,82 kB — solo advertencia de chunk >500 kB). `npm audit` reporta 1 vulnerabilidad alta y 1 moderada en Vite 5 (dependencia de desarrollo); no afecta al bundle publicado, pero se recomienda planificar la actualización mayor de Vite. El servidor de desarrollo ya no se expone en la red local por defecto. Falta únicamente crear el remoto y publicar.

## Fase 21 --- Migración del despliegue a GitHub Pages

-   [x] **P0** Configurar `base: '/PocketControl/'` para el build y `vite preview` en `vite.config.js`, manteniendo `/` en el dev server.
-   [x] **P0** Incluir `import.meta.env.BASE_URL` en los `redirectTo` de OAuth y recuperación de contraseña (`src/services/authService.js`).
-   [x] **P0** Crear `.github/workflows/deploy.yml` con build, artifact y deploy a GitHub Pages, secretos de Supabase y `configure-pages` con `enablement: true`.
-   [x] **P0** Actualizar `README.md`, `AGENTS.md`, `REQUISITOS.md` y la nota de `AuthPage.jsx` con la nueva plataforma y URLs.
-   [x] **P0** Ejecutar `npm ci`, `npm test` (7/7) y `npm run build`; verificar `npm run preview` en `http://localhost:4173/PocketControl/` (HTML, JS y CSS con 200 y sin errores de consola).
-   [x] **P0** Registrar `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en **Settings → Secrets and variables → Actions**. Verificado el 2026-12-11: el bundle publicado contiene la URL del proyecto y la clave `sb_publishable_…`, lo que prueba que el workflow las inyectó.
-   [x] **P0** Registrar `https://danyarroyave97.github.io/PocketControl/` en **Authentication → URL Configuration** de Supabase (Site URL y Redirect URLs). Verificado el 2026-12-11 con una prueba real: el enlace del correo abrió la app publicada (no `localhost`) y mostró el formulario de nueva contraseña.
-   [x] **P0** Eliminar `netlify.toml` y `public/_redirects` (confirmado: no existen en el árbol de trabajo ni en Git).
-   [x] **P0** Hacer push a `main`, comprobar el workflow en **Actions** y que la URL publicada responda 200. Verificado el 2026-12-11: `bc166be` es la cabeza de `origin/main`, las dos ejecuciones de *Deploy to GitHub Pages* terminaron en `success` y `https://danyarroyave97.github.io/PocketControl/` responde 200 con el título `PocketControl - Mi Plata`.

**Evidencia (2026-12-11):** secretos, borrado de archivos de Netlify y push quedaron confirmados (bundle publicado con URL de Supabase y clave `sb_publishable_…`; `bc166be` en `origin/main`; workflow en verde; sitio en 200). Las Redirect URLs quedaron confirmadas por comportamiento el 2026-12-11 mediante el correo real (ver Fase 24).

## Fase 22 --- Accesos directos desde el resumen por categoría

-   [x] **P1** Convertir las cuatro tarjetas de categorías de gasto de `BalanceYReportesView` en botones que abren Movimientos con «Solo Gastos», la categoría tocada y el rango del mes en curso, de modo que la lista coincida con el monto que muestra la tarjeta.
-   [x] **P1** Mantener intacta la interfaz: no se añaden botones, textos visibles ni cambios de estilo; se conserva la fila, el icono, el título, el monto, el porcentaje y la barra.
-   [x] **P1** Limpiar el filtro heredado al navegar a Movimientos desde el menú lateral, la barra inferior o el panel, para no dejar filtros «pegados».
-   [x] **P1** Accesibilidad: la tarjeta es un `<button>` nativo (Tab + Enter/Espacio), con foco visible y texto `sr-only` «Ver los movimientos de esta categoría».
-   [x] **P1** Documentar la regla en `REQUISITOS.md` §4 (Módulo 3).
-   [x] **P2** Alinear la política de Node: `package.json` declara `engines.node: ">=20"` y `README.md` explica que `.nvmrc` fija la versión de CI (20) mientras Node 22/26 también están soportados. El equipo del usuario tiene Node 26.13.1 instalado con winget a nivel de sistema, por lo que no se reinstaló nada.

**Evidencia (2026-12-11):** `npm test` → 7/7 y `npm run build` correcto (9,40 s; CSS 43,93 kB, JS 628,49 kB — solo advertencia de chunk >500 kB). Prueba funcional en navegador con un arnés temporal (ya eliminado; el árbol de trabajo solo contiene los tres archivos de `src/`): al pulsar la tarjeta «4) Hormiga (Antojos y Salidas)» la vista cambió a Movimientos con la píldora «Solo Gastos» activa, la categoría `hormiga` seleccionada y el rango `2026-12-01`–`2026-12-31`; la lista mostró exactamente los 2 movimientos del mes («Mostrando 2 de 5 movimientos») y un total de $ 20.000, igual al monto de la tarjeta. Estilos medidos en el botón: fondo transparente, sin borde, `text-align: left`, ancho igual al contenedor y cursor `pointer`; sin errores de consola. La misma combinación de filtros se validó con una prueba de Node sobre `filterTransactions` (tarjeta 15.000 = filtro 15.000; sin el mes habría sumado 24.999, por eso se limita al periodo).

## Fase 23 --- Modo invitado para demos

-   [x] **P0** Crear `src/services/demoService.js`: movimientos de ejemplo (13, con las cuatro categorías de gasto, ingresos y el mes anterior), validación de datos guardados, IDs únicos y persistencia aislada en `localStorage` (datos) y `sessionStorage` (modo activo).
-   [x] **P0** Añadir el botón «Entrar como invitado (demo)» en `AuthPage.jsx`, con nota de que no se crea cuenta ni se escribe en Supabase.
-   [x] **P0** En `App.jsx`, estado `isDemo` restaurado desde la pestaña; una sesión real de Supabase desactiva la demo automáticamente; usuario `Invitado` y salida explícita.
-   [x] **P0** En `DashboardPage.jsx`, cargar los ejemplos sin consultar Supabase y replicar el CRUD en memoria + almacenamiento local, con toasts que dicen «en la demo».
-   [x] **P1** Aviso permanente de modo invitado con «Reiniciar datos» y «Salir de la demo»; «Cerrar sesión» del menú también sale de la demo.
-   [x] **P1** Añadir la Prueba 8 (`test/financialCalculations.test.js`): datos válidos, sin fechas futuras, cuatro categorías con gasto, orden descendente, guardado y recuperación, datos corruptos y reinicio.
-   [x] **P1** Documentar en `README.md` y `REQUISITOS.md` (Módulo 1, criterios de aceptación y §10).

**Evidencia (2026-12-11):** `npm test` → 8/8 y `npm run build` correcto (CSS 44,27 kB, JS 635,22 kB — solo advertencia de chunk >500 kB). Prueba real en el navegador con el servidor de desarrollo: entrar como invitado mostró el aviso, el saludo «¡Hola, Invitado!» y los saldos esperados (disponible $ 3.386.000, ingresos $ 3.550.000, gastos $ 1.748.000) con 13 movimientos guardados en `localStorage`; **cero peticiones a Supabase** (solo se cargaron los módulos locales). El CRUD local creó un gasto de $ 25.000 que sobrevivió a un recargo (14 movimientos y saldo $ 3.361.000), «Reiniciar datos» volvió a los 13 originales y «Salir de la demo» regresó al acceso conservando los ejemplos para la próxima vez. Al reingresar, la demo continuó con los mismos datos. Sin errores de consola.

## Fase 24 --- Recuperación de contraseña completa

-   [x] **P0** Detectar en `App.jsx` el retorno de Supabase Auth (`type=recovery` y `error_code=otp_expired`) antes de limpiar la URL, con prioridad sobre el panel y el modo invitado.
-   [x] **P0** Añadir `authService.updatePassword()` sobre `supabase.auth.updateUser({ password })`, usando la sesión temporal que crea el enlace del correo.
-   [x] **P0** Crear `src/components/ResetPasswordView.jsx`: nueva contraseña y confirmación, mostrar/ocultar, errores por campo, estados de carga y éxito, y salida segura que cierra la sesión temporal.
-   [x] **P0** Extraer la lógica a `src/utils/authFlow.js` (detección del enlace, validación y traducción de errores) como funciones puras.
-   [x] **P1** Añadir la Prueba 9 (`test/financialCalculations.test.js`): enlaces de recuperación, sesión OAuth/PKCE, enlace vencido, reglas de contraseña y mensajes de error.
-   [x] **P1** Documentar en `README.md` y `REQUISITOS.md` (Módulo 1 y criterios de aceptación).
-   [x] **P0** Probar con el correo real en producción para cerrar también la Redirect URL de la Fase 21. Verificado el 2026-12-11 por el usuario: el enlace abrió «Nueva contraseña» en la URL publicada, guardó la clave, mostró la confirmación y «Ir al panel» llevó al panel.

**Evidencia (2026-12-11):** `npm test` → 9/9 y `npm run build` correcto (8,28 s; CSS 44,36 kB, JS 644,06 kB — solo advertencia de chunk >500 kB). Prueba en el navegador con un enlace de recuperación simulado (`#...&type=recovery`): apareció «Nueva contraseña» con los dos campos, la validación marcó «Escribe tu nueva contraseña», «Repite la contraseña» y «Las contraseñas no coinciden»; el botón mostrar/ocultar cambió los dos campos a texto y su etiqueta accesible; al enviar con la sesión falsa se mostró «Tu enlace de recuperación expiró o ya se usó…» y el formulario quedó reutilizable; «Cancelar y volver al acceso» limpió el hash y regresó a la pantalla de acceso. Con la URL de enlace vencido (`error_code=otp_expired`) el aviso apareció de inmediato. Sin errores de consola propios (el único 403 lo provocó el token de prueba, a propósito). Prueba real en producción (2026-12-11): el correo de recuperación llegó, el enlace abrió `https://danyarroyave97.github.io/PocketControl/` con la pantalla «Nueva contraseña», la contraseña se guardó con éxito, apareció la confirmación y «Ir al panel» llevó al panel; esto confirma además la Redirect URL de Supabase.

## Fase 25 --- Configuración y perfil

-   [x] **P0** Convertir el avatar del encabezado y la ficha de usuario del menú lateral en botones que abren la nueva vista `configuracion`.
-   [x] **P1** Crear `src/components/views/ConfiguracionView.jsx` con tres pestañas: Tus Datos Personales (nombre editable y correo de solo lectura), Moneda y Formato (informativa: COP, es-CO, sin decimales, America/Bogota) y Seguridad y Sesión (cambio de contraseña y cierre de sesión).
-   [x] **P0** Guardar el nombre visible en `user_metadata.full_name` y el ícono elegido en `user_metadata.avatar_icon` mediante `authService.updateProfile()`; el correo nunca se modifica desde la interfaz.
-   [x] **P1** Resolver el avatar con prioridad foto de la cuenta → ícono elegido → iniciales en `src/utils/profile.js` y `src/components/UserAvatar.jsx`; aceptar solo fotos `http(s)`.
-   [x] **P0** Añadir el botón «Volver a mi foto» visible solo cuando la cuenta tiene foto y el usuario eligió un ícono; al pulsarlo se limpia `avatar_icon` y vuelve la foto.
-   [x] **P1** En el modo invitado, aplicar nombre y avatar solo en memoria, mostrar el aviso de que no se guarda en Supabase y ocultar el formulario de contraseña.
-   [x] **P1** Añadir la Prueba 10 (`test/financialCalculations.test.js`): validación del nombre y prioridad del avatar, incluido el rechazo de URLs no `http(s)`.

**Evidencia (2026-12-11):** `npm test` → 10/10 y `npm run build` correcto (6,95 s; CSS 46,52 kB, JS 667,33 kB — solo advertencia de chunk >500 kB). Prueba en el navegador con el servidor de desarrollo: el avatar del encabezado abrió «Configuración y Tu Perfil» con las tres pestañas y el foco accesible; en «Tus Datos Personales» el nombre «Invitado» y el correo de solo lectura se mostraron correctamente. Con una foto simulada de la cuenta se vio la foto y el botón «Volver a mi foto» permaneció oculto; al elegir el ícono Cohete apareció el botón, al pulsarlo volvió la foto y al elegir de nuevo el ícono y guardar el toast «Perfil de la demo actualizado» confirmó el cambio, reflejado de inmediato en el encabezado, el saludo del panel y el menú lateral. Sin foto, el avatar mostró las iniciales «IN», el selector de íconos funcionó y «Volver a mi foto» no apareció. «Moneda y Formato» mostró COP, es-CO, sin decimales, America/Bogota y el ejemplo `$ 1.234.567`; «Seguridad y Sesión» mostró el aviso de modo invitado sin formulario de contraseña y el botón «Salir de la demo». Sin errores de consola. La foto temporal usada para la prueba se retiró de `DEMO_USER` antes de cerrar la fase; el árbol de trabajo solo contiene los cambios de la funcionalidad. Despliegue verificado el 2026-12-11: `6452dbe` en `origin/main`, la ejecución «Deploy to GitHub Pages» terminó en `success` y el bundle publicado (`index-IxuZBf5D.js`) abrió la pantalla desde el avatar del encabezado con las tres pestañas, el correo de solo lectura y sin errores de consola.

## Fase 26 --- Configuración ampliada: interfaz, accesibilidad, fecha, CSV y cuenta

-   [x] **P0** Interfaz: modo discreto con botón del ojo junto al saldo principal, recordatorio diario dentro de Mi Plata y preferencias de tarjetas/gráficos del Resumen del Mes, guardadas en `user_metadata` (demo en `localStorage`).
-   [x] **P0** Accesibilidad visual: preferencias `large_text` y `reduce_motion` con clases globales `pc-large-text` y `pc-reduce-motion`.
-   [x] **P0** Moneda y Formato: selector de formato de fecha (`17 dic 2026` o `17/12/2026`) guardado en `user_metadata.date_format` (demo en `localStorage`).
-   [x] **P0** Datos y Movimientos: exportación CSV en el navegador con confirmación previa, escape de comillas, BOM, separador `;` y neutralización de fórmulas.
-   [x] **P0** Seguridad: eliminación de la cuenta con confirmación fuerte (escribir «ELIMINAR»), RPC `delete_own_account` en `0012_delete_account.sql` y cierre de sesión posterior; oculta en demo.
-   [x] **P1** Pruebas 12 y 13 en `test/financialCalculations.test.js` y documentación actualizada (`REQUISITOS.md`, `DATABASE.md`, `DESIGN.md`).

**Evidencia (2026-12-18):** `npm test` → 13/13 y `npm run build` correcto. Preview local compilado y servido; pendiente la prueba visual del usuario y aplicar `0012_delete_account.sql` en Supabase para probar la eliminación real de cuenta. Ajuste posterior: «Reducir animaciones» se previsualiza al instante en la pestaña Interfaz (con insignia «Vista previa»), detiene el desplazamiento suave y las animaciones de Chart.js, y mantiene girando el indicador de carga.


