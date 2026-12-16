// Graduados (egresados): alta, edición, invitaciones, OTP, entregadores y juramento.

import { BASE_API, cabeceras, guardarTokenSesion, pedidoSinDuplicar } from './base';

export async function obtenerPaseGoogleWallet(egresadoId: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${egresadoId}/wallet`, {
    method: 'POST',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo generar el pase para Google Wallet');
  return json;
}

export async function obtenerGraduados(ceremoniaId: string | number | null = null) {
  const params = ceremoniaId ? `?ceremoniaId=${encodeURIComponent(String(ceremoniaId))}` : '';
  const res = await pedidoSinDuplicar(`${BASE_API}/egresados${params}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo establecer conexión con el servidor de graduados');
  const graduados = await res.json();
  if (ceremoniaId === 'todas' || ceremoniaId === 'general' || ceremoniaId === 'global') {
    return Array.isArray(graduados) ? graduados : [];
  }
  return ceremoniaId
    ? graduados.filter((graduado: any) => String(graduado.ceremonia_id) === String(ceremoniaId))
    : graduados;
}

export async function obtenerGraduadoPorId(id: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${id}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudo obtener la información del graduado');
  return res.json();
}

export async function crearGraduado(datos: any) {
  const res = await fetch(`${BASE_API}/egresados`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) {
    const error = Object.assign(new Error(json.error || 'Ocurrió un error al intentar crear el graduado'), {
      codigo: json.codigo,
      persona: json.persona,
    });
    throw error;
  }
  return json;
}

export async function buscarGraduadoPorDNI(dni: string) {
  const dniLimpio = String(dni || '').replace(/\D/g, '');
  if (dniLimpio.length < 7) return { coincidencias: [] };

  const res = await fetch(`${BASE_API}/egresados/coincidencias-dni/${dniLimpio}`, {
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo comprobar el DNI');
  return json;
}

export async function validarToken(token: string) {
  const res = await fetch(`${BASE_API}/egresados/token/${token}`, { headers: cabeceras() });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'El código de acceso no es válido o ha expirado');
  guardarTokenSesion(json.token_sesion);
  return json;
}

export async function importarGraduadosMasivo(graduados: any[]) {
  const res = await fetch(`${BASE_API}/egresados/bulk`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ egresados: graduados })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron importar los graduados');
  return json;
}

export async function eliminarGraduado(id: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${id}`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo eliminar el graduado debido a un error en el servidor');
  return true;
}

export async function vaciarGraduados() {
  const res = await fetch(`${BASE_API}/egresados`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo vaciar la lista debido a un error en el servidor');
  return true;
}

export async function enviarInvitacion(id: string | number, correoPersonalizado: string | null = null) {
  const res = await fetch(`${BASE_API}/egresados/${id}/enviar-invitacion`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ correoPersonalizado })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo enviar el correo electrónico');
  return json;
}

export async function asignarAsientos(graduadoId: string | number, data: any) {
  const res = await fetch(`${BASE_API}/egresados/${graduadoId}/asientos`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify(data)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo guardar la asignación de asientos');
  return json;
}

export async function actualizarEntregadorAnterior(id: string | number, nombre: string) {
  const res = await fetch(`${BASE_API}/egresados/${id}/entregador`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ nombre })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el nombre del entregador');
  return json;
}

export async function solicitarOTP(identificador: string, inscripcionId: string | number | null = null) {
  const res = await fetch(`${BASE_API}/egresados/solicitar-otp`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ identificador, inscripcionId })
  });
  const json = await res.json();
  if (!res.ok) {
    if (res.status === 429) {
      const segundos = json.segundosRestantes || 60;
      const mins = Math.floor(segundos / 60);
      const secs = segundos % 60;
      const tiempoStr = mins > 0 ? `${mins} min y ${secs} seg` : `${secs} segundos`;
      const errorEspera = new Error(`Demasiadas solicitudes de código. Por favor, esperá ${tiempoStr} para volver a intentar.`) as Error & { segundosRestantes?: number };
      errorEspera.segundosRestantes = segundos;
      throw errorEspera;
    }
    throw new Error(json.error || 'No se pudo generar el código de verificación');
  }
  return json;
}

export async function verificarOTP(identificador: string, otp: string, inscripcionId: string | number | null = null) {
  const res = await fetch(`${BASE_API}/egresados/verificar-otp`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify({ identificador, otp, inscripcionId })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'El código ingresado es incorrecto o ya expiró');
  guardarTokenSesion(json.token_sesion);
  return json;
}

export async function buscarHistorialGraduados(termino: string) {
  const query = String(termino || '').trim();
  if (query.length < 2) return [];

  const res = await fetch(`${BASE_API}/egresados/historial?q=${encodeURIComponent(query)}`, {
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo consultar el historial institucional');
  return json;
}

export async function actualizarGraduado(id: string | number, datos: any) {
  const res = await fetch(`${BASE_API}/egresados/${id}`, { method: 'PUT', headers: cabeceras(), body: JSON.stringify(datos) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el graduado');
  return json.graduado;
}

export async function corroborarGraduado(id: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${id}/corroborar`, {
    method: 'POST',
    headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudieron corroborar los datos');
  return json;
}

export async function enviarCredencialCeremonia(id: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${id}/enviar-credencial`, {
    method: 'POST', headers: cabeceras()
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo enviar la credencial');
  return json;
}

export async function obtenerEntregadoresDeGraduado(graduadoId: string | number) {
  const res = await fetch(`${BASE_API}/entregadores/graduado/${graduadoId}`, { headers: cabeceras() });
  if (!res.ok) throw new Error('No se pudieron cargar los entregadores del graduado');
  return res.json();
}

export async function asignarEntregador(datos: any) {
  const res = await fetch(`${BASE_API}/entregadores`, {
    method: 'POST',
    headers: cabeceras(),
    body: JSON.stringify(datos)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo asignar el entregador');
  return json;
}

export async function eliminarEntregador(id: string | number) {
  const res = await fetch(`${BASE_API}/entregadores/${id}`, {
    method: 'DELETE',
    headers: cabeceras()
  });
  if (!res.ok) throw new Error('No se pudo eliminar el entregador');
  return true;
}

export async function responderInvitacion(graduadoId: string | number, respuesta: string, datosExtra = {}) {
  const res = await fetch(`${BASE_API}/egresados/${graduadoId}/responder-invitacion`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ respuesta, ...datosExtra })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo registrar la respuesta a la invitación');
  return json;
}

export async function actualizarJuramentoGraduado(graduadoId: string | number, formulaJuramento: string, comentarios?: string) {
  const res = await fetch(`${BASE_API}/egresados/${graduadoId}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ formulaJuramento, comentarios })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo guardar la fórmula de juramento');
  return json;
}

export async function marcarDiplomaEntregado(graduadoId: string | number, diploma_entregado: boolean) {
  const res = await fetch(`${BASE_API}/egresados/${graduadoId}`, {
    method: 'PUT',
    headers: cabeceras(),
    body: JSON.stringify({ diploma_entregado })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo actualizar el estado del diploma');
  return json;
}

export async function finalizarInscripcionGraduado(graduadoId: string | number) {
  const res = await fetch(`${BASE_API}/egresados/${graduadoId}/finalizar-inscripcion`, {
    method: 'PUT',
    headers: cabeceras(),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || 'No se pudo finalizar la inscripción');
  return json;
}
