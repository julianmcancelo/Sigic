# Secretos de SiGIC

Ningún secreto vive en el código. El repositorio es público: lo que se suba acá lo puede leer cualquiera.
Todo se carga como variable de entorno del servidor (Vercel → Settings → Environment Variables).

| Variable | Para qué sirve |
| --- | --- |
| `SIGIC_CUENTAS_DUENO` | Correos con acceso de dueño, separados por coma. El primero es la cuenta principal. |
| `SIGIC_MASTER_PIN` | Código maestro personal para desbloquear el sistema. |
| `SIGIC_TOTP_SECRET` | Secreto del código de 6 dígitos del celular. Sólo las cuentas de dueño ven su QR. |
| `SIGIC_PRIVATE_KEY_PEM` | Clave privada Ed25519. Firma llaves NFC y licencias. |
| `SIGIC_PUBLIC_KEY_PEM` | Clave pública Ed25519 (si falta, se deriva de la privada). |
| `SIGIC_LICENCIA` | Licencia firmada con la clave nueva. Reemplaza a la guardada en la base. |
| `SIGIC_SETUP_KEY` | Clave para la instalación inicial. Sin ella, la instalación queda cerrada. |
| `SIGIC_TOTP_CUENTA` | (Opcional) Nombre que muestra la app del celular. |

## Generar valores nuevos

```bash
node scripts/generar-secretos.mjs tu-correo@dominio
```

El script imprime los valores y no escribe nada en el repositorio. Guardalos en un gestor de contraseñas.

## Si falta una variable

- Sin `SIGIC_MASTER_PIN` ni `SIGIC_TOTP_SECRET`: no hay desbloqueo por código.
- Sin `SIGIC_PRIVATE_KEY_PEM`: no se pueden emitir llaves NFC y las existentes no se aceptan.
- Sin `SIGIC_CUENTAS_DUENO`: nadie tiene acceso de dueño.
- Sin `SIGIC_SETUP_KEY`: la instalación inicial no se puede hacer (y nunca se puede repetir una vez hecha).

## Si un secreto se filtra

Generá valores nuevos con el script, cargalos en Vercel, redesplegá y volvé a emitir las llaves NFC.
