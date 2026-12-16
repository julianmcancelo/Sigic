// Invitados (acompañantes) de cada graduado.

import { BASE_API, cabeceras } from './base';

export async function obtenerInvitados(ceremoniaId: string | number | null = null) {
  const params = ceremoniaId ? `?ceremoniaId=${encodeURIComponent(String(ceremoniaId))}` : '';
  const res = await fetch(`${BASE_API}/invitados${params}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo cargar la base de datos de invitados');
  return res.json();
}

export async function cargarInvitados(token: string | null, invitados: any[], graduadoId: string | number | null = null) {
  const res = await fetch(`${BASE_API}/invitados`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ token, egresadoId: graduadoId, invitados })
  });
  const json = await res.json();
  if (!res.ok) {
    const mensajeError = json.detalle ? `${json.error}: ${json.detalle}` : (json.error || 'Ocurrió un problema al guardar los invitados');
    throw new Error(mensajeError);
  }
  return json;
}

export async function obtenerInvitadosDeEgresado(id: string | number) {
  const res = await fetch(`${BASE_API}/invitados/egresado/${id}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo recuperar la lista de tus invitados');
  return res.json();
}

export async function buscarPorUUID(uuid: string) {
  const res = await fetch(`${BASE_API}/invitados/buscar/${uuid}`, { headers: cabeceras() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Escaneo fallido: código QR no reconocido');
  return json;
}

export async function marcarPresente(id: string | number) {
  const res = await fetch(`${BASE_API}/invitados/${id}/presente`, {
    method: 'PUT',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo realizar el ingreso del invitado');
  return json;
}

export async function marcarPresenteMasivo(ids: (string | number)[]) {
  const res = await fetch(`${BASE_API}/invitados/presente-masivo`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ ids })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Error durante el registro de ingreso grupal');
  return json;
}

export async function eliminarInvitado(id: string | number) {
  const res = await fetch(`${BASE_API}/invitados/${id}`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo eliminar al invitado');
  return true;
}

export async function actualizarInvitado(id: string | number, datos: any) {
  const res = await fetch(`${BASE_API}/invitados/${id}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar los datos del invitado');
  return json;
}
