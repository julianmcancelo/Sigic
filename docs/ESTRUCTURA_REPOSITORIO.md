# Estructura del repositorio

Este documento define los proyectos vigentes y evita que archivos generados vuelvan a mezclarse con el código fuente.

## Proyectos vigentes

| Ruta | Propósito | Tecnología |
|---|---|---|
| `codigo/plataforma` | Panel administrativo, portal de graduados y API | Next.js, React, PostgreSQL |
| `codigo/movil_flutter` | App de portería y acreditación (v1.2.3) | Flutter |
| `codigo/landing` | Sitio institucional v1.0 (modo claro/oscuro, intro y demos) | HTML, CSS, JavaScript |
| `codigo/escritorio` | Empaquetado de escritorio | Tauri / scripts |

## Organización de `codigo/plataforma/src`

| Carpeta | Contenido |
|---|---|
| `modulos/<seccion>/` | Un módulo por sección del sistema (ceremonias, graduados, convocatoria, preparación, credenciales, ingreso, en vivo, reportes, docentes, portería, ajustes, anfiteatro, manual, etc.). Cada carpeta tiene su pantalla principal, los componentes que sólo usa ella y un `modulo.jsx` con su definición (id, título, ícono, alias y cómo se dibuja). |
| `modulos/registro.js` | Registro central: lista de módulos, búsqueda por id o alias, títulos y entradas del menú. Para agregar una sección nueva se crea su carpeta y se suma acá. |
| `modulos/acceso/`, `modulos/portal-graduado/` | Pantallas previas al inicio de sesión y portal del egresado. |
| `compartido/componentes/` | Componentes usados por más de un módulo (encabezado global, modales comunes, selector de tema, etc.). |
| `compartido/marco/MarcoAdministrativo.jsx` | Marco común a todas las pantallas administrativas, incluida la inicial: fondo según tema, encabezado, circuito operativo y pie. |
| `compartido/ganchos/`, `compartido/datos/` | Ganchos de React y datos compartidos. |
| `servidor/` | Código que corre sólo en el servidor: base de datos, autenticación, correo, seguridad, auditoría. |
| `cliente/` | Código del navegador: cliente HTTP por recurso (`cliente/api/`) y sincronización. |
| `app/` | Rutas de Next.js (los nombres `page.tsx`, `route.ts`, `layout.tsx` los exige el framework). |

Todo el código nuevo se escribe en español: archivos, componentes, funciones, variables y comentarios. Las únicas excepciones son los nombres que exige una herramienta (archivos de Next.js, ganchos de React que deben empezar con `use`) y los nombres de tablas, columnas, rutas de la API y claves de `localStorage`, que se mantienen para no romper datos ni la app móvil.

## Archivos generados

Los directorios siguientes se generan localmente y no deben agregarse a Git:

- `codigo/plataforma/node_modules`, `.next` y `src-tauri/target`.
- `codigo/movil_flutter/build` y `.dart_tool`.
- Dependencias, cachés, instaladores y logs de cada herramienta.

Los instaladores y APK publicados se mantienen solo cuando forman parte de `codigo/plataforma/public/descargas`. Los binarios intermedios de compilación no son fuente ni material de despliegue.

## Convenciones

- El desarrollo web se realiza en `codigo/plataforma`.
- La app móvil oficial se desarrolla en `codigo/movil_flutter`.
- Los cambios de producto deben actualizar el README específico del proyecto cuando alteren instalación, configuración o distribución.
- Los proyectos históricos retirados se conservan en el historial de Git; no se mantienen copias activas en la rama de trabajo.
