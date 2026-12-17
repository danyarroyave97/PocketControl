# PocketControl

Aplicación web de finanzas personales para registrar ingresos y gastos, clasificarlos por categoría y consultar el balance disponible en pesos colombianos (COP).

> **Demo en producción:** [https://danyarroyave97.github.io/PocketControl/](https://danyarroyave97.github.io/PocketControl/)

## Descripción

PocketControl es una aplicación transaccional privada. Cada usuario se autentica con Supabase Auth y solo puede consultar, crear, editar y eliminar sus propios movimientos. El balance se calcula automáticamente como **ingresos − gastos** y nunca se almacena como un valor editable.

El proyecto está pensado para uso personal y como base de un MVP de finanzas personales. No incluye conexión bancaria, pagos, transferencias, presupuestos ni múltiples cuentas.

## Modo invitado (demo)

Desde la pantalla de acceso, el botón **«Entrar como invitado (demo)»** abre la app con movimientos de ejemplo, sin crear cuenta y sin consultar Supabase.

- Todo ocurre en el navegador: la demo no envía nada al servidor ni se mezcla con datos reales.
- El CRUD funciona igual que en la app real, pero sobre datos de ejemplo en memoria.
- Los movimientos se guardan en `localStorage` de ese equipo y navegador (clave `pocketcontrol:demo-transactions:v1`), así la demo continúa al recargar.
- La pestaña permanece en modo invitado mientras esté abierta (`sessionStorage`, clave `pocketcontrol:demo-mode:v1`); al cerrarla se sale de la demo.
- El aviso superior permite **Reiniciar datos** (volver a los ejemplos originales) y **Salir de la demo**.
- Si existe una sesión real de Supabase, el modo invitado se desactiva automáticamente.

Es ideal para presentar la app a reclutadores o clientes sin mostrar información financiera personal.

## Funcionalidades

- Registro e inicio de sesión con correo y contraseña mediante Supabase Auth.
- Inicio de sesión opcional con Google y GitHub (OAuth).
- Recuperación de contraseña: enlace por correo y formulario en la app para
  definir la nueva clave; un enlace vencido muestra un aviso claro.
- Panel principal con saldo disponible, ingresos y gastos del periodo.
- Alerta visual y textual cuando el balance es negativo.
- Registro, consulta, edición y eliminación de movimientos.
- Categorías obligatorias para gastos: `fijo`, `variable`, `hormiga`, `factura` y `ocio`.
- Categorías opcionales para ingresos: `nomina`, `ocasional`, `negocio`, `rendimiento` y `otro`.
- Filtros por tipo, categoría, búsqueda y rango de fechas.
- Reportes y gráficos con Chart.js.
- Exportación de movimientos a CSV.
- Persistencia en PostgreSQL con Supabase.
- Aislamiento de datos por usuario mediante Row Level Security (RLS).
- Diseño responsive para móvil, tablet y escritorio.
- Modo invitado de demostración con datos de ejemplo guardados solo en el navegador.
- Configuración y perfil con nombre editable, avatar (foto propia en Supabase
  Storage, foto de la cuenta o ícono), cambio de correo con confirmación por
  Supabase, información de moneda y formato, pestaña de Interfaz con vista
  inicial preferida y tema (Claro, Oscuro o Sistema), cambio de contraseña,
  cierre de sesión y cierre de sesión en todos los dispositivos.
- Gestión prudente del historial: reiniciar solo los movimientos del mes en
  curso o borrar todo el historial completo con confirmaciones explícitas.
- Favicon propio de PocketControl en la pestaña del navegador.

## Tecnologías

| Área | Tecnología |
| --- | --- |
| Frontend | React 18 |
| Build | Vite 5 |
| Lenguaje | JavaScript (ES Modules, sin TypeScript) |
| Estilos | Tailwind CSS 3 + CSS Modules |
| Autenticación y base de datos | Supabase (Auth + PostgreSQL) |
| Gráficos | Chart.js + react-chartjs-2 |
| Despliegue | GitHub Pages |
| Pruebas | Node.js (`node:test`) |

## Estructura del proyecto

```text
PocketControl/
├─ index.html                  # Entrada de Vite
├─ package.json
├─ package-lock.json
├─ vite.config.js
├─ tailwind.config.js
├─ postcss.config.js
├─ .github/
│  └─ workflows/
│     └─ deploy.yml            # Build y despliegue automático a GitHub Pages
├─ .nvmrc                      # Versión recomendada de Node.js
├─ .env.example                # Plantilla de variables de entorno
├─ .gitignore
├─ README.md
├─ src/
│  ├─ components/              # Componentes reutilizables y de interfaz
│  │  └─ views/                # Vistas principales del dashboard
│  ├─ hooks/                   # Hooks personalizados
│  ├─ lib/
│  │  └─ supabaseClient.js     # Cliente centralizado de Supabase
│  ├─ pages/                   # Páginas de autenticación y dashboard
│  ├─ services/                # Acceso a datos y autenticación
│  ├─ styles/                  # Estilos globales y variables CSS
│  ├─ utils/                   # Cálculos financieros y formateadores
│  ├─ App.jsx
│  └─ main.jsx
├─ supabase/
│  ├─ migrations/              # Migraciones SQL versionadas (0001–0009)
│  ├─ consultas_calculos.sql   # Consultas de apoyo y verificación
│  └─ README_SQL.md            # Guía de aplicación y pruebas en Supabase
├─ test/
│  └─ financialCalculations.test.js
└─ dist/                       # Build generado (ignorado por Git)
```

## Requisitos previos

- Node.js 20 LTS o superior (ver `.nvmrc`, que fija la versión usada por CI; el proyecto se ejecuta igual en Node 22 y 26 porque `package.json` declara `engines.node: ">=20"`).
- npm.
- Un proyecto de Supabase.
- Git.
- Una cuenta de GitHub para el despliegue (opcional para desarrollo local).

## Instalación local

```bash
git clone https://github.com/danyarroyave97/PocketControl.git
cd PocketControl
npm install
```

Crea el archivo de variables de entorno a partir de la plantilla:

**PowerShell (Windows):**

```powershell
Copy-Item .env.example .env.local
```

**macOS / Linux:**

```bash
cp .env.example .env.local
```

Edita `.env.local` con los datos de tu proyecto de Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon-o-publishable
```

Inicia el servidor de desarrollo:

```bash
npm run dev
```

La aplicación estará disponible en [http://localhost:5173](http://localhost:5173).

## Variables de entorno

| Variable | Descripción | ¿Pública? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | URL del proyecto de Supabase. | Sí |
| `VITE_SUPABASE_ANON_KEY` | Clave pública `anon` o `publishable`. | Sí, siempre que RLS esté activo |

> **Importante:** nunca uses `service_role`, contraseñas de base de datos ni secretos privados en el frontend. Vite expone todas las variables que empiezan con `VITE_` en el bundle del navegador.

## Configuración de Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En el **SQL Editor**, ejecuta las migraciones de `supabase/migrations/` en orden, desde `0001_schema.sql` hasta `0009_transaction_categories.sql`.
3. Verifica que RLS esté habilitado en `public.transactions`, `public.transaction_types` y `public.transaction_categories`.
4. En **Authentication → URL Configuration**, registra:
   - `http://localhost:5173` para desarrollo local.
   - `https://danyarroyave97.github.io/PocketControl/` para producción.
5. Habilita el proveedor de autenticación por correo electrónico.
6. Opcionalmente, activa Google o GitHub en **Authentication → Providers**. Los `Client ID` y `Client Secret` se configuran en Supabase, nunca en este repositorio.
7. Prueba registro, inicio de sesión, cierre de sesión y recuperación de contraseña.

La guía detallada y las consultas de verificación están en [`supabase/README_SQL.md`](supabase/README_SQL.md). El modelo de datos completo está en [`DATABASE.md`](DATABASE.md).

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera el build de producción en `dist/` |
| `npm run preview` | Sirve localmente el build de producción en `http://localhost:4173/PocketControl/` |
| `npm test` | Ejecuta las pruebas de cálculos y validaciones financieras |

Por defecto, el servidor de desarrollo escucha solo en `localhost`. Si necesitas probar la app desde un móvil conectado a la misma red:

```bash
npm run dev -- --host
```

No expongas el servidor de desarrollo en redes públicas o no confiables.

Antes de publicar cambios, ejecuta:

```bash
npm test
npm run build
```

## Despliegue en GitHub Pages

El despliegue es continuo mediante el workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Cada push a `main` o una ejecución manual desde **Actions** compila la app y la publica en GitHub Pages.

1. Sube el repositorio a GitHub en la rama `main`.
2. En **Settings → Pages → Source**, selecciona **GitHub Actions**. El workflow también intenta activar Pages automáticamente con `configure-pages` (`enablement: true`); si el repositorio lo impide por políticas, actívalo manualmente.
3. En **Settings → Secrets and variables → Actions**, añade los secretos:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Ejecuta el workflow desde **Actions → Deploy to GitHub Pages → Run workflow** (o haz push a `main`).
5. Verifica que `https://danyarroyave97.github.io/PocketControl/` responda y que la autenticación y el CRUD funcionen.
6. Añade `https://danyarroyave97.github.io/PocketControl/` a las **Redirect URLs** de Supabase Auth.

El build de producción usa `base: '/PocketControl/'` en `vite.config.js`, de modo que los assets se resuelven bajo la ruta del proyecto. La carpeta `dist/` **no se sube al repositorio**: el workflow la genera y publica como artefacto de Pages.

> **Nota:** sin los secretos de Supabase, el workflow publica la app sin configuración y el inicio de sesión no funciona. Las claves son públicas (`anon`/`publishable`); nunca uses `service_role` en el frontend.

## Seguridad

- RLS habilitado en todas las tablas expuestas.
- Políticas limitadas al usuario autenticado mediante `auth.uid()`.
- Sin políticas de acceso para el rol `anon`.
- `.env.local` incluido en `.gitignore`.
- Sin claves `service_role`, contraseñas ni secretos en el código.
- Validaciones críticas replicadas en PostgreSQL, no solo en la interfaz.
- Los movimientos financieros no se registran en logs.

Si sospechas que una clave privada fue expuesta, revócala y genera una nueva en el panel de Supabase. La clave pública `anon`/`publishable` puede estar en el cliente porque su seguridad depende de RLS, no del secreto.

## Documentación

- [`REQUISITOS.md`](REQUISITOS.md): alcance, reglas de negocio, historias y criterios de aceptación.
- [`DATABASE.md`](DATABASE.md): modelo de datos, RLS y migraciones.
- [`DESIGN.md`](DESIGN.md): sistema visual, componentes y accesibilidad.
- [`TAREAS.md`](TAREAS.md): plan de trabajo, pruebas y evidencia.
- [`AGENTS.md`](AGENTS.md): normas para agentes y colaboradores.
- [`supabase/README_SQL.md`](supabase/README_SQL.md): aplicación de migraciones y verificación de seguridad.

## Alcance

PocketControl no incluye conexión bancaria, ejecución de pagos, transferencias, presupuestos, múltiples cuentas, notificaciones externas ni exportaciones contables avanzadas. Cualquier funcionalidad de ese tipo requiere una evaluación de seguridad y aprobación explícita antes de implementarse.
