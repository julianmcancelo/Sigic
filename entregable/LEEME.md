# PAQUETE DE ENTREGA OFICIAL — SiGIC (DISTRIBUCIÓN AUTÓNOMA)

> **Sistema de Gestión Institucional de Colaciones**  
> **Institución:** Instituto Tecnológico Beltrán  
> **Carrera:** Tecnicatura Superior en Analista de Sistemas  
> **Autores:** Alan Alfonso, Julián Cancelo, Sol Contreras, Matías Frassia, Luis Santillán  

---

## 1. ¿Qué contiene este Paquete / Carpeta?

Esta carpeta es **100% autónoma y autocontenida**. Contiene el código fuente completo, los servicios dockerizados, la base de datos pre-sembrada, el lanzador visual nativo, el instalador móvil y toda la documentación técnica:

```text
entregable/
│
├── 🚀 INICIAR_SIGIC.bat           # 1 Clic en Windows: Inicia el Centro de Control y levanta Docker
├── 🎛️ CENTRO_CONTROL_SIGIC.bat    # Lanzador por lotes hacia el panel administrativo PowerShell
├── ⚙️ CentroControl.ps1          # Centro de Control interactivo (consola de gestión de contenedores)
├── 🛑 DETENER_SIGIC.bat           # 1 Clic en Windows: Detiene y libera los contenedores
├── 🧹 FORMATEAR_BASE_DATOS.bat    # Restablece la base de datos a su estado inicial desde init.sql
├── 🖥️ SiGIC.exe                   # Lanzador ejecutable nativo de escritorio para Windows
├── 🌐 SiGIC_Control.hta          # Interfaz gráfica liviana de control basada en MSHTML
├── 🐳 docker-compose.yml          # Orquestador Docker (Next.js 16 + PostgreSQL 16 Alpine)
├── 🗄️ init.sql                   # Estructura DDL y datos preconfigurados de la base de datos
├── 📖 LEEME.md                    # Este instructivo oficial de distribución y verificación
│
├── 💻 codigo/
│   └── plataforma/                # Código fuente completo (Next.js 16 + React 19 + TailwindCSS)
│
├── 🖥️ app_escritorio/
│   ├── SiGIC.exe                  # Binario empaquetado de la aplicación de escritorio
│   └── _internal/                 # Dependencias y runtime embebido de la app de escritorio
│
├── 📱 app_movil_apk/
│   └── SiGIC-Porteria.apk         # APK lista para instalar en teléfonos Android (Portería)
│
├── 📊 padrones_ejemplo/
│   ├── padron_TSAS_Practicas_III_2025.xlsx  # Planilla Excel modelo para importación masiva
│   └── padron_TSAS_Practicas_III_2025.csv   # Formato CSV alternativo delimitado
│
└── 📚 documentacion/
    ├── MANUAL.md                  # Manual completo de usuario y soporte operativo
    ├── ESQUEMA_BASE_DE_DATOS.md   # Diccionario de datos, restricciones y relaciones SQL
    ├── ESQUEMA_INTERACTIVO_BD.html# Diagrama visual interactivo de base de datos
    ├── SEGURIDAD.md               # Modelo de roles, sesiones, OTP y auditoría
    ├── protocolo_acreditacion_y_seguridad.md # Procedimiento operativo en portería y formatos QR
    ├── CONTEXTO_SIGIC.md          # Contexto institucional, identidad y reglas de negocio
    ├── CHANGELOG.md               # Historial de versiones y evolución del sistema
    └── ESTRUCTURA_REPOSITORIO.md  # Mapa estructural del código fuente y componentes
```

---

## 2. Puesta en Marcha Rápida (1 Clic)

### Requisito previo:
Tener instalado y en ejecución **Docker Desktop** (en Windows o macOS) o **Docker Engine** (en Linux).

### Pasos:
1. Haga doble clic en el archivo **`INICIAR_SIGIC.bat`** (o ejecute `CENTRO_CONTROL_SIGIC.bat` / `SiGIC.exe`).
2. El asistente verificará la disponibilidad del motor Docker, construirá los contenedores locales (PostgreSQL 16 Alpine + Plataforma Web SiGIC) y levantará los servicios en una red aislada.
3. Se abrirá automáticamente el navegador en:  
   👉 **[http://localhost:3000](http://localhost:3000)**

---

## 3. Credenciales y Cuentas de Acceso

El sistema viene preconfigurado en `init.sql` con las siguientes cuentas de prueba:

| Rol | Correo Electrónico | Contraseña | Propósito |
|---|---|---|---|
| **Administrativo** | `admin@sigic.com.ar` | `Admin2026!` | Gestión integral: nómina de egresados, ceremonias, auditorio y reportes |
| **Soporte Técnico** | `soporte@sigic.com.ar` | `Soporte2026!` | Centro de control, logs y auditoría institucional |
| **Auditor** | `auditor@sigic.com.ar` | `Auditor2026!` | Solo lectura, trazabilidad de operaciones y fiscalización |

*(En el entorno web también puede utilizar el **Panel del Expositor** ubicado en la esquina inferior derecha para alternar roles con 1 clic en modo demostración).*

---

## 4. App Móvil de Portería (Acreditación QR)

- **Ubicación del instalador:** `app_movil_apk/SiGIC-Porteria.apk`
- Permite a los guardias de portería y personal de seguridad escanear los códigos QR de las credenciales de egresados y acompañantes en tiempo real para autorizar o rechazar ingresos al auditorio.
- La aplicación móvil oficial se comunica vía REST con el backend y almacena credenciales de sesión en almacenamiento seguro (`flutter_secure_storage`).

---

## 5. Mantenimiento y Finalización

- **Para apagar el sistema:** Haga doble clic en **`DETENER_SIGIC.bat`** (o ejecute `docker compose down` en la terminal).
- **Para reiniciar la base de datos a estado de fábrica:** Ejecute **`FORMATEAR_BASE_DATOS.bat`**. Esta acción restablece el clúster PostgreSQL al estado virgen cargado desde `init.sql`.
