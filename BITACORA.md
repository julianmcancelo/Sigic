# BITACORA.md — Registro de trabajo para retomar el proyecto

> Este archivo registra **qué se va a hacer, por qué y en qué estado quedó**. Se escribe **antes** de cada cambio y se actualiza al terminarlo, para que cualquier persona u otra IA pueda retomar el trabajo sin perder contexto.
> El contexto general del sistema está en [`CONTEXTO.md`](CONTEXTO.md). Leelo primero.
>
> Formato de cada entrada: **Objetivo → Decisiones → Pasos → Cómo verificar → Estado**.

---

## Estado actual (resumen rápido)

> **Desactualizado desde la entrada 5.** El estado vigente de todos los PR y lo que sigue está en [`RELEVO.md`](RELEVO.md).

| Etapa | Rama / PR | Estado |
|---|---|---|
| 1. Pantalla inicial unificada + `src/modulos/` | `refactor/modulos-en-espanol` · PR #2 | Hecha, esperando revisión |
| CONTEXTO.md | `refactor/modulos-en-espanol` · PR #2 | Hecha |
| 2a. Borrar modo demo y "Versión Pro/Clásica" | `refactor/etapa-2-3-servidor-api` | Hecha |
| 2b. `src/lib` → `src/servidor` y `src/cliente` en español | `refactor/etapa-2-3-servidor-api` | Hecha |
| 3. API dividida por recurso | `refactor/etapa-2-3-servidor-api` | Hecha |
| 4. Sistema de diseño compartido | `refactor/etapa-4-diseno` (sale de la rama de etapas 2 y 3) | Hecha |
| 5 a 7. Dividir pantallas grandes, `App.jsx` liviano, CSS por módulo | — | Pendiente (ver CONTEXTO.md §13) |

La rama `refactor/etapa-2-3-servidor-api` sale de `refactor/modulos-en-espanol`, así que su PR se apila sobre el PR #2.

---

## Línea de base (antes de la etapa 2)

Medido el 15/12/2026 sobre `refactor/modulos-en-espanol`, para comparar después:

- `npm run build`: compila (con `JWT_SECRET` de 32+ caracteres en el entorno).
- `npx eslint src`: 731 problemas (207 errores, 524 avisos). Todos heredados.
- `npm run test:security`: 7 pruebas, 5 pasan.
  - Falla la 5 (PostgreSQL: migración de roles…). **También falla en `master`**, es previa.
  - Falla la 6 (Excel 0.20.3). Es del entorno: en la nube no se puede bajar `xlsx` de `cdn.sheetjs.com` y se usa 0.18.5 sólo para compilar.

---

## Entrada 2a — Borrar el modo demo y la "Versión Pro/Clásica"

**Pedido:** "borremos todo lo referente demo, cosas pro y raras".

### Qué es "modo demo" hoy
1. **Frontend:** detección por `?demo=1`, por subdominio `demo.*` o por `localStorage.sigic_modo_demo`. Activa:
   - `modulos/demostracion/` (piloto automático `GuiaDemostracionAutomatica`, `CursorVirtualDemo`, `ControlExpositor` con `ADMIN_DEMO`/`EGRESADA_DEMO`/`MarcaAguaDemo`, `ModalResumenDemostracion`, `rutinas-demo-oficiales.json`);
   - `modulos/operaciones-demo/`;
   - `lib/demo-sandbox.js` (intercepta la API con datos en memoria) y `lib/generador-datos-demo.js`;
   - la variante "Entorno de demostración" de `PantallaSeleccionAcceso`;
   - botones "cargar padrón/docentes de ejemplo" en `ModalImportar` y `ModalImportarProfesores`;
   - el encabezado `X-Sigic-Demo` que agrega `lib/api.ts`.
2. **Servidor:**
   - `lib/auth-middleware.ts` acepta tokens `bypass-admin-*`, `bypass-porteria-*`, `porteria-movil-*`, `bypass-egresado-*` y el encabezado `x-sigic-demo` cuando `DEMO_MODE=true`. **Es un riesgo de seguridad.**
   - También deja pasar sin consultar la BD a tokens con `id` `bypass-*` o `id='1'` + nombre "Administrador Demo".
   - `api/auth/sesion` y el catch-all tienen ramas para usuarios `bypass-*`.
   - `lib/schema.ts` siembra datos de ejemplo (`sembrarDemo`) si `DEMO_MODE=true`.
   - `api/demo/guardar-rutinas` guarda rutinas del piloto automático.
   - `seguridad/estado-licencia` devuelve `codigoTotpActualDemo` (el código TOTP vigente) a cualquier admin. **También es un riesgo.**
   - `public-origin.ts` y `graduate-origin.ts` tienen el origen `demo.sigic.com.ar`.
3. **`/acreditacion`** manda siempre `x-sigic-demo: 1`.

### Qué es "Versión Pro/Clásica"
Estado `versionAdmin` en `App.jsx` (siempre arranca en `'clasica'`), con su opción en `MenuInicio` y en `EscritorioSIGIC`. Desde la etapa 1 no cambia nada visible.

### Decisiones
- Se borra todo lo anterior. Los usuarios entran sólo con sesiones reales (JWT firmado y verificado contra la BD).
- `DEMO_MODE` y `NEXT_PUBLIC_DEMO_MODE` dejan de existir (se quitan de `.env.example`, `dev-local.mjs` y la documentación).
- La clave `localStorage.version_admin` y `sigic_modo_demo` dejan de leerse. No hace falta migrarlas: quedan huérfanas y son inofensivas.
- **Impacto en despliegue:** el proyecto de Vercel `sigic-demo` (y `demo.sigic.com.ar`) va a mostrar la app real después del merge. Hay que **borrar ese proyecto de Vercel o apuntarlo a una base vacía** antes de mergear.
- **App móvil Flutter:** su botón "Ingreso de Demostración" guarda el token `bypass-demo-porteria`. Con este cambio el servidor lo rechaza. Ese botón se quita en un PR aparte de `movil_flutter`, porque acá no se puede compilar Flutter para verificarlo.
- La prueba 2 de `tests/seguridad.test.cjs` ("rechaza todos los bypass aun con DEMO_MODE") se mantiene: sigue siendo válida.

### Pasos
1. Borrar `modulos/demostracion/`, `modulos/operaciones-demo/`, `lib/demo-sandbox.js`, `lib/generador-datos-demo.js` y `app/api/demo/`.
2. `App.jsx`: quitar `verificarModoDemo`, `modoDemoActivo`, `MODO_DEMO`, el piloto automático, `MarcaAguaDemo`, `versionAdmin` y sus props.
3. `MenuInicio`, `EscritorioSIGIC`, `PantallaSeleccionAcceso`, `ModalImportar`, `ModalImportarProfesores`, `ControlIngreso`, `PreparacionCeremonia`, `CentroControl`: quitar ramas demo.
4. Servidor: quitar el bypass de `auth-middleware`, las ramas `bypass-*`, `sembrarDemo`, `codigoTotpActualDemo` y los orígenes demo. `/acreditacion` deja de mandar `x-sigic-demo`.
5. `permisos.ts` y `registro.js`: quitar `operaciones-demo`.
6. Ajustar `tests/seguridad.test.cjs` donde espera el origen demo.

### Cómo verificar
`npm run build`, `npm run test:security` (mismo resultado que la línea de base, salvo lo que se ajustó del origen demo), `grep -ri "demo\|bypass" src` sin resultados funcionales, y capturas del inicio y de un módulo logueado.

### Estado
**Hecha** (15/12/2026). Resultado:
- `npm run build` compila. `npm run test:security`: igual que la línea de base (fallan 5 y 6, previas). `npx eslint src`: 704 problemas (antes 731).
- `grep -ri "bypass" src` sin resultados. Las únicas menciones a `DEMO_MODE` quedan en la prueba 2, que verifica que ni con esa variable se aceptan bypass.
- Capturas logueado de inicio, preparación, control de ingreso, graduados y centro de control sin errores de página.

Detalles que no estaban en los pasos:
- **`ModalResumenDemostracion`** (métricas inventadas "100%", "6 de 6 cumplidos") se quitó de `PreparacionCeremonia` y de `ControlIngreso`, junto con el botón "Cierre de Ceremonia" que lo abría.
- **"Simular Acreditación"** de `ControlIngreso` (buscaba el código `EG-DEMO-001`) se quitó.
- **Llave NFC de licencia** (`POST seguridad/...nfc` en el catch-all): si no encuentra una cuenta real y activa, **ya no emite** una sesión con `id: 'bypass-admin'`; simplemente no devuelve sesión. El resto de esa función (bloqueo remoto, PIN maestro por defecto, correos fijos del autor) **no se tocó**: es una función del autor, queda anotada para revisar en la etapa 3.
- `/acreditacion` ya no usa el token falso `porteria-movil-sesion-directa` si falta `?token=`: sin token, el servidor responde 401.
- `ModalVistaPreviaCorreo` usa `TOKEN-DE-EJEMPLO` como token de muestra. Textos de "demo" en el correo de prueba, comentarios y CSS (`.demo-watermark`, `.demo-environment-badge`) quitados.
- `lib/types.ts` y `lib/autoridad-cancelo.ts` se borraron porque nadie los importaba.
- El fondo animado "Thanos" de `PantallaSeleccionAcceso` y el buzón virtual de `email.ts` (cuando no hay proveedor de correo) **se mantienen**: no son demo, son funciones de la app.

---

## Entrada 2b — `src/lib` al español y por dominio

**Objetivo:** que el código de servidor y el cliente de la API queden ordenados por dominio y con nombres en español (CONTEXTO.md §13, etapa 2).

### Mapa de archivos (viejo → nuevo)

| Hoy | Nuevo |
|---|---|
| `lib/db.ts` | `servidor/base-datos/conexion.ts` |
| `lib/schema.ts` | `servidor/base-datos/esquema.ts` |
| `lib/cache.ts` | `servidor/base-datos/cache-memoria.ts` |
| `lib/tokens.ts` | `servidor/autenticacion/tokens.ts` |
| `lib/auth-middleware.ts` | `servidor/autenticacion/verificar-sesion.ts` |
| `lib/otp.ts` | `servidor/autenticacion/otp.ts` |
| `lib/rate-limit.ts` | `servidor/autenticacion/limite-intentos.ts` |
| `lib/usuarios-seguridad.ts` | `servidor/autenticacion/acceso-usuarios.ts` |
| `lib/seguridad-licencia.ts` | `servidor/seguridad/licencia.ts` |
| `lib/auditoria.ts` | `servidor/auditoria/auditoria.ts` |
| `lib/email.ts` | `servidor/correo/correo.ts` |
| `lib/google-wallet.ts` | `servidor/billetera/billetera-google.ts` |
| `lib/request-origin.ts` | `servidor/origen/origen-solicitud.ts` |
| `lib/public-origin.ts` | `servidor/origen/origen-publico.ts` |
| `lib/graduate-origin.ts` | `servidor/origen/origen-graduados.ts` |
| `lib/api-helpers.ts` | `servidor/api/ayudantes.ts` |
| `lib/api.ts` | `cliente/api/` dividido por recurso + `cliente/api/indice.ts` |
| `lib/sync.ts` | `cliente/sincronizacion/sincronizacion.ts` |
| `lib/offline-sync.ts` | `cliente/sincronizacion/sincronizacion-sin-conexion.ts` |
| `lib/permisos.ts` | `compartido/permisos.ts` (lo usan cliente y servidor) |
| `lib/version.ts` | `compartido/version.ts` |
| `lib/types.ts`, `lib/autoridad-cancelo.ts` | Se borran (nadie los importa) |
| `servicios/api.ts` | Se borra: todo importa `@/cliente/api` |

Además:
- Funciones con nombre en inglés se renombran (`fetchDeduplicado` → `pedidoSinDuplicar`, `corsHeaders` → `cabecerasCors`, `verificarRateLimit` → `verificarLimiteIntentos`, `ROLES_GESTION` y similares se mantienen porque ya están en español).
- Los textos de error y los nombres de tablas, columnas y claves no cambian.

### Cómo verificar
Build, pruebas de seguridad (con las rutas nuevas en `tests/seguridad.test.cjs`) y búsqueda de `@/lib/` sin resultados.

### Estado
**Hecha** (15/12/2026). Cómo quedó, distinto del plan original:
- **Sin archivo índice:** `lib/api.ts` se dividió en `cliente/api/{base,sesion,graduados,invitados,ceremonias,academico,usuarios,acreditacion,ajustes,sistema,seguridad}.ts` y cada pantalla importa directo del recurso que usa. Un índice que reexporta todo vuelve a juntar lo que se quería separar.
- Los imports internos ahora son siempre con alias (`@/servidor/...`), nunca relativos (`./db`). Las pruebas simulan módulos por ese nombre.
- `obtenerGoogleWalletPass` → `obtenerPaseGoogleWallet`, `obtenerEstadoSetup` → `obtenerEstadoConfiguracionInicial`, `resetearSistema` → `reiniciarSistema`, `actualizarEntregadorLegacy` → `actualizarEntregadorAnterior`, `parsearCodigoAcreditacion` → `interpretarCodigoAcreditacion`, `AuthResult` → `ResultadoAutenticacion`, `PayloadLicencia`/`PayloadGafeteNFC` → `DatosLicencia`/`DatosGafeteNFC`, y los de la lista de arriba. `query` → `consultar` sólo para la función propia; `cliente.query(...)` de `pg` no cambia.
- `auth-middleware.ts` quedó como `servidor/autenticacion/verificar-sesion.ts`; `usuarios-seguridad.ts` como `acceso-usuarios.ts`.

Verificación: `npm run build` compila; `npx tsc --noEmit` da los mismos 10 errores de tipos previos (ninguno de nombres o módulos faltantes); `npx eslint src` 704 problemas (igual que tras 2a); pruebas de seguridad 5 de 7 como en la línea de base. La prueba 5 falla en `esPersonalValido(portero) === false`: el código actual acepta PORTERÍA por defecto (`ROLES_LECTURA`), es una diferencia previa entre la prueba y el código, no de este cambio. Capturas logueado de 5 módulos sin errores de página.


---

## Entrada 3 — API dividida por recurso (mismas URLs)

**Objetivo:** reemplazar el catch-all de 5.553 líneas por un enrutador declarativo y un archivo por recurso, **sin cambiar ninguna URL, método, código de estado ni forma de respuesta** (la app móvil depende de ellas).

### Diseño
```text
src/servidor/api/
├── enrutador.ts       tipos Ruta/ContextoRuta, despachar(metodo, req, slug)
├── inicializacion.ts  asegurarInicializacion + tablas adicionales (sale del catch-all)
├── credenciales.ts    despacharCredencialEgresado
└── rutas/
    ├── sistema.ts  configuracion.ts  anfiteatro.ts  ceremonias.ts  egresados.ts
    ├── invitados.ts  docentes.ts  entregadores.ts  usuarios.ts  acreditacion.ts
    └── dispositivos.ts  auditoria.ts  seguridad.ts
src/app/api/[...slug]/route.ts   ← sólo exporta GET/POST/PUT/DELETE/OPTIONS que llaman a despachar()
```

Cada ruta se declara así:
```ts
export const rutasCeremonias: Ruta[] = [
  { metodo: 'GET', coincide: ({ ruta }) => ruta === 'ceremonias', manejar: async ({ req, cabeceras }) => { ... } },
]
```

### Cómo se hace la extracción (mecánica, para no cambiar comportamiento)
- Un script con el compilador de TypeScript recorre `GET`, `POST`, `PUT` y `DELETE`. Cada `if (condición) { … }` de primer nivel del `try` (son 101, ninguno con `else`) pasa a ser una `Ruta` con la misma condición y el mismo cuerpo.
- Si el cuerpo no devuelve nada, el enrutador sigue con la ruta siguiente, igual que el `if` encadenado de hoy.
- **El orden global se respeta:** el enrutador recorre las rutas en el orden original del archivo.
- Las variables que usaban los bloques (`req`, `slug`, `path`, `headers`, `body`) llegan en el contexto con los mismos nombres. El renombrado al español de esas variables internas se hace después, archivo por archivo.
- Se mantienen la inicialización por método, el `body` vacío si no hay JSON, el 404 `Ruta <MÉTODO> '<ruta>' no encontrada` y el 500 `Error interno del servidor`.

### Cómo verificar
- Build.
- Un script compara la lista de (método, condición) antes y después: tienen que ser idénticas y estar en el mismo orden.
- Prueba de humo con PGlite: `npm run dev:local` y pedidos a varias rutas (`/api/estado`, `/api/setup/status`, `/api/ceremonias` sin sesión → 401, login y `/api/ceremonias` con sesión).

### Ajuste del diseño antes de empezar (15/12/2026)
Al analizar el archivo se confirmó que **cada una de las 101 condiciones fija el primer tramo de la URL** (`slug[0]` o `path === 'x/...'`). Por eso dos rutas con distinto primer tramo nunca compiten entre sí, y alcanza con mantener el orden original **dentro de cada primer tramo**. Así cada archivo de `rutas/` conserva su orden interno y el resultado es idéntico al `if` encadenado.

Reparto por primer tramo:

| Archivo `servidor/api/rutas/` | Primer tramo de la URL |
|---|---|
| `sistema.ts` | `sistema`, `setup` |
| `estadisticas.ts` | `stats`, `asistencia` |
| `configuracion.ts` | `configuracion`, `anfiteatro` |
| `ceremonias.ts` | `ceremonias` |
| `academico.ts` | `profesores`, `carreras`, `materias`, `estudiantes-habilitados` |
| `entregadores.ts` | `entregadores` |
| `usuarios.ts` | `usuarios` |
| `acreditacion.ts` | `acreditacion` |
| `auditoria.ts` | `auditoria` |
| `dispositivos.ts` | `dispositivos` |
| `invitados.ts` | `invitados` |
| `egresados.ts` | `egresados` |
| `seguridad.ts` | `seguridad` |

Cada ruta recibe sólo las variables que usa (`req`, `slug`, `path`, `headers`, `body`). Los imports de cada archivo son sólo los que usa su código. `inicializarTablasAdicionales` y `asegurarInicializacion` van a `servidor/api/inicializacion.ts`; `despacharCredencialEgresado` a `servidor/api/credenciales.ts`.

