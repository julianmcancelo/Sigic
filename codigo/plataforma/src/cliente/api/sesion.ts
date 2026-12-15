// Inicio y cierre de sesión del personal y recuperación de contraseña.

import { BASE_API, cabeceras, guardarTokenSesion, limpiarTokenSesion } from './base';

export async function iniciarSesionAdmin(email: string, password: string) {
  const res = await fetch(`${BASE_API}/auth/login`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ email, password })
  });
  const json = await res.json();
  if (!res.ok) {
    if (res.status === 429) {
      const segundos = json.segundosRestantes || 60;
      const mins = Math.floor(segundos / 60);
      const secs = segundos % 60;
      const tiempoStr = mins > 0 ? `${mins} min y ${secs} seg` : `${secs} segundos`;
      throw new Error(`Demasiados intentos. Por favor, esperá ${tiempoStr} para volver a intentar.`);
    }
    throw new Error(json.error || 'Credenciales inválidas');
  }
  if (json.token) {
    guardarTokenSesion(json.token);
  } else {
    limpiarTokenSesion();
  }
  return json;
}

export async function cerrarSesionServidor() {
  await fetch(`${BASE_API}/auth/logout`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: cabeceras()
  }).catch(() => null);
}

export async function validarSesionLocal() {
  const res = await fetch(`${BASE_API}/auth/sesion`, { headers: cabeceras() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Sesión inválida o expirada');
  return json;
}

export async function solicitarRestablecimientoContrasena(email: string) {
  const res = await fetch(`${BASE_API}/auth/recuperar-contrasena`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ email })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No pudimos enviar el enlace de recuperación.');
  return json;
}

export async function restablecerContrasena(token: string, password: string) {
  const res = await fetch(`${BASE_API}/auth/restablecer-contrasena`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ token, password })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No pudimos actualizar la contraseña.');
  return json;
}
