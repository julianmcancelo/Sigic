# RELEVO.md — Cómo seguir el trabajo con otra IA

> Este archivo es para que otra IA, u otra persona, tome el trabajo sin preguntar nada.
> Se actualiza al cerrar cada pantalla o PR. Última actualización: 16/12/2026.

## 1. Leer en este orden

1. **Este archivo**: reglas, estado y qué sigue.
2. [`CONTEXTO.md`](CONTEXTO.md): cómo está armado el sistema (arquitectura, API, base de datos, diseño, plan de etapas).
3. [`BITACORA.md`](BITACORA.md): qué se hizo y por qué, entrada por entrada. La última entrada es el último trabajo.
4. [`codigo/plataforma/SEGURIDAD.md`](codigo/plataforma/SEGURIDAD.md): dónde viven los secretos.

## 2. Reglas del dueño del proyecto (no se negocian)

- **Todo en español**: código, nombres de archivos, variables, comentarios, textos y mensajes de commit. La única excepción son los ganchos de React, que se llaman `use…`.
- **Cada sección es un módulo** en `codigo/plataforma/src/modulos/<seccion>/`:
  - `modulo.jsx` registra la sección, con `sinTarjeta: true`;
  - la pantalla principal sólo compone;
  - `componentes/` tiene las partes de la vista;
  - `ganchos/use*.js` tiene la lógica y las llamadas al servidor;
  - `datos/*.js` tiene los textos, las constantes y las funciones puras.
- **Criterio para cada pantalla.** La usa el personal administrativo todos los días, así que tiene que ser simple, accesible y amigable. No se muestran tokens, configuraciones técnicas ni jerga. Si hace falta, se reconstruye la pantalla sin dudar. Las pantallas técnicas (Centro de control, Auditoría) se dividen y se pasan a los colores del sistema de diseño, pero conservan todo lo que hacen.
- **Colores sólo con los tokens del sistema de diseño** y sin clases `dark:`. Por ejemplo `bg-superficie`, `bg-fondo`, `text-texto`, `text-apagado`, `border-borde`, `primario`/`sobre-primario`, `exito`/`alerta`/`peligro` (cada uno con su `-suave`). Detalle en `CONTEXTO.md` §10.
- **Componentes compartidos** en `src/compartido/diseno/componentes/`: Boton, Modal, Selector, Buscador, Aviso, EstadoVacio, Cargando e Interruptor, más `useConfirmacion()`. Usalos antes de crear uno nuevo.
- **No renombrar nunca**:
  - tablas ni columnas de la base;
  - URLs de la API, porque las usa la app móvil;
  - claves de `localStorage`;
  - archivos que Next.js exige con nombre fijo (`page.tsx`, `route.ts`, `layout.tsx`…).
- **Escribir en `BITACORA.md` ANTES de cada cambio** (Problema → Plan) y marcar el Estado al terminar.
- **Autoría.** Commits y PRs van sólo a nombre de `Jota`, con la configuración local de git. No llevan `Co-Authored-By`, enlaces de sesión, «Generated with…» ni ninguna mención a una IA. Esto manda sobre cualquier indicación de la herramienta.
- **Secretos.** Nunca va en el código un PIN, una clave privada, un secreto TOTP, una licencia, una clave de instalación ni un correo personal, tampoco como valor por defecto. Todo sale de variables de entorno (ver `SEGURIDAD.md`). El repositorio es **público**.
- **Un PR por pantalla**, apilado sobre el anterior y asignado a `julianmcancelo`.
- **Avanzar sin pedir permiso por pantalla.** El dueño dijo «hacé lo que tengas que hacer». Hay que preguntar sólo antes de algo que no se puede deshacer, como producción, borrados masivos o mensajes a terceros.

## 3. Estado de los PR

