// «Enviar un correo» (/enviar): permiso, lista de destinatarios y envío por tandas.

import { BASE_API, cabeceras } from './base';

async function pedir(ruta: string, opciones: RequestInit = {}) {
  const res = await fetch(`${BASE_API}/comunicados/${ruta}`, { ...opciones, headers: cabeceras() });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(json.error || 'No se pudo completar el pedido.'), { status: res.status });
  }
  return json;
}

export const obtenerPermisoEnvio = () => pedir('permiso');

export const obtenerDestinatarios = (filtro: { ceremoniaId: string; grupo: string; carrera?: string; ids?: string[] }) =>
  pedir('destinatarios', { method: 'POST', body: JSON.stringify(filtro) });

export const enviarTanda = (datos: { ceremoniaId: string; asunto: string; mensaje: string; destinatarios: Array<{ tipo: string; id: string }> }) =>
  pedir('enviar', { method: 'POST', body: JSON.stringify(datos) });

export const enviarPruebaComunicado = (datos: { asunto: string; mensaje: string }) =>
  pedir('prueba', { method: 'POST', body: JSON.stringify(datos) });
