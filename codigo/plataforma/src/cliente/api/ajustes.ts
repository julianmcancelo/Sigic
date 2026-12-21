// Ajustes del sistema, configuración inicial y correo de prueba.

import { BASE_API, cabeceras, pedidoSinDuplicar } from './base';

/** Manda un correo de prueba. Con `plantilla` manda una muestra de ese correo con datos de ejemplo. */
export async function enviarCorreoPrueba(destinatario: string, plantilla?: string) {
  const res = await fetch(`${BASE_API}/correo/prueba`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ destinatario, plantilla })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo enviar el correo de prueba');
  return json;
}

export async function obtenerAjustes() {
  const res = await pedidoSinDuplicar(`${BASE_API}/configuracion`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo cargar la configuración del sistema');
  return res.json();
}

export async function obtenerDispositivosMoviles() {
  const res = await pedidoSinDuplicar(`${BASE_API}/dispositivos`, { headers: cabeceras() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron cargar los dispositivos móviles');
  return json;
}

export async function obtenerRedLocal() {
  try {
    const res = await fetch(`${BASE_API}/sistema/red-local`, { headers: cabeceras() });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function actualizarAjuste(clave: string, valor: string | number | boolean) {
  const res = await fetch(`${BASE_API}/configuracion/${clave}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ valor: String(valor) })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || `No se pudo actualizar el ajuste "${clave}"`);
  return json;
}

export async function obtenerEstadoConfiguracionInicial() {
  const res = await pedidoSinDuplicar(`${BASE_API}/setup/status`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo verificar el estado del sistema');
  return res.json();
}

export async function inicializarSistema(datos: any) {
  const res = await fetch(`${BASE_API}/setup/initialize`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'Error al intentar inicializar el sistema');
  return json;
}
