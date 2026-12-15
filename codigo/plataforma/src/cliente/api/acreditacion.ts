// Acreditación en puerta y estrado, incluido el modo sin conexión.

import { BASE_API, cabeceras } from './base';

export async function buscarAcreditacion(codigo: string) {
  const res = await fetch(`${BASE_API}/invitados/buscar/${encodeURIComponent(codigo.trim())}`, {
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se encontró la credencial o el código ingresado.');
  return json;
}

export async function acreditarEgresado(id: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${id}/presente`, {
    method: 'PUT',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo registrar el ingreso del egresado.');
  return json;
}

export async function acreditarInvitado(id: string | number) {
  const res = await fetch(`${BASE_API}/invitados/${id}/presente`, {
    method: 'PUT',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo registrar el ingreso del acompañante.');
  return json;
}

export async function acreditarGrupo(egresadoId: string | number, invitadoIds: string[] = [], acreditarEgresado = true) {
  const res = await fetch(`${BASE_API}/egresados/${egresadoId}/presente-grupo`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ acreditarEgresado, invitadoIds })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo acreditar el grupo.');
  return json;
}

export async function obtenerAsistenciaOperativa() {
  const res = await fetch(`${BASE_API}/asistencia`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo obtener el estado de asistencia en sala.');
  return res.json();
}

export const obtenerEstadisticasAcreditacion = obtenerAsistenciaOperativa;

export async function descargarManifiestoAcreditacion(ceremoniaId?: string) {
  const url = ceremoniaId 
    ? `${BASE_API}/acreditacion/manifiesto/${ceremoniaId}` 
    : `${BASE_API}/acreditacion/manifiesto`;
  const res = await fetch(url, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo descargar el manifiesto de acreditación.');
  return res.json();
}

export async function sincronizarLoteAcreditacion(items: any[]) {
  const res = await fetch(`${BASE_API}/acreditacion/sincronizar-lote`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ items })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo sincronizar el lote de acreditaciones.');
  return json;
}

export async function obtenerGraduadoEnEstrado(ceremoniaId?: string) {
  const url = ceremoniaId 
    ? `${BASE_API}/ceremonias/en-estrado/${ceremoniaId}` 
    : `${BASE_API}/ceremonias/en-estrado`;
  const res = await fetch(url, { headers: cabeceras() });
  if (!res.ok) return { enEstrado: null };
  return res.json();
}

export async function actualizarGraduadoEnEstrado(ceremoniaId: string, graduado: any) {
  const res = await fetch(`${BASE_API}/ceremonias/en-estrado`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ ceremoniaId, graduado })
  });
  return res.json();
}
