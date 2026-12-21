# CONTEXTO.md — Contexto unificado de SiGIC

> Documento único de referencia para trabajar en SiGIC: qué es, cómo está armado, qué pantallas tiene, cómo habla con la API y la base de datos, qué convenciones seguir y **cómo vamos a reorganizar los archivos grandes en módulos**.
> Leelo antes de rehacer una pantalla o mover código. Si algo de acá deja de ser cierto, actualizá este archivo en el mismo cambio.
>
> Estado descripto: rama `refactor/modulos-en-espanol` (PR #2), diciembre 2026.

---

## Índice

1. [Qué es SiGIC](#1-qué-es-sigic)
2. [Reglas que no se negocian](#2-reglas-que-no-se-negocian)
3. [Mapa del repositorio](#3-mapa-del-repositorio)
4. [Plataforma web: arquitectura](#4-plataforma-web-arquitectura)
5. [Pantallas y flujos](#5-pantallas-y-flujos)
6. [Módulos administrativos](#6-módulos-administrativos)
7. [Roles y permisos](#7-roles-y-permisos)
8. [API](#8-api)
9. [Base de datos](#9-base-de-datos)
10. [Estética y sistema de diseño](#10-estética-y-sistema-de-diseño)
11. [Convenciones de código](#11-convenciones-de-código)
12. [Diagnóstico de archivos grandes](#12-diagnóstico-de-archivos-grandes)
13. [Plan de reorganización en módulos](#13-plan-de-reorganización-en-módulos)
14. [Guía para rehacer una pantalla](#14-guía-para-rehacer-una-pantalla)
15. [Entorno, compilación y despliegue](#15-entorno-compilación-y-despliegue)
16. [Otras aplicaciones del repositorio](#16-otras-aplicaciones-del-repositorio)
17. [Deudas técnicas conocidas](#17-deudas-técnicas-conocidas)

---

## 1. Qué es SiGIC

**SiGIC — Sistema de Gestión Institucional de Colaciones.** Es la plataforma con la que el **Instituto Tecnológico Beltrán** (Avellaneda, Buenos Aires) organiza sus actos de colación de punta a punta. Es el Proyecto Final Integrador de Práctica Profesionalizante III (2026) de la **Tecnicatura Superior en Analista de Sistemas**.

Ciclo que cubre:

1. **Ceremonia:** se crea el acto (fecha, lugar, aforo, plazos) y se marca como activa.
2. **Padrón:** se cargan los graduados a mano o de forma masiva (Excel/CSV).
3. **Convocatoria:** se envían invitaciones por correo y cada graduado confirma o rechaza.
4. **Portal del graduado:** el egresado entra con un código OTP enviado por correo. Ahí confirma la asistencia, elige el juramento, carga acompañantes y elige padrinos/entregadores del diploma.
5. **Preparación:** se asignan butacas en el anfiteatro (manual o automático) y se despachan las credenciales QR.
6. **Día del acto:** portería acredita con QR desde la app móvil o la web. En vivo se sigue quién llegó y quién está en el estrado, y se proyecta en pantalla.
7. **Cierre:** se generan reportes y el acta oficial en PDF.

Usuarios: administración/secretaría académica, portería/seguridad, graduados, familiares (sólo reciben la credencial) y cuerpo docente (figuran como entregadores).

Dominios en producción:

| Dominio | Uso |
|---|---|
| `app.sigic.com.ar` | Plataforma web (administración). `sigic.com.ar` y `www.` redirigen acá. |
| `graduados.sigic.com.ar` | Portal del graduado (los enlaces con `?token=` se redirigen acá). |
| `descargas.sigic.com.ar` | Centro de descargas (`/descargas`). |

---

## 2. Reglas que no se negocian

- **Carrera oficial:** siempre "Tecnicatura Superior en Analista de Sistemas". Nunca "Desarrollo de Software".
- **Nombre del sistema:** **SiGIC**. Nunca "SiGIC OS".
- **Idioma:** todo en español: interfaz, archivos, carpetas, componentes, funciones, variables, props y comentarios (ver [§11](#11-convenciones-de-código) para las únicas excepciones).
- **Sin emojis** en la interfaz.
- **No romper datos ni clientes existentes:** no se renombran tablas ni columnas, rutas de la API (las usa la app móvil Flutter) ni claves de `localStorage` sin una migración explícita.
- **Antes de dar un cambio por terminado:** `npm run build` en `codigo/plataforma` tiene que compilar.

---

## 3. Mapa del repositorio

```text
Sigic/
├── CONTEXTO.md                 ← este archivo
├── README.md                   Presentación general del proyecto
├── DESIGN.md / PRODUCT.md      Sistema de diseño y propósito del producto (resumen)
├── SiGIC.exe                   Lanzador de escritorio para Windows
├── codigo/
│   ├── plataforma/             Web principal: Next.js 16 + React 19 + Tailwind 4 + PostgreSQL
│   ├── movil_flutter/          App de portería/acreditación (Flutter 3 + Shorebird)
│   ├── landing/                Sitio institucional estático (HTML/CSS/JS)
│   └── escritorio/             Centro de Control para Windows (Python CustomTkinter y lanzador C#)
├── docs/
│   ├── CONTEXTO_SIGIC.md       Reglas de negocio históricas (resumidas en §2)
│   ├── ESTRUCTURA_REPOSITORIO.md
│   ├── ESQUEMA_BASE_DE_DATOS.md  Diagrama ER, diccionario de datos y DDL
│   ├── SEGURIDAD.md            JWT, roles, rate limiting
│   ├── protocolo_acreditacion_y_seguridad.md
│   ├── MANUAL.md               Manual de usuario
│   ├── CHANGELOG.md
│   └── padron_modelo/          Planillas de ejemplo del padrón
├── .agents/ y .github/         Skills y agentes de diseño ("impeccable")
└── .github/workflows/build-apk.yml   Compila el APK de portería
```

---

## 4. Plataforma web: arquitectura

### 4.1 Tecnología

| Pieza | Versión / detalle |
|---|---|
| Next.js | 16.3 (App Router + Turbopack). **Cambió respecto de versiones anteriores**: antes de tocar convenciones del framework, leé `node_modules/next/dist/docs/` (ver `codigo/plataforma/AGENTS.md`). |
| React | 19.2 (con React Compiler en el lint: reglas `set-state-in-effect`, refs en render, etc.) |
| Estilos | Tailwind CSS 4 + `src/app/globals.css` (1.600 líneas, ver §12) |
| Base de datos | PostgreSQL (Neon en producción, `pg`). En local, PGlite con `npm run dev:local`. |
| Correo | Nodemailer (SMTP) o Resend |
| Escritorio | Tauri 2 (`src-tauri/`), sin actualizador automático |
| Otros | `@jcancelo/mapa-asientos-sigic` (sólo su CSS de butacas; el plano lo dibuja `compartido/componentes/PlanoSala.jsx`), `@jcancelo/google-wallet`, `pdfkit`, `qrcode`, `html5-qrcode`, `xlsx`, `lucide-react` |

### 4.2 Cómo arranca

Es una **SPA dentro de Next.js**. Casi todas las rutas (`/`, `/admin`) cargan `src/aplicacion/Aplicacion.jsx` (antes `App.jsx`) con `dynamic(..., { ssr: false })`. `App.jsx` decide qué mostrar según la sesión, la URL y el estado de configuración. Las únicas páginas propias de Next son:

| Ruta | Archivo | Qué es |
|---|---|---|
| `/`, `/admin` | `app/page.tsx`, `app/admin/page.tsx` | Cargan `aplicacion/Aplicacion.jsx` |
| `/manual` | `app/manual/page.tsx` | Manual de usuario público |
| `/restablecer-contrasena` | `app/restablecer-contrasena/page.tsx` | Recuperación de contraseña |
| `/acreditacion` | `app/acreditacion/page.tsx` (773 líneas) | Lector QR móvil web para portería |
| `/proyeccion` | `app/proyeccion/page.tsx` | Pantalla de proyección del estrado en vivo |
| `/descargas` | `app/descargas/page.tsx` | Centro de descargas |
| `/esquema` | `app/esquema/route.ts` | Sirve el esquema interactivo de la BD |
| `/api/...` | `app/api/**` | API (ver §8) |

`src/middleware.ts` (en Next 16 se llama *Proxy*) maneja CORS de la API, valida el origen y redirige entre dominios.

### 4.3 Estructura de `src/`

```text
src/
├── aplicacion/Aplicacion.jsx   Orquestador (antes App.jsx): ensambla ganchos y vistas
├── middleware.ts               CORS, origen permitido y redirecciones por dominio
├── app/                        Rutas de Next.js (nombres exigidos por el framework)
├── modulos/                    ★ Un módulo por sección
│   ├── registro.js             Registro central de módulos administrativos
│   ├── inicio/                 Panel de Control (pantalla inicial del admin)
│   ├── ceremonias/             Gestión de ceremonias
│   ├── graduados/              Padrón de graduados
│   ├── convocatoria/           Invitaciones y correos masivos
│   ├── preparacion/            Butacas, credenciales y gestión presencial previa
│   ├── credenciales/           Despacho de credenciales QR
│   ├── ingreso/                Control de ingreso y acreditación
│   ├── en-vivo/                Estado de la ceremonia en vivo
│   ├── reportes/               Reportes, estadísticas y acta
│   ├── docentes/               Profesores, autoridades y padrinos
│   ├── porteria/               Personal de seguridad y portería
│   ├── anfiteatro/             Editor del plano del auditorio
│   ├── ajustes/                Configuración del sistema
│   ├── infraestructura/        Centro de control técnico y auditoría
│   ├── manual/                 Manual de usuario dentro del sistema
│   ├── asistente-operativo/    Asistente guiado de la ceremonia
│   ├── portal-institucional/   Landing institucional Beltrán
│   ├── acceso/                 Selección de acceso, login admin, login graduado, recuperación
│   ├── portal-graduado/        Portal del egresado (panel, acompañantes, padrinos, credencial)
│   └── configuracion-inicial/  Asistente del primer arranque
├── compartido/
│   ├── marco/MarcoAdministrativo.jsx   Marco común de todas las pantallas admin
│   ├── componentes/            Componentes reutilizables (encabezado, modales, credencial, etc.)
│   ├── ganchos/                Ganchos de React (useModoOscuro)
│   └── datos/                  Temas y fondos de pantalla
│   ├── permisos.ts             Roles y vistas por rol (lo usan cliente y servidor)
│   └── version.ts              Versión y commit de la compilación
├── cliente/
│   ├── api/                    Cliente HTTP por recurso: base, sesion, graduados, invitados,
│   │                           ceremonias, academico, usuarios, acreditacion, ajustes, sistema, seguridad
│   └── sincronizacion/         Eventos entre pestañas y manifiesto sin conexión
└── servidor/
    ├── base-datos/             conexion.ts (consultar), esquema.ts, cache-memoria.ts
    ├── autenticacion/          tokens.ts, verificar-sesion.ts, otp.ts, limite-intentos.ts, acceso-usuarios.ts
    ├── seguridad/licencia.ts   Licencia, NFC, TOTP y alertas
    ├── correo/correo.ts        Envío y plantillas de correo
    ├── auditoria/auditoria.ts  Auditoría con cadena SHA-256
    ├── origen/                 origen-solicitud.ts, origen-publico.ts, origen-graduados.ts
    ├── billetera/              billetera-google.ts
    └── api/ayudantes.ts        Ayudantes comunes de las rutas de la API
```

### 4.4 Orquestación en `aplicacion/Aplicacion.jsx`

`aplicacion/resolverVista.js` resuelve la vista en este orden (las vistas están en `aplicacion/vistas/`):

1. `/manual` explícito → manual.
2. **Puente QR + NFC:** la PC muestra un QR y el celular la autoriza con una tarjeta NFC.
3. **Licencia bloqueada** → `PantallaBloqueoLicencia`.
4. **Cargando** → no dibuja nada: la animación de entrada (`PantallaCargaInicial`, anillo con porcentaje y etapas) la pone `Aplicacion` encima de todo con `ganchos/useCapaCargaInicial.js`, sólo la primera vez en la sesión del navegador; al terminar de cargar completa el anillo, muestra el tilde y se agranda y desvanece sobre la pantalla que sigue.
5. **Sistema sin configurar** → `AsistenteConfiguracionInicial`.
6. **CASO A** — enlace directo con `?token=` → aceptación de la invitación del graduado.
7. **CASO B** — sesión de graduado → `PanelGraduado` (con barra de "vista previa" si lo abre un admin).
8. **CASO C** — sesión de administrador → módulo de `src/modulos/registro.js` dentro de `MarcoAdministrativo`.
9. **CASO D** — `vistaLogin` = admin / graduado / manual / landing → pantalla de acceso que corresponda.
10. **CASO E** — nada de lo anterior → `PantallaSeleccionAcceso`.

Además maneja: interceptor de 401, menú Ctrl K (`MenuInicio`), fondos/tema global y modales globales (acerca de).

Estado persistido en `localStorage` (**no renombrar**): `admin_user`, `sesion_admin`, `graduado_usuario`, `sigic_estilo_interfaz`, `sigic_dock_posicion`, `sigic_cuadricula`, `sigic_marca_agua`, `acceso_directo_admin`, entre otras.

---

## 5. Pantallas y flujos

### 5.1 Antes de iniciar sesión (`modulos/acceso/`)

| Pantalla | Componente | Cuándo aparece |
|---|---|---|
| Selección de acceso | `PantallaSeleccionAcceso` (compone; partes en `componentes/seleccion/`, animación en `efectos/polvoChasquido.js`, CSS en `seleccion-acceso.css`) | Portada por defecto: mantenimiento, «Próximamente» o menú Personal / Graduado / Manual (5 clics en el logo lo revelan). |
| Ingreso (personal y graduados) | `PantallaIngreso` + `DisenoAutenticacion`; en la tarjeta, `SelectorAcceso` («Personal \| Soy egresado», píldora que se desliza) y los dos formularios montados: `FormularioInicioSesion` (lógica en `ganchos/useInicioSesion.js`; partes en `componentes/`: FormularioIngreso, RecuperarClave, AccesosAyuda) y `FormularioGraduado` (código por correo; lógica en `ganchos/useIngresoGraduado.js`, partes en `componentes/graduado/`). El selector cambia formulario, titular y guía sin cambiar de pantalla; el formulario del personal tiembla con un error y el botón queda verde en «Listo». | `/admin` y `app.sigic.com.ar` arrancan en «Personal»; `/egresado`, `/graduado`, `/carga` y `graduados.sigic.com.ar` arrancan en «Soy egresado». |
| Recuperar contraseña | `RestablecerContrasena` (compone; reglas en `datos/reglasContrasena.js`, partes en `componentes/restablecer/`) | `/restablecer-contrasena` |

Las tres pantallas de ingreso usan `DisenoAutenticacion` con `variante` (`personal`, `graduado`, `restablecer`): fondo claro con luces suaves, titular y una guía animada de 4 pasos a la izquierda (`componentes/guia/`: `GuiaAnimada`, `EscenasGuia`, `PiezasGuia`; reloj en `ganchos/useGuiaAnimada.js`; textos en `datos/guiasAcceso.js`) y el formulario en una tarjeta de vidrio a la derecha. La guía se pausa con el mouse, se recorre tocando los números, respeta «reducir movimiento» y no se muestra en el celular. CSS en `diseno-autenticacion.css` y `componentes/guia/guia-animada.css`.

Alias de URL que fijan la vista inicial: `/landing`, `/evento`, `/nerd`, `?vista=landing` → portal institucional; `/manual`; `/admin`; `/egresado`, `/graduado`, `/carga`.

### 5.2 Portal del graduado (`modulos/portal-graduado/`)

Estética: la misma del ingreso (`portal-graduado.css`: fondo claro con luces, tarjetas de vidrio, encabezado translúcido). Panel: `EncabezadoPortal`, `BienvenidaGraduado` (titular, avance en barras y «Próximo paso»), `ResumenCeremonia` y `PestanasGraduado` en píldoras.

`PantallaAceptacion` (acepta o rechaza la invitación) → `PanelGraduado` (134; lógica en `ganchos/usePanelGraduado`, reglas en `datos/portalGraduado`) con secciones en `componentes/`: `EncabezadoPortal`, `BienvenidaGraduado`, `ResumenCeremonia`, `PestanasGraduado`, `SeccionJuramento` (compartida), `ListaAcompanantes`, `FormularioAcompanante`, `SeccionPadrinos`, `ModalConfirmacionFinalGraduado` → `PantallaCredencialConfirmada`: `FestejoPase` (tilde y papelitos una vez al entrar), la credencial 3D `CredencialColgante3D` (QR, Google Wallet, descargar, imprimir) y tarjetas de vidrio `ConfirmacionPase` (el día del acto y agendar), `GrupoYButacas` y `CompartirPase`; la hoja A4 es `HojaImprimiblePase`. `HistorialGraduado` muestra ceremonias anteriores.

### 5.3 Área administrativa

Todas las pantallas administrativas, **incluida la inicial**, se dibujan dentro de `MarcoAdministrativo`:

```text
┌───────────────────────────────────────────────────────────┐
│ EncabezadoGlobal: [← Inicio] SiGIC | Título  [Buscar Ctrl K]  tema  usuario ▾ │
├───────────────────────────────────────────────────────────┤
│ fondo según tema + cuadrícula opcional + marca de agua opcional             │
│  ┌ CircuitoOperativoPasosCompacto (no aparece en el inicio ni para portería) ┐ │
│  ┌ Tarjeta blanca con el módulo (el inicio va sin tarjeta) ───────────────┐ │
│  │                         contenido del módulo                           │ │
│  └────────────────────────────────────────────────────────────────────────┘ │
├───────────────────────────────────────────────────────────┤
│ Pie institucional                                                           │
└───────────────────────────────────────────────────────────┘
```

Elementos flotantes globales: `SugerenciaFlotantePaso` (sugiere el próximo paso a los 12 s), `MenuInicio` (Ctrl K).

El modo «escritorio virtual» (`EscritorioSIGIC`, `AdminDock`) se borró en la etapa 6a: todo va dentro de `MarcoAdministrativo`.

### 5.4 Circuito operativo (orden de trabajo)

1. Ceremonia (crear/activar) → 2. Padrón (importar) → 3. Convocatoria (invitar) → 4. Preparación (butacas y credenciales) → 5. En vivo / acreditación.

---

## 6. Módulos administrativos

Cada módulo es una carpeta en `src/modulos/` con:

- su pantalla principal y los componentes que **sólo** usa ella;
- `modulo.jsx`: la definición que lee el registro.

```js
// src/modulos/ceremonias/modulo.jsx
export const moduloCeremonias = {
  id: 'gestion-ceremonias',          // id estable: lo usan permisos, URL (?modulo=) y localStorage
  titulo: 'Gestión de Ceremonias',   // se muestra en el encabezado
  tituloCorto: 'Ceremonias',         // se muestra en el menú Ctrl K
  icono: CalendarPlus,
  color: 'bg-indigo-500',
  alias: ['ceremonias'],             // ids viejos o atajos que también llevan acá
  // opcionales: esInicio, sinTarjeta, enMenu: false, permitido(usuario), disponible(contexto)
  renderizar: (contexto) => <GestionCeremonias ... />,
}
```

`contexto` trae: `usuario`, `ceremoniaActiva`, `estiloInterfaz`, `esRolPorteria`, `navegar(id)`, `volverAlInicio()`, `cerrarSesion()`, `sincronizarCeremonia()` e `irAlPortalGraduado()`.

| id | Carpeta | Pantalla principal | Líneas |
|---|---|---|---|
| `bienvenida` | `inicio/` | `PanelInicioAdministrativo` | ~600 |
| `gestion-ceremonias` | `ceremonias/` | `GestionCeremonias` | 826 |
| `gestion-graduados` | `graduados/` | `GestionGraduados` (+ `ModalEnlaceRegistro`) | 1.466 |
| `convocatoria` | `convocatoria/` | `GestionConvocatoria` «Invitaciones» (+ `componentes/`, `ganchos/useConvocatoria`, `datos/`) | 161 |
| `preparacion-ceremonia` | `preparacion/` | `PreparacionCeremonia` (+ `componentes/`, `ganchos/usePreparacion`, `datos/`) | 203 |
| `despacho-credenciales` | `credenciales/` | `DespachoCredenciales` (+ `componentes/`, `ganchos/useCredenciales`, `datos/`) | 82 |
| `control-ingreso` | `ingreso/` | `ControlIngreso` | 1.627 |
| `estado-ceremonia` | `en-vivo/` | `EstadoCeremonia` | 379 |
| `panel-reportes` | `reportes/` | `PanelReportes` (+ `componentes/`, `ganchos/useReportes`, `datos/`) | 61 |
| `gestion-profesores` | `docentes/` | `GestionProfesores` «Docentes» (+ `componentes/`, `ganchos/useDocentes`, `datos/`) | 84 |
| `gestion-porteria` | `porteria/` | `GestionPorteria` | 1.644 |
| `seleccion-asientos` | `anfiteatro/` | `EditorAnfiteatro` | 582 |
| `ajustes` | `ajustes/` | `PanelAjustes` (+ `componentes/`, `ganchos/`, `datos/`) | 49 |
| `centro-control` | `infraestructura/` | `CentroControl` (+ `componentes/`, `ganchos/useCentroControl`, `PanelAuditoriaMovimientos` + `ganchos/useAuditoria`, `datos/auditoria`) | 61 + 15 |
| `manual-usuario` | `manual/` | `ManualUsuarioWeb` (+ `componentes/`, `ganchos/useManual`, `datos/secciones`) | 76 |
| `asistente-operativo` | `asistente-operativo/` | `AsistenteOperativoCeremonia` | 187 |
| `landing-page` | `portal-institucional/` | `PortalInstitucionalBeltran` | 586 |

**Para agregar un módulo:** crear `src/modulos/<nombre>/`, su pantalla y su `modulo.jsx`, sumarlo a `MODULOS` en `registro.js` y dar permiso al id en `VISTAS_POR_ROL` (`src/compartido/permisos.ts`).

---

## 7. Roles y permisos

Fuente: `src/compartido/permisos.ts` (frontend) y `src/servidor/autenticacion/verificar-sesion.ts` (servidor).

| Rol oficial | Roles viejos que se normalizan | Puede ver |
|---|---|---|
| `ADMINISTRATIVO` | `SUPER_ADMIN`, `ADMIN`, `SOPORTE` | Todo, incluido `centro-control` |
| `PORTERIA` | `SEGURIDAD` | `control-ingreso`, `estado-ceremonia`, `manual-usuario` (y sus alias) |

- Portería entra siempre a `control-ingreso` y no ve el circuito operativo.
- Graduados no tienen rol: se autentican con OTP y un token propio.
- Autenticación: JWT HS256 (`servidor/autenticacion/tokens.ts`, requiere `JWT_SECRET` de 32+ caracteres), rate limiting en tabla `auth_rate_limits`, OTP con historial (`otp_historial`), llaves FIDO2, gafetes NFC y login cruzado QR+NFC. Licencia criptográfica en `servidor/seguridad/licencia.ts`. Detalle en `docs/SEGURIDAD.md`.

---

## 8. API

### 8.1 Organización actual

- **Rutas dedicadas:** `api/auth/{login,logout,sesion,recuperar-contrasena,restablecer-contrasena}`, `api/ceremonias/autorizadas`, `api/correo/{buzon,prueba}`, `api/estado`, `api/sistema/{acceso-os,primer-inicio}`.
- **Todo lo demás** entra por `src/app/api/[...slug]/route.ts` (unas 60 líneas): prepara `slug`, `path`, cabeceras CORS y `body`, y llama a `despachar()` de `src/servidor/api/enrutador.ts`. Las 101 rutas están en `src/servidor/api/rutas/<recurso>.ts` como listas `{ metodo, coincide, manejar }`. Dentro de cada archivo **el orden importa** (gana la primera que coincide y responde). La creación de tablas al vuelo está en `servidor/api/inicializacion.ts` y el envío de credenciales en `servidor/api/credenciales.ts`.
- **Para agregar un endpoint:** sumarlo al archivo de su primer tramo de URL (por ejemplo `egresados/...` va en `rutas/egresados.ts`). Si el tramo es nuevo, crear el archivo y sumarlo a `RUTAS` en `enrutador.ts`.
- **Cliente:** `src/cliente/api/<recurso>.ts` (11 archivos, unas 110 funciones como `obtenerGraduados`, `crearCeremonia`, `acreditarGrupo`). `base.ts` tiene el token, `cabeceras()`, `pedidoSinDuplicar()` y `BASE_API`. Algunas pantallas además hacen `fetch(`${BASE_API}/...`)` directo.
- **Contrato:** las URLs son públicas para la app móvil Flutter (`servicio_api.dart`). **No cambiar rutas ni formas de respuesta.**

### 8.2 Endpoints por recurso (`servidor/api/rutas/`)

| Recurso | Endpoints (método · ruta) |
|---|---|
| Sistema / setup | GET `sistema/actualizacion`, `sistema/red-local`, `setup/status`, `setup/export`, `stats` · POST `sistema/actualizar`, `setup/initialize`, `setup/reset` |
| Configuración | GET/PUT `configuracion`, `configuracion/:clave` · GET/POST `configuracion/anfiteatro/estructura/:id` (estructura: `{ baja, alta }`, cada planta `{ filas, asientos, forma? }`; `forma` = `butacasPorFila`, `pasillos`, `curvatura`, `escenario`; reglas en `compartido/plano/formaSala.js`) · GET/POST `anfiteatro/config` · POST `anfiteatro/auto-asignar` |
| Ceremonias | GET `ceremonias`, `ceremonias/activa`, `ceremonias/autorizadas`, `ceremonias/en-estrado`, `ceremonias/:id/autorizados` · POST `ceremonias`, `ceremonias/en-estrado`, `ceremonias/:id/autorizar-todos`, `…/desautorizar-todos` · PUT `ceremonias/:id`, `…/activar`, `…/estado`, `…/autorizados/:usuarioId` · DELETE `ceremonias/:id` |
| Graduados (egresados) | GET `egresados`, `egresados/:id`, `egresados/historial`, `egresados/coincidencias-dni/:dni`, `egresados/token/:token` · POST `egresados`, `egresados/bulk` (`importar`), `egresados/solicitar-otp`, `egresados/verificar-otp`, `egresados/:id/{enviar-invitacion,corroborar,enviar-credencial,wallet}` · PUT `egresados/:id`, `…/{presente,presente-grupo,finalizar-inscripcion,asientos,entregador,responder-invitacion}` · DELETE `egresados`, `egresados/:id` |
| Invitados | GET `invitados`, `invitados/buscar/:q`, `invitados/egresado/:id` · POST `invitados`, `invitados/buscar` · PUT `invitados/:id`, `invitados/:id/presente`, `invitados/presente-masivo` · DELETE `invitados/:id` |
| Docentes | GET/POST `profesores`, POST `profesores/importar` (`bulk`), PUT/DELETE `profesores/:id` · GET/POST `carreras`, `materias` · GET `estudiantes-habilitados` |
| Entregadores | GET `entregadores/graduado/:id` · POST `entregadores` · DELETE `entregadores/:id` |
| Usuarios del sistema | GET/POST `usuarios`, GET `usuarios/:id/token`, POST `usuarios/:id/enviar-invitacion`, PUT `usuarios/:id/{rol,estado}`, DELETE `usuarios/:id` |
| Acreditación | GET `asistencia`, `acreditacion/manifiesto` · POST `acreditacion/sincronizar-lote` |
| Dispositivos | GET `dispositivos` · POST `dispositivos/{registrar,desvincular,desvincular-admin}` |
| Auditoría | GET `auditoria`, `seguridad/auditoria-integridad` |
| Seguridad | GET `seguridad/estado-licencia`, `seguridad/qr-nfc/estado/:id` · POST `seguridad/{activar-serial,desbloquear-nfc,conmutar-bloqueo,configurar-alertas}`, `seguridad/nfc/{emitir-lote-equipo,emitir-gafete,revocar-gafete}`, `seguridad/qr-nfc/{crear-desafio,autorizar}`, `seguridad/fido2/registrar` |

---

## 9. Base de datos

PostgreSQL. Esquema completo, diagrama ER y DDL en `docs/ESQUEMA_BASE_DE_DATOS.md` (versión interactiva en `/esquema`). Conexión en `src/servidor/base-datos/conexion.ts`, creación y migraciones en `src/servidor/base-datos/esquema.ts`.

| Grupo | Tablas |
|---|---|
| Ceremonia y padrón | `ceremonias`, `egresados`, `invitados`, `estudiantes_habilitados`, `carreras`, `materias` |
| Entrega de diplomas | `profesores`, `entregadores` |
| Auditorio | `configuracion_anfiteatro` |
| Sistema | `configuracion_sistema`, `usuarios_sistema`, `ceremonias_usuarios_autorizados`, `dispositivos_moviles` |
| Autenticación | `otp_historial`, `tokens_recuperacion_contrasena`, `auth_rate_limits`, `desafios_login_qr_nfc`, `llaves_seguridad_fido`, `gafetes_nfc_autorizados` |
| Auditoría y licencia | `logs_auditoria`, `auditoria_sistema`, `alertas_seguridad_licencia` |

Notas:
- La mayoría de las tablas se crean **en dos lugares** (`servidor/base-datos/esquema.ts` y `inicializarTablasAdicionales` de `servidor/api/inicializacion.ts`, y algunas en un tercero). La fuente única debería ser `servidor/base-datos/esquema.ts` (ver §13).
- Los nombres de tablas y columnas ya están en español y **no se tocan**.

---

## 10. Estética y sistema de diseño

Resumen de `DESIGN.md` más lo que usa el código hoy:

- **Identidad Beltrán:** azul institucional `#002038`, azul marca `#0E1E45`, acento `#1662D6` / `#0EA5E9` (sky), cian `#22D3EE`. Fondos nocturnos `#070E17`, `#0B1320`, `#111A2E`.
- **Modo claro / oscuro:** la clase `dark` en `<html>`, la cambia `SelectorTemaAnimado`. Los componentes la leen con `useModoOscuro()` (`compartido/ganchos/useModoOscuro.js`).
- **Temas de fondo:** `compartido/datos/fondos-pantalla.js` (10 fondos institucionales en `public/wallpapers/`), con `obtenerTemaActual` y `aplicarTemaGlobal`. El marco usa `tema.tipo`, `tema.colores` y `tema.colorPrincipal`.
- **Tokens de diseño (desde la etapa 4):** `src/compartido/diseno/tokens.css` define los colores como variables `--sg-*` con valor claro (`:root`) y oscuro (`.dark`). Tailwind los expone como clases, así que **ningún componente necesita saber el tema**:

| Clase / token | Uso | Claro | Oscuro |
|---|---|---|---|
| `fondo` | Fondo de página | `#F5F7FA` | `#0B111E` |
| `superficie` | Tarjetas, encabezado | `#FFFFFF` | `#111A2E` |
| `borde` | Bordes de 1 px | `#E2E8F0` | `#1E2C47` |
| `texto` | Texto principal | `#0E1E45` | `#F1F5F9` |
| `texto-secundario` | Texto de botones y etiquetas | `#2A3756` | `#CBD5E1` |
| `apagado` / `tenue` | Descripciones / marcadores | `#5A6680` / `#8A95A8` | `#94A3B8` / `#64748B` |
| `suave` | Fondo de íconos e insignias info | `#E6F0FD` | `rgba(22,98,214,.18)` |
| `entrada` / `pista` | Campos / barras de progreso | `#F8FAFC` / `#E8EDF4` | `#0E1729` / `#1E2C47` |
| `acento` / `primario` | Enlaces y foco / botón principal | `#1662D6` | `#60A5FA` / `#1662D6` |
| `marca` | Bloques de identidad | `#0E1E45` | `#E6E8EB` |
| `exito`, `alerta`, `peligro` (+ `-suave`) | Estados | verde, ámbar, rojo | versiones claras sobre oscuro |

  Ejemplos: `bg-superficie border border-borde text-texto`, `rounded-tarjeta`, `rounded-control`, `shadow-tarjeta`. En estilos en línea: `COLORES.superficie` de `tokens.js`. Valores reales (para PDF o canvas): `PALETA.claro` / `PALETA.oscuro`.
- **Componentes base** (`src/compartido/diseno/componentes/`, uno por archivo): `Boton`, `Tarjeta`, `Insignia`, `CampoTexto` (+ `Campo`), `Selector`, `Pestanas`, `Tabla`, `EncabezadoModulo`, `EstadoVacio`, `Cargando`, `Modal`, `Buscador`, `Aviso` (mensaje de éxito o error), `Interruptor` (prender y apagar). Catálogo visual en **`/diseno`** (claro y oscuro).
- **Forma:** tarjetas `rounded-2xl` a `rounded-[22px]`, borde de 1 px, sombras suaves. Botones `h-10`/`h-11`, `rounded-xl`. Ancho máximo `max-w-7xl`.
- **Tipografía:** sans moderna, títulos `font-black` con tracking ajustado, números con `tabular-nums`.
- **Accesibilidad:** foco visible (`focus-visible:ring-2 ring-sky-400`), selección `selection:bg-sky-500`.
- **Inconsistencias actuales para resolver al rehacer pantallas:**
  - Muchas pantallas todavía definen su propia paleta (`const c = oscuro ? {...} : {...}`, `DARK`, `ACCENT`, `BG`). Ya existe la fuente única (tokens, etapa 4): se migran al rehacerlas. Ya migrados: `EncabezadoGlobal`, `MarcoAdministrativo`, `PanelInicioAdministrativo`.
  - Varias pantallas siguen siendo sólo claras (tarjeta blanca fija `bg-white`), por lo que en modo oscuro quedan como un bloque blanco sobre fondo oscuro.
  - Hay tres estilos de título de módulo: sin título (lo da el encabezado), `h2` dentro de la tarjeta, y banners oscuros grandes (Reportes).
  - Las pantallas de acceso (selección, login, login de graduado) tienen su propio lenguaje visual: claro con degradado y diseño partido oscuro/claro.

---

## 11. Convenciones de código

**Idioma.** Todo en español. Ejemplos: `obtenerGraduados`, `ceremoniaActiva`, `onVolver`, `sinEncabezado`, `EncabezadoGlobal`. Las únicas excepciones son:
1. Nombres que exige una herramienta: `page.tsx`, `layout.tsx`, `route.ts`, `middleware.ts`, `not-found.tsx`, `globals.css`; los ganchos de React deben empezar con `use` (`useModoOscuro`); los props nativos de React y del DOM (`onClick`, `className`, `children`).
2. Contratos con datos existentes: tablas, columnas, rutas de API, claves de `localStorage` y valores guardados (`'dashboard'`, `'bienvenida'`, roles en mayúsculas).

**Nombres.**
- Componentes y sus archivos: `PascalCase.jsx` (`GestionCeremonias.jsx`).
- Utilidades y datos: `kebab-case.js` (`fondos-pantalla.js`). Ganchos: `useAlgo.js`.
- Props de evento: `onAccion` (`onVolver`, `onNavegar`, `onCerrarSesion`). Booleanos: `mostrarX`, `esX`, `sinX`, `conX`.
- Carpetas de módulos: `kebab-case` (`en-vivo`, `portal-graduado`).

**Importaciones.** Entre carpetas, con el alias `@/` (`@/compartido/componentes/ModalConfirmacion`). Dentro de un módulo, relativas (`./ModalEnlaceRegistro`).

**Límites entre módulos.**
- Un módulo **no importa archivos internos de otro módulo**. Si dos módulos necesitan lo mismo, se mueve a `compartido/`.
- Hoy hay una excepción: `EditorAnfiteatro` lo usa ajustes.

**Tamaño.** Objetivo: componentes de **menos de 400 líneas**, archivos de servidor de **menos de 500**. Si una pantalla pasa ese límite, se divide (ver §13).

**Estado y datos.** Las llamadas a la API van por funciones de `@/cliente/api/<recurso>` (no `fetch` suelto con `BASE`). La lógica con estado se saca a ganchos `useAlgo` dentro del módulo.

**Verificación.** `npm run build` tiene que pasar. `npx eslint src` hoy da unos 730 problemas heredados: no hay que sumar nuevos en los archivos que se tocan.

---

## 12. Diagnóstico de archivos grandes

Total de `codigo/plataforma/src`: unas **60.000 líneas** en unos 150 archivos. Los que más pesan:

| # | Archivo | Líneas | Problema principal |
|---|---|---|---|
| 1 | ~~`app/api/[...slug]/route.ts`~~ | 5.553 | **Resuelto en la etapa 3.** Antes: toda la API en 4 funciones gigantes con `if` encadenados. También crea tablas al vuelo y despacha credenciales. Imposible de testear por partes. |
| 2 | `App.jsx` | 2.261 (hoy ~690) | Mezclaba sesiones (admin y graduado), setup, interceptor 401, actualizador Tauri, ruteo de vistas, **el escritorio virtual completo** (`EscritorioSIGIC`, unas 740 líneas) y `AdminDock`. 55 `useState` y 28 `useEffect`. |
| 3 | `modulos/manual/ManualUsuarioWeb.jsx` | ~~2.077~~ 76 | Hecho: guía de lectura simple, textos en `datos/secciones.js` (BITÁCORA 19). |
| 4 | `modulos/infraestructura/PanelAuditoriaMovimientos.jsx` | ~~1.710~~ 15 | Hecho: dividido en vistas, gancho y datos (BITÁCORA 18). |
| 5 | `modulos/porteria/GestionPorteria.jsx` | ~~1.644~~ 121 | **Hecha** (entrada 7): componentes, ganchos y datos. |
| 6 | `app/globals.css` | 1.634 | Estilos de temas, landing, escritorio virtual, mapa de asientos y acreditación en una sola hoja. |
| 7 | `modulos/ingreso/ControlIngreso.jsx` | 1.627 | Escáner, búsqueda manual, sonidos, modo offline, estadísticas y modales juntos (36 `useState`). |
| 8 | `modulos/preparacion/PreparacionCeremonia.jsx` | ~~1.547~~ 203 | **Hecha** (entrada 8): componentes, ganchos y datos; textos simples para el administrativo. |
| 10 | `servidor/correo/correo.ts` | ~~1.477~~ 568 | **Hecha** (entrada 68): las plantillas pasaron a `servidor/correo/plantillas.ts` con piezas comunes y la estética nueva. |
| 11 | `modulos/graduados/GestionGraduados.jsx` | 1.466 | Tabla/tarjetas, filtros, importación y `ModalEditarGraduado` en el mismo archivo. |
| 13 | `modulos/infraestructura/CentroControl.jsx` | ~~1.221~~ 61 | **Hecha** (entrada 17): una pestaña por archivo y `ganchos/useCentroControl`. |
| 14 | `cliente/api/*.ts` | 1.185 | Unas 110 funciones de cliente de todos los recursos en un archivo. |
| 15 | `modulos/convocatoria/GestionConvocatoria.jsx` | ~~999~~ 161 | **Hecha** (entrada 12): «Qué hacer ahora», grupos con nombres simples y menú «Más» por graduado. |
| 16 | `modulos/docentes/GestionProfesores.jsx` | ~~940~~ 84 | **Hecha** (entrada 13): tarjetas simples, alta y edición en un modal, importación con vista previa. |
| 17 | `modulos/ceremonias/GestionCeremonias.jsx` | ~~826~~ 115 | **Hecha** (entrada 10): tarjetas, etapas en palabras simples y modales aparte. |
| 18 | `modulos/ajustes/PanelAjustes.jsx` | ~~819~~ 49 | **Hecha** (entrada 14): pestañas por tema, un solo «Guardar cambios» y lo técnico aparte en «Soporte técnico». |
| 19 | `servidor/seguridad/licencia.ts` | 787 | Licencia, NFC, FIDO y alertas juntos. |
| 20 | `app/acreditacion/page.tsx` | 773 | Lector móvil web con lógica duplicada de `ControlIngreso`. |

Patrones que se repiten:
- **Paletas y detección de modo oscuro copiadas** en cada pantalla.
- **Datos estáticos dentro de componentes** (textos del manual, plantillas de correo, carreras predeterminadas).
- **`fetch` directo** a `${BASE}/...` en vez de usar `cliente/api/*.ts`.
- **Modales internos** definidos al final de pantallas grandes (`ModalEditarGraduado`).
- **Lógica duplicada** entre `ControlIngreso`, `app/acreditacion/page.tsx` y la app Flutter.

---

## 13. Plan de reorganización en módulos

Cada etapa es un PR independiente que compila y no cambia comportamiento, salvo donde se indica.

### Etapa 1 — Hecha (PR #2)
`src/modulos/` + `registro.js` + `compartido/` + `MarcoAdministrativo`, pantalla inicial unificada, nombres de interfaz en español y código muerto eliminado.

### Etapa 2 — Hecha (rama `refactor/etapa-2-3-servidor-api`)
- **2a:** se borró el modo demo, las sesiones `bypass-*`, la "Versión Pro/Clásica" y los datos de ejemplo.
- **2b:** `src/lib/` se repartió en `src/servidor/`, `src/cliente/` y `src/compartido/` (ver §4.3). `cliente/api/*.ts` quedó dividido en `cliente/api/<recurso>.ts` y cada pantalla importa directo del recurso que usa (no hay archivo índice). `servicios/api.ts` se borró.
- Renombres: `query` → `consultar`, `fetchDeduplicado` → `pedidoSinDuplicar`, `corsHeaders` → `cabecerasCors`, `verificarRateLimit` → `verificarLimiteIntentos`, `BASE`/`BASE_LOCAL`/`BASE_CLASSIC` → `BASE_API`, `*Offline` → `*SinConexion`, `*Sync` → `*Sincronizacion`, `APP_VERSION` → `VERSION_APP`, `BUILD_COMMIT` → `COMMIT_COMPILACION`. Detalle completo en `BITACORA.md`.
- Queda para más adelante: dividir `correo.ts` (plantillas) y `licencia.ts` (NFC, FIDO, alertas).

### Etapa 3 — Hecha (rama `refactor/etapa-2-3-servidor-api`)
```text
src/servidor/api/
├── enrutador.ts       RUTAS + despachar(metodo, contexto): 404 y 500 como antes
├── inicializacion.ts  asegurarInicializacion + tablas adicionales
├── credenciales.ts    despacharCredencialEgresado
├── ayudantes.ts       cabecerasCors, esPersonalValido, etc.
└── rutas/             sistema, estadisticas, configuracion, ceremonias, academico, entregadores,
                       usuarios, acreditacion, auditoria, dispositivos, invitados, egresados, seguridad
src/app/api/[...slug]/route.ts   ← unas 60 líneas
```
Extracción mecánica con el compilador de TypeScript: mismas condiciones, cuerpos idénticos y mismo orden dentro de cada tramo de URL (verificado con un script, ver `BITACORA.md`). URLs y respuestas sin cambios.

Queda para después:
- `inicializarTablasAdicionales` → unificar con `servidor/base-datos/esquema.ts` (una sola fuente de DDL).
- Dividir `rutas/egresados.ts` (1.366 líneas) y `rutas/seguridad.ts` (789) en archivos más chicos, y renombrar las variables internas (`path`, `body`, `headers`) al español.
- Pruebas por recurso en `tests/` usando PGlite.

### Etapa 4 — Hecha (rama `refactor/etapa-4-diseno`)
```text
src/compartido/diseno/
├── tokens.css     colores --sg-* claro/oscuro + @theme para Tailwind (importado en globals.css)
├── tokens.js      COLORES (variables CSS), PALETA (valores reales), unirClases()
└── componentes/   Boton, Tarjeta, Insignia, CampoTexto, Selector, Pestanas, Tabla,
                   EncabezadoModulo, EstadoVacio, Cargando, Modal
src/app/diseno/    catálogo visual en /diseno
```
**Regla para pantallas nuevas o rehechas:** usar sólo estos componentes y las clases de los tokens. Nada de `const c = oscuro ? …`, nada de `bg-white` fijo y nada de colores hex sueltos.

### Etapa 5 — Dividir pantallas grandes (una o dos por PR)
**Graduados: hecha** (ver BITACORA entrada 5). Es el ejemplo a copiar: `GestionGraduados.jsx` sólo compone; `componentes/`, `ganchos/`, `datos/`; tokens en vez de colores fijos; `sinTarjeta: true` en `modulo.jsx` para que la tarjeta exterior también use tokens.
**Ingreso: hecha** (BITACORA entrada 6). Se borró el código muerto de acreditación; la acreditación real sigue en `app/acreditacion/page.tsx`.
**Portería: hecha** (BITACORA entrada 7). Datos del APK en `compartido/datos/app-porteria.js`; `useCopiar` en `compartido/ganchos/`. Rehecha para el administrativo en la entrada 9: pestañas Equipo y Celulares, sin métricas ni datos técnicos.
**Ceremonias: hecha** (entrada 10): una tarjeta por ceremonia con qué falta y la acción que sigue; `Aviso` compartido.
**Preparación: hecha** (BITACORA entrada 8). `Buscador` compartido en `compartido/diseno/componentes/`.

**Criterio para todas las pantallas (pedido del usuario, 15/12/2026):** las usa a diario el personal administrativo, no la parte técnica. Textos simples y en lenguaje común, lo justo a la vista, sin tokens, ids, configuraciones ni jerga («pincel», «capa», «telemetría»). Si una pantalla no se entiende, se reconstruye.

Patrón por módulo:
```text
modulos/<modulo>/
├── modulo.jsx
├── <PantallaPrincipal>.jsx     sólo composición (< 300 líneas)
├── componentes/                piezas visuales del módulo
├── ganchos/                    useDatos<Modulo>.js, useFiltros.js… (estado y llamadas a la API)
└── datos/                      constantes, textos y configuraciones estáticas
```
Propuesta concreta:

| Módulo | Dividir en |
|---|---|
| `graduados` | `TablaGraduados`, `TarjetasGraduados`, `BarraHerramientasPadron`, `ModalEditarGraduado`, `useGraduados`, `useFiltrosPadron` |
| `ingreso` | `EscanerQr`, `BusquedaManual`, `TarjetaResultadoAcreditacion`, `PanelEstadisticasIngreso`, `useAcreditacion`, `useColaOffline`, `sonidos.js`. Compartir la lógica con `app/acreditacion/page.tsx`. |
| `porteria` | `PersonalPorteria`, `DispositivosVinculados`, `GafetesNfc`, `AlertasSeguridad`, un gancho por sección |
| `preparacion` | Una carpeta por pestaña: `butacas/`, `credenciales/`, `presencialidad/` |
| `infraestructura` | `CentroControl` por pestañas; `auditoria/` con `FiltrosAuditoria`, `ListaMovimientos`, `InspectorJson`, `narrativa.js` |
| `manual` | `datos/capitulos.js` (textos), `componentes/capturas/*` (los 20 `Screen*`), `VisorManual` |
| `convocatoria`, `docentes`, `ceremonias`, `ajustes` | Un componente por pestaña o sección más un gancho de datos |

### Etapa 6 — `App.jsx` liviano
**6a hecha** (BITACORA 27): se borró el modo escritorio (`EscritorioSIGIC`, `AdminDock`, `estiloInterfaz`) por decisión del dueño; el tablero con `MarcoAdministrativo` es la única forma. `normalizarCorreoInstitucional` está en `compartido/datos/correo.js`. `App.jsx` quedó en ~1.170 líneas.
**6b hecha** (BITACORA 28): las lecturas iniciales de URL y almacenamiento están en `aplicacion/lecturaInicial.js`.
**6d hecha** (BITACORA 30): el actualizador de la app (módulo `actualizar-sigic`, modal, plugin de Tauri) se borró por pedido del dueño. No reponerlo.
**6e, 6f, 6g y 6h hechas** (BITACORA 31–34): apariencia, modo mantenimiento, arranque y sincronización entre pestañas están en ganchos; el ruteo de vistas es la función pura `resolverVista.js` con tres vistas en `aplicacion/vistas/`. `App.jsx` llegó a ~690 líneas (era 2.261).
**6i hecha** (BITACORA 36): `useSesionAdmin`, `useSesionGraduado` y `useInterceptor401`. `App.jsx` ~510 líneas.
**6j hecha** (BITACORA 37): `useEnlaceInvitacion`, `useMenuGlobal` y las lecturas de navegación en `lecturaInicial.js`. `App.jsx` ~400 líneas.
**6k hecha** (BITACORA 38): `useAjustesDeAcceso`, `vistas/CapasGlobales`, `vistas/VistaSistema` y `vistas/VistaAcceso`; `App.jsx` pasó a `aplicacion/Aplicacion.jsx` (281 líneas). **Etapa 6 terminada.**
```text
src/aplicacion/
├── lecturaInicial.js         lecturas de URL y almacenamiento (hecho)
├── resolverVista.js          los CASOS 0…E de §4.4 como función pura (hecho)
├── vistas/                   VistaInvitacion, VistaGraduado, VistaAdministrador,
│                             VistaSistema, VistaAcceso, CapasGlobales (hecho)
├── Aplicacion.jsx            281 líneas: estado, ensamble de ganchos y un `switch` de vistas
├── ganchos/                  useAparienciaGlobal, useModoMantenimiento, useArranqueApp,
│                             useAjustesDeAcceso, useEnlaceInvitacion, useMenuGlobal,
│                             useSincronizacionPestanas (hechos);
│                             useSesionAdmin, useSesionGraduado, useInterceptor401 (hechos)
```

### Etapa 7 — CSS por módulo (hecha, BITACORA 39)
`globals.css` quedó con la base y las animaciones de entrada (59 líneas, antes 1.631). Se borraron las clases del escritorio virtual y todas las que ninguna pantalla nombra. El CSS que se usa vive junto a su módulo:

| Archivo | Lo usa |
|---|---|
| `app/not-found.css` | página 404 |
| `compartido/componentes/mapa-asientos.css` | `SeleccionAsientos`, `ModalAsignarAsientos`, `PestanaForma` (colores de butaca por `data-rol`) |
| `compartido/componentes/plano-sala.css` | `PlanoSala` (disposición, escenario, letras de fila) |
| `compartido/componentes/pantalla-carga.css` | `PantallaCargaInicial` |
| `compartido/marco/marco.css` | `MarcoAdministrativo` (marca de agua) |
| `modulos/ingreso/control-ingreso.css` | `ControlIngreso` (tema claro de acreditación) |
| `modulos/asistente-operativo/asistente-operativo.css` | `AsistenteOperativoCeremonia` |

Regla: no agregar CSS a `globals.css`. Los colores y medidas salen de `compartido/diseno/tokens.css`.

---

## 14. Guía para rehacer una pantalla

1. **Ubicar el módulo** en `src/modulos/<modulo>/` y leer su `modulo.jsx` para ver qué recibe del `contexto`.
2. **No dibujar encabezado, fondo ni pie:** los pone `MarcoAdministrativo`. El módulo sólo dibuja su contenido.
   - Si el módulo necesita ocupar todo el ancho sin la tarjeta blanca, marcar `sinTarjeta: true` en `modulo.jsx`.
3. **Usar los tokens y componentes compartidos** (§10, y §13 etapa 4 cuando exista). Soportar claro y oscuro con `useModoOscuro()`.
4. **Datos con ganchos:** `ganchos/useDatos<Modulo>.js` usando las funciones de `@/cliente/api/<recurso>`.
5. **Dividir desde el principio:** pantalla principal de menos de 300 líneas, una carpeta `componentes/` para lo demás.
6. **Navegación:** `contexto.navegar('id-del-modulo')` y `contexto.volverAlInicio()`. Nunca `window.location` para moverse entre módulos.
7. **Permisos:** si el módulo es nuevo, agregarlo a `VISTAS_POR_ROL`.
8. **Probar** en claro y oscuro, con un usuario `ADMINISTRATIVO` y uno `PORTERIA`. Correr `npm run build`.

Para probar logueado en local sin base de datos: en `localStorage`, `sesion_admin = "true"` y `admin_user = {"nombre":"Prueba","rol":"ADMINISTRATIVO"}`, y abrir `/?modulo=<id>`. Las llamadas a la API van a fallar con 401 sin base, pero las pantallas cargan.

---

## 15. Entorno, compilación y despliegue

**Variables** (`codigo/plataforma/.env.example`): `DATABASE_URL`, `JWT_SECRET` (32+ caracteres, obligatorio para compilar en modo producción), `RESEND_API_KEY`, `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SIGIC_SETUP_KEY`, `SIGIC_ALLOWED_ORIGINS`. Secretos (nunca en el código; ver `codigo/plataforma/SEGURIDAD.md`): `SIGIC_CUENTAS_DUENO`, `SIGIC_MASTER_PIN`, `SIGIC_TOTP_SECRET`, `SIGIC_PRIVATE_KEY_PEM`, `SIGIC_PUBLIC_KEY_PEM`, `SIGIC_LICENCIA`. Se generan con `node scripts/generar-secretos.mjs`.

**Comandos** (en `codigo/plataforma`):

| Comando | Qué hace |
|---|---|
| `npm run dev` | Next en desarrollo (necesita `DATABASE_URL`) |
| `npm run dev:local` | Levanta PGlite en el puerto 5432, crea `.env.local` y arranca Next. No hace falta PostgreSQL. |
| `npm run build` / `npm start` | Compilar y servir |
| `npm run lint` | ESLint (con reglas del React Compiler) |
| `npm run test:security` | Pruebas de seguridad (`tests/seguridad.test.cjs`) |
| `npm run tauri:dev` / `tauri:build` | App de escritorio |

**Despliegue:** Vercel, con tres proyectos: `sigic` (plataforma), `sigic-demo` (**ya no tiene sentido desde la etapa 2a: borrarlo o apuntarlo a una base vacía**) y `sigic-landing` (`codigo/landing`). Cada PR genera vistas previas. La base es Neon con `sslmode=require`. Hay un espejo GitHub → GitLab con pipeline propio.

**Nota:** `xlsx` se instala desde `cdn.sheetjs.com`. En entornos que bloquean ese dominio, `npm ci` falla.

---

## 16. Otras aplicaciones del repositorio

### App móvil `codigo/movil_flutter` (portería)
- Flutter 3.29, actualizaciones OTA con Shorebird. El APK se compila con `.github/workflows/build-apk.yml` y se publica en Releases.
- `lib/`: `main.dart`, `aplicacion_sigic.dart`, `nucleo/tema/`, `modelos/` (ceremonia, usuario_sesion, resultado_escaneo, grupo_asistencia…), `servicios/` (api, offline, almacenamiento, feedback, release, shorebird), `pantallas/` (inicio del sistema, principal, `pestanas/{escaner,asistencia,ajustes}`), `widgets/`.
- Archivos grandes: `pestana_escaner.dart` (2.457), `pestana_ajustes.dart` (1.784), `modales_autenticacion.dart` (1.056). Siguen el mismo criterio de división de §13 (escáner → cámara, resultado, cola offline; ajustes → una sección por archivo).
- Consume la API de §8: **cualquier cambio de contrato rompe la app**.

### Landing `codigo/landing`
HTML/CSS/JS estático: `index.html` con `inicio.css` e `inicio.js` (bento animado, demostraciones al mantener el mouse y pasos animados; BITACORA 63), maquetas en `assets/maquetas/`, más `styles.css`, `pantalla-sigic.html`, `manual.html` y `api.html`. Se despliega aparte en Vercel.

### Escritorio `codigo/escritorio`
`SiGIC_GUI.py` (CustomTkinter, 1.095) y `SiGICLauncher.cs` (941): el Centro de Control de Windows que levanta el servidor local y da acceso a la nube y la documentación. Se distribuye como `SiGIC.exe`. Aparte está la app Tauri en `codigo/plataforma/src-tauri`.

---

## 17. Deudas técnicas conocidas

- **"Versión Pro / Clásica":** la opción sigue en el menú y en el escritorio virtual, pero desde la etapa 1 todas las pantallas usan el marco común. Hay que quitarla o darle un sentido nuevo.
- **Tablas creadas en más de un lugar** (`esquema.ts` y `servidor/api/inicializacion.ts`).
- **`middleware.ts`:** en Next 16 se llama *Proxy*. Hay que revisar la guía de migración del framework.
- **Lint heredado:** unos 730 problemas (sobre todo `set-state-in-effect`, `no-explicit-any` y comillas sin escapar).
- **Lógica de acreditación triplicada:** web, `/acreditacion` y Flutter.
- **Fetch directo** con `BASE` en pantallas (por ejemplo, el inicio llama a `/stats` y `/egresados`).
- **Pantallas que sólo existen en claro** dentro de un marco que soporta oscuro.
- **Módulos que importan de otros módulos:** `EditorAnfiteatro` (pasar a `compartido/`).
- **`docs/CONTEXTO_SIGIC.md`** menciona una ISO con scripts de actualización (`sigic-actualizar`). Hay que verificar si sigue vigente.
