import { origenPortalGraduados } from '@/servidor/origen/origen-graduados'

/** Grupos de la convocatoria: quién falta invitar, quién respondió, etc. */

export const confirmo = (g) => g.estado === 'ACEPTADO' || g.estado === 'CONFIRMADO'
export const noAsiste = (g) => g.estado === 'RECHAZADO' || g.estado_flujo === 'RECHAZADO'

/** id: se usa en el id del botón (`tab-convocatoria-<id>`). */
export const GRUPOS = [
  { id: 'TODOS', texto: 'Todos', cumple: () => true },
  { id: 'PENDIENTES', texto: 'Falta invitar', cumple: (g) => !g.invitacion_enviada && !confirmo(g) && g.estado !== 'RECHAZADO' && Boolean(g.correo) },
  { id: 'RESPUESTAS', texto: 'Sin responder', cumple: (g) => g.invitacion_enviada && !confirmo(g) && g.estado !== 'RECHAZADO' },
  { id: 'ACEPTADOS', texto: 'Confirmaron', cumple: confirmo },
  { id: 'RECHAZADOS', texto: 'No asisten', cumple: noAsiste },
  { id: 'GRUPOS', texto: 'Faltan acompañantes', cumple: (g) => confirmo(g) && g.estado_flujo !== 'COMPLETO' },
  { id: 'CREDENCIALES', texto: 'Credencial para enviar', cumple: (g) => confirmo(g) && g.asiento_id && !g.credencial_enviada_en },
  { id: 'SIN_CORREO', texto: 'Sin correo', cumple: (g) => !g.correo && g.estado !== 'RECHAZADO' },
]

const regla = (id) => GRUPOS.find((x) => x.id === id) || GRUPOS[0]
export const delGrupo = (graduados, id) => graduados.filter(regla(id).cumple)

export function contarGrupos(graduados) {
  return Object.fromEntries(GRUPOS.map((x) => [x.id, graduados.filter(x.cumple).length]))
}

export function carreras(graduados) {
  return [...new Set(graduados.map((g) => g.carrera?.trim()).filter(Boolean))].sort()
}

export function filtrar(graduados, { grupo, carrera, busqueda }) {
  const q = busqueda.toLowerCase().trim()
  return delGrupo(graduados, grupo).filter((g) => (carrera === 'TODAS' || g.carrera === carrera) && (!q
    || g.nombre?.toLowerCase().includes(q) || String(g.dni || '').includes(q)
    || g.correo?.toLowerCase().includes(q) || g.carrera?.toLowerCase().includes(q)))
}

/** Estado de un graduado en palabras y su tono. */
export function estadoInvitacion(g) {
  if (confirmo(g)) return { texto: 'Confirmó', tono: 'exito' }
  if (g.estado === 'RECHAZADO') return { texto: 'No asiste', tono: 'peligro' }
  if (g.invitacion_enviada) return { texto: g.invitacion_envios_count > 1 ? `Invitado (${g.invitacion_envios_count} veces)` : 'Invitado', tono: 'alerta' }
  return { texto: 'Falta invitar', tono: 'neutro' }
}

const origen = () => (typeof window !== 'undefined' ? window.location.origin : '')
export const enlacePortal = (g) => `${origenPortalGraduados(origen())}/?token=${g.token}`

export function mensajeWhatsApp(g, ceremonia) {
  const fecha = ceremonia?.fecha
    ? new Date(`${ceremonia.fecha}T12:00:00`).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })
    : 'próximamente'
  return `Hola ${g.nombre}, te escribimos desde el Instituto Tecnológico Beltrán. Te convocamos formalmente a la Ceremonia de Graduación (${fecha}). Podés confirmar tu asistencia y cargar a tus acompañantes desde este enlace oficial: ${enlacePortal(g)}`
}

/** Descarga la lista visible como CSV (se abre con Excel). */
export function descargarCsv(lista, grupo) {
  if (!lista.length) return
  const encabezados = ['ID', 'Nombre', 'DNI', 'Carrera', 'Correo', 'Estado', 'Invitacion Enviada', 'Envíos Realizados', 'Asiento']
  const filas = lista.map((g) => [g.id, `"${g.nombre || ''}"`, g.dni || '', `"${g.carrera || ''}"`, g.correo || '', g.estado || 'PENDIENTE',
    g.invitacion_enviada ? 'SI' : 'NO', g.invitacion_envios_count || 0, g.asiento_id || ''])
  const contenido = 'data:text/csv;charset=utf-8,' + [encabezados.join(','), ...filas.map((f) => f.join(','))].join('\n')
  const enlace = document.createElement('a')
  enlace.setAttribute('href', encodeURI(contenido))
  enlace.setAttribute('download', `SiGIC_Convocatoria_${grupo}_${Date.now()}.csv`)
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
}
