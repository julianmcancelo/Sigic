/** Cuentas, estados en palabras, filtros y descargas de los reportes. */

export const estaPresente = (i) => i.presente === 1 || i.presente === true
export const tieneButaca = (x) => Boolean(x.fila_anfiteatro && x.columna_anfiteatro)
export const butaca = (x) => (tieneButaca(x) ? `${x.fila_anfiteatro}-${x.columna_anfiteatro}` : '—')
export const graduadoDe = (invitado, graduados) => graduados.find((g) => g.id === invitado.egresadoId || g.id === invitado.egresado_id)
const porcentaje = (parte, total) => (total > 0 ? Math.round((parte / total) * 100) : 0)

export function resumen(graduados, invitados) {
  const confirmados = graduados.filter((g) => g.estado === 'ACEPTADO').length
  const conButaca = graduados.filter(tieneButaca).length
  const presentes = invitados.filter(estaPresente).length
  const promedios = graduados.map((g) => parseFloat(g.promedio)).filter((p) => !isNaN(p) && p > 0)
  return {
    graduados: graduados.length,
    confirmados,
    pendientes: graduados.filter((g) => g.estado === 'PENDIENTE').length,
    sinInvitar: graduados.filter((g) => g.estado_flujo === 'SIN_INVITAR').length,
    rechazados: graduados.filter((g) => g.estado_flujo === 'RECHAZADO').length,
    conButaca,
    invitados: invitados.length,
    presentes,
    ausentes: invitados.length - presentes,
    invitadosConButaca: invitados.filter(tieneButaca).length,
    mejorPromedio: promedios.length ? Math.max(...promedios) : 0,
    pctConfirmados: porcentaje(confirmados, graduados.length),
    pctButaca: porcentaje(conButaca, graduados.length),
    pctPresentes: porcentaje(presentes, invitados.length),
  }
}

const ESTADOS = {
  COMPLETO: { texto: 'Todo listo', tono: 'exito' },
  PENDIENTE: { texto: 'Esperando respuesta', tono: 'alerta' },
  RECHAZADO: { texto: 'No asiste', tono: 'peligro' },
  CARGA_INCOMPLETA: { texto: 'Faltan acompañantes', tono: 'alerta' },
  SIN_INVITAR: { texto: 'Sin invitar', tono: 'neutro' },
}
export const estadoGraduado = (g) => ESTADOS[g.estado_flujo] || { texto: g.estado_flujo || '—', tono: 'neutro' }

export function filtrarGraduados(graduados, busqueda) {
  const q = busqueda.toLowerCase()
  return graduados.filter((g) => g.nombre?.toLowerCase().includes(q) || g.dni?.includes(busqueda) || g.carrera?.toLowerCase().includes(q) || g.legajo?.toLowerCase().includes(q))
}

export function filtrarInvitados(invitados, graduados, busqueda) {
  const q = busqueda.toLowerCase()
  return invitados.filter((i) => i.nombre?.toLowerCase().includes(q) || i.dni?.includes(busqueda) || i.tipo?.toLowerCase().includes(q)
    || Boolean(graduadoDe(i, graduados)?.nombre?.toLowerCase().includes(q)))
}

function descargar(cabeceras, filas, archivo) {
  const csv = 'data:text/csv;charset=utf-8,﻿' + [cabeceras.join(','), ...filas.map((f) => f.join(','))].join('\n')
  const enlace = document.createElement('a')
  enlace.setAttribute('href', encodeURI(csv))
  enlace.setAttribute('download', archivo)
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
}

export function descargarGraduados(graduados) {
  if (!graduados.length) return
  descargar(['ID', 'Nombre', 'DNI', 'Legajo', 'Carrera', 'Estado Flujo', 'Aceptó Invitación', 'Fila Asiento', 'Columna Asiento', 'Promedio'],
    graduados.map((g) => [g.id, `"${g.nombre}"`, g.dni, g.legajo, `"${g.carrera}"`, g.estado_flujo, g.estado, g.fila_anfiteatro || 'No asignada', g.columna_anfiteatro || 'No asignada', g.promedio || '—']),
    'padron_graduados_sigic.csv')
}

export function descargarInvitados(invitados, graduados) {
  if (!invitados.length) return
  descargar(['ID', 'Nombre', 'DNI', 'Tipo', 'Graduado Relacionado', 'Presente', 'Fila Asiento', 'Columna Asiento'],
    invitados.map((i) => [i.id, `"${i.nombre}"`, i.dni || '—', i.tipo || 'Acompañante', `"${graduadoDe(i, graduados)?.nombre || 'Desconocido'}"`, i.presente ? 'SI' : 'NO', i.fila_anfiteatro || 'No asignada', i.columna_anfiteatro || 'No asignada']),
    'asistencia_invitados_sigic.csv')
}
