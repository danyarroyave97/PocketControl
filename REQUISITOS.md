# REQUISITOS.md --- PocketControl

## 1. Visión y objetivo

PocketControl es una aplicación web transaccional de uso personal que
permite registrar ingresos y gastos manualmente, clasificarlos y
consultar el balance resultante en pesos colombianos.

**Objetivo principal:** conocer el saldo calculado a partir de los
movimientos registrados y controlar los gastos por categoría.

## 2. Alcance: informativo vs. transaccional

PocketControl no es un sitio informativo ni una landing page. Es una
aplicación transaccional privada: requiere autenticación, persistencia
de datos, operaciones CRUD y controles de acceso por usuario.

El MVP no contempla conexión a bancos, ejecución de pagos,
transferencias, presupuestos, múltiples cuentas, asesoría financiera,
importación de extractos ni módulos administrativos para terceros.

## 3. Actor y permisos

### Usuario principal / administrador de su cuenta personal

-   Registrarse e iniciar sesión.
-   Consultar exclusivamente sus propios movimientos.
-   Crear, editar y eliminar sus movimientos.
-   Consultar indicadores y aplicar filtros.
-   Cerrar sesión.

No existe un administrador global ni roles adicionales en el MVP. El
usuario autenticado es propietario de sus datos.

## 4. Módulos

### Módulo 1 --- Autenticación y panel principal

-   Registro e inicio de sesión mediante Supabase Auth.
-   Cierre de sesión.
-   Recuperación de contraseña completa: solicitud del enlace por correo y
    formulario dentro de la app para definir la nueva contraseña al abrir el
    enlace. Un enlace vencido o ya usado muestra un aviso y permite pedir otro.
-   Protección de rutas privadas.
-   Panel con saldo, ingresos y gastos acumulados según el periodo
    predeterminado.
-   Alerta visual cuando el balance calculado sea negativo.
-   Gráficos resumidos y últimos movimientos.
-   Modo invitado de demostración: entrar sin cuenta y recorrer la app con
    movimientos de ejemplo guardados solo en el navegador, sin consultar
    ni escribir en Supabase, con aviso visible y salida explícita.
-   Configuración y perfil desde el avatar del encabezado o del menú
    lateral: nombre visible editable, foto de perfil propia en Supabase
    Storage (bucket privado, máximo 2 MB, optimizada en el navegador y
    reemplazable o eliminable), avatar con prioridad a la foto y opción de
    elegir un ícono (con reversión a la foto), cambio de correo con
    confirmación por Supabase, información de moneda y formato, pestaña
    independiente de Interfaz con la vista inicial preferida (`Mi Plata`,
    `Ver Movimientos` o `Resumen del Mes`) y el tema (Claro, Oscuro o
    Sistema, con vista previa inmediata antes de guardar), preferencias de
    interfaz (modo discreto con botón del ojo junto al saldo, recordatorio
    diario dentro de la app, tarjetas y gráficos del Resumen del Mes, texto
    más grande y reducir animaciones), formato de fecha (`17 dic 2026` o
    `17/12/2026`), cambio de contraseña, cierre de sesión y cierre de sesión
    en todos los dispositivos. En Seguridad se puede eliminar la cuenta con
    confirmación fuerte mediante la RPC `delete_own_account` (migración
    `0012`). En el modo invitado los cambios son locales y se avisa que no
    se guardan en Supabase.
-   Datos y movimientos en configuración: exportar todos los movimientos a
    CSV con confirmación previa (sin modificar datos), reiniciar solo los
    movimientos del mes en curso o borrar todo el historial de todos los
    meses, ambas con confirmación explícita; la cuenta y el perfil se
    conservan. En la demo solo afecta los datos locales del navegador.

### Módulo 2 --- Registro y gestión de movimientos

-   Crear movimientos de ingreso o gasto.
-   Consultar, editar y eliminar movimientos propios.
-   Campos: tipo, monto, descripción, fecha y categoría cuando aplique.
-   Categorías de gasto permitidas: fijo, variable, hormiga, factura y ocio
    (salidas del fin de semana y paseos planeados).
-   Categorías opcionales de ingreso: nomina, ocasional, negocio,
    rendimiento y otro.
-   Validación tanto en frontend como en base de datos.

### Módulo 3 --- Consulta, filtros y balance financiero

