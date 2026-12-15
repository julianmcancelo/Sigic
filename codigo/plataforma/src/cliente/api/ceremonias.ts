// Ceremonias: alta, estado, plazos, butacas y personal autorizado.

import { BASE_API, cabeceras, pedidoSinDuplicar } from './base';

export async function obtenerCeremonias() {
  const res = await pedidoSinDuplicar(`${BASE_API}/ceremonias`, { headers: cabeceras() });
  // El escritorio puede abrirse aunque la base esté temporalmente fuera de línea.
  // El módulo mostrará estado vacío y permitirá reintentar sin romper la sesión.
  if (!res.ok) {
    if (res.status === 404 || res.status === 500 || res.status === 503) return [];
    throw new Error('No se pudieron cargar las ceremonias');
  }
  return res.json();
}

export async function obtenerCeremoniaActiva() {
  const res = await pedidoSinDuplicar(`${BASE_API}/ceremonias/activa`, { headers: cabeceras() });
  if (!res.ok) {
    if (res.status === 404 || res.status === 500 || res.status === 503) return null;
    throw new Error('Error al obtener la ceremonia activa');
  }
  return res.json();
}

export async function crearCeremonia(datos: any) {
  const res = await fetch(`${BASE_API}/ceremonias`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo crear la ceremonia');
  return json;
}

export async function activarCeremonia(id: string | number) {
  const res = await fetch(`${BASE_API}/ceremonias/${id}/activar`, {
    method: 'PUT',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo activar la ceremonia');
  return json;
}

export async function actualizarCeremonia(id: string | number, datos: any) {
  const res = await fetch(`${BASE_API}/ceremonias/${id}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar la información de la ceremonia');
  return json;
}

export async function actualizarEstadoCeremonia(id: string | number, estado: string) {
  const res = await fetch(`${BASE_API}/ceremonias/${id}/estado`, {
    method: 'PUT', headers: cabeceras(), body: JSON.stringify({ estado })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el estado operativo');
  return json;
}

export async function actualizarPlazosCeremonia(id: string | number, plazos: any) {
  const res = await fetch(`${BASE_API}/ceremonias/${id}`, {
    method: 'PUT', headers: cabeceras(), body: JSON.stringify(plazos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron actualizar los plazos de la ceremonia');
  return json.ceremonia;
}

export async function eliminarCeremonia(id: string | number) {
  const res = await fetch(`${BASE_API}/ceremonias/${id}`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo eliminar la ceremonia');
  return true;
}

export async function autoAsignarButacas(ceremoniaId?: string | number, opciones: any = {}) {
  const res = await fetch(`${BASE_API}/anfiteatro/auto-asignar`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ ceremoniaId, ...opciones })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo realizar la distribución automática de butacas');
  return json;
}

export async function obtenerAutorizacionesCeremonia(ceremoniaId: string) {
  const res = await fetch(`${BASE_API}/ceremonias/${ceremoniaId}/autorizados`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudieron obtener las autorizaciones para esta ceremonia');
  return res.json();
}

export async function actualizarAutorizacionCeremonia(ceremoniaId: string, usuarioId: string, autorizado: boolean) {
  const res = await fetch(`${BASE_API}/ceremonias/${ceremoniaId}/autorizados/${usuarioId}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ autorizado })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar la autorización');
  return json;
}

export async function autorizarTodosEnCeremonia(ceremoniaId: string) {
  const res = await fetch(`${BASE_API}/ceremonias/${ceremoniaId}/autorizar-todos`, {
    method: 'POST',
    headers: cabeceras(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo autorizar al personal');
  return json;
}

export async function desautorizarTodosEnCeremonia(ceremoniaId: string) {
  const res = await fetch(`${BASE_API}/ceremonias/${ceremoniaId}/desautorizar-todos`, {
    method: 'POST',
    headers: cabeceras(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron revocar las autorizaciones');
  return json;
}