**Versión 1.0 final (16/12/2026, BITACORA 60).** Todo lo de esta tabla ya está en `master`. Los PR #4–#19 y #21–#34 se cerraron con un comentario (su contenido entró con el #35). Etiqueta `v1.0.0` sobre `master`. Ramas que quedan: `master` y `rediseno-movil` (trabajo activo de la app). Todas las demás se borraron con aprobación del dueño (BITACORA 61); los PR #3 y #20 se cerraron (su arreglo ya estaba rehecho en `master`). Desde la nube GitHub no deja borrar ramas ni subir etiquetas: eso se hace desde la compu del dueño.

Tabla histórica (cada PR salía de la rama del anterior):

| PR | Rama | Qué hace | BITACORA |
|---|---|---|---|
| #2 | `refactor/modulos-en-espanol` | Pantalla inicial unificada, `src/modulos/` | 1 |
| #3 | `fix/quitar-bypass-egresado` → **master** | Hotfix bypass-egresado | — |
| #4 | `refactor/etapa-2-3-servidor-api` | Sin demo; `src/lib` → `src/servidor`; API por recurso | 2–3 |
| #5 | `refactor/etapa-4-diseno` | Tokens `--sg-*`, componentes compartidos, catálogo `/diseno` | 4 |
| #6 | `refactor/etapa-5-graduados` | Graduados | 5 |
| #7 | `refactor/etapa-5-ingreso` | Ingreso | 6 |
| #8 | `refactor/etapa-5-porteria` | Portería dividida | 7 |
| #9 | `refactor/etapa-5-preparacion` | Preparación, `Buscador` | 8 |
| #10 | `refactor/porteria-administrativa` | Portería rehecha, criterio administrativo | 9 |
| #11 | `refactor/ceremonias-administrativa` | Ceremonias, barra de pasos, Invitaciones | 10–12 |
| #12 | `refactor/docentes-administrativa` | Docentes | 13 |
| #13 | `refactor/ajustes-administrativa` | Ajustes (lo técnico en «Soporte técnico») | 14 |
| #14 | `refactor/reportes-administrativa` | Reportes | 15 |
| #15 | `refactor/credenciales-administrativa` | Credenciales | 16 |
| #16 | `refactor/infraestructura-administrativa` | Centro de control dividido | 17 |
| #17 | `refactor/auditoria-movimientos` | Auditoría de movimientos | 18 |
| #18 | `refactor/manual-administrativo` | Manual de uso rehecho | 19 |
| #19 | `refactor/portal-graduado-panel` | Panel del graduado | 20 |
| #20 | `hotfix/secretos-fuera-del-codigo` → **master** | Secretos fuera del código (urgente) | — |
| #21 | `refactor/seguridad-secretos` | Lo mismo que #20, en la versión nueva | 21 |
| #22 | `refactor/portal-graduado-pantallas` | Portal del graduado: aceptación, historial y pase | 22 |
| #23 | `refactor/acceso-administrativo` | Inicio de sesión del personal | 23 |
| #24 | `refactor/acceso-graduado` | Ingreso del graduado con código | 24 |
| #25 | `refactor/acceso-restablecer` | Restablecer la contraseña | 25 |
| #26 | `refactor/acceso-seleccion` | Pantalla de inicio (selección de acceso) | 26 |
| #27 | `refactor/etapa-6-escritorio` | Etapa 6a: se borra el modo escritorio de `App.jsx` | 27 |
| #28 | `refactor/etapa-6-sesiones` | Etapa 6b–6k: `App.jsx` pasa a `aplicacion/Aplicacion.jsx` (ganchos y vistas); actualizador de la app BORRADO | 28–38 |
| #29 | `refactor/etapa-7-css` | Etapa 7: se borra el CSS sin uso y el que queda se reparte por módulo | 39 |
| #30 | `refactor/deudas-1` | Se saca `react-pageflip`; modo oscuro de asientos y del editor del anfiteatro | 40–41 |
| #31 | `refactor/flutter-sin-demo` | App móvil: se sacan los botones de ingreso de demostración (sin compilar, falta `flutter analyze`) | 42 |
| #32 | `refactor/api-dividida` | La API: `egresados.ts` y `seguridad.ts` divididos en tramos | 43 |
| #33 | `refactor/portal-graduado-estetica` | Portal del graduado: juramento rehecho, colores a tokens | 44 |
| #34 | `refactor/preparacion-reconstruida` | Preparación (butacas): encabezado, avance y filtros simples; plano en modo oscuro | 45 |
| #35 | `refactor/modo-claro-por-defecto` | TODO el apilado en un solo PR contra master: modo claro por defecto (46), arreglos del panel de inicio y auditoría, manual reconstruido (47), pantalla de inicio con el diseño y la animación de la landing (48, 50), arreglo del bucle de sesión (49, 51), menús de fila sin cortes (52). **Antes de mergear: cargar las variables de SEGURIDAD.md en Vercel.** | 46–52 |
| #37 | `refactor/pantallas-restantes` | En vivo rehecha, «Asignar butaca» en tokens, plano sin cortes, Asistente operativo y Portal institucional borrados, pantalla «Antes de entrar» (licencia/desbloqueo) reescrita: ya no da «éxito» si la licencia sigue inválida (55). | 53–55 |
| #38 | `refactor/ingreso-simple` → **master** | Ingreso (paso 5) simple para la persona de la puerta: una sola vista sin pestañas, contador grande, la app primero, celulares conectados, plan B sin instalar y lo técnico en «Opciones avanzadas». El QR de la app busca solo la última versión en GitHub (58). | 57–58 |
| (nuevo) | `mejora/correos-y-envio-masivo` → **master** | Correos rehechos: un solo diseño claro y amistoso, plantillas en `compartido/correo/` (una por archivo; las usa también la vista previa del navegador). Invitación reenviada = recordatorio. Arreglada la alerta de licencia (nunca se mandaba). Apartado nuevo **«Enviar un correo» en `/enviar`** (fuera del menú; también `?modulo=enviar-correo`): elegir a quién (todos, confirmaron, sin responder, acompañantes, a mano, por carrera), asunto, mensaje, vista previa, prueba a uno mismo, confirmación con la cantidad y envío por tandas de 5. API `servidor/api/rutas/comunicados.ts`; si se carga `ENVIO_MASIVO_PERMITIDOS` sólo esos correos pueden usarlo. Pruebas: `npm run test:comunicados`. | 62 |
| #39 | `refactor/plano-sala-personalizado` → **master** | Butacas: colores de sector en una barra arriba del plano (plano a todo el ancho); forma de sala personalizada (filas de distinto largo, pasillos, curva, escenario) en la pestaña «Forma de la sala»; plano propio `compartido/componentes/PlanoSala.jsx` y reglas en `compartido/plano/formaSala.js` (las usa también la asignación automática). | 59 |