-   Listar movimientos ordenados por fecha descendente y creación
    reciente.
-   Filtrar por tipo, categoría y rango de fechas.
-   Calcular ingresos, gastos y balance para el conjunto de movimientos
    que corresponda al periodo seleccionado.
-   Actualizar indicadores después de cada operación exitosa.
-   Mostrar estados vacíos y errores de consulta.
-   Abrir el listado de Movimientos con «Solo Gastos», la categoría
    tocada y el mes en curso al activar una tarjeta de categoría del
    resumen mensual, sin añadir controles nuevos.

## 5. Reglas de negocio

1.  Cada movimiento debe ser de tipo `income` o `expense`.
2.  El monto debe ser numérico y estrictamente mayor que cero.
3.  Los campos obligatorios no pueden estar vacíos.
4.  La descripción es obligatoria.
5.  La fecha es obligatoria.
6.  Todo gasto debe tener una categoría válida: `fijo`, `variable`,
    `hormiga`, `factura` u `ocio`.
7.  Los ingresos pueden llevar una categoría opcional: `nomina`,
    `ocasional`, `negocio`, `rendimiento` u `otro`, o ninguna (`null`).
    *(Cambio autorizado el 2026-11-06: reactivación solicitada por el
    usuario; antes eran `null` en el MVP.)*
8.  El balance se calcula como ingresos menos gastos.
9.  Si el balance es menor que cero, se muestra una alerta visual y
    textual.
10. El balance no se introduce manualmente ni se guarda como dato
    editable.
11. Cada usuario solo puede acceder a sus propios movimientos.
12. La moneda de la aplicación es COP; no hay conversión de moneda.

## 6. Historias de usuario

-   Como usuario, quiero crear una cuenta para mantener mis movimientos
    privados.
-   Como usuario, quiero iniciar y cerrar sesión para controlar el
    acceso a mi información.
-   Como usuario, quiero registrar un ingreso para reflejar dinero
    recibido.
-   Como usuario, quiero registrar un gasto y asignarle una categoría
    para entender en qué gasto.
-   Como usuario, quiero editar un movimiento para corregir errores.
-   Como usuario, quiero eliminar un movimiento para retirar un registro
    incorrecto.
-   Como usuario, quiero ver ingresos, gastos y balance para conocer mi
    situación registrada.
-   Como usuario, quiero filtrar movimientos por fecha, tipo y categoría
    para encontrar registros.
-   Como usuario, quiero recibir una alerta cuando mi balance sea
    negativo para identificar esa situación.

## 7. Validaciones

  -----------------------------------------------------------------------
  Campo                               Regla
  ----------------------------------- -----------------------------------
  Tipo                                Obligatorio; solo `income` o
                                      `expense`.

  Monto                               Obligatorio; numérico; mayor que 0;
                                      precisión máxima de 2 decimales a
                                      nivel de base de datos.

  Descripción                         Obligatoria; después de quitar
                                      espacios no puede quedar vacía;
                                      longitud máxima configurable,
                                      inicialmente 150 caracteres.

  Fecha                               Obligatoria; fecha válida.

  Categoría                           Obligatoria para gastos y limitada
                                      a las cinco categorías permitidas;
                                      nula para ingresos.
  -----------------------------------------------------------------------

La interfaz debe mostrar mensajes claros y conservar los datos válidos
del formulario cuando ocurra un error recuperable. PostgreSQL debe
imponer las restricciones críticas.

## 8. Criterios de aceptación

### Autenticación

-   Un usuario puede registrarse e iniciar sesión con Supabase Auth.
-   Las vistas privadas no muestran datos antes de validar la sesión.
-   Al cerrar sesión se limpia el estado privado y se vuelve a la
    pantalla de acceso.
-   Quien abre el enlace de recuperación del correo define una nueva
    contraseña dentro de la app. Un enlace vencido o ya usado muestra un
    aviso comprensible y no deja abierta la sesión temporal.
-   Un usuario no puede consultar movimientos de otra cuenta, incluso
    manipulando solicitudes desde el navegador.
-   El avatar del encabezado abre la pantalla de configuración; el nombre
    visible guardado se refleja en el encabezado, el saludo del panel y el
    menú lateral.
-   El avatar respeta esta prioridad: ícono elegido por el usuario, foto
    de perfil propia o de la cuenta (Google o GitHub) e iniciales. Si hay
    foto y el usuario elige un ícono, puede volver a su foto cuando quiera.
