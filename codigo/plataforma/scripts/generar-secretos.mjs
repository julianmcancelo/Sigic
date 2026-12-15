#!/usr/bin/env node
/**
 * Genera los secretos de SiGIC para cargarlos como variables de entorno
 * (por ejemplo en Vercel → Settings → Environment Variables).
 *
 * No escribe nada en el repositorio: sólo imprime los valores en pantalla.
 * Guardalos en un gestor de contraseñas y cargalos en el servidor.
 *
 * Uso:
 *   node scripts/generar-secretos.mjs correo-del-dueno@dominio [otro-correo ...]
 *
 * Variables que produce:
 *   SIGIC_CUENTAS_DUENO    correos con acceso de dueño (separados por coma)
 *   SIGIC_MASTER_PIN       código maestro personal (no se guarda en la BD)
 *   SIGIC_TOTP_SECRET      secreto del código del celular (Google Authenticator / Contraseñas)
 *   SIGIC_PRIVATE_KEY_PEM  clave privada Ed25519 para firmar llaves NFC y licencias
 *   SIGIC_PUBLIC_KEY_PEM   clave pública correspondiente
 *   SIGIC_LICENCIA         licencia firmada con la clave nueva
 *   SIGIC_SETUP_KEY        clave de la instalación inicial
 */
import crypto from 'node:crypto';

const correos = process.argv.slice(2).map((c) => c.trim().toLowerCase()).filter(Boolean);
if (correos.length === 0) {
  console.error('Indicá al menos un correo de dueño: node scripts/generar-secretos.mjs correo@dominio');
  process.exit(1);
}

const ALFABETO_BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32(bytes) {
  let bits = 0;
  let valor = 0;
  let salida = '';
  for (const byte of bytes) {
    valor = (valor << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      salida += ALFABETO_BASE32[(valor >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) salida += ALFABETO_BASE32[(valor << (5 - bits)) & 31];
  return salida;
}

function pinAleatorio(digitos) {
  let pin = '';
  for (let i = 0; i < digitos; i++) pin += crypto.randomInt(0, 10);
  return pin;
}

const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
const privadaPem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const publicaPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();

const ahora = new Date();
const expira = new Date(ahora);
expira.setFullYear(expira.getFullYear() + 1);

const payload = {
  serial_id: `SIGIC-ITB-${ahora.getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
  institucion: 'Instituto Tecnologico Beltran',
  carrera: 'Tecnicatura Superior en Analista de Sistemas',
  autoridad_seguridad: 'Cancelo Julian',
  dominios_autorizados: ['app.sigic.com.ar', 'sigic.com.ar', 'localhost', '127.0.0.1', '*.vercel.app'],
  fecha_emision: ahora.toISOString(),
  fecha_expiracion: expira.toISOString(),
  funciones: ['PADRON', 'ANFITEATRO', 'PORTERIA_QR', 'AUDITORIA_SHA256'],
  algoritmo: 'Ed25519',
};
const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
const firmaB64 = crypto.sign(null, Buffer.from(payloadB64, 'utf8'), privateKey).toString('base64url');
const licencia = `SIGIC-LIC-v1.${payloadB64}.${firmaB64}`;

// En Vercel conviene pegar el PEM en una sola línea con \n literales.
const enUnaLinea = (pem) => pem.trim().replace(/\n/g, '\\n');

const variables = {
  SIGIC_CUENTAS_DUENO: correos.join(','),
  SIGIC_MASTER_PIN: pinAleatorio(10),
  SIGIC_TOTP_SECRET: base32(crypto.randomBytes(20)),
  SIGIC_PRIVATE_KEY_PEM: enUnaLinea(privadaPem),
  SIGIC_PUBLIC_KEY_PEM: enUnaLinea(publicaPem),
  SIGIC_LICENCIA: licencia,
  SIGIC_SETUP_KEY: crypto.randomBytes(18).toString('base64url'),
};

console.log('# Secretos nuevos de SiGIC. No los subas al repositorio.');
console.log(`# Licencia válida hasta ${expira.toLocaleDateString('es-AR')}.`);
for (const [nombre, valor] of Object.entries(variables)) {
  console.log(`${nombre}=${valor}`);
}