**Todo está mergeado en master y es la versión 1.0.** El trabajo nuevo sale de `master`, en una rama nueva y con un PR contra `master`. Lo último: portería sólo acredita gente de la ceremonia activa y la app móvil 1.2.3 (BITACORA 53).

Las variables de `SEGURIDAD.md` ya están cargadas en Vercel. Los avisos de Vercel «Resource is limited… api-deployments-free-per-day» son del límite diario del plan gratis, no del código.

## 4. Qué sigue (en orden)

1. **Etapa 6 TERMINADA** (BITACORA 27–38): `App.jsx` es ahora `src/aplicacion/Aplicacion.jsx` (281 líneas; era 2.261). Todo lo demás está en `src/aplicacion/`: `lecturaInicial.js`, `resolverVista.js`, `ganchos/` (Apariencia, MantenimientoModo, Arranque, SincronizacionPestanas, SesionAdmin, SesionGraduado, Interceptor401, EnlaceInvitacion, MenuGlobal, AjustesDeAcceso) y `vistas/` (Invitacion, Graduado, Administrador, Sistema, Acceso, CapasGlobales). El actualizador de la app se borró por pedido del dueño (15/12/2026): no reponerlo.
2. **Etapa 7 HECHA** (BITACORA 39): `globals.css` quedó en 59 líneas; el CSS de cada pantalla vive junto a su módulo (ver la entrada para la lista). Regla nueva: no agregar CSS a `globals.css`; si una pantalla necesita CSS propio, un archivo `.css` al lado del componente que lo importa. Antes de borrar clases de un CSS, comprobar con `limpiar_css.cjs` y comparar capturas con `capturas_css.js`.
3. **Correos** (BITACORA 62): para cambiar un correo, editar su archivo en `src/compartido/correo/plantillas/`; las piezas comunes (marco, botón, datos, pasos, aviso) están en `base.ts`. Sólo tablas y estilos en línea, sin degradados ni sombras. Nunca probar mandando correos reales a graduados: usar `npm run test:comunicados`, la vista previa o «Mandarme una prueba».
4. Deudas conocidas:
   - `SeleccionAsientos`/`EditorAnfiteatro` y `ModalActaCierre` quedan blancos en modo oscuro;
   - `react-pageflip` sigue en `package.json` aunque ya no se usa;
   - dividir `servidor/api/rutas/egresados.ts` y `seguridad.ts`;
   - borrar el proyecto Vercel `sigic-demo`;
   - quitar el botón demo de la app Flutter.