Hallazgo que **no** se corrige en esta etapa (para no cambiar comportamiento): en `GET sistema/actualizacion` se usa `path.join(...)` pero `path` es el texto de la URL, no el módulo `path` de Node. Hoy eso lanza un error que se atrapa y deja la versión por defecto. Anotado para arreglar después.

### Estado
**Hecha** (15/12/2026).
- `app/api/[...slug]/route.ts` pasó de 5.538 a 60 líneas. Las rutas quedaron en 13 archivos de `servidor/api/rutas/` (el más grande, `egresados.ts`, 1.366 líneas).
- **Verificación de equivalencia:** un script con el compilador de TypeScript comparó el archivo viejo con los nuevos. Resultado: las mismas 101 rutas, con condiciones y cuerpos **idénticos texto por texto**, y el mismo orden dentro de cada tramo de URL. Ningún bloque tenía `return;` vacío (que cambiaría el comportamiento con el enrutador).
- `npx tsc --noEmit`: los mismos 10 errores de tipos previos, ahora en los archivos nuevos (ninguno de nombres faltantes). `npm run build` compila. ESLint: 700 problemas (antes 704).
- **Prueba de humo con base real (PGlite):** `setup/status`, `setup/initialize`, `auth/login`, `ceremonias`, `ceremonias/activa`, `egresados` (alta, lectura, edición, presente, baja), `stats`, `usuarios`, `auditoria`, `seguridad/estado-licencia` y `OPTIONS` responden igual que antes; rutas inexistentes dan el mismo 404 `Ruta <MÉTODO> '<ruta>' no encontrada`.

Hallazgos para revisar (no se cambiaron, para no mezclar con el refactor):
- `POST setup/initialize` acepta claves de instalación fijas en el código además de `SIGIC_SETUP_KEY`. Sólo sirve mientras el sistema no fue inicializado (después responde 409), pero conviene quitarlas.
- `POST seguridad/desbloquear-nfc` usa un PIN maestro por defecto y correos fijos del autor si faltan variables de entorno.
- `GET ceremonias` responde sin sesión.

---

## Entrada 4 — Sistema de diseño compartido

**Pedido:** "segui" (continuar con el plan). El usuario va a rehacer las pantallas, así que primero hace falta una base común de colores y componentes.

### Problema
Cada pantalla define su propia paleta en JavaScript (`const c = oscuro ? {...} : {...}`) y la repite. Hay pantallas que quedan blancas en modo oscuro porque usan `bg-white` fijo.

### Decisiones
- **Los colores son variables CSS** (`--sg-*`) en `src/compartido/diseno/tokens.css`, con un valor para claro (`:root`) y otro para oscuro (`.dark`). El cambio de tema lo hace el navegador solo: **ningún componente necesita saber si está en oscuro**.
- Tailwind 4 las expone como colores con `@theme inline`, así que se usan como clases: `bg-superficie`, `border-borde`, `text-texto`, `text-texto-secundario`, `text-apagado`, `bg-suave`, `bg-entrada`, `bg-fondo`, `text-acento`, `bg-acento`, `text-exito`/`bg-exito-suave`, `text-alerta`/`bg-alerta-suave`, `text-peligro`/`bg-peligro-suave`.
- `src/compartido/diseno/tokens.js` exporta lo mismo para estilos en línea y gráficos: `COLORES.superficie` vale `'var(--sg-superficie)'`. También `PALETA.claro` / `PALETA.oscuro` con los valores reales, por si algo necesita el hex (por ejemplo un PDF).
- Componentes en `src/compartido/diseno/componentes/`, uno por archivo, todos en español: `Boton`, `Tarjeta`, `Insignia`, `CampoTexto`, `Selector`, `Pestanas`, `Tabla`, `EncabezadoModulo`, `EstadoVacio`, `Cargando`, `Modal`.
- Valores de la paleta: los de CONTEXTO.md §10 (los del encabezado y del inicio), sin inventar colores nuevos.
- Se migran a tokens los tres archivos que ya tenían la paleta "oficial" (`EncabezadoGlobal`, `MarcoAdministrativo`, `PanelInicioAdministrativo`): se cambia `const c = oscuro ? … : …` por `COLORES`, que apunta a las variables. El aspecto no cambia.
- Página de catálogo en `/diseno` (sólo lectura, sin datos) que muestra todos los componentes en claro y oscuro, para usar de referencia al rehacer pantallas.
- Las demás pantallas **no** se tocan en esta etapa: se migran cuando se rehagan (etapa 5).

### Cómo verificar
Build, lint sin problemas nuevos, capturas del inicio en claro y oscuro antes y después (deben verse iguales) y captura de `/diseno` en ambos modos.

### Estado
**Hecha** (15/12/2026).
- Tokens en `compartido/diseno/tokens.css` y `tokens.js`; 11 componentes en `compartido/diseno/componentes/`; catálogo en `/diseno`.
- `EncabezadoGlobal`, `MarcoAdministrativo` y `PanelInicioAdministrativo` ya no preguntan por el tema: usan `COLORES`. El encabezado dejó de tener su propio observador de la clase `dark`.
- Verificación: build OK; lint 700 problemas (igual) y los archivos nuevos sin avisos; capturas del inicio antes y después **idénticas** en claro y oscuro (sólo cambia la hora); `/diseno` sin errores de página en ambos modos.
- Detalle: `/diseno` se carga sólo en el navegador (`dynamic` con `ssr: false`) porque lee el tema al iniciar; si no, React da un error de hidratación.
- Hallazgo previo, no tocado: en el inicio con tema claro y fondo de pantalla oscuro, el saludo ("Buenos días…") queda oscuro sobre fondo oscuro. Se resuelve al rehacer el inicio con los tokens.



---

## Entrada 5 — Dividir pantallas grandes: graduados

**Pedido:** "arranca con todo hace lo que tengas q hacer" (seguir con la etapa 5, empezando por graduados, como se propuso).

### Problema
`modulos/graduados/GestionGraduados.jsx` tiene 1.461 líneas: estado, llamadas a la API, filtros, barra de herramientas, tarjetas, tabla, padrón histórico y el modal de edición, todo en un archivo. Usa colores fijos (`bg-white`, `text-slate-900`) que no responden al modo oscuro.

### Plan
Seguir el patrón de CONTEXTO.md §13 (etapa 5):
```text
modulos/graduados/
├── modulo.jsx                      (sin cambios)
├── GestionGraduados.jsx            sólo composición
├── componentes/
│   ├── BarraHerramientasPadron.jsx   título, vista, importar, nuevo, menú
│   ├── PestanasPadron.jsx            ceremonia en curso / padrón general
│   ├── AvisoConvocatoria.jsx         banner "Paso 3"
│   ├── FiltrosPadron.jsx             buscador, resumen y filtros por estado
│   ├── HistorialInstitucional.jsx    participaciones en otras ceremonias
│   ├── PadronVacio.jsx               estado vacío guiado (Excel o manual)
│   ├── InsigniaEstado.jsx            estado del flujo con ícono
│   ├── MenuAccionesGraduado.jsx      menú "…" de cada graduado
│   ├── TarjetasGraduados.jsx         vista en cuadrícula
│   ├── TablaGraduados.jsx            vista en lista
│   ├── PadronGeneral.jsx             pestaña del histórico
│   └── ModalEditarGraduado.jsx       con el Modal y los campos del sistema de diseño
├── ganchos/
│   ├── useGraduados.js               carga, sincronización y acciones (eliminar, vaciar, verificar, editar)
│   ├── useFiltrosPadron.js           búsqueda, filtro por estado, contadores, historial
│   └── useModoVista.js               tarjetas/lista guardado en localStorage
└── datos/
    ├── estados.js                    ESTADOS_FLUJO, FILTROS_ESTADO, siguientePaso
    ├── carreras.js                   carreras predeterminadas del modal
    └── plantilla.js                  descarga de la plantilla Excel
```
- Los colores fijos pasan a tokens (`bg-superficie`, `border-borde`, `text-texto`, `text-apagado`…) para que la pantalla funcione en modo oscuro. Los colores de estado (ámbar, verde, rojo) se mantienen porque comunican significado.
- No cambia el comportamiento: mismas llamadas a la API, mismos eventos de sincronización, misma clave `sigic_vista_graduados` en localStorage, mismos `id` de elementos (`btn-importar-excel`, `buscador-graduados`, `btn-paso3-convocatoria`).
- Los modales compartidos (`ModalCredencial`, `ModalImportar`, `ModalAsignarAsientos`, `FormularioGraduado`) no se tocan acá.

### Cómo verificar
Build, lint sin problemas nuevos, y capturas antes/después en claro y oscuro con datos simulados: vista tarjetas, vista lista, padrón general, búsqueda con historial y modal de edición.

### Estado
**Hecha** (15/12/2026).
- `GestionGraduados.jsx` pasó de 1.461 a 206 líneas (sólo composición). El resto quedó en 16 componentes, 3 ganchos y 3 archivos de datos; el más grande es `ModalEditarGraduado.jsx` (151 líneas).
- Se sumaron cuatro piezas chicas al plan: `Avatar`, `Acompanantes`, `BotonesGraduado` y `Buscador`, porque tarjetas, tabla y padrón general repetían ese marcado.
- La pantalla ahora dibuja su propia tarjeta con tokens (`sinTarjeta: true` en `modulo.jsx`), porque la tarjeta común del marco es `bg-white` fija y las demás pantallas todavía dependen de eso. Cuando se rehaga cada pantalla se hace lo mismo; al final la tarjeta del marco también pasa a tokens.
- `modulo.jsx` dejó de pasar `usuario`, `onVolver` y `onCerrarSesion`, que la pantalla no usaba.
- El modal de edición usa `Modal`, `CampoTexto`, `Selector` y `Boton`. Ahora también se cierra con Escape o tocando afuera. Las carreras con el mismo nombre se muestran una sola vez (la lista predeterminada tenía "Analista de Sistemas" repetida).
- Verificación: build OK; ESLint 686 problemas (antes 700); los archivos nuevos tienen los mismos 2 avisos `set-state-in-effect` que ya tenía el archivo viejo (no se tocaron para no cambiar el comportamiento). Capturas con datos simulados en claro y oscuro: tarjetas, lista, búsqueda con historial, edición y padrón general, sin errores de página. En claro se ve igual que antes; en oscuro ahora la pantalla es oscura (antes quedaba blanca). Prueba de edición: el `PUT /api/egresados/:id` manda el mismo cuerpo que antes y aparece el aviso de éxito.
- Pendiente fuera de esta etapa: el "Circuito operativo" de arriba sigue blanco en modo oscuro.

---

## Entrada 6 — Dividir pantallas grandes: Ingreso (Control de Acreditación)

**Pedido:** el mismo de la entrada 5 ("arranca con todo, hacé lo que tengas que hacer"). Sigue la pantalla más grande después de graduados.

### Problema
`modulos/ingreso/ControlIngreso.jsx` tiene 1.558 líneas. Al leerlo aparece que **más de un tercio es código muerto**:
- La búsqueda manual, el lector de cámara (`html5-qrcode`), la tarjeta de resultado y las funciones `manejarAcreditarGrupo/Egresado/Invitado` no tienen ningún botón ni elemento en pantalla que las use. No existe el contenedor `sigic-reader-container` y nada pone `camaraActiva` en `true`.
- Lo único que llegaba a esa lógica era un "detector de lector USB": si se tipeaba un código y Enter fuera de un campo, buscaba en la API y sonaba, pero el resultado nunca se mostraba.
- `historialIngresos` sólo lo llenaban esas funciones, así que el "Registro de actividad en puerta" del monitor siempre está vacío.
- `mensajeAccion` se guarda pero nunca se muestra (por ejemplo, al desvincular un celular no aparece ningún aviso).
- Error real: en el sonido de "advertencia" se usa `osc1`, que no existe en esa rama, así que ese sonido nunca suena.

La acreditación de verdad (cámara, búsqueda, resultado) vive en `app/acreditacion/page.tsx`, que es lo que abre el QR del puesto móvil.

### Plan
```text
modulos/ingreso/
├── modulo.jsx                     (sin cambios de props, más sinTarjeta: true)
├── ControlIngreso.jsx             sólo composición
├── componentes/
│   ├── EncabezadoAcreditacion.jsx   título, ceremonia/puesto, APK, sonido, volver, cerrar turno
│   ├── EstadoConexion.jsx           conectada / sin conexión y cola pendiente
│   ├── PestanasModalidad.jsx        lector web / terminales / monitor + aforo
│   ├── EditorUrlServidor.jsx        host de la API con IPs sugeridas (se usaba dos veces con código distinto)
│   ├── VistaLectorWeb.jsx           QR del puesto móvil
│   ├── VistaTerminales.jsx          instalar APK, vincular celular, lista de terminales
│   ├── TarjetaTerminal.jsx          un celular vinculado
│   └── VistaMonitor.jsx             tarjetas de aforo y registro de actividad
├── ganchos/
│   ├── useEntornoIngreso.js         ceremonia, ceremonias, asistencia, cambio de ceremonia, manifiesto local
│   ├── useConexionIngreso.js        en línea / sin conexión, cola pendiente y sincronización
│   ├── useDispositivosMoviles.js    lista con sondeo cada 7 s y desvincular
│   └── useUrlServidor.js            URL del servidor, red local detectada y prueba de conexión
└── datos/
    ├── constantes.js                URLs del APK, versión, enlace del puesto móvil
    └── sonidos.js                   reproducirSonido (con el error de `osc1` corregido)
```
- **Se borra el código muerto** (búsqueda, cámara, acreditar, detector USB, historial local). Queda en el historial de git. Cuando se divida `app/acreditacion/page.tsx` se arma ahí un gancho de acreditación compartido, como dice CONTEXTO §13.
- El registro de actividad del monitor se deja con su mensaje de vacío (como se ve hoy) y queda anotado para conectarlo a datos reales.
- `mensajeAccion` pasa a mostrarse como aviso arriba de las pestañas.
- Colores fijos a tokens, como en graduados; la pantalla dibuja su propia tarjeta (`sinTarjeta: true`).
- No cambian: URLs de API, la URL y el token del QR del puesto móvil, el enlace del APK, el sondeo de 7 s, el cambio de ceremonia.

### Cómo verificar
Build, lint, y capturas antes/después en claro y oscuro de las tres pestañas con datos simulados.

### Estado
**Hecha** (15/12/2026).
- `ControlIngreso.jsx` pasó de 1.558 a 70 líneas. El resto quedó en 9 componentes, 5 ganchos (se sumó `useCopiar`) y 2 archivos de datos: 1.067 líneas en total, contra 1.558 antes, porque se fue el código muerto.
- Se borró la búsqueda, la cámara, las funciones de acreditar, el detector de lector USB y el historial local, como estaba planeado.
- `EditorUrlServidor` reemplaza los dos editores de URL que había (uno por pestaña, con código distinto). Ahora los dos muestran las IPs detectadas y el botón «localhost»; antes el de la pestaña web sólo las mostraba al editar y usaba la lista `direcciones` en vez de `interfaces` (se usa `interfaces` y, si no viene, `direcciones`).
- Los avisos (desvincular un celular, sincronizar la cola) ahora se ven, arriba de las pestañas.
- El botón «Test Ping» pasó a llamarse «Probar conexión».
- Verificación: build OK; ESLint del proyecto 635 problemas (antes 686); el archivo viejo tenía 54 problemas y los nuevos 3 (los mismos patrones de efectos que había). Capturas con datos simulados en claro y oscuro de las tres pestañas y del editor de IP, sin errores de página. En oscuro la pantalla ya no queda blanca y se leen textos que antes no (celeste claro sobre blanco).

Hallazgos anotados, no tocados:
- El QR del puesto móvil abre `/acreditacion?token=porteria-movil-sesion-directa`. Ese token es un texto fijo, no una sesión: desde que se quitó el modo demo (entrada 2a) el servidor no lo acepta, así que el celular va a necesitar iniciar sesión. Hay que generar un token real de corta duración para ese QR.
- El «Registro de actividad en puerta» del monitor no tiene fuente de datos; se puede alimentar con la auditoría de acreditaciones.

---

## Entrada 7 — Dividir pantallas grandes: Portería (Seguridad y accesos)

**Pedido:** "continuá con todo" (seguir con todas las pantallas sin pedir permiso por cada una).

### Problema
`modulos/porteria/GestionPorteria.jsx` tiene 1.630 líneas: personal, permisos por ceremonia, dispositivos y tres modales en un archivo, con colores fijos.

### Plan
```text
modulos/porteria/
├── GestionPorteria.jsx              sólo composición
├── componentes/
│   ├── EncabezadoPorteria.jsx         título y acciones (métricas, actualizar, APK, nuevo)
│   ├── MetricasPorteria.jsx           4 tarjetas que también filtran
│   ├── Avisos.jsx                     error y éxito
│   ├── PestanaPersonal.jsx            ceremonia en foco, acciones en lote, filtros y lista
│   ├── FilaPersonal.jsx               una persona con su detalle desplegable
│   ├── PestanaDispositivos.jsx        flota de celulares
│   ├── ModalDiagnosticoDispositivo.jsx
│   ├── ModalNuevoPersonal.jsx
│   └── ModalPaseQr.jsx                pase de inicio de sesión y QR del servidor
├── ganchos/
│   ├── usePersonalPorteria.js         usuarios, ceremonias, permisos y sus acciones
│   ├── useDispositivosPorteria.js     celulares y cierre de sesión remoto
│   ├── useAvisos.js                   error / éxito con tiempo de cierre
│   └── usePreferencia.js              booleano guardado en localStorage
└── datos/
    └── personal.js                    roles, filtros y búsqueda sin tildes
```
- Los datos del APK (versión y enlaces) que repetían Ingreso y Portería pasan a `compartido/datos/app-porteria.js`; Ingreso se actualiza para usarlo.
- Los tres modales usan `Modal` del sistema de diseño; tokens en vez de colores fijos; `sinTarjeta: true`.
- No cambian: llamadas a la API, eventos de sincronización, claves `sigic_porteria_comprimido` y `sigic_porteria_stats`, contenido de los QR (`sigic-login:` y `sigic-config:`).

### Cómo verificar
- `npm run build` compila.
- Con `/api/**` simulado: en la versión vieja y en la nueva se hicieron los mismos pasos (habilitar, matriz de ceremonias, cambiar rol, bloquear, invitar, alta de personal, cerrar sesión remota) y salieron **las mismas 8 llamadas con los mismos cuerpos**.
- Capturas claro y oscuro de las dos pestañas y los tres modales, sin errores de página.

