<p align="center">
  <img src="https://sigic-one.vercel.app/logo-oficial.png" alt="Logo de SiGIC" width="180" />
</p>

<h1 align="center">SiGIC</h1>
<p align="center">
  <strong>Sistema de Gestión Institucional de Colaciones</strong><br>
  <em>Instituto Tecnológico Beltrán · Tecnicatura Superior en Analista de Sistemas</em><br>
  Práctica Profesionalizante III · Proyecto Final Integrador 2026
</p>

<p align="center">
  <img src="https://img.shields.io/badge/versión-1.0.0-2e7d32?style=for-the-badge" alt="Versión 1.0.0" />
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Flutter-3-02569B?style=for-the-badge&logo=flutter&logoColor=white" alt="Flutter" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
</p>

<p align="center">
  <a href="https://app.sigic.com.ar"><strong>Plataforma: app.sigic.com.ar</strong></a> &nbsp;·&nbsp;
  <a href="https://www.sigic.com.ar">Sitio: www.sigic.com.ar</a>
</p>

---

## Estado: versión 1.0 final

SiGIC llegó a su **versión 1.0** (diciembre de 2026). Es la versión estable que se usa en las ceremonias.

- Todas las pantallas del personal se rehicieron para el uso diario: simples, en lenguaje claro y sin datos técnicos a la vista.
- **Modo claro por defecto**; el modo oscuro se elige desde Ajustes.
- El código está **todo en español** y dividido en módulos (una carpeta por sección).
- Ningún secreto vive en el código: todo se carga con variables de entorno.
- La app de la puerta (Android) va por la versión **1.2.3** y sólo deja pasar a la gente de la ceremonia activa.

El detalle de cada cambio está en [`BITACORA.md`](BITACORA.md).

---

## Qué es SiGIC

SiGIC organiza la colación (la entrega de diplomas) de punta a punta: desde cargar a los graduados hasta controlar quién entra el día de la ceremonia.

1. **El personal** crea la ceremonia, carga el padrón de graduados, manda las invitaciones y arma la sala.
2. **Cada graduado** entra con un código que le llega por correo, confirma si va, suma a sus acompañantes, elige butacas y descarga su pase con código QR.
3. **En la puerta**, el personal escanea los pases con la app del celular (o con el lector web) y ve en vivo cuánta gente entró.

---

## Módulos

### Panel del personal

| Sección | Para qué sirve |
|---|---|
| **Panel de Control** | Resumen del día y accesos rápidos. |
| **Ceremonias** | Crear y editar ceremonias, fechas y cupos. Una barra de pasos guía todo el proceso. |
| **Padrón de Graduados** | Cargar graduados a mano o desde Excel/CSV, buscarlos y editarlos. |
| **Invitaciones** | Mandar las invitaciones por correo y ver quién las recibió. |
| **Preparación de Ceremonia** | Plano de la sala: forma personalizada (filas, pasillos, curva), sectores por color y asignación de butacas. |
| **Credenciales** | Enviar los pases con QR a los graduados que están listos. |
| **Ingreso** | La puerta: QR para bajar la app, celulares conectados, contador «Ya entraron X de Y» y lector web como plan B. |
| **Ceremonia en Vivo** | Seguimiento en tiempo real de la sala durante el acto. |
| **Reportes** | Listados y planillas para imprimir o descargar. |
| **Docentes** | Docentes y quién entrega cada diploma. |
| **Portería** | Control de acceso y registro de ingresos. |
| **Ajustes** | Datos de la institución, apariencia y, aparte, una pestaña de soporte técnico. |
| **Editor de Anfiteatro** | Diseño detallado de la sala. |
| **Manual de uso** | Guía simple para el personal. |

### Portal del graduado

Ingreso con código por correo, confirmación de asistencia, acompañantes, elección de butacas, juramento, historial y pase digital con QR (también para Google Wallet).

### Otras partes del proyecto

| Carpeta | Qué es |
|---|---|
| [`codigo/plataforma`](codigo/plataforma) | La plataforma web (panel del personal, portal del graduado y API). Next.js 16 + React 19 + Tailwind CSS 4. |
| [`codigo/movil_flutter`](codigo/movil_flutter) | App Android para la puerta (Flutter). Se descarga siempre la última versión desde los *releases* de GitHub. |
| [`codigo/landing`](codigo/landing) | Sitio de presentación (HTML y CSS). |
| [`codigo/escritorio`](codigo/escritorio) | Lanzador para Windows (`SiGIC.exe`) que levanta la plataforma en la compu. |
| [`docs`](docs) | Manual, esquema de la base de datos, seguridad y padrón de ejemplo. |

---

## Cómo correrlo

### Plataforma web

Hace falta **Node.js 20 o superior**.

**En la compu, sin base de datos instalada** (usa PGlite, un PostgreSQL que corre dentro de Node):

```bash
cd codigo/plataforma
npm install
npm run dev:local
```

**Con una base PostgreSQL propia** (por ejemplo Neon):

```bash
cd codigo/plataforma
cp .env.example .env.local   # completar los valores
npm install
npm run dev
```

En los dos casos se abre en `http://localhost:3000`. La primera vez, el sistema pide crear la cuenta inicial.

Otros comandos:

```bash
npm run build          # compilar para producción
npm start              # servir lo compilado
npm run lint           # revisar el código
npm run test:security  # pruebas de seguridad
npm run test:acceso    # pruebas del control de acceso en la puerta
```