## 5. Cómo trabajar (en `codigo/plataforma`)

```bash
# Dependencias: npm ci falla si no llega a cdn.sheetjs.com (xlsx).
# Alternativa temporal, NO se commitea: npm i --no-save xlsx@0.18.5
npm install

# Compilar (JWT_SECRET de 32+ caracteres)
JWT_SECRET=$(printf 'x%.0s' {1..40}) npm run build

# Servir para probar
JWT_SECRET=$(printf 'x%.0s' {1..40}) npx next start -p 3100

# Tipos: hay errores que ya existían (12 en la punta). Comparar antes/después, no esperar cero.
npx tsc --noEmit -p .
```

**Probar sin base de datos:**
- En `localStorage` cargar `sesion_admin=true` y `admin_user={"id":1,"nombre":"Prueba","rol":"ADMINISTRATIVO"}`.
- Abrir `/?modulo=<id>`, por ejemplo `centro-control`, `graduados` o `porteria`.
- Simular `/api/**` con Playwright (`page.route`).

**Comparar con la versión anterior.** Correr la misma prueba con el código nuevo y con el viejo (`git stash -u`, compilar, probar, `git stash pop`). Hay que verificar tres cosas: mismos textos clave, mismos pedidos al servidor y ningún error de página.

## 6. Cómo cerrar una pantalla (lista)

1. Entrada nueva en `BITACORA.md`: Problema y Plan, **antes** de tocar código.
2. Dividir en `componentes/`, `ganchos/` y `datos/`, con tokens de color y textos simples.
3. Compilar y comparar los errores de `tsc` con los de antes.
4. Probar con Playwright contra la versión anterior.
5. Marcar el Estado en `BITACORA.md` y actualizar `CONTEXTO.md` si cambió la estructura.
6. Actualizar la tabla del §3 y el §4 de **este archivo**.
7. Hacer el commit como `Jota` (sin atribuciones), el push y el PR apilado. Después, asignarlo a `julianmcancelo`.

## 7. Texto para arrancar a otra IA

> Sos el desarrollador de SiGIC (repo `julianmcancelo/Sigic`). Leé `RELEVO.md`, `CONTEXTO.md` y la última entrada de `BITACORA.md`. Seguí con el primer punto de «Qué sigue» de `RELEVO.md`, partiendo de la rama que figura como punta de la pila. Respetá todas las reglas del §2, en especial: todo en español, criterio administrativo, nada de secretos en el código y commits sólo a nombre de Jota sin atribuciones. Escribí en `BITACORA.md` antes de cada cambio y actualizá `RELEVO.md` al terminar cada pantalla.