### Estado
**Hecha.** `GestionPorteria.jsx` pasó de 1.630 a 121 líneas.
- Además del plan: `BarraCeremonia.jsx`, `DetallePersonal.jsx` y `Buscador.jsx` (separados de la pestaña y de la fila para que cada archivo haga una cosa) y `ganchos/useTokenAcceso.js` (token del pase QR; el pase se monta con `key` por persona).
- `useCopiar` pasó de `modulos/ingreso/ganchos/` a `compartido/ganchos/` porque lo usan Ingreso y Portería.
- Cambio visible chico: los errores del alta de personal ahora se muestran dentro del modal (antes quedaban detrás, en la pantalla).
- El QR va siempre sobre un recuadro blanco para que la cámara lo lea en modo oscuro.
- ESLint en `modulos/porteria`: de 20 problemas a 3 (los `set-state-in-effect` de carga inicial se dejan igual que en Ingreso).

---

## Entrada 8 — Dividir pantallas grandes: Preparación (butacas)

**Pedido:** "continuá con todo" (seguir con todas las pantallas sin pedir permiso por cada una).

### Problema
`modulos/preparacion/PreparacionCeremonia.jsx` tiene 1.521 líneas: carga de datos, guardado del plano, plantillas, mapa, padrón con filtros, estructura y cuatro modales en un solo archivo, con colores fijos. Además `ModalDespachoCredenciales.jsx` (558 líneas) nunca se muestra: el botón «Finalizar y Despachar QR» siempre navega al módulo Credenciales porque `onNavegar` siempre llega desde el marco.

### Plan
```text
modulos/preparacion/
├── PreparacionCeremonia.jsx         sólo composición
├── componentes/
│   ├── EncabezadoPreparacion.jsx      título y acciones (nuevo, importar, auto-asignar, guardar, despachar)
│   ├── AvisoPreparacion.jsx           mensaje de éxito, advertencia o error
│   ├── IndicadoresButacas.jsx         capacidad, graduados, acompañantes, ocupadas, libres
│   ├── ControlesMapa.jsx              candado del pincel, panel, capa de jura, nivel
│   ├── PestanaMapa.jsx                mapa + ficha de butaca + leyenda de jura + panel lateral
│   ├── FichaAsiento.jsx
│   ├── PanelPinceles.jsx              pinceles y zoom
│   ├── PestanaPadron.jsx              aviso de pendientes, filtros y tabla
│   ├── FiltrosPadron.jsx
│   ├── FilaPadron.jsx
│   ├── PestanaEstructura.jsx          plantillas y dimensiones
│   ├── ModalNuevoGraduado.jsx         usa Modal del sistema de diseño
│   └── ModalAsignacionAutomatica.jsx  (se mueve acá)
├── ganchos/
│   └── usePreparacion.js              datos, plano, guardar, auto-asignar, reincorporar, sentar en butaca
└── datos/
    ├── pinceles.js                    roles del pincel
    ├── plantillas.js                  Auditorio Beltrán, Aula Magna, limpiar
    └── padron.js                      estados, jura, filtros, mapa visual y ficha de butaca
```
- Se borra `ModalDespachoCredenciales.jsx` (código muerto) y la prop `onVolver`, que nadie pasa.
- Tokens en vez de colores fijos; `sinTarjeta: true`. Los colores de los pinceles se mantienen porque son el código de colores del plano.
- No cambian: llamadas a la API (`configuracion/anfiteatro/estructura`, auto-asignación, `egresados/:id/asiento`, actualizar graduado), eventos de sincronización, el evento `sigic-ceremonia-cambiada`, los ids `btn-auto-asignar-butacas` y `btn-finalizar-preparacion` (los usa el tour guiado) ni los componentes compartidos (`SeleccionAsientos`, `ModalAsignarAsientos`, `FormularioGraduado`, `ModalImportar`, `ModalGestionPresencialGraduado`).

### Estado
**Hecha.** Notas:
- Nuevo criterio del usuario (15/12): cada pantalla pensada para el administrativo que la usa a diario; simple, amigable, sin términos técnicos. Se aplicó acá: «Pincel/Capa protocolo/Edición bloqueada» pasan a «Editar sectores», «Ver colores», «Ver juramentos»; pestañas «Plano de la sala», «Padrón y butacas», «Tamaño de la sala»; botones «Repartir butacas», «Guardar plano», «Terminar y enviar credenciales»; filtros «Sin responder», «No asisten», «Sin butaca»; «Subsanar rechazo» → «Volver a incluir».
- `ModalAsignacionAutomatica` se rehízo sobre el `Modal` del sistema de diseño con preguntas simples («¿En qué orden los sentamos?», «¿A quiénes incluimos?»). Mismas opciones enviadas a la API.
- Se agregó «Cualquier juramento» al filtro de jura: antes, una vez elegido un juramento, no había forma de volver a ver a todos.
- El aviso de tipo «advertencia» ahora usa el tono de alerta (antes se veía verde, como un éxito).
- `estructuraOriginal` y `mapaRolesOriginal` se quitaron: se guardaban pero nadie los leía.
- `Buscador` pasa a `compartido/diseno/componentes/Buscador.jsx` y lo usan Graduados, Portería y Preparación (antes había dos copias).
- Verificación: compila; ESLint de la carpeta 24 → 4 avisos (quedan los de efectos que cargan datos, como en los otros módulos). La misma prueba con la API simulada contra la versión vieja y la nueva envía los mismos pedidos (guardar plano con la butaca pintada, reincorporar graduado `{estado:'ACEPTADO',estado_flujo:'COMPLETO'}`, guardar estructura con la plantilla Beltrán y 9 filas, auto-asignar con `criterio/prioridadJuramento/incluirPendientes/ubicarInvitados`). Sin errores de página en modo claro y oscuro.
- Pendiente fuera de esta pantalla: el plano (`SeleccionAsientos`) sigue siendo blanco en modo oscuro; el aviso flotante «Guía operativa» queda por encima de los modales.

## Entrada 9 — Portería pensada para el administrativo

**Pedido:** "que dividas cada sección y emprolijes y hagas todo lo más administrativo posible… lo más accesible, simple, funcional y amigable, sin cosas raras como tokens o configuraciones… si es necesario reconstruir algo hacelo". Vale para toda la plataforma.

### Plan
- La pantalla responde dos preguntas: quién puede controlar el ingreso en cada ceremonia y desde qué celular. Dos pestañas: **Equipo** y **Celulares**.
- Fuera de la vista: tarjetas de métricas y su botón, modo comprimido (`usePreferencia`), botón «Actualizar» (los datos se sincronizan solos), texto del token, ID de telemetría, IP.
- Equipo: selector «Permisos para la ceremonia» con «N de M pueden controlar el ingreso», «Habilitar a todos» / «Quitar a todos», filtro simple (Todos, Pueden trabajar, Sin permiso, Suspendidos), interruptor por persona, «Conectar celular» y «Más opciones» (tarea, ceremonias, reenviar correo, suspender, eliminar).
- «Conectar celular»: código QR con tres pasos. La configuración del servidor queda plegada como «Para soporte técnico».
- Celulares: estado en palabras («Conectado ahora», «Sesión abierta», «Desconectado»), quién lo usa, último uso, «Desconectar» y «Ver datos del celular».
- Alta de persona: por defecto **Portería** (antes Administrativo, que da acceso a todo). La opción de habilitarla en la ceremonia sólo aparece para Portería.
- Mensajes y confirmaciones reescritos en lenguaje común. El módulo pasa a llamarse «Portería» (antes «Seguridad y Portería» / «Seguridad»).
- No cambian: llamadas a la API, eventos de sincronización, formato de los QR (`sigic-login:` y `sigic-config:`, los lee la app Flutter), id del módulo `gestion-porteria`.

### Estado
**Hecha.** La misma prueba con API simulada envía los mismos 8 pedidos que la versión anterior (permiso por ceremonia, cambio de tarea, suspender, reenviar correo, alta con `rol: PORTERIA`, habilitar al nuevo, desconectar celular). Compila; ESLint de la carpeta sin cambios (3 avisos de efectos de carga).

## Entrada 10 — Ceremonias pensada para el administrativo

**Pedido:** aplicar en toda la plataforma el criterio de la entrada 9 (simple, amigable, sin jerga técnica).

### Problema
`modulos/ceremonias/GestionCeremonias.jsx` (826 líneas) mezcla lista, tarjetas, dos formularios casi iguales, el asistente de etapas y una pantalla de carga de 1,5 s falsa. Textos como «Activar Entorno», «Cambiando Hábitat», «Inicialización de nuevo hábitat», «Centro de mando». El asistente llama a `handleAvanzar`, que no existe: el botón «Avanzar a …» rompe la pantalla.

### Plan
```text
modulos/ceremonias/
├── GestionCeremonias.jsx        sólo composición
├── componentes/
│   ├── TarjetaCeremonia.jsx       datos, «qué falta» y la acción que sigue
│   ├── ModalCeremonia.jsx         un solo formulario para crear y editar (Modal del sistema de diseño)
│   └── ModalEtapas.jsx            etapas de la ceremonia y pasar a la siguiente (arregla el botón roto)
├── ganchos/useCeremonias.js       cargar, crear, editar, activar, avanzar, terminar, eliminar
└── datos/ceremonias.js            etapas, estado, filtros, tareas pendientes, siguiente acción
```
- Textos: «Trabajar con esta ceremonia» (antes «Activar Entorno»), «Terminar ceremonia», «En curso / Próximas / Terminadas», «Invitados por graduado», «Fecha límite para confirmar».
- Se quita la espera artificial de 1,5 s y la pantalla «Cambiando Hábitat».
- «Avanzar» usa `PUT ceremonias/:id/estado` con la etapa siguiente; el servidor ya valida cada paso y su mensaje se muestra tal cual.
- No cambian: llamadas a la API, `onCambioCeremonia`, destinos de navegación, ids `btn-nueva-ceremonia`, `input-*-ceremonia`, `btn-crear-submit-ceremonia`, `btn-paso*`. Se corrige el destino `seleccion-asientos` del asistente a `preparacion-ceremonia` (donde se asignan butacas).

### Estado
**Hecha.** `GestionCeremonias.jsx` pasa de 826 a 115 líneas. El botón «Avanzar» ya no rompe la pantalla. `Aviso` (mensaje de éxito, advertencia o error) pasa a `compartido/diseno/componentes/Aviso.jsx` y lo usan Preparación y Ceremonias. Prueba con API simulada: editar (`PUT ceremonias/2` con los mismos campos), activar, terminar (`PUT ceremonias/1/estado {estado:'FINALIZADA'}`), eliminar y crear + activar; sin errores de página.
- Pendiente detectado: la barra «Circuito operativo institucional» del marco queda blanca en modo oscuro y por encima del fondo de los modales; se trata aparte, en el marco común.

## Entrada 11 — Marco común: barra de pasos y recordatorio flotante

**Pedido:** mismo criterio en toda la plataforma.

### Problema
La barra «Circuito Operativo Institucional · Flujo Guiado» que se ve arriba de cada pantalla usaba colores fijos (quedaba blanca en modo oscuro) y jerga («Padrón», «Convocar», «Despachar correos», «Acreditación»). El recordatorio «Guía Operativa» aparecía a los 12 s en cada pantalla, cada vez, y por encima de los modales.

### Plan y resultado (**Hecha**)
- `CircuitoOperativoPasosCompacto`: «Pasos de la ceremonia», pasos 1 a 5 (Ceremonia, Graduados, Invitaciones, Butacas, Ingreso) con detalle simple; tokens; `nav` + `aria-current="step"`. Se conserva la clave `sigic_circuito_comprimido`.
- `SugerenciaFlotantePaso`: pregunta corta («¿Ya mandaste las invitaciones?») y botón «Sí, …»; aparece a los 20 s, una sola vez por pantalla y sesión (se recuerda en `sessionStorage`), debajo de los modales (`z-30`). Se quitó el paso 5, que no ofrecía nada.

## Entrada 12 — Invitaciones (Convocatoria) pensada para el administrativo

### Problema
`modulos/convocatoria/GestionConvocatoria.jsx` (993 líneas): ocho tarjetas de números que también son pestañas, dos botones que llevan a butacas, seis botones de íconos por fila sin texto, textos como «Fase 3 · Convocatoria Masiva», «Despachar», «Nómina», «Subsanar Rechazo». `enviarCredencialIndividual` no se usa. La etiqueta «Confirmado» de la fila mira sólo `ACEPTADO` aunque el filtro también cuenta `CONFIRMADO`.

### Plan
```text
modulos/convocatoria/
├── GestionConvocatoria.jsx        sólo composición
├── componentes/
│   ├── EncabezadoConvocatoria.jsx   título, ver el correo, siguiente paso
│   ├── QueHacerAhora.jsx            las acciones en lote que tocan ahora (invitar a los que faltan, recordar, credenciales)
│   ├── FiltrosConvocatoria.jsx      grupos con cantidad, búsqueda, carrera, descargar lista
│   ├── BarraSeleccion.jsx           acciones para los marcados
│   ├── FilaGraduado.jsx             datos, estado, acción principal y menú «Más»
│   ├── ModalCorreo.jsx              cargar o corregir el correo (Modal del sistema de diseño)
│   ├── ModalDespachoMasivo.jsx      (se mueve acá)
│   └── ModalVistaPreviaCorreo.jsx   (se mueve acá)
├── ganchos/useConvocatoria.js     carga, invitar, confirmar, corregir correo
└── datos/convocatoria.js          grupos, filtros, CSV, enlace del portal, mensaje de WhatsApp
```
- Grupos con nombres simples: Todos, Falta invitar, Sin responder, Confirmaron, No asisten, Faltan acompañantes, Credencial para enviar, Sin correo.
- Se quita el botón «Actualizar» (los datos se sincronizan solos) y la función sin uso.
- No cambian: llamadas a la API, enlaces del portal, texto de WhatsApp, ids `btn-template-studio`, `btn-paso4-preparacion`, `btn-despachar-pendientes`, `tab-convocatoria-*`.

### Estado
**Hecha.** `GestionConvocatoria.jsx` pasó de 993 a 161 líneas. Además:
- Los envíos en lote piden confirmación antes de arrancar («Le vamos a mandar la invitación por correo a N graduados»), porque el modal de envío empieza a mandar apenas se abre.
- «Confirmar asistencia» y «Volver a incluir» también piden confirmación.
- `compartido/componentes/ModalConfirmacion.jsx` usa los tokens del sistema de diseño (se ve bien en modo oscuro) y el tipo `info` usa el color primario.
- El módulo se llama «Invitaciones» y usa `sinTarjeta: true`.
- Prueba con datos simulados: mismas llamadas que antes (`POST egresados/:id/enviar-invitacion`, `PUT egresados/:id` con el correo, `PUT egresados/:id/responder-invitacion`), sin errores en la página.


---

## Entrada 13 — Docentes pensada para el administrativo

### Problema
`modulos/docentes/GestionProfesores.jsx` (933 líneas): tres tarjetas de números, chips de carreras en mayúsculas, formulario que se abre arriba de la lista con etiquetas de 8 px, tarjetas con textos de relleno («Padrino Activo», «Docente Beltrán», «Habilitado para Entrega de Diplomas») que no dicen nada real, botones de solo ícono y un modal de ficha que repite lo que ya muestra la tarjeta. Colores fijos (no se ve en modo oscuro).

### Plan
```text
modulos/docentes/
├── GestionProfesores.jsx         sólo composición
├── componentes/
│   ├── EncabezadoDocentes.jsx      título, descargar lista, importar Excel, agregar docente
│   ├── FiltrosDocentes.jsx         búsqueda, carrera (con «Sin materias»), orden
│   ├── TarjetaDocente.jsx          nombre, DNI, materias (ver todas), Editar y Quitar con texto
│   ├── ModalDocente.jsx            alta y edición en el Modal del sistema; materias con buscador
│   └── ModalImportarProfesores.jsx (se mueve acá)
├── ganchos/useDocentes.js        carga, guardar, quitar, mensaje
└── datos/docentes.js             filtro, orden, carreras, CSV
```
- Un aviso simple «N docentes no tienen materias asignadas · Ver cuáles» en lugar de las tarjetas de números.
- Se quita el modal de ficha (lo que mostraba ya está en la tarjeta) y los textos de relleno.
- No cambian: llamadas a la API (`obtenerProfesores`, `crearProfesor`, `editarProfesor`, `eliminarProfesor`, `obtenerCarreras`, `obtenerMaterias`) ni los datos enviados (`nombre`, `dni`, `materia`, `materias_ids`), ids `btn-importar-docentes` y `btn-agregar-profesor`.

### Estado
**Hecha.** `GestionProfesores.jsx` pasó de 933 a 84 líneas. Además:
- `ModalImportarProfesores` se rehízo sobre el `Modal` del sistema (misma lógica e ids); los CSV se leen como texto UTF-8 para que los acentos no se rompan, y los errores se muestran en un aviso en lugar de `alert`.
- Corregido: al cambiar de carrera en el formulario no aparecían materias, porque se comparaba el id numérico con el texto del selector.
- Prueba con datos simulados: mismos pedidos que antes (`POST profesores`, `PUT profesores/:id`, `DELETE profesores/:id`, `POST profesores/importar`) y sin errores en la página.


---

## Entrada 14 — Ajustes pensada para el administrativo

### Problema
`modulos/ajustes/PanelAjustes.jsx` (817 líneas): siete pestañas mezclan lo que usa el administrativo (datos de la institución, carreras y materias, auditorio, apariencia) con cosas técnicas (modo mantenimiento, ruta `/admin`, acceso oculto con 5 clics, formato del identificador `{CARRERA}-{LEGAJO}-{AÑO}`, «servidor SMTP o Resend»). Cada dato de la institución tiene su propio botón Guardar. Los modales de carrera y materia usan `alert` para los errores. Colores fijos (no se ve en modo oscuro).

