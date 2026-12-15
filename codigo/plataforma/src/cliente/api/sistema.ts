// Respaldo, reinicio, actualización y auditoría del sistema.

import { BASE_API, cabeceras } from './base';

export async function exportarBaseDatos() {
  const res = await fetch(`${BASE_API}/setup/export`, { headers: cabeceras() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo exportar la base de datos');
  return json;
}

export async function reiniciarSistema() {
  const res = await fetch(`${BASE_API}/setup/reset`, {
    method: 'POST',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo resetear el sistema');
  return json;
}

export async function consultarActualizacionSistema() {
  try {
    const res = await fetch(`${BASE_API}/sistema/actualizacion`, { headers: cabeceras() });
    if (!res.ok) return { actualizacionDisponible: false };
    return res.json();
  } catch (e) {
    return { actualizacionDisponible: false };
  }
}

export async function ejecutarActualizacionSistema(payload?: { urlDescarga?: string | null; archivoBase64?: string | null; nombreArchivo?: string | null }) {
  const res = await fetch(`${BASE_API}/sistema/actualizar`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(payload || {})
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'No se pudo iniciar la actualización.');
  return data;
}

export async function obtenerRegistrosAuditoria(opciones?: { entidad?: string; accion?: string; limite?: number } | string, limite = 150) {
  const params = new URLSearchParams()
  if (typeof opciones === 'string') {
    if (opciones && opciones !== 'TODAS') params.append('entidad', opciones)
    if (limite) params.append('limite', String(limite))
  } else if (opciones && typeof opciones === 'object') {
    if (opciones.entidad && opciones.entidad !== 'TODAS') params.append('entidad', opciones.entidad)
    if (opciones.accion && opciones.accion !== 'TODAS') params.append('accion', opciones.accion)
    params.append('limite', String(opciones.limite || limite || 150))
  } else {
    params.append('limite', String(limite || 150))
  }

  const res = await fetch(`${BASE_API}/auditoria?${params.toString()}`, {
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo obtener el historial de auditoría.');
  return res.json();
}
