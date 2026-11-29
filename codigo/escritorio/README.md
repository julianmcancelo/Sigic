# SiGIC — Aplicación de Escritorio (Centro de Control)

Panel de administración y lanzador de escritorio para **SiGIC (Sistema de Gestión Institucional de Colaciones)**, desarrollado en Python con **CustomTkinter**.

---

## 🚀 Características

- **Gestor del Servidor Web**: Inicia, monitorea y detiene el servidor local de Next.js (`npm run dev` / `npm run build` / `npm start`).
- **Verificación de Entorno**: Detecta Node.js, dependencias (`node_modules`), puertos en uso (ej. 3000), variables de entorno (`.env.local`) y conectividad a base de datos.
- **Acceso Rápido**: Accesos directos a la plataforma web institucional, panel de auditoría y documentación.
- **Interfaz Moderna**: Basada en Windows 11 Fluent Design / Canvas claro usando CustomTkinter.

---

## 📋 Requisitos y Dependencias

- **Python**: 3.10 o superior (recomendado 3.11 o 3.12).
- **Node.js**: Requerido para ejecutar la plataforma web subyacente.

### Dependencias de Python

Instalar mediante `pip`:

```bash
pip install customtkinter pillow requests pyinstaller
```

*(Las librerías estándar `os`, `sys`, `subprocess`, `threading`, `webbrowser`, `time`, `re`, `socket` vienen incluidas con Python).*

---

## 💻 Ejecución en Modo Desarrollo

Para ejecutar directamente el script:

```bash
cd codigo/escritorio
python SiGIC_GUI.py
```

---

## 📦 Compilación con PyInstaller

Para generar el ejecutable standalone `.exe` (sin consola):

### Opción 1: Usando el archivo `.spec` incluido

```bash
cd codigo/escritorio
pyinstaller --clean -y SiGIC.spec
```

El ejecutable generado se ubicará en la carpeta `dist/SiGIC.exe`.

### Opción 2: Compilación manual desde CLI

```bash
cd codigo/escritorio
pyinstaller --noconsole --onefile --clean `
  --name "SiGIC" `
  --icon "d:/Sigic/codigo/plataforma/src-tauri/icons/icon.ico" `
  SiGIC_GUI.py
```

> **Nota**: Si el archivo `.ico` no está presente en la ruta absoluta especificada en el `.spec`, podés omitir el flag `--icon` o ajustar la ruta a un icono existente.