### Plan
```text
modulos/ajustes/
├── PanelAjustes.jsx            sólo composición: encabezado, pestañas y aviso
├── componentes/
│   ├── SeccionInstitucion.jsx    datos de la institución y acompañantes por graduado, un solo «Guardar cambios»
│   ├── SeccionCarreras.jsx       carreras y sus materias por año
│   ├── ModalCarrera.jsx          nueva carrera (Modal del sistema)
│   ├── ModalMateria.jsx          nueva materia (Modal del sistema)
│   ├── SeccionApariencia.jsx     fondo, día/noche, cuadrícula y marca de agua
│   └── SeccionSoporte.jsx        lo técnico, separado y avisado: interruptores, identificador y prueba de correo
├── ganchos/
│   ├── useAjustes.js             carga, guardar varios, interruptores (mismos eventos y claves de localStorage)
│   ├── useCarreras.js            carreras, materias y docentes
│   └── useApariencia.js          fondo, cuadrícula y marca de agua
└── datos/ajustes.js              pestañas, campos con textos simples, interruptores
```
- Nuevo componente compartido `compartido/diseno/componentes/Interruptor.jsx` (switch accesible).
- Pestañas: Institución, Carreras y materias, Auditorio, Apariencia, Soporte técnico (con la aclaración «Estas opciones las maneja el equipo técnico»).
- Se quita el pie con «Diseñar auditorio» (ya es una pestaña) y «Cerrar sesión» (está en el menú del usuario).
- No cambian: claves de ajustes, llamadas a la API (`obtenerAjustes`, `actualizarAjuste`, `enviarCorreoPrueba`, `obtenerCarreras`, `crearCarrera`, `obtenerMaterias`, `crearMateria`, `obtenerProfesores`), eventos `sigic-*-cambiado(a)` y claves de localStorage.

### Estado
**Hecha.** `PanelAjustes.jsx` pasó de 817 a 49 líneas. Además:
- Pausar el portal de graduados pide confirmación antes, porque deja afuera a todos los graduados.
- Los errores de carreras y materias se muestran en el aviso de la pantalla en lugar de `alert`.
- Prueba con datos simulados, vieja contra nueva: los mismos pedidos (`PUT configuracion/:clave`, `POST correo/prueba`, `POST materias`, `POST carreras`) y sin errores en la página.


---

## Entrada 15 — Reportes pensada para el administrativo

### Problema
`modulos/reportes/PanelReportes.jsx` (656 líneas): banner oscuro «Módulo Analítico · Centro de Informes SiGIC», textos como «Descargas de Auditoría», estados crudos de la base (`COMPLETO`, `CARGA_INCOMPLETA`) en la tabla, columna «ID» que en realidad es el número de fila, «Acción Manual / Acreditar» sin confirmación y con `alert` si falla, un bloque `<style>` con animaciones de orbes que no se usan, colores fijos (no se ve en modo oscuro) y código de un encabezado propio que ya no se usa (`sinEncabezado`).

### Plan
```text
modulos/reportes/
├── PanelReportes.jsx          sólo composición: encabezado, indicadores, pestañas
├── componentes/
│   ├── EncabezadoReportes.jsx   título, «Acta del acto», «Actualizar»
│   ├── Indicadores.jsx          confirmaron, tienen butaca, llegaron (con barra)
│   ├── PestanaResumen.jsx       detalle de graduados e invitados, mejor promedio, descargas
│   ├── TablaGraduados.jsx       buscador y tabla con estados en palabras
│   └── TablaInvitados.jsx       buscador, tabla y «Marcar que llegó» con confirmación
├── ganchos/useReportes.js     carga, marcar presente, mensaje
└── datos/reportes.js          cuentas, estados en palabras, filtros, descargas CSV
```
- No cambian: llamadas a la API (`obtenerGraduados`, `obtenerInvitados`, `obtenerCeremoniaActiva`, `marcarPresente`), columnas y nombres de los CSV, `ModalActaCierre`.

### Estado
**Hecha.** `PanelReportes.jsx` pasó de 656 a 61 líneas. «Marcar que llegó» pide confirmación y los errores van al aviso de la pantalla. Prueba con datos simulados, vieja contra nueva: mismos porcentajes y el mismo pedido (`PUT invitados/:id/presente`), sin errores en la página.


---

## Entrada 16 — Credenciales pensada para el administrativo

### Problema
`modulos/credenciales/DespachoCredenciales.jsx` (611 líneas): textos como «Emisión y Despacho de Credenciales QR», «Despachar a Todos», «Atención Administrativa… Requiere Acción», «¡Validación Completa!», «Listo p/ Enviar». El envío masivo manda a todos los confirmados con correo, aunque ya tengan la credencial o no tengan butaca, y usa `confirm`/`alert` del navegador. Colores fijos (no se ve en modo oscuro).

### Plan
```text
modulos/credenciales/
├── DespachoCredenciales.jsx     sólo composición
├── componentes/
│   ├── EncabezadoCredenciales.jsx  título, imprimir, siguiente paso (ingreso)
│   ├── QueFalta.jsx                quién no tiene butaca o correo, y «Enviar a los N que faltan»
│   ├── ProgresoEnvio.jsx           barra mientras se envían
│   ├── FiltrosCredenciales.jsx     búsqueda, estado y carrera
│   └── FilaCredencial.jsx          datos, butaca, acompañantes, estado, ver y enviar
├── ganchos/useCredenciales.js    carga, enviar uno, enviar varios con progreso
└── datos/credenciales.js         estados en palabras, filtros, cuentas
```
- **Cambio de comportamiento:** el envío en lote manda sólo a los que tienen butaca y correo y todavía no recibieron la credencial (antes mandaba a todos los confirmados con correo, repitiendo envíos). Reenviar a uno sigue estando en cada fila. Se confirma con el diálogo del sistema.
- No cambian: `POST egresados/:id/enviar-credencial`, carga con `obtenerGraduados`/`obtenerInvitados` por ceremonia, sincronización, `ModalCredencial`, ids `btn-despachar-masivo-top` y `btn-continuar-porteria`.

### Estado
**Hecha.** `DespachoCredenciales.jsx` pasó de 611 a 82 líneas. Prueba con datos simulados, vieja contra nueva: el envío individual hace el mismo pedido; en el envío en lote la versión vieja mandaba también a quien ya la tenía y a quien no tenía butaca (3 pedidos), la nueva sólo al que estaba listo (1 pedido), como se planeó. Sin errores en la página.


---

## Entrada 17 — Dividir Centro de control (soporte técnico)

### Problema
`modulos/infraestructura/CentroControl.jsx` (1.193 líneas) es la pantalla del equipo técnico (no figura en el menú). Tiene en un solo archivo el estado y las acciones de licencia, bloqueo, llaves NFC, alertas, respaldo y reinicio, más las cinco pestañas. Colores fijos (no se ve en modo oscuro) y el reinicio usa `prompt` del navegador.

### Plan
Como es la parte técnica, se conserva todo lo que hace; el objetivo es dividirla y que se vea bien en los dos modos.
```text
modulos/infraestructura/
├── CentroControl.jsx            sólo composición: encabezado, pestañas, aviso
├── componentes/
│   ├── PestanaAcceso.jsx          PIN maestro, QR y bloqueo
│   ├── PestanaGafetes.jsx         llaves NFC de personas y celulares
│   ├── PestanaLicencia.jsx        licencia y alertas
│   └── PestanaBaseDatos.jsx       estado, respaldo y reinicio
├── ganchos/useCentroControl.js  estado y acciones (las mismas llamadas a la API)
└── datos/equipo.js              equipo técnico precargado para las llaves NFC
```
- Pestañas con nombres más cortos: Movimientos, PIN y bloqueo, Llaves NFC, Licencia, Base de datos.
- El reinicio pide escribir RESET en un modal del sistema en lugar de `prompt`.
- `PanelAuditoriaMovimientos.jsx` (1.710 líneas) queda para una entrada aparte.
- No cambian: llamadas a la API de seguridad y sistema, valores por defecto, `permitido` del módulo.

### Estado
**Hecha.** `CentroControl.jsx` pasó de 1.193 a 61 líneas; el contenido de cada pestaña se movió tal cual y los colores fijos se cambiaron por los del sistema de diseño. Prueba con datos simulados: las cinco pestañas abren sin errores y la carga hace los mismos pedidos (`seguridad/estado-licencia`, `seguridad/auditoria-integridad`, `setup/status`, `auditoria`).

Para revisar (no se cambió): el cliente tiene valores de respaldo sensibles, un código TOTP fijo para «Sincronizar los 5 Tags» cuando no se escribe uno y una URI `otpauth://` con secreto fijo si el servidor no manda la suya, además de correos personales como valores por defecto del formulario NFC.


---

## Entrada 18 — Dividir Auditoría de movimientos (soporte técnico)

### Problema
`modulos/infraestructura/PanelAuditoriaMovimientos.jsx` (1.710 líneas): en un archivo están los filtros, el texto en palabras de cada movimiento, el inspector de JSON, el estado y la carga con actualización cada 15 segundos, y dos vistas completas (la simple y la detallada). Colores fijos.

### Plan
Es parte del Centro de control (equipo técnico); se conserva lo que hace, se divide y se pasa a los colores del sistema de diseño.
```text
modulos/infraestructura/
├── PanelAuditoriaMovimientos.jsx   sólo elige la vista
├── componentes/
│   ├── VistaAuditoriaSimple.jsx      lista corta de movimientos en palabras
│   ├── VistaAuditoriaDetallada.jsx   tabla o línea de tiempo con todos los datos
│   ├── InsigniaAccion.jsx            etiqueta de color por categoría
│   ├── InspectorJson.jsx
│   └── BotonCopiar.jsx
├── ganchos/useAuditoria.js         carga, filtros, páginas, descarga CSV
└── datos/auditoria.js              filtros, texto en palabras, tiempo relativo, categorías
```
- No cambian: `obtenerRegistrosAuditoria`, `obtenerIntegridadAuditoriaYAlertas`, la clave `sigic_auditoria_minimalista`, el CSV y `generarNarrativaHumana` (sigue exportado).

### Estado
Hecha. `PanelAuditoriaMovimientos.jsx` quedó en 15 líneas. Prueba con datos simulados en las dos vistas (simple y detallada): mismo texto en pantalla, mismos pedidos (`GET /api/auditoria?limite=300`, `GET /api/seguridad/auditoria-integridad`) y ningún error, igual que la versión anterior.

## Entrada 19 — Rehacer el Manual de uso para el personal administrativo

### Problema
`modulos/manual/ManualUsuarioWeb.jsx` (2.077 líneas) más `MotorLibroManual.jsx`: el manual es un libro que se da vuelta hoja por hoja, con sonido, zoom y pantalla completa. El texto es diminuto (8 a 11 px), difícil de leer, y usa palabras técnicas («endpoint», «token», «pipeline», «OTP», «JWT», «IP y puerto»). Además, la página 10 tiene un interruptor que **activa o desactiva el modo mantenimiento** y el manual también se abre sin iniciar sesión en `/manual`: un manual no debe cambiar la configuración del sistema.

### Plan
Reconstruirlo como una guía de lectura simple:
```text
modulos/manual/
├── ManualUsuarioWeb.jsx        compone índice + sección + botones Anterior/Siguiente
├── componentes/
│   ├── IndiceManual.jsx        lista de temas (en celular, un selector)
│   ├── SeccionManual.jsx       dibuja los bloques de un tema
│   ├── ImagenManual.jsx        captura con «Ampliar» (usa Modal)
│   └── CredencialManual.jsx    tarjeta imprimible con QR al manual (se conserva)
└── datos/secciones.js          todo el texto del manual, en lenguaje simple
```
- Texto de tamaño normal, colores del sistema de diseño, buscador de temas.
- El contenido es el mismo, reescrito sin palabras técnicas. Se suma «Quiénes hicimos SiGIC» con el equipo y el contacto de ayuda.
- Se quita el interruptor de mantenimiento: el manual explica que lo maneja el equipo técnico desde Ajustes › Soporte técnico.
- Se borra `MotorLibroManual.jsx`. La dependencia `react-pageflip` queda en `package.json` hasta poder regenerar el `package-lock` (en la nube `npm` no llega a cdn.sheetjs.com).
- No cambian: la ruta `/manual`, las imágenes de `public/manual/`, el `id` del módulo (`manual-usuario`) ni la credencial con QR.

### Estado
Hecha. `ManualUsuarioWeb.jsx` quedó en 76 líneas; el texto vive en `datos/secciones.js` (13 temas). Se ajustaron los nombres a los que usa hoy el sistema (Editor de Anfiteatro › «Pasillo / Bloq.», Invitaciones › «Más › Copiar su enlace», Ingreso › «Vincular celular a la ceremonia»). Probado en el panel y en `/manual` sin sesión (computadora y celular): índice, buscador, Anterior/Siguiente, imagen ampliada y tarjeta con QR; sin errores y sin ningún pedido de escritura al servidor (antes el manual podía cambiar el modo mantenimiento).

## Entrada 20 — Dividir el Panel del graduado

### Problema
`modulos/portal-graduado/PanelGraduado.jsx` (618 líneas) junta la carga de datos, el formulario de acompañantes, los padrinos, la confirmación final, la barra superior, la bienvenida con el próximo paso, el resumen de la ceremonia y las pestañas. Los demás archivos del portal están sueltos en la raíz del módulo y usan colores fijos. Al quitar un padrino, un error se muestra con `alert()`.

### Plan
Lo usa el graduado desde su celular: tiene que ser simple y amable. Se conserva lo que hace y se divide:
```text
modulos/portal-graduado/
├── PanelGraduado.jsx              sólo compone
├── componentes/
│   ├── EncabezadoPortal.jsx        logo, ceremonia y «Cerrar sesión»
│   ├── BienvenidaGraduado.jsx      saludo, próximo paso y avance de 4 pasos
│   ├── ResumenCeremonia.jsx        fecha, lugar, juramento y padrinos
│   ├── PestanasGraduado.jsx        (conserva los id tab-graduado-*)
│   ├── FormularioAcompanante.jsx   (movido)
│   ├── ListaAcompanantes.jsx       (movido)
│   ├── SeccionPadrinos.jsx         (movido)
│   └── ModalConfirmacionFinalGraduado.jsx (movido)
├── ganchos/usePanelGraduado.js     carga, acompañantes, padrinos, confirmación final
└── datos/portalGraduado.js         fecha de la ceremonia, pasos y próximo paso
```
- Colores del sistema de diseño en esos archivos.
- El error al quitar un padrino se muestra en el aviso de la pantalla, no con `alert()`.
- No cambian: las llamadas al servidor, los avisos de sincronización, los id de las pestañas ni los textos de validación.
- `PantallaCredencialConfirmada`, `PantallaAceptacion` e `HistorialGraduado` quedan para la entrada siguiente.

### Estado
Hecha. `PanelGraduado.jsx` quedó en 134 líneas. Prueba con datos simulados (celular) contra la versión anterior: mismo saludo y próximo paso, mismos pedidos al agregar (`POST /api/invitados`) y eliminar (`DELETE /api/invitados/11`) un acompañante, sin errores. El texto de confirmación al eliminar ahora dice «Vas a quitar a … de tu lista. Su butaca queda libre.». El componente compartido `Aviso` suma el tono `info`.

## Entrada 21 — Sacar los secretos del código

