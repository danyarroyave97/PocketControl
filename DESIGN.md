# DESIGN.md --- Sistema visual de PocketControl

## Dirección visual

Dashboard minimalista, claro y confiable. La interfaz debe priorizar
lectura rápida del balance y registro sencillo de movimientos. Evitar
adornos, saturación visual y gráficos que no aporten información
accionable.

## Paleta

  -----------------------------------------------------------------------
  Token                   Color                   Uso
  ----------------------- ----------------------- -----------------------
  `--color-primary`       `#10B981`               Acciones principales,
                                                  ingresos y acentos
                                                  positivos.

  `--color-danger`        `#EF4444`               Gastos destacados,
                                                  errores y saldo
                                                  negativo.

  `--color-background`    `#F8FAFC`               Fondo general.

  `--color-surface`       `#FFFFFF`               Tarjetas, formularios y
                                                  paneles.

  `--color-text`          `#0F172A`               Texto principal.

  `--color-muted`         `#64748B`               Texto secundario y
                                                  metadatos.

  `--color-border`        `#E2E8F0`               Bordes y separadores.

  `--color-warning`       `#F59E0B`               Advertencias no
                                                  críticas.
  -----------------------------------------------------------------------

No depender únicamente del color para distinguir ingresos, gastos o
alertas. Acompañar con texto, icono o signo.

## Tipografía

-   Familia: `Inter`, con fallback `system-ui, sans-serif`.
-   Títulos de página: 24--30 px, peso 600--700.
-   Títulos de tarjetas: 14--16 px, peso 500--600.
-   Texto general: 14--16 px.
-   Etiquetas y metadatos: mínimo 12 px, preferiblemente 13--14 px.
-   Montos destacados: 24--32 px, peso 700; permitir ajuste en pantallas
    pequeñas.

## Espaciado y forma

Usar una escala coherente basada en múltiplos de 4 px: 4, 8, 12, 16, 24,
32 y 40 px.

-   Radio de tarjetas: 12--16 px.
-   Radio de campos y botones: 8--10 px.
-   Bordes finos y sombras discretas.
-   Contenedor principal centrado, con ancho máximo aproximado de 1200
    px.
-   Separación suficiente entre secciones y controles.

## Componentes

### Botones

-   Primario: fondo esmeralda, texto blanco.
-   Secundario: superficie blanca, borde gris.
-   Peligro: coral, reservado para acciones destructivas.
-   Deshabilitado: contraste suficiente para entender que no está
    disponible.
-   Todos deben mostrar foco visible y estados hover, active y disabled.

### Tarjetas de resumen

Mostrar: - Saldo disponible. - Total de ingresos. - Total de gastos.

El saldo debe ser el dato visualmente más prominente. Si es negativo,
presentar una alerta con texto explícito, por ejemplo: "Tu balance está
en negativo".

### Formularios

-   Etiquetas persistentes, no depender del placeholder.
-   Monto con prefijo `$` visual y formato COP.
-   Selector de tipo: ingreso o gasto.
-   Selector de categoría visible y obligatorio cuando el tipo sea
    gasto.
-   Fecha y descripción obligatorias.
-   Errores junto al campo y resumen accesible cuando sea necesario.

### Movimientos

Cada fila o tarjeta muestra fecha, descripción, tipo, categoría cuando
aplique y monto. Los ingresos y gastos deben distinguirse por
texto/signo además del color.

### Gráficos

Usar Chart.js para: - Resumen de ingresos frente a gastos en el periodo
filtrado. - Distribución de gastos por categoría.

Los gráficos deben tener título, leyenda o etiquetas comprensibles, y
alternativa textual/resumen para accesibilidad. No mostrar gráficos
engañosos cuando no hay datos.

### Logo

Concepto: billetera estilizada, simple y geométrica. Debe funcionar en
tamaños pequeños y monocromáticos. No usar marcas de terceros.

## Pantallas del MVP

1.  **Autenticación:** registro, inicio de sesión y recuperación de
    contraseña si está habilitada en la configuración de Supabase.
2.  **Panel principal:** tarjetas de balance, ingresos y gastos;
    visualizaciones; últimos movimientos; acceso al registro.
3.  **Movimientos:** listado, filtros, alta, edición y eliminación.
4.  **Formulario de movimiento:** puede ser modal, panel o página; debe
    funcionar bien en móvil.

No crear páginas de marketing, perfil avanzado, presupuestos ni
administración multiusuario.

## Responsive

-   Móvil: una columna, tarjetas apiladas, formulario de ancho completo
    y movimientos en tarjetas si una tabla no cabe.
-   Tablet: cuadrícula flexible de dos columnas cuando haya espacio.
-   Escritorio: navegación lateral o superior y contenido en cuadrícula.
-   Evitar scroll horizontal de la página.
-   Los gráficos deben redimensionarse sin recortar leyendas.

## Accesibilidad

-   HTML semántico y jerarquía correcta de encabezados.
-   Contraste WCAG AA como objetivo.
-   Labels asociados a inputs.
-   Navegación por teclado y foco visible.
-   Botones con nombres accesibles.
-   Mensajes de validación anunciables por tecnologías de asistencia.
-   No usar solo color para transmitir información.
-   Respetar `prefers-reduced-motion`.
-   Ofrecer en Configuración → Interfaz las preferencias de accesibilidad
    visual: texto más grande (`html.pc-large-text`) y reducir animaciones
    (`html.pc-reduce-motion`), aplicadas a toda la app. El formato de fecha
    (`17 dic 2026` o `17/12/2026`) se elige en Moneda y Formato.

## Estados de interfaz

Diseñar estados de carga, error recuperable, vacío y éxito para
autenticación, listado y operaciones CRUD. En el estado vacío, explicar
cómo registrar el primer movimiento.