-   La foto de perfil vive en un bucket privado con RLS por usuario; solo
    se aceptan JPG, PNG o WebP de hasta 2 MB, se optimiza en el navegador
    y se guarda una sola foto por usuario.
-   El correo puede cambiarse desde la configuración con validación y
    confirmación por Supabase; la contraseña puede cambiarse con la sesión
    activa.
-   En el modo invitado, los ajustes de perfil, la foto y el tema son
    locales, se avisa que no se guardan en Supabase y el cambio de
    contraseña no está disponible.
-   La vista inicial elegida se aplica al abrir el panel y solo acepta
    `panel-principal`, `movimientos` o `balance-y-reportes`.
-   Reiniciar el mes elimina únicamente los movimientos del mes calendario
    en curso; borrar todo el historial exige escribir «BORRAR» y elimina
    todos los movimientos del usuario sin borrar la cuenta. Ambas acciones
    respetan RLS y piden confirmación previa.

### Movimientos

-   Un ingreso válido se guarda y aparece en el listado.
-   Un gasto válido requiere categoría.
-   Se rechazan montos cero, negativos, vacíos o no numéricos.
-   Se rechazan descripción y fecha vacías.
-   Un movimiento puede editarse y eliminarse con confirmación.
-   Los cambios persisten al recargar la aplicación.

### Balance y filtros

-   Ingresos = suma de montos de movimientos `income`.
-   Gastos = suma de montos de movimientos `expense`.
-   Balance = ingresos - gastos.
-   Los indicadores reflejan el periodo seleccionado y los filtros
    aplicables de forma consistente.
-   Un balance negativo activa una alerta visible y textual.
-   Los filtros no permiten ver datos de otro usuario.

### Experiencia

-   La aplicación funciona en móvil, tablet y escritorio.
-   Se muestran estados de carga, error y vacío.
-   Los campos tienen etiquetas y errores comprensibles.
-   La información importante no depende exclusivamente del color.

### Modo invitado (demo)

-   El botón de la pantalla de acceso abre la app sin crear una cuenta.
-   La demo no ejecuta consultas ni escrituras contra Supabase y no muestra
    datos de ningún usuario real.
-   Los movimientos de ejemplo se guardan solo en el navegador del equipo y
    no se comparten entre dispositivos.
-   El aviso de modo invitado es siempre visible y permite reiniciar los
    datos o salir de la demo.
-   Si existe una sesión autenticada, la demo nunca se muestra por encima de
    los datos reales.

## 9. Supuestos configurables

-   El periodo inicial del panel será el mes calendario actual para los
    ingresos y gastos del mes; la tarjeta «Dinero Disponible» muestra el
    saldo acumulado de todos los movimientos y, debajo, el balance del
    mes en curso. En pantallas pequeñas el mes se abrevia (`Nov 26`);
    desde 640 px se muestra completo (`Noviembre de 2026`); los textos
    largos de una sola línea (saludo y línea de balance) reducen su
    tamaño para no partirse ni recortarse.
-   El listado inicial mostrará todos los movimientos del periodo
    seleccionado, ordenados del más reciente al más antiguo.
-   La descripción tendrá un máximo inicial de 150 caracteres.
-   Los movimientos se registran manualmente.
-   La zona horaria de presentación será `America/Bogota`.
-   Los montos se mostrarán con formato de moneda `es-CO` y
    código/moneda COP, sin decimales (redondeo al peso). La base de
    datos conserva hasta dos decimales por si se requiere precisión
    interna, pero la interfaz no los muestra.
-   Los ingresos no tendrán categoría en esta primera versión.

Estos supuestos pueden modificarse sin alterar la seguridad ni la
integridad de datos, siempre que se actualice la documentación y las
pruebas.

## 10. MVP y evolución

### MVP

Autenticación, panel, CRUD de movimientos, categorías de gasto, filtros,
cálculo de balance, alerta de saldo negativo, persistencia Supabase,
RLS, gráficos básicos, configuración y perfil, modo invitado de
demostración y despliegue en GitHub Pages.

### Mejoras posteriores (fuera del MVP)

Presupuestos, metas de ahorro, múltiples cuentas,
movimientos recurrentes, importación bancaria, reportes avanzados y
notificaciones. Requieren priorización y aprobación antes de
implementarse.