### Problema
El repositorio es público y tenía escritos el PIN maestro, el secreto del código del celular (TOTP), la clave privada Ed25519 que firma llaves NFC y licencias, dos claves de instalación y correos personales como valores por defecto. Con eso cualquiera podía fabricar una llave NFC de SUPER_ADMIN o volver a correr la instalación inicial. Se corrigió primero sobre `master` (PR #20); esta entrada trae lo mismo a la versión nueva.

### Plan
- Todo secreto sale de variables de entorno, leídas en `servidor/seguridad/cuentas-dueno.ts` (`cuentasDueno`, `esCuentaDueno`, `aliasDeCuentaDueno`, `secreto`). Lista en `codigo/plataforma/SEGURIDAD.md` y en `.env.example`.
- `scripts/generar-secretos.mjs` crea valores nuevos y sólo los imprime.
- Instalación inicial: exige `SIGIC_SETUP_KEY` y no se puede repetir.
- NFC: se verifica sólo con la clave configurada, exige correo y no cae en cuentas por defecto.
- El QR del TOTP sólo lo reciben las cuentas de dueño; el Centro de control y la pantalla de bloqueo ya no muestran PIN ni QR fijos.
- Las cuentas creadas por NFC o por el lote del equipo tienen contraseña aleatoria.
- Los DNI y correos de ejemplo en formularios pasan a ser genéricos.

### Estado
Hecha.

## Entrada 22 — Portal del graduado: aceptación, historial y pase confirmado

### Problema
- `PantallaAceptacion.jsx` (282 líneas): muestra errores con `alert()`, arma su propio modal y su propio historial, y usa colores fijos.
- `HistorialGraduado.jsx` (132 líneas): mezcla la lista, el estado de cada participación y la pantalla, con colores fijos.
- `PantallaCredencialConfirmada.jsx` (646 líneas): junta en un archivo la barra, la confirmación, el calendario, el grupo con butacas, compartir, el panel de fotos y la hoja para imprimir. Además, **los enlaces de calendario (Google, Outlook y .ics) tienen fija la fecha 27/08/2026** sin importar la ceremonia real, y si la ceremonia no tiene fecha se inventa una.

### Plan
Lo usa el graduado desde el celular: simple y amable. Se conserva todo lo que hace.
```text
modulos/portal-graduado/
├── PantallaAceptacion.jsx          sólo compone
├── HistorialGraduado.jsx           sólo compone (sigue exportando ListaHistorialGraduado)
├── PantallaCredencialConfirmada.jsx sólo compone
├── componentes/
│   ├── DetallesInvitacion.jsx       carrera, ceremonia, fecha, lugar y plazo
│   ├── ModalRechazo.jsx             con el Modal compartido
│   ├── TarjetaParticipacion.jsx / ListaHistorialGraduado.jsx
│   ├── EncabezadoPase.jsx / ConfirmacionPase.jsx / AgregarCalendario.jsx
│   ├── GrupoYButacas.jsx / CompartirPase.jsx / PanelCelebracion.jsx
│   └── HojaImprimiblePase.jsx       (queda en blanco y negro: es para papel)
├── ganchos/usePaseGraduado.js      copiar enlace, imprimir con datos frescos, .ics
└── datos/participacion.js, datos/paseGraduado.js
```
- Colores del sistema de diseño (también en `pantalla-credencial.css`, con `var(--sg-*)`), menos la hoja para imprimir.
- Los errores al aceptar o rechazar se muestran en un `Aviso`, no con `alert()`.
- Los enlaces de calendario usan la fecha de la ceremonia (18 a 21 h, hora argentina). Si no hay fecha, no se ofrece el calendario y se lee «Fecha a confirmar».
- No cambian las llamadas al servidor, el contenido del QR ni el enlace para compartir.

### Estado
Hecha. Las tres pantallas quedaron en 21 a 100 líneas cada una, con colores del sistema de diseño (la hoja para imprimir sigue en blanco y negro). Se probó en celular con datos simulados contra la versión anterior: aceptación, historial y pase muestran lo mismo y hacen los mismos pedidos al servidor (`PUT /api/egresados/7/responder-invitacion`; en el pase, `invitados`, `profesores`, `entregadores` y `egresados/7`), sin errores. Cambios a la vista:
- un error al responder ahora aparece en la pantalla (antes era un `alert()`);
- el enlace a Google Calendar pasó de la fecha fija 27/08/2026 a la de la ceremonia (por ejemplo, 20/12/2026 de 18 a 21 h);
- los botones dicen «Ahora sí quiero participar», «Volver» y «Sí, no voy a participar».


## Entrada 23 — Acceso: inicio de sesión del personal

### Problema
El inicio de sesión del personal está repartido en archivos sueltos en la raíz de `modulos/acceso/`. `FormularioInicioSesion.jsx` (329 líneas) junta en un solo archivo el formulario, la recuperación de clave, el bloqueo por intentos, el aviso de mayúsculas y los accesos de ayuda. `DisenoAutenticacion.jsx` y `CampoFormulario.jsx` usan colores fijos, sin el sistema de diseño.

### Plan
Es lo primero que ve el personal cada día: simple y claro. Se conserva lo que hace.
```text
modulos/acceso/
├── PaginaInicioSesion.jsx          sólo compone (igual que antes)
├── FormularioInicioSesion.jsx      sólo compone: ingreso o recuperación
├── DisenoAutenticacion.jsx         con tokens (panel institucional con bg-marca)
├── CampoFormulario.jsx             con tokens
├── componentes/
│   ├── FormularioIngreso.jsx        correo, clave, recordar, mayúsculas, bloqueo
│   ├── RecuperarClave.jsx           pedir el enlace para restablecer
│   └── AccesosAyuda.jsx             «¿Sos egresado?», manual y soporte
├── ganchos/useInicioSesion.js      estado, envío, bloqueo y recuperación
└── datos/pasosCircuito.js          los 4 pasos del panel institucional
```
- Textos más simples: «Ingresar», «Restablecer tu contraseña», «Ingresá un correo válido».
- No cambian las llamadas al servidor, la clave `sigic_correo_recordado` de `localStorage` ni el evento `ir-a-login-egresado`.
- El acceso de graduados, la pantalla de selección, el restablecimiento y el video quedan para las entradas siguientes.

### Estado
Hecha.
- El panel institucional va siempre oscuro: en vez de `bg-marca` (que en modo oscuro se vuelve claro) la sección lleva la clase `dark`, que aplica los tokens oscuros sólo ahí.
- Se arregló el bloqueo por intentos: `cliente/api/sesion.ts` no pasaba `segundosRestantes` en el error, así que la cuenta regresiva del botón nunca aparecía. Ahora el botón dice «Esperá 2:05 para volver a intentar».
- Se sacó la etiqueta de versión del pie del panel (dato técnico).
- Probado con Playwright en escritorio, celular, modo claro y oscuro: campos vacíos, clave incorrecta, bloqueo y recuperación de clave. Mismos pedidos al servidor que antes y ningún error de página.

## Entrada 24 — Acceso: ingreso del graduado con código

### Problema
`InicioSesionGraduado.jsx` (465 líneas) junta todo: pedir el código por correo o DNI, elegir la inscripción cuando hay varias, el aviso de inasistencia, escribir el código, los dos temporizadores y el modal del equipo. Usa colores fijos (`#0EA5E9`, `slate-*`, `rose-*`) y textos en mayúsculas diminutas difíciles de leer.

### Plan
Es la puerta de entrada de los egresados, muchos desde el celular: letra legible, un paso por vez, mensajes claros.
```text
modulos/acceso/
├── InicioSesionGraduado.jsx              sólo compone (mismo nombre y props)
├── componentes/graduado/
│   ├── PasoIdentificacion.jsx             correo o DNI, inscripciones, pedir código
│   ├── ListaInscripciones.jsx             elegir ceremonia/carrera cuando hay varias
│   ├── AvisoInasistencia.jsx              cuando ya avisó que no va
│   ├── PasoCodigo.jsx                     escribir el código, vencimiento, reenviar
│   └── ModalEquipo.jsx                    equipo de desarrollo (con el Modal compartido)
├── ganchos/useIngresoGraduado.js         estado, temporizadores, pedir y verificar código
└── datos/equipoDesarrollo.js             integrantes del proyecto
```
- Tokens del sistema de diseño; nada de `text-[9px]`/`text-[10px]` en mayúsculas.
- El DNI de ejemplo pasa a un número genérico.
- No cambian las llamadas `solicitarOTP`/`verificarOTP`, el pedido automático cuando llega `emailInicial` ni lo que recibe `onLoginExitoso`.

### Estado
Hecha.
- El pedido automático con `emailInicial` ahora se hace una sola vez (con un `useRef`), aunque React monte dos veces en desarrollo.
- El campo del código acepta sólo números y usa `autoComplete="one-time-code"` para que el celular lo sugiera.
- Probado con Playwright (celular y escritorio): elegir entre varias inscripciones, código incorrecto, volver y pedir con DNI (el DNI se limpia a números) y espera por demasiados pedidos. Mismos pedidos al servidor que antes y sin errores de página.

## Entrada 25 — Acceso: restablecer la contraseña

### Problema
`RestablecerContrasena.jsx` (280 líneas) repite a mano los campos de contraseña (ya existe `CampoFormulario`), mezcla las reglas con la vista y usa colores fijos. Si se abre sin enlace válido, recién avisa al tocar «Guardar». El tilde de «Mayúsculas y minúsculas» queda invisible cuando se cumple (blanco sobre verde claro).

### Plan
La usa el personal al recibir el correo para crear o cambiar su contraseña: tiene que ser obvio qué falta.
```text
modulos/acceso/
├── RestablecerContrasena.jsx              sólo compone (mismo nombre, sin props)
├── componentes/restablecer/
│   ├── RequisitosContrasena.jsx            medidor y lista de requisitos
│   ├── EnlaceInvalido.jsx                  sin enlace: explica cómo pedir otro
│   └── ContrasenaGuardada.jsx              éxito e ir a ingresar
├── ganchos/useRestablecerContrasena.js    estado y envío
└── datos/reglasContrasena.js               evaluar la contraseña (función pura)
```
- Los dos campos usan `CampoFormulario`.
- Sin `token` en la URL se muestra de entrada el aviso con el botón para pedir otro enlace.
- No cambian `restablecerContrasena(token, password)`, la regla de envío (8 caracteres, número o símbolo, coinciden) ni la ruta `/restablecer-contrasena`.

### Estado
Hecha. Probado con Playwright (celular y escritorio): sin enlace, contraseñas distintas (botón deshabilitado), error del servidor y éxito. Mismo pedido al servidor que antes y sin errores de página. Se arregló el tilde invisible de «Mayúsculas y minúsculas».

## Entrada 26 — Acceso: pantalla de inicio (selección de acceso)

### Problema
`PantallaSeleccionAcceso.jsx` (622 líneas) junta en un archivo: el aviso de mantenimiento, la portada «Próximamente», el menú para elegir cómo entrar, el modal del proyecto, la animación de desintegración en canvas (el «chasquido» de 5 clics en el logo), el efecto de seguir el mouse y ~200 líneas de CSS dentro de un `<style>`. Colores fijos. Importa `ModalRecorridoVideo` y guarda `mostrarTourVideo`, pero nunca lo muestra: el video del recorrido no se usa en ningún lado.

### Plan
Es la primera pantalla pública. Se conserva todo lo que hace (mantenimiento, portada, chasquido, menú, modal del proyecto), dividido y con tokens.
```text
modulos/acceso/
├── PantallaSeleccionAcceso.jsx           sólo compone (mismo nombre y props)
├── componentes/seleccion/
│   ├── AvisoMantenimiento.jsx             sistema en mantenimiento
│   ├── PortadaProximamente.jsx            logo, título, «Ingresar»
│   ├── MenuAcceso.jsx                     personal, graduado o manual
│   └── ModalProyecto.jsx                  proyecto final y equipo (Modal compartido)
├── ganchos/
│   ├── useRevelarAcceso.js                clics en el logo, chasquido, revelar
│   └── useSeguirMouse.js                  posición del mouse para el fondo
├── efectos/polvoChasquido.js             animación de partículas en canvas
├── datos/frasesLogo.js                   frases al pasar por el logo
└── seleccion-acceso.css                  animaciones (antes en el <style>)
```
- Se borra `ModalRecorridoVideo.jsx` (código muerto).
- El equipo sale de `datos/equipoDesarrollo.js` (el mismo del ingreso del graduado).
- Textos: «Ingreso del personal», «Soy graduado», «Manual de uso».
- No cambian las props que pasa `App.jsx`.

### Estado
Hecha.
- `modulos/acceso/` quedó sin errores de eslint (antes tenía 3, todos en esta pantalla y en el video).
- Las animaciones de temblor y levitación usan `translate`/`rotate` sueltos para no pisar el giro 3D del logo.
- Probado con Playwright (escritorio y celular): portada, 5 clics con la animación y el menú, volver, modal del proyecto, «Ingresar»; mantenimiento → ingreso del personal; acceso visible → «Soy graduado». Sin errores de página.
- Con esto queda terminado todo `modulos/acceso/`.

## Entrada 27 — Etapa 6a: el escritorio sale de `App.jsx` (y se borra)

### Problema
`App.jsx` tiene 2.027 líneas. Más de un tercio no es el orquestador sino el modo «escritorio» (`EscritorioSIGIC`, ~725 líneas: ventanas, barra de tareas, menú contextual, fondos) y un `AdminDock` (~90 líneas) que no se usa en ningún lado.

### Plan
Primer paso de la etapa 6, mecánico y sin cambiar comportamiento:
```text
modulos/escritorio/EscritorioSigic.jsx    EscritorioSIGIC movido tal cual (exportado como EscritorioSigic)
compartido/datos/correo.js                normalizarCorreoInstitucional (lo usan App y el escritorio)
```
- Se borra `AdminDock` (código muerto).
- Se ajustan sólo los `import` de cada archivo; el cuerpo de `EscritorioSIGIC` no cambia.
- Lo que sigue de la etapa 6 (ganchos de sesión, `resolverVista.js`, `src/aplicacion/`) va en entradas siguientes.

### Estado
Hecha. `App.jsx` pasa de 2.027 a 1.198 líneas.
- También se borró el estado `dockPosicion` (sólo lo usaba `AdminDock`) y los imports que quedaron sin uso.
- El modo escritorio no se podía abrir (`estiloInterfaz` arrancaba en `'dashboard'` y nada lo pasaba a `'escritorio'`). **El dueño decidió borrarlo** (15/12/2026): se eliminó `modulos/escritorio/`, el estado `estiloInterfaz`/`cambiarEstiloInterfaz`, la clave `sigic_estilo_interfaz` (ya no se lee ni se escribe), la opción `cambiar-dashboard` del menú y el `formato` de Graduados. El tablero con `MarcoAdministrativo` es la única forma. Las clases CSS del escritorio en `globals.css` (`.sigic-window`, `.sigic-taskbar`, `.sigic-os-*`…) quedan para limpiar en la etapa 7, revisando antes que no las use otra pantalla.
- `App.jsx` queda en 1.168 líneas.
- eslint: mismos 4 errores que antes, ahora repartidos 2 en `App.jsx` y 2 en el escritorio. `tsc` sin errores nuevos.
- Probado con Playwright: inicio, graduados y ceremonias con sesión administrativa muestran lo mismo que antes y sin errores de página.

## Entrada 28 — Etapa 6b: lectura de la sesión y de la URL fuera de `App.jsx`

### Problema
`App.jsx` (1.168 líneas) lee de `localStorage`, `sessionStorage` y la URL con funciones anónimas dentro de los `useState`. Eso lo vuelve difícil de leer y imposible de probar.

### Plan
Paso chico y sin cambiar comportamiento: esas lecturas iniciales pasan a funciones con nombre en `aplicacion/lecturaInicial.js` (`leerTokenInvitacion`, `leerDesafioQrNfc`, `leerModoPreview`, `leerSesionAdminInicial`, `leerUsuarioAdminInicial`, `leerSesionGraduadoInicial`, `leerUsuarioGraduadoInicial`). `App.jsx` las llama. Los efectos, el cierre de sesión y el ruteo (CASOS de CONTEXTO §4.4) quedan para entradas siguientes.

### Estado
Hecha. `App.jsx` pasa de 1.168 a 1.123 líneas. Mismo comportamiento: eslint con los mismos 2 errores de antes en `App.jsx`, `tsc` sin errores nuevos, y las pruebas de Playwright del panel y del login dan lo mismo.

## Entrada 29 — Etapa 6c: el actualizador de la app instalada sale de `App.jsx`

### Plan
El efecto que busca actualizaciones en la versión instalada (Tauri) pasa a `aplicacion/ganchos/useActualizadorTauri.js`. Mismo comportamiento: sólo corre dentro de la app instalada, pregunta con un cuadro y descarga si se acepta.

### Estado
Hecha. Probado con build, tsc, eslint y las pruebas de Playwright del panel.

## Entrada 30 — Etapa 6d: se borra el actualizador de la app

### Plan
Pedido del dueño: el actualizador no va a funcionar, hay que borrarlo con todo lo que dependa de él. Se borran: el gancho `useActualizadorTauri`, el módulo `actualizacion/` (id `actualizar-sigic`) y su entrada en el registro, `ModalActualizarSigic`, el estado, el evento `sigic-solicitar-actualizador` y los dos modales en `App.jsx`, la opción del menú Ctrl K, la dependencia `@tauri-apps/plugin-updater`, y en `src-tauri` el plugin, el permiso y la configuración `updater`. La insignia de versión pasa a ser sólo informativa (ya no abre nada ni pide inicio de sesión). Las copias viejas de `entregable/` y `docs/` no se tocan.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores de antes, eslint con los mismos 2 errores de `App.jsx`, y la prueba de Playwright del panel (inicio, graduados, ceremonias) sin errores de página. Se actualizaron `package-lock.json` y `Cargo.lock`. Ctrl K ya no ofrece «Actualizar».

## Entrada 31 — Etapa 6e: apariencia global y modo mantenimiento salen de `App.jsx`

### Plan
Dos ganchos nuevos en `aplicacion/ganchos/`: `useAparienciaGlobal` (fondo, cuadrícula, marca de agua y su sincronización por eventos) y `useModoMantenimiento` (estado y sincronización con el manual y los ajustes). Se borra `toggleMantenimiento`, que nadie llamaba. Mismo comportamiento.

### Estado
Hecha. `App.jsx` baja a 994 líneas. Build OK, `tsc` con los mismos 9 errores, eslint con los mismos 2 errores de antes, y el panel (inicio, graduados, ceremonias) sin errores de página.

## Entrada 32 — Etapa 6f: el arranque de la aplicación sale de `App.jsx`

### Plan
Todo el efecto `inicializarApp` (tarjeta NFC en la URL, licencia, configuración inicial, validación de la sesión guardada, ceremonia activa, ajustes del servidor y pausa del splash) pasa a `aplicacion/ganchos/useArranqueApp.js`. Se mueve tal cual, con los mismos pasos y en el mismo orden. Los tres estados que sólo él maneja (`requiereSetup`, `estadoLicenciaSeguridad`, `cargandoSetup`) viven en el gancho; `App.jsx` le pasa los setters del resto.

### Estado
Hecha. `App.jsx` baja de 994 a 855 líneas. Build OK, `tsc` con los mismos 9 errores, eslint con los mismos 2 errores de antes y el panel (inicio, graduados, ceremonias) sin errores de página.

## Entrada 33 — Etapa 6g: la sincronización entre pestañas sale de `App.jsx`

### Plan
Los efectos que mantienen al día las sesiones (personal y graduado) y la presentación inicial cuando cambia `localStorage` en otra pestaña, más los dos `ref` que usan, pasan a `aplicacion/ganchos/useSincronizacionPestanas.js`. El gancho devuelve `adminActivoRef` y `graduadoActivoRef` porque el interceptor de 401 de `App.jsx` los sigue usando. Se mueve tal cual, sin cambiar el comportamiento.

### Estado
Hecha. `App.jsx` baja de 855 a 804 líneas. Build OK, `tsc` con los mismos 9 errores, eslint con los mismos 2 errores y el panel sin errores de página. Prueba nueva (`prueba_pestanas.js`): al cerrar la sesión en una segunda pestaña, la primera vuelve a la pantalla de acceso.

## Entrada 34 — Etapa 6h: el ruteo de vistas sale de `App.jsx`

### Plan
La decisión de qué pantalla mostrar (los CASOS de CONTEXTO §4.4) pasa a una función pura, `aplicacion/resolverVista.js`, que devuelve un nombre de vista a partir de la URL, el host y el estado. Las tres vistas grandes con lógica propia salen a `aplicacion/vistas/`: `VistaInvitacion` (enlace con `?token=`), `VistaGraduado` (sesión del graduado, con la franja de vista previa) y `VistaAdministrador` (módulo dentro del marco). `App.jsx` queda con el estado, los manejadores y un `switch` corto. Se quita además la rama muerta `else if (false && …)` del caso E.1. Mismo orden de prioridades que antes.

### Estado
Hecha. `App.jsx` baja de 804 a 687 líneas (desde 1.123 al empezar la etapa 6b). Build OK, `tsc` con los mismos 9 errores, eslint con los mismos 2 errores. Probado con Playwright: panel del personal, inicio de sesión del personal, ingreso del graduado, pantalla de inicio (portada, mantenimiento, menú), restablecer contraseña, pantallas del portal del graduado y cierre de sesión entre pestañas, todos sin errores de página (el único aviso, en la prueba del graduado a 1280 px, viene del guion de prueba y no de la app).

## Entrada 35 — Documentos al día
CONTEXTO.md (estado de la etapa 6, estructura de `src/aplicacion/`) y RELEVO.md (tabla de PR, qué sigue) puestos al día hasta la entrada 34, a pedido del dueño. Copia de RELEVO.md en `/mnt/project-files/sigic/`.

## Entrada 36 — Etapa 6i: sesiones e interceptor de 401 salen de `App.jsx`

### Plan
Tres ganchos nuevos en `aplicacion/ganchos/`: `useSesionAdmin` (iniciar y cerrar sesión del personal), `useSesionGraduado` (iniciar y cerrar sesión del graduado, aceptar o rechazar la invitación y `limpiarTodo`) y `useInterceptor401` (el `fetch` que avisa cuando la sesión venció). Las funciones se mueven tal cual. Una mejora: el interceptor se registra una sola vez, pero antes llamaba a las funciones de cierre de la primera pintada, con valores viejos (por ejemplo `esModoPreview`); ahora llama siempre a la última versión mediante `ref`.

### Estado
Hecha. `App.jsx` baja de 687 a 507 líneas (desde 2.261). Build OK, `tsc` con los mismos 9 errores, eslint con los mismos 2 errores. Probado: prueba nueva `prueba_401.js` (una respuesta 401 con la sesión del personal abierta cierra la sesión y vuelve a `/`), más panel, inicio de sesión del personal, ingreso del graduado, pantalla de inicio, portal del graduado y cierre entre pestañas, sin errores de página.

## Entrada 37 — Etapa 6j: enlace de invitación, menú global y lecturas de navegación salen de `App.jsx`

### Plan
`useEnlaceInvitacion` (aislar la sesión previa al entrar por `?token=` y validar el enlace; se borra `datosToken`, que nadie leía), `useMenuGlobal` (menú Ctrl K y modal «Acerca de») y, en `lecturaInicial.js`, `leerPantallaAdminInicial` y `leerVistaLoginInicial`. Mismo comportamiento.

### Estado
Hecha. `App.jsx` baja de 507 a 402 líneas. Build OK, `tsc` con los mismos 9 errores, eslint con 1 error de los 2 de antes (el otro se fue con el efecto movido). Probado con Playwright: prueba nueva `prueba_invitacion.js` (enlace `?token=` válido abre la aceptación de la invitación; inválido muestra el error), más 401, panel, inicio de sesión, pantalla de inicio, cierre entre pestañas y portal del graduado, sin errores de página.

## Entrada 38 — Etapa 6k: `App.jsx` pasa a `aplicacion/Aplicacion.jsx`

### Plan
Para bajar de 300 líneas: `useAjustesDeAcceso` (los ajustes de acceso guardados en el navegador: presentación inicial, acceso oculto, acceso directo y pantalla de carga ya vista), `vistas/CapasGlobales.jsx` (asistente flotante, menú Ctrl K y «Acerca de»), `vistas/VistaSistema.jsx` (manual directo, puente QR/NFC, licencia bloqueada, carga y configuración inicial) y `vistas/VistaAcceso.jsx` (inicio de sesión, ingreso del graduado, manual, portal y pantalla de inicio). Después el archivo se mueve a `src/aplicacion/Aplicacion.jsx` y las dos páginas de Next (`app/page.tsx` y `app/admin/page.tsx`) lo importan desde ahí. Mismo comportamiento.

### Estado
Hecha. **Etapa 6 terminada**: `App.jsx` (2.261 líneas al empezar) pasó a `aplicacion/Aplicacion.jsx` con 281 líneas. Build OK, `tsc` con los mismos 9 errores, eslint en `src/aplicacion` con el único error que ya había. Probado con Playwright: enlace de invitación válido e inválido, 401, panel, menú Ctrl K y «Acerca de» (`prueba_menu_global.js`, sin la opción «Actualizar»), inicio de sesión, ingreso del graduado, pantalla de inicio, restablecer contraseña, cierre entre pestañas y portal del graduado, sin errores de página.

## Entrada 39 — Etapa 7: se borra el CSS que ninguna pantalla usa

### Plan
`globals.css` tiene 1.631 líneas y 307 clases. Una búsqueda en todo `src/` muestra que unas 230 no aparecen en ningún archivo (modo escritorio, pantalla de arranque vieja, asientos, equipo, etc.). Se borran con un script (postcss) que sólo quita las reglas cuyos selectores usan clases sin ninguna referencia, ni escrita ni armada con plantilla (`sigic-x-${…}`), y los `@keyframes` que quedan sin uso. Antes y después se comparan capturas de pantalla de las pantallas principales, y se lo hace en un paso aparte de la separación del CSS por módulo.

### Estado
Hecha. Resultados:
- `globals.css` pasó de 1.631 a 59 líneas: sólo queda la base (colores de fondo y texto, fuente, tema de Tailwind, comportamiento táctil) y las dos animaciones de entrada. Se borraron 703 reglas de clases que ningún archivo de `src/` nombra (modo escritorio, arranque viejo, ventanas, equipo, etc.), los `@keyframes` sin uso, los duplicados (el archivo tenía bloques pegados dos veces) y las 8 variables `--sigic-*` de `:root` que nadie leía.
- El CSS que sí se usa se repartió por módulo y lo importa el componente que lo necesita: `app/not-found.css` (404), `compartido/componentes/mapa-asientos.css` (mapa y escenario, con el código de colores de butacas), `compartido/componentes/pantalla-carga.css`, `compartido/marco/marco.css` (marca de agua), `modulos/ingreso/control-ingreso.css` (tema claro de acreditación) y `modulos/asistente-operativo/asistente-operativo.css`.
- Verificación: build OK, `tsc` con los mismos 9 errores, y 51 capturas (17 pantallas × celular, escritorio y modo oscuro) antes y después con comparación píxel a píxel: sin diferencias salvo el reloj del panel y el ruido del código QR. Más la página 404 a mano y las pruebas funcionales de siempre.
- Herramientas usadas (guardadas en `/mnt/project-files/sigic/herramientas/`): `limpiar_css.cjs` (borra reglas sin uso con postcss), `separar_css.cjs` (reparte por módulo) y `capturas_css.js` (capturas para comparar).

## Entrada 40 — Se saca `react-pageflip`

### Plan
Ningún archivo de `src/` importa `react-pageflip`; sólo figura en `package.json` y `package-lock.json`. Se quita de ambos.

### Estado
Hecha (junto con la entrada 41). `package.json` y `package-lock.json` sin `react-pageflip`; el lock sólo pierde las líneas de ese paquete.

## Entrada 41 — Modo oscuro de asientos y del editor del anfiteatro

### Plan
`SeleccionAsientos.jsx` y `EditorAnfiteatro.jsx` usaban colores fijos (`bg-white`, `slate-*`), por eso se veían blancos en modo oscuro. Se pasan a los tokens (`bg-superficie`, `bg-fondo`, `bg-suave`, `bg-pista`, `border-borde`, `text-texto`, `text-texto-secundario`, `text-apagado`, `text-tenue`, `bg-primario`/`text-sobre-primario`). El módulo Anfiteatro pasa a `sinTarjeta: true`, porque el editor ya trae su propia tarjeta. Los colores de rol de butaca (azul, verde, rojo, violeta, ámbar) no cambian: son un código de colores. `ModalActaCierre.jsx` NO se toca a propósito: el acta es una hoja para imprimir y firmar, y tiene que ser blanca siempre.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, sin errores de página en claro y oscuro. Limitación: con la API simulada el editor se queda en «Cargando» (necesita una ceremonia real), así que la vista cargada se verificó sólo por el reemplazo mecánico de clases, no por captura.

## Entrada 42 — App móvil: se saca el ingreso de demostración

### Plan
La app Flutter tenía dos botones («Entrar en Modo Demostración» en Ajustes e «Ingreso de Demostración» en el modal de ingreso) que guardaban un token falso (`bypass-demo-porteria`). El servidor ya no acepta ese bypass desde la etapa 2a, así que sólo quedaban botones que no sirven. Se borran los dos botones, `_iniciarDemo`, `_ejecutarLoginDemo` y `iniciarSesionDemo`. No se toca el selector de servidor (`urlBaseDemo`/`esEntornoDemo`), que es sólo una dirección.

### Estado
Hecha. **No se pudo compilar:** en este entorno no hay Flutter ni Dart, así que el cambio se revisó a mano (sin referencias sueltas a lo borrado). Hay que correr `flutter analyze` antes de publicar la app.

## Entrada 43 — La API: `egresados.ts` y `seguridad.ts` se dividen

### Plan
`rutas/egresados.ts` (1.366 líneas) y `rutas/seguridad.ts` (788) se parten en los tramos que ya traían marcados con comentarios, sin tocar la lógica ni el orden: `egresados-consulta`, `-alta` (alta, importación, correo y OTP), `-presentismo`, `-asientos` y `-vacias`; `seguridad-licencia` y `seguridad-activacion`. `egresados.ts` y `seguridad.ts` quedan como archivos chicos que reúnen los tramos en el mismo orden, así que `enrutador.ts` no cambia. Se hizo con un script (`herramientas/dividir_rutas.py`) que además saca los imports que cada archivo no usa.

### Estado
Hecha. Misma cantidad de rutas (22 y 13), build OK, `tsc` con los mismos 9 errores, eslint con los mismos 50 avisos de antes (heredados), API respondiendo y panel sin errores de página.

## Entrada 44 — Portal del graduado: la pantalla del juramento se rehace y se limpian los colores sueltos

### Plan
El dueño pidió mejorar estéticamente el portal que usa el graduado. Lo que más desentonaba: la pestaña **Juramento** (`compartido/componentes/SeccionJuramento.jsx`) tenía colores fijos de modo claro (blanco, `slate-*`), así que sobre el fondo oscuro del portal quedaba un título invisible y tarjetas blancas; además usaba letra de máquina en mayúsculas y jerga («Protocolo Académico», «Respuesta en estrado»). Se rehace con tokens y textos simples: título «Tu juramento», dos opciones tipo selector (`role=radio`, con el texto en frase normal y cursiva) y «¿Querés avisarnos algo?». Se conservan los id `tarjeta-formula-dios-patria`, `tarjeta-formula-patria`, `textarea-juramento-comentarios` y `btn-guardar-juramento`, y el guardado (mismo PUT). También: la separación entre el resumen y las pestañas (un `m-0` anulaba el `space-y`), y los restos de `indigo-50`/`sky-50`/`white` en Padrinos, Acompañantes y el formulario, pasados a tokens.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, portal sin errores de página (aceptación, historial, pase, y la prueba nueva `prueba_juramento.js`: elegir fórmula y guardar mensaje mandan el mismo PUT). Capturas antes/después en `/mnt/project-files/sigic/capturas/comparativas/portal-del-graduado/`; las hace `herramientas/capturas_portal_panel.js`.

## Entrada 45 — Preparación de ceremonia (butacas): se simplifica la pantalla

### Plan
El dueño mandó una captura de la pantalla vieja («Distribución y Asignación de Butacas», la que está en producción) y pidió reconstruirla. Esa versión ya estaba rehecha en el PR #9; este paso la lleva más lejos con el mismo criterio (personal administrativo, simple, sin jerga): el encabezado deja a la vista sólo «Repartir butacas» y «Guardar plano» (alta de graduado e importación pasan al menú «Más»), con un aviso claro del paso siguiente («Terminar y enviar credenciales»); los cinco recuadros de números se reemplazan por una barra de avance («Personas con butaca: 2 de 5») con tres datos (sin butaca, ocupadas, libres); los tres grupos de botones de filtro del padrón pasan a un filtro rápido por butaca y dos listas (respuesta y juramento); y el plano de la sala deja de ser blanco en modo oscuro (suelo, butaca libre y reservada usan los tokens `--sg-*` en `mapa-asientos.css`). Los colores por rol de butaca no cambian.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, y `prueba_preparacion.js` en claro y oscuro sin errores de página y con los mismos pedidos al servidor que antes (guardar plano, volver a incluir, repartir). Pendientes que NO se tocaron: el selector Baja/Alta del plano viene de la librería `@jcancelo/mapa-asientos-sigic` y sigue claro; la primera columna de butacas se ve recortada a la izquierda con el zoom por defecto (ya pasaba antes); `ModalAsignarAsientos.jsx` sigue con colores claros fijos.

## Entrada 46 — El modo claro pasa a ser el de siempre; el oscuro queda como opción

### Plan
El dueño pidió que todo arranque en modo claro y que el oscuro se pueda elegir después. El tema se decide por el «fondo» (`sigic_fondo` en el navegador): hasta ahora, si nadie había elegido uno, se usaba `beltran` (oscuro). Se agrega `FONDO_POR_DEFECTO = 'alabaster'` (claro) en `compartido/datos/fondos-pantalla.js` y se usa en todos los lugares donde se leía ese valor con `'beltran'` como respaldo (apariencia global, Ajustes, Centro de control, pantalla de licencia y el interruptor día/noche de la barra). El interruptor ahora arranca en «claro» salvo que ya haya un fondo oscuro guardado. Quien ya eligió un fondo oscuro lo conserva. El oscuro se elige con el interruptor de la barra o en Ajustes > Apariencia.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores. Se sacaron capturas de las 17 pantallas en claro y oscuro con el tema realmente forzado (`herramientas/capturas_tema_real.js`; las capturas «claro» de pasos anteriores usaban el fondo oscuro por defecto, por eso esta pasada de revisión). Pendiente de mirar con calma: las pantallas de Preparación, Graduados y Portal en claro.

## Entrada 47 — Manual de uso: se reconstruye como guía por etapas, con portada y avance

### Plan
El dueño pidió reconstruir y mejorar todo el manual (ya estaba simplificado en el PR #18, pero sigue siendo un índice plano de 13 temas y entrar a «Preguntas frecuentes» es lo único que se ve de entrada). Cambios: (1) **portada** con «¿Qué necesitás hacer?» (accesos directos por tarea) y los temas agrupados por etapa (Preparar la ceremonia, El día del acto, Después y ayuda); (2) índice lateral agrupado por etapa, con tilde en los temas ya leídos y barra de avance (se guarda en el navegador, clave nueva `sigic_manual_vistos`); (3) cada tema muestra tiempo de lectura; (4) nuevo bloque **checklist** (lista para tildar) en «Antes de empezar» y «El día del acto»; (5) buscador que muestra resultados con el fragmento donde aparece la palabra. No se tocan textos de fondo ni imágenes; la ruta pública `/manual` sigue igual.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, eslint sin avisos nuevos. Prueba `herramientas/prueba_manual.js` en PC y celular: portada, tema, lista para tildar, búsqueda con fragmentos y tilde de leídos (se guarda en `sigic_manual_vistos`), sin errores de página. Nuevos: `datos/etapas.js`, `componentes/PortadaManual.jsx`, `componentes/ResultadosBusqueda.jsx`; reescritos `IndiceManual.jsx`, `useManual.js`.

## Entrada 48 — Pantalla de inicio de la plataforma con el diseño de la landing

### Plan
El dueño vio la landing pública (`codigo/landing`: «El día de tu graduación, sin complicaciones», con «Consultar mi pase» y «Soy organizador») y la pantalla de inicio de la plataforma («Estamos preparando algo importante») y pidió que la plataforma use ese diseño. Se rehace `PortadaProximamente.jsx`: etiqueta «Estamos terminando los últimos detalles», título nuevo, texto, dos botones («Consultar mi pase» lleva al ingreso del graduado, «Soy organizador» al del personal) y los cuatro pasos (invitación, asistencia, ubicación, QR). Se conserva el logo con el truco de los toques para revelar el menú completo y el pie con la versión. La landing no se toca.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores. Captura en PC y celular sin errores de página; «Consultar mi pase» abre el ingreso del graduado. Capturas en `capturas/comparativas/manual/` (`despues-inicio-*`).

## Entrada 49 — Bucle de sesión: el 401 de un token viejo ya no cierra la sesión nueva

### Plan
Probando el PR #35 se vio un bucle: un pedido hecho con un token viejo devolvía 401, el interceptor de `fetch` cerraba la sesión, y el cierre invalida todas las sesiones del usuario (también la recién abierta). Arreglos: (1) `aplicacion/ganchos/useInterceptor401.js` ahora anota con qué token salió cada pedido y sólo cierra si ese token es el vigente; reacciona sólo a 401 (un 403 es «sin permiso», no «sesión vencida») y no repite el cierre durante 3 segundos; (2) `servidor/api/enrutador.ts`: si una ruta responde 403 «No autorizado» pero en realidad la sesión no sirve (falta, venció o fue revocada), ahora responde 401; con sesión válida sin permiso sigue siendo 403. Eso corrige `/api/egresados` y todas las demás rutas de una vez.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores. Prueba `herramientas/prueba_interceptor.js`: un 401 de un token viejo deja la sesión abierta; un 401 con el token actual la cierra. El cambio del servidor (403→401) no se pudo ejecutar acá por falta de base de datos.

## Entrada 50 — Pantalla de inicio: vuelve la animación de escritura y la goma

### Plan
El dueño pidió que el título nuevo de la pantalla de inicio tenga la animación de la landing: se escribe letra por letra con una falta («complicasiones»), se corrige, y una goma lo borra. Se porta tal cual el script de `codigo/landing/index.html` a un componente `TituloEscrito.jsx` (con su `titulo-escrito.css` al lado) y se usa en `PortadaProximamente.jsx`. Respeta «reducir movimiento» (muestra el título entero, quieto). En celulares la goma se oculta por el ancho.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, sin errores de página. Capturas del tipeo, la corrección y la goma en `capturas/comparativas/manual/despues-titulo-*.png`.

## Entrada 51 — Dos arreglos más del bucle de sesión

### Plan
Probando con el login real aparecieron dos causas más: (1) `PanelInicioAdministrativo.jsx` cerraba la sesión por su cuenta ante un 401 de `/stats` o `/egresados`, salteándose el interceptor (que ignora los 401 de tokens viejos), y además tenía `onCerrarSesion` en las dependencias del efecto, que cambia en cada render y lo hacía correr una y otra vez. Ahora el panel no cierra sesión (lo hace el interceptor) y se sacó la propiedad `onCerrarSesion` (también de `modulos/inicio/modulo.jsx`). (2) `useSesionAdmin.cerrarSesionAdmin` borraba el token antes de llamar a `/auth/logout`, así que el cierre salía sólo con la cookie —que podía ser de la sesión nueva— y la revocaba (sube `session_version`). Ahora llama al servidor primero, con el token que se está cerrando, y recién después limpia el navegador. Reproducido y confirmado por el dueño con el login real en su PC.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, eslint sin errores.

## Entrada 52 — Menús de fila: ya no los corta la tabla

### Plan
En Invitaciones, con pocos graduados, el menú «…» de la fila («Mandar por WhatsApp», «Copiar su enlace»…) quedaba cortado dentro de la tabla (tiene `overflow`) y tapaba la fila. Se crea `compartido/diseno/componentes/MenuDesplegable.jsx`: el panel se dibuja en el `<body>` con posición fija, se abre hacia abajo y, si no entra, hacia arriba; se cierra con Escape, al tocar afuera, al elegir una opción o al mover la pantalla. Se usa en `convocatoria/componentes/FilaGraduado.jsx` y en `graduados/componentes/MenuAccionesGraduado.jsx` (la propiedad `haciaArriba` ya no hace falta). Se revisaron los otros menús: los de `BarraHerramientasPadron`, `EncabezadoPreparacion` y `EncabezadoGlobal` están en encabezados, fuera de contenedores con scroll, y no se cortan.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores. Prueba `herramientas/prueba_menu_fila.js` (Invitaciones con 1 graduado que confirmó): el menú se abre hacia arriba, completo y por encima de todo, y se cierra con Escape; sin errores de página.

## Entrada 53 — «En vivo» reconstruida, y Butacas (cuadro «Asignar butaca» en oscuro, plano cortado)

### Plan
Tras mergear el PR #35 quedaban pantallas fuera del patrón nuevo. La única visible en el menú es **En vivo** (`modulos/en-vivo`): una tarjeta blanca fija (en modo oscuro quedaba un bloque blanco), letras de 9–10 px y palabras técnicas («telemetría», «entorno en curso», «métricas de operación»). Se rehace con el criterio administrativo: `sinTarjeta`, tokens, texto en lenguaje de todos los días y números grandes. Estructura: `componentes/` (banner con barra de avance «96 de 330 ya entraron», cuatro números, gráfico de entradas por hora, entradas por parentesco, últimas entradas, siguiente ceremonia), `ganchos/useEstadoCeremonia.js` (misma carga y refresco cada 15 s) y `datos/fase.js`. Se conserva el Acta oficial (`ModalActaCierre`, id `btn-abrir-acta-oficial`). «Asistente operativo» y «Portal institucional» están fuera del menú (`enMenu: false`): se evalúa su uso aparte. En Butacas se corrige el cuadro «Asignar butaca» en modo oscuro y la primera columna cortada del plano.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, eslint sin errores nuevos. **En vivo** rehecha (capturas antes/después en claro y oscuro en `capturas/comparativas/en-vivo/`, script `herramientas/captura_envivo.js`). **Butacas:** `compartido/componentes/ModalAsignarAsientos.jsx` pasa a tokens (era blanco fijo en oscuro) y sube los textos de 8–10 px a 11–12 px (`herramientas/captura_modal_asientos.js`); en `mapa-asientos.css` el plano ya no se corta por la izquierda: el marco crece hasta contener todas las columnas y, si no entran, se desplaza hacia el costado (antes se centraba y cortaba la primera columna). `SeleccionAsientos.jsx` alinea a la izquierda con `mx-auto` en los hijos. **Quedan sin rehacer** `asistente-operativo` y `portal-institucional`: están fuera del menú (`enMenu: false`) y nada los enlaza; se propone borrarlos (decisión del dueño).

## Entrada 54 — Se borran «Asistente operativo» y «Portal institucional»

### Plan
El dueño decidió borrarlos (16/12/2026: «borralo nomas»). El **Asistente operativo** estaba oculto del menú (`enMenu: false`) y nada lo enlazaba. El **Portal institucional** era una página informativa vieja (portada, circuito, cronograma, autoridades, preguntas frecuentes) con datos escritos a mano; sólo se llegaba por las direcciones `/landing`, `/evento`, `/nerd` o `?vista=landing`, y su función la cubren la landing pública y la pantalla de inicio nueva. Se borran `modulos/asistente-operativo/` y `modulos/portal-institucional/`, sus entradas en `modulos/registro.js` y `compartido/permisos.ts`, el caso `portal-institucional` de `aplicacion/vistas/VistaAcceso.jsx`, la propiedad `onSeleccionarLanding` y la regla de `resolverVista.js` / `lecturaInicial.js`. Esas direcciones viejas pasan a mostrar la pantalla de inicio. No se toca `codigo/landing` (la landing pública).

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores. Prueba `herramientas/prueba_rutas_borradas.js`: `?vista=landing` ahora muestra la pantalla de inicio; `/manual` y `/` siguen bien; sin errores de página. (`/landing` y `/evento` ya daban 404 de Next, no había página en `app/` para ellas.)

## Entrada 55 — Pantalla «Autorización requerida» reescrita (y por qué no seguía tras desbloquear)

### Plan
El dueño reportó que la pantalla decía «Sistema desbloqueado exitosamente mediante TOTP_RFC6238» pero no entraba a la plataforma. Causa: el código del celular sólo levanta el **bloqueo manual** (`licencia_bloqueo_remoto`). Si la licencia en sí es inválida (firma que no coincide con la clave pública cargada en Vercel, `SIGIC_LICENCIA` faltante o vencida, o dominio no autorizado), el servidor sigue devolviendo `bloqueado: true`, `resolverVista` vuelve a mostrar la misma pantalla y el cartel de éxito engaña. Se reescribe `compartido/componentes/PantallaBloqueoLicencia.jsx` con tokens (claro por defecto, oscuro opcional), lenguaje simple (sin «Ed25519», «TOTP_RFC6238» ni nombres del equipo) y animación: al verificar, check animado y entrada a la plataforma; si el código es correcto pero la licencia sigue inválida, se dice **el motivo real en palabras simples** y se lleva a la pestaña «Licencia». Lógica en `bloqueo-licencia/usarDesbloqueo.js`, textos en `bloqueo-licencia/motivos.js`, estilos junto al componente. No se toca ningún secreto ni variable de entorno.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores. Prueba `herramientas/prueba_bloqueo.js` con respuestas simuladas: (1) código correcto pero licencia inválida → ya no dice «éxito»; muestra «La licencia no coincide con las llaves actuales» y abre la pestaña Licencia; (2) todo bien → tilde animado, barra y entra. Capturas en `capturas/comparativas/bloqueo/`. **Para el dueño:** si en producción pasa el caso (1), hay que emitir una licencia firmada con las llaves actuales (`scripts/generar-secretos.mjs`) y cargarla como `SIGIC_LICENCIA` en Vercel, o pegarla en la pestaña «Licencia».

## Entrada 56 — Portería: sólo se acredita gente de la ceremonia activa

### Problema
La búsqueda de credenciales (`invitados/buscar`, GET y POST) no filtraba por ceremonia: con el evento A activo, el QR, el DNI o el legajo de una persona del evento B la encontraba igual y se la podía acreditar. Las rutas de acreditación (`egresados/:id/presente`, `egresados/:id/presente-grupo`, `invitados/:id/presente`, `invitados/presente-masivo` y `acreditacion/sincronizar-lote`) tampoco lo verificaban. Los rechazos no quedaban en la auditoría y el ingreso de un invitado suelto no se registraba.

### Plan
(1) Regla única en `servidor/acreditacion/control-acceso.ts`: busca la credencial en todas las ceremonias, se queda con la de la activa (si el mismo DNI está en dos, gana la activa) y, si no está en la activa, la rechaza: otra ceremonia → 409 `OTRA_CEREMONIA`; no existe → 404 `NO_ENCONTRADA`; sin ceremonia activa → 409 `SIN_CEREMONIA_ACTIVA`. Nunca cambia la ceremonia activa. (2) `servidor/api/acceso-ceremonia.ts` arma las respuestas y graba cada rechazo en la auditoría (`ESCANEO_RECHAZADO`, `ACREDITACION_RECHAZADA`), con el código enmascarado. (3) Todas las rutas de acreditación verifican que los ids sean de la ceremonia activa; el lote offline acredita lo que corresponde y rechaza (y audita) el resto. Se audita también el ingreso de invitados sueltos (`ACREDITACION_INGRESO_INVITADO`). Las URLs no cambian. (4) Pruebas con base en memoria (PGlite): `npm run test:acceso`. (5) App móvil 1.2.3: pantalla roja «No puede pasar» con el motivo, vibración y sonido; un QR de conexión o un Pase QR de otro usuario pide confirmación si hay sesión abierta.

### Estado
Hecha. `npm run test:acceso`: 10 pruebas OK (acepta graduado e invitado de la activa; rechaza graduado, invitado, DNI y legajo de otra ceremonia sin cambiar la activa; DNI repetido en dos ceremonias toma la activa; código desconocido 404; sin ceremonia activa rechaza; detecta ids ajenos al acreditar; el log guarda el código enmascarado). `tsc` con los mismos 9 errores; eslint sin avisos nuevos en los archivos tocados. App móvil 1.2.3: `flutter analyze` sin problemas en GitHub Actions. Las rutas del servidor no se pudieron ejecutar contra una base real desde acá.

## Entrada 57 — Ingreso (paso 5) simple, para la persona de la puerta

### Plan
El dueño pidió (16/12/2026) que la pantalla de Ingreso («Control de Acreditación», `modulos/ingreso`) sea simple y amigable para quien la usa todos los días en la puerta: sin palabras técnicas («OTA», «Shorebird», «Build 10», «Host API», «Padrón local», IPs, versiones). Plan aprobado: una sola vista, **sin pestañas**. De arriba hacia abajo: (1) encabezado «Ingreso» con la ceremonia (selector «Ceremonia» si hay varias), Sonido, Volver y «Terminar turno»; (2) contador grande «Ya entraron X de Y» y graduados, con una línea de estado («Todo al día» / «Sin internet…» + «Subir ahora (n)»); (3) **la app primero** (el dueño: «con la app seguramente»): «1. Bajá la app» y «2. Escaneá este código»; (4) «Celulares conectados» con nombre, «Activo hace…» / «Sin señal» y «Quitar»; (5) plan B «Sin instalar nada»: QR del lector web, «Copiar enlace», «Probar en esta compu»; (6) «Opciones avanzadas» cerrado: dirección del servidor, cambiar IP, IPs detectadas, probar conexión, GitHub/espejo, versiones y sistema/IP de cada celular. Se borra la pestaña «Monitor de Sala» (sus números pasan al contador; el registro de actividad no tenía datos). Se borra `control-ingreso.css` (reglas `!important` para clases viejas que ya no se usan). No cambian URLs de API ni claves de localStorage. Capturas antes/después en `capturas/comparativas/ingreso/`.

### Estado
Hecha. Build OK, eslint sin errores nuevos (los 2 de `set-state-in-effect` en `useEntornoIngreso`/`useDispositivosMoviles` ya estaban). Componentes nuevos en `modulos/ingreso/componentes/`: `EncabezadoIngreso`, `ResumenIngreso`, `ConectarConApp`, `CelularesConectados`, `SinInstalar`, `OpcionesAvanzadas` (un `<details>` cerrado) y `CodigoQr`. Se borraron `PestanasModalidad`, `VistaLectorWeb`, `VistaTerminales`, `VistaMonitor`, `EstadoConexion`, `TarjetaTerminal`, `EncabezadoAcreditacion` y `control-ingreso.css`. El módulo se llama «Ingreso» (id `control-ingreso` y alias `acreditacion` sin cambios). Los avisos de los ganchos pasan a lenguaje simple; cambiar de ceremonia ya no usa `alert()`. Prueba `herramientas/capturas_ingreso_simple.js` (datos simulados) sin errores de página; capturas antes/después en claro, oscuro y celular en `capturas/comparativas/ingreso/` (carpeta del proyecto).

## Entrada 58 — Ingreso: el QR de la app apunta siempre a la última versión

### Plan
El dueño pidió que el QR y el botón «Bajar la app» detecten solos la última versión. Hoy `URL_APK_OFICIAL` es `releases/latest/download/SIGIC-Porteria-Release-v1.0.9.apk`, pero los releases nuevos (`apk-v1.1.0` … `apk-v1.2.3`) publican el archivo como `SiGIC-Porteria.apk`, así que ese enlace **ya no descarga nada**; y el «espejo» `/descargas/SIGIC-Porteria-1.0.9.apk` tampoco existe (en `public/descargas` sólo está la 1.0.5). Cambios: (1) `compartido/datos/app-porteria.js`: `URL_APK_OFICIAL` = `releases/latest/download/SiGIC-Porteria.apk` (GitHub redirige siempre al último release; también lo usa Portería). (2) Gancho nuevo `compartido/ganchos/useUltimaVersionApp.js`: pregunta a la API pública de GitHub los últimos releases, toma el primero publicado (no borrador ni prueba) que tenga un `.apk` y devuelve su enlace exacto, versión, tamaño y fecha; guarda el resultado 1 h en `sessionStorage`; si GitHub no responde, queda el enlace fijo de (1). (3) Ingreso usa el gancho en el QR, «Bajar la app», «Copiar enlace» y en «Opciones avanzadas» (versión y tamaño reales). Se saca el enlace al espejo roto y las constantes de versión fijas.

### Estado
Hecha. Build OK, eslint sin errores nuevos. Comprobado: el enlace viejo terminaba en 404; `releases/latest/download/SiGIC-Porteria.apk` redirige a `apk-v1.2.3`. En la prueba la pantalla mostró «Última versión: 1.2.3 · 35.7 MB» leída en vivo de GitHub. Capturas actualizadas en `capturas/comparativas/ingreso/`. Si algún día cambia el nombre del archivo del release, el gancho igual encuentra el `.apk`; sólo el enlace de respaldo depende de `NOMBRE_ARCHIVO_APK`.

## Entrada 59 — Butacas: colores de sector fuera del plano y forma de sala personalizada

### Problema
En **Preparación → Plano de la sala**, el panel «Sectores de la sala» (colores para pintar butacas, botón «Editar sectores» y tamaño del plano) quedaba en una columna angosta al costado del plano: se veía apretado y le quitaba ancho al mapa. Además, la sala sólo podía ser una grilla rectangular (filas × butacas por fila iguales): no había forma de cargar una sala real con filas de distinto largo, pasillos o forma de anfiteatro.

### Plan
1. **Colores fuera del plano.** El panel pasa a ser una barra a lo ancho, arriba del plano (`componentes/BarraSectores.jsx`): los colores en fila, con el aviso de «plano protegido» y el tamaño del plano a la derecha. El plano usa todo el ancho. «Ver colores / Ocultar colores» sigue funcionando.
2. **Forma de la sala.** Cada planta guarda, además de `filas` y `asientos`, un objeto opcional `forma` dentro de la misma `estructura` (no cambia la tabla, la columna ni la URL): `butacasPorFila` (lista, una por fila), `pasillos` (después de qué butaca va un pasillo), `curvatura` (0 recta – 100 muy curva) y `escenario` (ancho: `angosto`, `mediano`, `ancho`). `asientos` queda como el largo de la fila más larga, así lo que lee sólo `filas`/`asientos` sigue funcionando. Los ids de butaca no cambian (`baja-A-3`).
3. **Funciones puras compartidas** en `src/compartido/plano/formaSala.js`: filas de una planta, butacas que existen, capacidad. Las usan la pantalla, el plano y la asignación automática del servidor (que ahora no ubica a nadie en butacas que no existen).
4. **Plano propio** `src/compartido/componentes/PlanoSala.jsx`: dibuja filas de distinto largo centradas, pasillos y la curva, con las mismas clases CSS (`sigic-seat`, `data-rol`, `data-id`) que la librería, así los colores, el modo oscuro y las pruebas siguen igual. `SeleccionAsientos` lo usa en lugar de `MapaAsientos`, de modo que la forma se ve en Preparación, en «Asignar butaca» y en el Editor del anfiteatro.
5. **Pestaña «Forma de la sala»** (antes «Tamaño de la sala»), con vista previa en vivo: filas, butacas por fila (igual para todas o una por una), pasillos, curvatura y ancho del escenario. Modelo nuevo «Anfiteatro en abanico» (filas que crecen, pasillos y curva).
6. Capturas antes/después en claro y oscuro en `capturas/comparativas/plano-personalizado/`.

### Estado
Hecha. Build OK, `tsc` con los mismos 9 errores, eslint sin errores nuevos en los archivos tocados (el error de `usePreparacion.js` ya estaba). Prueba `herramientas/captura_plano_sala.js` en claro, oscuro y 414 px: se pinta una butaca, se aplica el modelo en abanico, se agrega un pasillo, se cambia la fila A y la curva, se guarda (el POST lleva `forma`) y el plano lo muestra; sin errores de página. El plano se achica solo para entrar entero hasta que se toca el tamaño (en el Editor del anfiteatro no, porque tiene su propio zoom y arrastre). **Cambio de comportamiento:** en salas de más de 16 filas, la asignación automática nombraba la fila 17 como `F17` (el plano la mostraba como `Q`); ahora usa las mismas letras que el plano. La librería `@jcancelo/mapa-asientos-sigic` queda sólo por su CSS (`sigic-seat`, cartel). Capturas en `capturas/comparativas/plano-personalizado/` de la carpeta del proyecto.


## Entrada 60 — Versión 1.0: limpieza de ramas y README al día

### Problema
Con los PR #35, #37, #38 y #39 mergeados, `master` ya tiene toda la versión nueva, pero quedaron abiertos los PR viejos (#3 al #34) y unas 45 ramas que se fueron apilando. Además, el `README.md` principal está desactualizado: muestra cuentas y contraseñas de demostración que ya no existen, el «Panel del Expositor» borrado, Docker y una APK 1.0.7, y no dice que el sistema llegó a la versión 1.0.

### Plan
1. **Ramas.** Se comparó cada rama con `master`. Las que no tienen ningún commit fuera de `master` (37 ramas `refactor/*`) se borran, y sus PR abiertos se cierran con un comentario breve. Las que tienen commits que no están en `master` **no se tocan** y se le consultan al dueño: `claude/sigic-status-xnxv1o`, `docs/relevo-tras-merge`, `fix/quitar-bypass-egresado` (#3), `hotfix/secretos-fuera-del-codigo` (#20) y `refactor/cierre-etapas-5-6-7`. También se consultan `beta` y `demo` (están dentro de `master`, pero parecen ramas de despliegue). Se conserva `rediseno-movil` (trabajo activo).
2. **README.** Se reescribe: qué es SiGIC, sus módulos, cómo correrlo, las variables de entorno (sólo nombres, sin valores; detalle en `codigo/plataforma/SEGURIDAD.md`) y el estado 1.0. Se sacan las credenciales de demostración.
3. **Versión.** `codigo/plataforma/package.json` pasa de 0.3.6 a 1.0.0. `.env.example` usa los nombres `SMTP_*` que lee el código (decía `EMAIL_*`).
4. Se actualiza `RELEVO.md` y, después del merge, se crea la etiqueta `v1.0.0` sobre `master`.

### Estado
Hecha en parte. README reescrito, versión 1.0.0 en `package.json`, `.env.example` (y las referencias en `CONTEXTO.md` y `codigo/plataforma/README.md`) con `SMTP_*`, y `RELEVO.md` al día. Se cerraron con comentario los PR #4–#19 y #21–#34. **Las ramas no se pudieron borrar desde la nube** (el acceso de escritura a GitHub de esta sesión no permite borrar ramas): quedan para que las borre el dueño. No se tocaron las ramas con commits fuera de `master`.

## Entrada 61 — Versión 1.0 en todas las pantallas y ramas borradas

### Plan
El dueño pidió (16/12/2026) dejar todo en 1.0 final y borrar lo que haya que borrar. (1) Las pantallas que mostraban «v0.3.6» escrito a mano (Acerca de, Lector de acreditación) pasan a leer la versión de `package.json` con `VERSION_APP` (`compartido/version.ts`), así no vuelven a quedar viejas. La landing (`codigo/landing/pantalla-sigic.html`, HTML estático) pasa a «v1.0.0». (2) `docs/CHANGELOG.md` suma la entrada 1.0.0. (3) Se borran todas las ramas viejas, también las siete que tenían commits fuera de `master` (el dueño lo aprobó): `beta`, `demo`, `claude/sigic-status-xnxv1o`, `docs/relevo-tras-merge`, `fix/quitar-bypass-egresado` (PR #3), `hotfix/secretos-fuera-del-codigo` (PR #20) y `refactor/cierre-etapas-5-6-7`. Sólo quedan `master` y `rediseno-movil`. (4) Etiqueta `v1.0.0`. El borrado de ramas y la etiqueta se hacen desde la compu del dueño, porque desde la nube GitHub no lo permite.

### Estado
Hecha. Acerca de y el Lector de acreditación muestran la versión de `package.json` (1.0.0); la landing dice v1.0.0; CHANGELOG con la entrada 1.0.0. Ramas y etiqueta: se hacen desde la compu del dueño con los comandos de `herramientas/borrar-ramas-viejas.txt` (carpeta del proyecto).

## Entrada 62 — Landing (sigic.com.ar): versión 1.0 oficial

### Problema
La landing publicada en sigic.com.ar (`codigo/landing/index.html`) seguía siendo la portada «Próximamente»: decía «Estamos terminando los últimos detalles» y «Muy pronto disponible». Ya está la versión 1.0, así que tiene que presentarla como versión oficial y final. Un primer intento con secciones nuevas (menú, «para quién», preguntas frecuentes) quedó genérico; el dueño pidió mantener la portada que ya conoce (título que se escribe y la goma borra, cuatro pasos, «Mirá cómo funciona») y basarse en la bienvenida de la rama `novedad/bienvenida-version-1`.

### Plan
(1) Mantener la portada original: logo, «Versión 1.0 ya disponible», «El día de tu graduación, sin complicaciones.» con la goma, «Consultar mi pase» / «Soy organizador» y los cuatro pasos. (2) Al terminar la primera pasada, la presentación se desvanece y entra la bienvenida: «¡Hola, Beltrán!», «¡Llegamos a la versión 1.0!» palabra por palabra con brillo, confeti una sola vez, las seis novedades de `novedadesVersion.js` y «Ver la presentación otra vez». Los botones quedan siempre en su lugar. (3) «Mirá cómo funciona»: los cuatro pasos con una demostración animada cada uno (correo con el código, invitados que se confirman, sala que se completa con la butaca B-14, puerta que deja pasar y rechaza un pase de otra ceremonia) y descarga de la app de portería. (4) Cierre y pie «SiGIC v1.0.0». Respeta «reducir movimiento» (va directo a la bienvenida, sin confeti). (5) `api.html`, `manual.html`, `vercel.json` y las redirecciones no cambian. La publicación en producción la confirma el dueño.

### Estado
Hecha. `index.html`, `inicio.css` e `inicio.js` reescritos; logo liviano en `assets/logo-sigic.png` (13 KB) y `assets/favicon.png`. `styles.css` queda (lo usan la portada y `api.html`). Probada con Playwright a 1440 y 390 px: sin errores de página; la presentación dura unos 11 s y pasa a la bienvenida; las demostraciones arrancan al aparecer en pantalla.

## Entrada 63 — Landing (sigic.com.ar): rediseño con estética Apple, capturas reales y demostraciones

### Problema
La landing de la versión 1.0 (entrada 62) bloquea todo el sitio hasta que termina la presentación animada, el titular anuncia la versión en lugar de decir qué hace SiGIC, el hero no muestra el producto, el menú tiene siete píldoras del mismo peso, el bento tiene íconos chicos y mucho aire vacío, y las cuatro vitrinas una abajo de la otra hacen la página muy larga (unos 5.500 px). Las capturas eran de una versión vieja de la plataforma.

### Plan
(1) Mantener la estética original (píldoras, Plus Jakarta + Inter, azul #0071e3, gris #f5f5f7, tarjeta de Wallet) sin intro que bloquee. (2) Hero con titular de valor y composición notebook + tablet + celular con capturas tomadas hoy de app.sigic.com.ar y de la app de portería (diseño «SiGIC Móvil · Rediseño»), metidas en los marcos de `assets/`. (3) Bento animado: cada cuadrado rota características y los cuadrados se reacomodan; al mantener el mouse se abre una demostración con zoom paso a paso sobre la pantalla real. (4) Cierre «Gracias a todos los que…» con la palabra que rota. (5) Los cuatro pasos animados: correo que llega, invitados que se confirman, sala que se reparte con la butaca B-14 y puerta que deja pasar o rechaza. (6) Respeta «reducir movimiento» y se acomoda al celular. (7) `api.html`, `manual.html`, `styles.css`, `vercel.json` y las redirecciones no cambian. El dueño pidió publicarlo en producción.

### Estado
Hecha. `index.html`, `inicio.css` e `inicio.js` reescritos; maquetas nuevas en `assets/maquetas/` (15 imágenes webp, 740 KB en total). `landing.js` y las capturas viejas quedan sin usar. Probada con Playwright a 1440 y 390 px y con «reducir movimiento»: sin errores de página; la demostración se abre al mantener el mouse y se cierra al salir del bento; en el celular el bento se apila y no hay demostración.


## Entrada 64 — Acceso: nueva cara con guía animada (personal, graduado, contraseña nueva y carga)

### Problema
Las pantallas de acceso (ingreso del personal, ingreso del graduado y crear contraseña nueva) tienen un panel oscuro con texto fijo que no explica nada del proceso, y la entrada del graduado es un recuadro aparte debajo del formulario. La pantalla de carga usa colores fijos, otra tipografía y no tiene una salida que dé la sensación de entrar a la plataforma. El dueño aprobó un rediseño hecho en Design («Acceso (login)»).

### Plan
(1) `DisenoAutenticacion` pasa a fondo claro con luces suaves (tokens), encabezado con logo y «Volver», titular grande por pantalla y una tarjeta de vidrio para el formulario. (2) A la izquierda, una guía animada de 4 pasos por pantalla (`componentes/guia/`, `ganchos/useGuiaAnimada.js`, `datos/guiasAcceso.js`): pestañas numeradas, escena animada, título y barra de progreso; se pausa con el mouse, se recorre tocando los números y respeta «reducir movimiento». En el celular no se muestra. (3) Selector «Personal | Soy egresado» arriba de la tarjeta en lugar del recuadro «¿Sos egresado?». (4) El formulario del personal tiembla cuando hay un error y el botón queda verde en «Listo». (5) `PantallaCargaInicial` con anillo, porcentaje, etapas y salida que se agranda y se desvanece, sólo con tokens. (6) La lógica (ganchos, API, claves de `localStorage`) no cambia. No se publica en producción sin el visto bueno del dueño.

### Estado
Hecho en la rama `acceso/estetica-apple`. Archivos nuevos: `datos/guiasAcceso.js`, `ganchos/useGuiaAnimada.js`, `componentes/guia/` (GuiaAnimada, EscenasGuia, PiezasGuia, guia-animada.css), `componentes/SelectorAcceso.jsx`, `diseno-autenticacion.css` y `aplicacion/ganchos/useCapaCargaInicial.js`. Se borró `datos/pasosCircuito.js` (ya no se usa) y el recuadro «¿Sos egresado?» de `AccesosAyuda` (lo reemplaza el selector). La pantalla de carga ya no la dibuja `VistaSistema`: la pone `Aplicacion` encima de todo para que la salida se vea sobre la pantalla siguiente; mientras carga, el anillo se acerca al 96 % cada vez más despacio. Sin cambios en ganchos de ingreso, API ni claves de `localStorage`. Probado con Playwright a 1440 y 390 y con «reducir movimiento»: sin errores de consola; `tsc` igual que antes (9 errores previos); `npm run build` sin errores. Falta: el visto bueno del dueño para mergear a `master`.

## Entrada 65 — Acceso: personal y graduados en la misma pantalla

### Problema
Tocar «Soy egresado» cambia de pantalla (y en app.sigic.com.ar hasta de dirección, a graduados.sigic.com.ar). El dueño quiere que personal y graduados estén en la misma pantalla: el selector cambia el formulario, el titular y la guía animada sin salir de ahí.

### Plan
(1) `PantallaIngreso` nueva reemplaza a `PaginaInicioSesion` y al marco propio de `InicioSesionGraduado`: guarda si está en «Personal» o «Soy egresado» y le pasa esa variante a `DisenoAutenticacion`. (2) `InicioSesionGraduado` pasa a `FormularioGraduado` (sólo el contenido de la tarjeta; el «Volver» queda en el encabezado). (3) `SelectorAcceso` cambia el modo con una píldora que se desliza; el contenido entra con un fundido. (4) `VistaAcceso` usa `PantallaIngreso` para las dos vistas: empieza en «Personal» en `/admin` y app.sigic.com.ar, y en «Soy egresado» en `/egresado` y graduados.sigic.com.ar. Se saca la redirección a graduados.sigic.com.ar. La lógica de ingreso, la API y las claves de `localStorage` no cambian.

### Estado
Hecho. `PaginaInicioSesion.jsx` se borró e `InicioSesionGraduado.jsx` pasó a `FormularioGraduado.jsx`. Los dos formularios quedan montados (sólo se oculta el que no se usa), así que al ir y volver no se pierde lo escrito; la guía arranca de nuevo en el paso 1 al cambiar. Probado con Playwright: el selector cambia titular, guía y formulario sin cambiar de dirección y el correo escrito se conserva; sin errores de consola; `tsc` igual (9 errores previos); `npm run build` sin errores. Publicado en producción por pedido del dueño.

## Entrada 66 — Portal del graduado con la estética del ingreso

### Problema
Después de entrar, el portal del graduado cambia de golpe de estilo: saludo en un bloque oscuro con colores fijos (`#0c1e33`, `sky-*`), pestañas cuadradas, encabezados oscuros en los modales de padrinos y de confirmación, y el historial con una franja oscura. El dueño pidió la misma estética que las pantallas de ingreso.

### Plan
`portal-graduado.css` con el fondo claro con luces, la tarjeta de vidrio, el encabezado translúcido y entradas suaves. Rehacer `EncabezadoPortal`, `BienvenidaGraduado` (titular grande, avance con barras y tarjeta «Próximo paso»), `ResumenCeremonia` y `PestanasGraduado` (píldoras). Llevar `PantallaAceptacion`, `HistorialGraduado` y el pase (`EncabezadoPase`, tarjeta de datos) al mismo marco. Cambiar los colores fijos de acompañantes, padrinos y la confirmación final por tokens. Sin tocar ganchos, API ni los id `tab-graduado-*`.

### Estado
Hecho en la rama `portal-graduado/estetica-apple`. Quedan con colores propios sólo los botones de WhatsApp y Telegram (colores de cada marca), la hoja para imprimir del pase y la franja de vista previa del personal. Probado con Playwright (panel a 1440 y 390, pestaña de acompañantes, aceptación e historial) sin errores de consola; `tsc` igual (9 errores previos); `npm run build` sin errores. Publicado en producción por pedido del dueño.

## Entrada 67 — Pase del graduado reescrito con la estética nueva

### Problema
La pantalla que ve el graduado al confirmar (`PantallaCredencialConfirmada`) quedó a medio camino: el grupo, las butacas y el compartir están escondidos en desplegables, un panel oscuro con colores fijos carga fotos de otro sitio (ibeltran.com.ar) y la tarjeta de datos está bajada 150 px a la fuerza. No hay un momento de festejo al confirmar.

### Plan
Mantener lo que funciona: la credencial 3D (`CredencialColgante3D`, con QR, Google Wallet, descargar e imprimir), `usePaseGraduado` y la hoja para imprimir. Reescribir el resto: titular con tilde que aparece y papelitos que caen una vez al entrar (sin animación con «reducir movimiento»), la credencial a la izquierda y a la derecha tarjetas de vidrio siempre a la vista: «El día del acto» (fecha, lugar, qué hacer en 3 pasos, aviso si falta la butaca), agendar, «Tu grupo» con butacas, padrino y juramento, y compartir. Borrar `PanelCelebracion` y reescribir `pantalla-credencial.css` sólo con tokens.

### Estado
Hecho y publicado en producción por pedido del dueño. Archivos: `componentes/FestejoPase.jsx` nuevo; `ConfirmacionPase`, `GrupoYButacas`, `CompartirPase`, `PantallaCredencialConfirmada` y `pantalla-credencial.css` reescritos; `PanelCelebracion.jsx` borrado (ya no se cargan fotos de ibeltran.com.ar). La credencial 3D, `usePaseGraduado` y la hoja para imprimir no cambiaron. Probado con Playwright a 1440, 390 y con «reducir movimiento» sin errores de consola; `tsc` igual (9 errores previos); `npm run build` sin errores.

## Entrada 68 — Correos oficiales con la estética nueva

### Problema
Los correos (invitación, código de acceso, alta del equipo, contraseña nueva, inscripción confirmada, credencial con butacas y la prueba de correo) tienen encabezados y pies oscuros con colores sueltos y cada uno está armado a mano con su propio estilo, distinto del ingreso y del portal ya renovados. Las seis plantillas suman unas 900 líneas repetidas dentro de `correo.ts`.

### Plan
Pasar las plantillas a `servidor/correo/plantillas.ts` (sin dependencias de Node), con piezas comunes: marco claro, encabezado con logo, etiqueta, titular grande, cajas de datos, pasos numerados, botón en píldora, enlace alternativo y pie. Mismos nombres, parámetros y textos clave (plazos de 10 minutos, 30 minutos y 48 horas, 45 minutos antes, dirección de la sede). `correo.ts` las reexporta para que las rutas no cambien. Hechos para clientes de correo: tablas, estilos en línea, ancho de 600 px y modo claro. La prueba de correo usa el mismo marco.

### Estado
Hecho en la rama `correo/estetica-apple`. `correo.ts` bajó de 1477 a 568 líneas (queda el envío y el PDF de la credencial) y reexporta las plantillas, así que las rutas no cambiaron. Plantilla nueva `generarPlantillaPrueba` para `/api/correo/prueba`. Revisadas las siete con datos de ejemplo a 700 y 390 px de ancho; `tsc` igual (9 errores previos); `npm run build` sin errores. La vista previa de Convocatoria (`ModalVistaPreviaCorreo`) ahora muestra el HTML real de cada correo en un `iframe` (datos de ejemplo en `datos/vistaPreviaCorreo.js`), con selector de correo y de escritorio/celular; se sacó el «Recordatorio urgente», que no existía como correo. Publicado en producción por pedido del dueño.

## Entrada 69 — Muestras de cada correo desde el panel

### Problema
Para ver cómo llega cada correo nuevo hay que esperar a que pase de verdad (una invitación, un código, una confirmación). La prueba de correo sólo manda un mensaje genérico.

### Plan
`servidor/correo/muestras.ts` arma cada correo con datos de ejemplo (de nadie real, con token `MUESTRA`) y el asunto con «[Muestra]». `/api/correo/prueba` acepta `plantilla` (`invitacion`, `codigo`, `inscripcion`, `credencial`, `contrasena`, `equipo`); sin ella manda la prueba de siempre. Sigue pidiendo sesión del personal (`ROLES_GESTION`). En la vista previa de Convocatoria, «Enviarme este correo» manda el que se está mirando.

### Estado
Hecho y publicado por pedido del dueño. `tsc` igual (9 errores previos); `npm run build` sin errores.

## Entrada 70 — Pantalla de carga que no parece trabada

### Problema
Cuando el servidor tarda (en producción, a veces 8 a 10 segundos), la pantalla de carga queda clavada en 96 % con «Sincronizando auditorio y butacas…» y da la sensación de que se colgó. Además se ve vacía: un anillo solo en el medio y un encabezado de texto suelto.

### Plan
El avance pasa a depender del tiempo y se acerca al 92 % cada vez más despacio, así sigue moviéndose aunque tarde. Un arco de luz gira sobre el anillo mientras espera. Las etapas hechas llevan tilde. Después de unos segundos aparece «Ya casi está…» y una tarjeta con consejos de SiGIC que van rotando. Encabezado con logo como en el ingreso y pie con el nombre del Instituto. Sigue usando sólo tokens y respetando «reducir movimiento». La salida (tilde, se agranda y se desvanece) queda igual.

### Estado
Hecho en la rama `carga/mejorada`. Probado con Playwright con el servidor respondiendo lento (unos 7 s): 24 % al segundo, 66 % a los 3,5 s, 86 % a los 7,5 s, consejos visibles y salida normal al terminar; también a 390 px y con «reducir movimiento» (sin arco que gira), sin errores de consola. `npm run build` sin errores.
