// Licencia, llaves NFC/FIDO2, TOTP y acceso por QR.

import { BASE_API, cabeceras } from './base';

export async function obtenerEstadoLicenciaSeguridad() {
  const res = await fetch(`${BASE_API}/seguridad/estado-licencia`, {
    headers: cabeceras(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo consultar el estado de licencia criptografica.');
  return json;
}

export async function obtenerIntegridadAuditoriaYAlertas() {
  const res = await fetch(`${BASE_API}/seguridad/auditoria-integridad`, {
    headers: cabeceras(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo verificar la cadena SHA-256 de auditoria.');
  return json;
}

export async function activarSerialLicenciaCriptografica(serial: string) {
  const res = await fetch(`${BASE_API}/seguridad/activar-serial`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ serial }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Certificado Ed25519 rechazado.');
  return json;
}

export async function desbloquearConTarjetaNFC(tokenNfc: string, bloquear = false) {
  const res = await fetch(`${BASE_API}/seguridad/desbloquear-nfc`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ tokenNfc, bloquear }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Firma criptografica del chip NFC invalida.');
  return json;
}

export async function conmutarBloqueoSeguridad({
  bloquear,
  codigoTotp,
  tokenNfc,
  credencialFidoId,
}: {
  bloquear: boolean;
  codigoTotp?: string;
  tokenNfc?: string;
  credencialFidoId?: string;
}) {
  const res = await fetch(`${BASE_API}/seguridad/conmutar-bloqueo`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ bloquear, codigoTotp, tokenNfc, credencialFidoId }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo cambiar el estado de bloqueo de seguridad.');
  return json;
}

export async function registrarLlaveSeguridadFido2(datos: {
  credencialId: string;
  nombreLlave: string;
  propietario?: string;
  clavePublica?: string;
  transporte?: string;
  codigoTotp?: string;
}) {
  const res = await fetch(`${BASE_API}/seguridad/fido2/registrar`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo registrar la llave fisica FIDO2.');
  return json;
}

export async function configurarAlertasSeguridad(datos: {
  correoAlertas: string;
  webhookAlertas: string;
}) {
  const res = await fetch(`${BASE_API}/seguridad/configurar-alertas`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron guardar los canales de alerta forense.');
  return json;
}

export async function emitirGafeteNfcAutorizacion(datos: {
  propietario: string;
  correo: string;
  rol?: string;
  diasValidez?: number;
  origenUrl?: string;
  codigoTotp?: string;
}) {
  const res = await fetch(`${BASE_API}/seguridad/nfc/emitir-gafete`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo emitir el Tag NFC de autorizacion.');
  return json;
}

export async function revocarGafeteNfcAutorizacion(uidLlave: string, activo: boolean) {
  const res = await fetch(`${BASE_API}/seguridad/nfc/revocar-gafete`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ uidLlave, activo }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo cambiar el estado del Tag NFC.');
  return json;
}

export async function emitirLoteNfcEquipoOficial(origenUrl: string, codigoTotp?: string) {
  const res = await fetch(`${BASE_API}/seguridad/nfc/emitir-lote-equipo`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ origenUrl, codigoTotp }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo emitir el lote de Tags NFC del equipo.');
  return json;
}

export async function crearDesafioLoginQrNfc(origenUrl?: string) {
  const res = await fetch(`${BASE_API}/seguridad/qr-nfc/crear-desafio`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ origenUrl }),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo crear el desafio QR + NFC.');
  return json;
}

export async function consultarEstadoDesafioQrNfc(challengeId: string) {
  const res = await fetch(`${BASE_API}/seguridad/qr-nfc/estado/${encodeURIComponent(challengeId)}`, {
    headers: cabeceras(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Error al verificar el estado del QR.');
  return json;
}

export async function autorizarDesafioLoginQrNfc(datos: {
  challengeId: string;
  tokenNfc?: string;
  codigoTotp?: string;
  usarSesionActual?: boolean;
}) {
  const res = await fetch(`${BASE_API}/seguridad/qr-nfc/autorizar`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo autorizar el inicio de sesion en la PC.');
  return json;
}
