# BITACORA.md — Registro de trabajo para retomar el proyecto

> Este archivo registra **qué se va a hacer, por qué y en qué estado quedó**. Se escribe **antes** de cada cambio y se actualiza al terminarlo, para que cualquier persona u otra IA pueda retomar el trabajo sin perder contexto.
> El contexto general del sistema está en [`CONTEXTO.md`](CONTEXTO.md). Leelo primero.
>
> Formato de cada entrada: **Objetivo → Decisiones → Pasos → Cómo verificar → Estado**.

---

## Estado actual (resumen rápido)

| Etapa | Rama / PR | Estado |
|---|---|---|
| 1. Pantalla inicial unificada + `src/modulos/` | `refactor/modulos-en-espanol` · PR #2 | Hecha, esperando revisión |
| CONTEXTO.md | `refactor/modulos-en-espanol` · PR #2 | Hecha |
| 2a. Borrar modo demo y "Versión Pro/Clásica" | `refactor/etapa-2-3-servidor-api` | Hecha |
| 2b. `src/lib` → `src/servidor` y `src/cliente` en español | `refactor/etapa-2-3-servidor-api` | Hecha |
| 3. API dividida por recurso | `refactor/etapa-2-3-servidor-api` | Pendiente |
| 4 a 7. Diseño compartido, dividir pantallas grandes, `App.jsx` liviano, CSS por módulo | — | Pendiente (ver CONTEXTO.md §13) |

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

### Estado
Pendiente.
