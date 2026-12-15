/**
 * Cuentas del dueño del sistema y secretos de seguridad.
 *
 * Nada de esto vive en el código: se configura en las variables de entorno
 * del servidor (Vercel › Settings › Environment Variables). Si una variable
 * falta, la función que la necesita queda apagada (nunca usa un valor fijo).
 *
 *   SIGIC_CUENTAS_DUENO   correos del dueño separados por coma. Se tratan como
 *                         una sola persona (alias) para ingresar y recuperar
 *                         la contraseña, y son los únicos que ven el código
 *                         TOTP en el Centro de control.
 *   SIGIC_MASTER_PIN      código maestro personal (opcional).
 *   SIGIC_TOTP_SECRET     semilla base32 para Google Authenticator.
 *   SIGIC_PRIVATE_KEY_PEM clave privada Ed25519 (firma llaves NFC y licencias).
 *   SIGIC_PUBLIC_KEY_PEM  clave pública que la acompaña.
 *   SIGIC_LICENCIA        licencia firmada con esa clave.
 *   SIGIC_SETUP_KEY       clave para el primer inicio del sistema.
 *
 * `scripts/generar-secretos.mjs` genera todos los valores nuevos.
 */

export function cuentasDueno(): string[] {
  return String(process.env.SIGIC_CUENTAS_DUENO || '')
    .split(',')
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean);
}

export function esCuentaDueno(correo: string | null | undefined): boolean {
  const c = String(correo || '').trim().toLowerCase();
  return Boolean(c) && cuentasDueno().includes(c);
}

/** Los otros correos del dueño, si `correo` es uno de ellos. */
export function aliasDeCuentaDueno(correo: string | null | undefined): string[] {
  const c = String(correo || '').trim().toLowerCase();
  const todas = cuentasDueno();
  return todas.includes(c) ? todas.filter((x) => x !== c) : [];
}

/** Valor de una variable de entorno secreta, o null si no está configurada. */
export function secreto(nombre: string): string | null {
  const valor = String(process.env[nombre] || '').trim();
  return valor ? valor.replace(/\\n/g, '\n') : null;
}
