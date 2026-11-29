# SiGIC — Centro de Documentación Técnica e Institucional

> **Directorio:** `docs/`  
> **Sistema:** SiGIC — Sistema de Gestión Institucional de Colaciones  
> **Institución:** Instituto Tecnológico Beltrán  
> **Carrera:** Tecnicatura Superior en Analista de Sistemas  
> **Ciclo:** Práctica Profesionalizante 2026  

Bienvenido al índice maestro de documentación técnica de **SiGIC**. Este repositorio concentra los manuales operativos, diagramas de arquitectura, modelos relacionales de datos, especificaciones criptográficas y protocolos de seguridad del sistema.

---

## 📚 Mapa y Guía de Documentos Técnicos

A continuación se detalla la función, alcance y enlace directo a cada pieza documental del proyecto:

| Documento | Formato | Descripción y Alcance |
|---|:---:|---|
| **[`MANUAL.md`](./MANUAL.md)** | Markdown | **Guía de Uso Diario y Manual Operativo Integral.** Detalla el flujo completo de colaciones: acceso con easter egg de seguridad, creación y activación de ceremonias, carga masiva de egresados, autogestión con OTP, distribución de butacas en platea/pullman, acreditación en portería y resolución de incidencias. |
| **[`ESQUEMA_BASE_DE_DATOS.md`](./ESQUEMA_BASE_DE_DATOS.md)** | Markdown | **Modelo de Datos y Esquema Relacional PostgreSQL.** Incluye el diagrama Entidad-Relación en sintaxis Mermaid, diccionario exhaustivo de tablas, tipos de datos, restricciones de clave foránea (`FOREIGN KEY`), índices únicos parciales, reglas de integridad y trazabilidad por logs de auditoría. |
| **[`ESQUEMA_INTERACTIVO_BD.html`](./ESQUEMA_INTERACTIVO_BD.html)** | HTML interactivo | **Visor Visual Interactivo del Modelo de Datos.** Interfaz enriquecida para navegar de forma gráfica el esquema de base de datos, diccionario de campos, scripts DDL, ejemplos de consultas CRUD y glosario bibliográfico para presentaciones académicas y auditorías. |
| **[`protocolo_acreditacion_y_seguridad.md`](./protocolo_acreditacion_y_seguridad.md)** | Markdown | **Protocolo de Acreditación, Formatos QR y Operatoria en Puerta.** Establece los procedimientos operativos para el día del evento en portería: soporte para pistola lectora USB (keyboard wedge), escáner por cámara con `html5-qrcode` y búsqueda manual; especifica los formatos QR admitidos (Google Wallet, JSON web, URL directa y UUID). |
| **[`SEGURIDAD.md`](./SEGURIDAD.md)** | Markdown | **Modelo de Seguridad, Roles y Criptografía.** Documenta la política de roles vigentes (`ADMINISTRATIVO`, `PORTERIA`, `egresado`), invalidación de sesiones con `sessionVersion`, mitigación de fuerza bruta en PostgreSQL, generación de OTP criptográficamente seguro con `crypto.randomInt` y restricciones de orígenes (CORS). |
| **[`CONTEXTO_SIGIC.md`](./CONTEXTO_SIGIC.md)** | Markdown | **Contexto Permanente, Identidad y Reglas de Negocio.** Resume la identidad oficial del Instituto Tecnológico Beltrán, la denominación oficial SiGIC (sin sufijo "OS"), la carrera obligatoria (*Tecnicatura Superior en Analista de Sistemas*), autores y catálogo de fondos de pantalla institucionales. |
| **[`padron_modelo/`](./padron_modelo/)** | Carpeta / Archivos | **Plantillas Oficiales de Importación Masiva.** Contiene planillas modelo (`padron_TSAS_Practicas_III_2025.xlsx` y `.csv`) con la estructura exacta de columnas requerida por el módulo de importación de egresados (Nombre, Apellido, DNI, Correo Institucional, Legajo). |
| **[`CHANGELOG.md`](./CHANGELOG.md)** | Markdown | **Registro Histórico de Versiones y Cambios.** Bitácora cronológica con las mejoras, correcciones y nuevas funcionalidades introducidas en cada iteración del ciclo de vida del software. |
| **[`ESTRUCTURA_REPOSITORIO.md`](./ESTRUCTURA_REPOSITORIO.md)** | Markdown | **Organización y Árbol del Código Fuente.** Resumen estructural de carpetas del proyecto (plataforma web, app móvil Flutter, herramientas y scripts). |

---

## 🏛️ Roles y Flujos Operativos en la Documentación

```mermaid
flowchart TD
    Admin["👔 Administrativo"] -->|Consulta| Manual["📖 MANUAL.md"]
    Admin -->|Importa| Padron["📊 padron_modelo/"]
    Admin -->|Gestiona| BD["🗄️ ESQUEMA_BASE_DE_DATOS.md"]
    
    Porteria["📱 Personal de Portería"] -->|Acredita con| Protocolo["🛡️ protocolo_acreditacion_y_seguridad.md"]
    
    DevSec["🔒 Arquitectura & DevOps"] -->|Audita con| Seguridad["🔐 SEGURIDAD.md"]
    DevSec -->|Inspecciona| Interactivo["🌐 ESQUEMA_INTERACTIVO_BD.html"]
    
    Todos["👥 Equipo de Desarrollo"] -->|Alineación permanente| Contexto["🎯 CONTEXTO_SIGIC.md"]
```

---

> [!TIP]
> Si necesita visualizar rápidamente el modelo de datos en un navegador sin instalar herramientas de visualización adicionales, abra directamente el archivo [ESQUEMA_INTERACTIVO_BD.html](file:///d:/Sigic/docs/ESQUEMA_INTERACTIVO_BD.html).