### App de la puerta (Android)

```bash
cd codigo/movil_flutter
flutter pub get
flutter run
```

La APK lista para instalar está en los [*releases* de GitHub](https://github.com/julianmcancelo/Sigic/releases/latest). La pantalla **Ingreso** de la plataforma muestra un QR que siempre lleva a la última versión.

### Producción

La plataforma está publicada en **Vercel** con la base en **Neon** (PostgreSQL con SSL). Cada cambio que entra a `master` se publica solo.

---

## Variables de entorno

Se cargan en Vercel (*Settings → Environment Variables*) o en `codigo/plataforma/.env.local` para trabajar en la compu. **Nunca se suben valores reales al repositorio**: es público. El modelo está en [`codigo/plataforma/.env.example`](codigo/plataforma/.env.example) y el detalle de los secretos en [`codigo/plataforma/SEGURIDAD.md`](codigo/plataforma/SEGURIDAD.md).

### Obligatorias

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL. |
| `JWT_SECRET` | Secreto para las sesiones (al menos 32 caracteres al azar). |
| `SIGIC_SETUP_KEY` | Clave para la instalación inicial. Sin ella, la instalación queda cerrada. |
| `SIGIC_CUENTAS_DUENO` | Correos con acceso de dueño, separados por coma. |
| `SIGIC_PRIVATE_KEY_PEM` | Clave privada Ed25519: firma las llaves NFC y la licencia. |
| `SIGIC_LICENCIA` | Licencia firmada. |

### Correo (para invitaciones y códigos de ingreso)

| Variable | Para qué sirve |
|---|---|
| `RESEND_API_KEY` y `EMAIL_FROM` | Envío con Resend (recomendado en producción). |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Envío por SMTP, si no se usa Resend. |
| `ENVIO_MASIVO_PERMITIDOS` | Quién puede usar «Enviar un correo» (`/enviar`): correos separados por coma. Vacío = cualquiera del equipo administrativo. |

### Opcionales

| Variable | Para qué sirve |
|---|---|
| `SIGIC_MASTER_PIN`, `SIGIC_TOTP_SECRET`, `SIGIC_TOTP_CUENTA` | Desbloqueo del sistema por código del dueño. |
| `SIGIC_PUBLIC_KEY_PEM` | Clave pública Ed25519 (si falta, se saca de la privada). |
| `SIGIC_ALLOWED_ORIGINS` | Otros orígenes permitidos, separados por coma. |
| `GOOGLE_WALLET_SERVICE_ACCOUNT_JSON`, `GOOGLE_WALLET_ISSUER_ID` | Pase del graduado en Google Wallet. |
| `PG_POOL_MAX` | Máximo de conexiones a la base. |

Para generar valores nuevos de los secretos:

```bash
cd codigo/plataforma
node scripts/generar-secretos.mjs tu-correo@dominio
```

---

## Documentación

| Documento | Qué tiene |
|---|---|
| [`RELEVO.md`](RELEVO.md) | Reglas del proyecto y cómo seguir el trabajo. |
| [`CONTEXTO.md`](CONTEXTO.md) | Cómo está armado el sistema: arquitectura, API, base de datos y diseño. |
| [`BITACORA.md`](BITACORA.md) | Qué se hizo y por qué, paso a paso. |
| [`docs/MANUAL.md`](docs/MANUAL.md) | Manual de uso. |
| [`docs/ESQUEMA_BASE_DE_DATOS.md`](docs/ESQUEMA_BASE_DE_DATOS.md) | Tablas de la base de datos. |
| [`codigo/plataforma/SEGURIDAD.md`](codigo/plataforma/SEGURIDAD.md) | Dónde viven los secretos y qué hacer si se filtra uno. |
| [`docs/padron_modelo/`](docs/padron_modelo/) | Planillas de ejemplo para cargar graduados. |

---

## Equipo

Proyecto de la **Práctica Profesionalizante III**, Tecnicatura Superior en Analista de Sistemas, **Instituto Tecnológico Beltrán**:

<table>
  <tr>
    <td align="center">
      <img src="https://github.com/julianmcancelo.png" width="90px;" alt="Cancelo Julian"/><br />
      <sub><b>Cancelo Julian</b></sub>
    </td>
    <td align="center">
      <img src="https://github.com/identicons/alfonso.png" width="90px;" alt="Alfonso Alan Alexis"/><br />
      <sub><b>Alfonso Alan Alexis</b></sub>
    </td>
    <td align="center">
      <img src="https://github.com/identicons/contreras.png" width="90px;" alt="Contreras Villalba Sol Heilin"/><br />
      <sub><b>Contreras V. Sol</b></sub>
    </td>
    <td align="center">
      <img src="https://github.com/identicons/frassia.png" width="90px;" alt="Frassia Matias"/><br />
      <sub><b>Frassia Matias</b></sub>
    </td>
    <td align="center">
      <img src="https://github.com/identicons/santillan.png" width="90px;" alt="Santillan Luis Gabriel"/><br />
      <sub><b>Santillan Luis G.</b></sub>
    </td>
  </tr>
</table>

<p align="center">
  <strong>Instituto Tecnológico Beltrán</strong><br>
  Av. Belgrano 1191, Avellaneda, Buenos Aires, Argentina<br>
  <em>Ciclo lectivo 2026</em>
</p>
