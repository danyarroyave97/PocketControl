# AGENTS.md --- PocketControl

## Lectura obligatoria antes de trabajar

Antes de crear, modificar o eliminar archivos, cualquier agente debe
leer en este orden:

1.  `REQUISITOS.md`
2.  `DATABASE.md`
3.  `DESIGN.md`
4.  `TAREAS.md`

Después debe revisar `README.md` y el código existente. No debe
contradecir decisiones documentadas ni ampliar el alcance sin
autorización.

## Pila tecnológica

-   React + Vite.
-   JavaScript moderno (ES modules); no TypeScript.
-   Supabase Auth y Supabase PostgreSQL.
-   `@supabase/supabase-js`.
-   Chart.js y `react-chartjs-2`.
-   CSS estándar o CSS Modules; evitar añadir frameworks sin
    justificarlo.
-   GitHub Pages para despliegue.

## Principios de arquitectura

-   Mantener separadas presentación, lógica de dominio y acceso a datos.
-   Componentes pequeños y reutilizables.
-   Centralizar la inicialización de Supabase en un único módulo.
-   Centralizar consultas y mutaciones de movimientos en una capa de
    servicios.
-   Mantener los cálculos financieros en funciones puras reutilizables.
-   Evitar duplicar reglas de validación entre pantallas.
-   Usar nombres descriptivos en español o inglés de forma consistente;
    preferir inglés para identificadores de código y español para textos
    de interfaz.
-   No introducir dependencias sin necesidad.

Estructura sugerida:

``` text
src/
  components/
  pages/
  services/
  hooks/
  utils/
  styles/
  lib/
    supabaseClient.js
  App.jsx
  main.jsx
supabase/
  migrations/
```

La estructura puede adaptarse si el proyecto ya tiene una organización
coherente.

## Seguridad obligatoria

-   Usar solo `VITE_SUPABASE_URL` y la clave pública `anon`/publishable
    en el frontend.
-   Prohibido incluir `service_role`, secretos o contraseñas en código
    cliente, commits o documentación pública.
-   Habilitar RLS en todas las tablas accesibles desde el cliente.
-   Cada operación debe quedar limitada al usuario autenticado mediante
    políticas RLS.
-   No aceptar `user_id` enviado por el cliente como prueba de
    autorización. El servidor debe validar `auth.uid()` mediante
    políticas.
-   No desactivar RLS para resolver errores de desarrollo.
-   No confiar únicamente en validaciones de interfaz: replicar
    restricciones críticas en PostgreSQL.
-   No mostrar datos de otro usuario ni permitir enumeración de
    movimientos.
-   No registrar tokens, contraseñas ni contenido financiero completo en
    logs.

## Reglas de negocio que no se pueden alterar

-   Todo movimiento es `income` (ingreso) o `expense` (gasto).
-   El monto debe ser numérico y estrictamente mayor que cero.
-   Los campos obligatorios no pueden estar vacíos.
-   Todo gasto debe tener exactamente una categoría permitida: `fijo`,
    `variable`, `hormiga`, `factura` u `ocio`.
-   Para ingresos, la categoría será nula en el MVP.
-   El balance es la suma de ingresos menos la suma de gastos.
-   El saldo negativo debe generar una alerta visual clara.
-   Los valores se muestran en COP con formato local colombiano.
-   No almacenar el balance como valor editable o fuente de verdad;
    calcularlo a partir de movimientos.

## Fechas y dinero

-   Guardar montos como `NUMERIC`, nunca como `FLOAT` o `REAL`.
-   La moneda del MVP es COP.
-   No realizar conversiones de moneda.
-   Guardar fechas de movimiento como fecha (`DATE`) cuando representen
    el día contable, evitando desplazamientos por zona horaria.
-   Mostrar fechas de manera localizada en español (Colombia).
-   Evitar cálculos monetarios mediante operaciones de punto flotante
    innecesarias; normalizar y validar los valores antes de enviarlos a
    PostgreSQL.

## UX y accesibilidad

-   Seguir `DESIGN.md`.
-   Diseñar primero para móvil y adaptar a escritorio.
-   Todos los campos deben tener etiqueta visible y mensajes de error
    comprensibles.
-   Los controles deben ser operables con teclado y mostrar foco
    visible.
-   No comunicar estados solo mediante color.
-   Incluir estados de carga, vacío, error y éxito.
-   Confirmar acciones destructivas antes de eliminar.
-   Mantener contraste legible y objetivos táctiles adecuados.

## Flujo de trabajo

1.  Leer la documentación obligatoria.
2.  Identificar la tarea y sus dependencias en `TAREAS.md`.
3.  Inspeccionar el código antes de modificarlo.
4.  Implementar el cambio más pequeño que cumpla el requisito.
5.  Actualizar documentación y migraciones cuando corresponda.
6.  Ejecutar pruebas relevantes y `npm run build`.
7.  Revisar seguridad, responsive y accesibilidad.
8.  Actualizar el estado de tareas con evidencia; no marcar como
    completado algo que no se probó.

## Pruebas mínimas

-   Validaciones de monto, campos y categoría.
-   Cálculo de ingresos, gastos y balance.
-   Saldo negativo.
-   CRUD de movimientos.
-   Filtros y resultados vacíos.
-   Persistencia tras recargar.
-   Acceso aislado entre dos usuarios.
-   Sesión expirada y usuario no autenticado.
-   Build de producción.

## Definición de terminado

Una tarea solo está terminada cuando: - Cumple los criterios de
aceptación documentados. - No rompe funcionalidades existentes. - Tiene
validación y manejo de errores adecuados. - Respeta RLS y no expone
secretos. - Funciona en móvil y escritorio. - Se ejecutaron y aprobaron
las pruebas pertinentes. - La documentación correspondiente está
actualizada.

## Límites de alcance

No añadir conexión bancaria, pagos, presupuestos, transferencias,
múltiples cuentas, roles adicionales, notificaciones externas o
exportaciones contables sin aprobación explícita.
