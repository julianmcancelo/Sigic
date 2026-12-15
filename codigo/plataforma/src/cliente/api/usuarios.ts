// Usuarios del sistema (personal) y sus dispositivos.

import { BASE_API, cabeceras } from './base';

export async function obtenerUsuarios() {
  const res = await fetch(`${BASE_API}/usuarios`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudieron cargar los usuarios del sistema');
  return res.json();
}

export async function crearUsuario(datos: any) {
  const res = await fetch(`${BASE_API}/usuarios`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo crear el usuario');
  return json;
}

export async function actualizarUsuarioEstado(id: string, activo: number) {
  const res = await fetch(`${BASE_API}/usuarios/${id}/estado`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ activo })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el estado del usuario');
  return json;
}

export async function actualizarUsuarioRol(id: string, rol: string) {
  const res = await fetch(`${BASE_API}/usuarios/${id}/rol`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ rol })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el rol del usuario');
  return json;
}

export async function obtenerUsuarioToken(id: string) {
  const res = await fetch(`${BASE_API}/usuarios/${id}/token`, { headers: cabeceras() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo generar el token del usuario');
  return json;
}

export async function enviarInvitacionUsuario(id: string) {
  const res = await fetch(`${BASE_API}/usuarios/${id}/enviar-invitacion`, {
    method: 'POST',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo enviar la invitación por correo');
  return json;
}

export async function eliminarUsuario(id: string) {
  const res = await fetch(`${BASE_API}/usuarios/${id}`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo eliminar el usuario');
  return json;
}

export async function desvincularDispositivoAdmin(dispositivoId: string) {
  const res = await fetch(`${BASE_API}/dispositivos/desvincular-admin`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ dispositivoId })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo desvincular el dispositivo');
  return json;
}
