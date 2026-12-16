/** Estado de cada participación del graduado y plazos de confirmación (sin React). */
import { CheckCircle2, Clock3, XCircle } from 'lucide-react'

const TONOS = {
  neutro: 'bg-pista text-apagado',
  peligro: 'bg-peligro-suave text-peligro',
  exito: 'bg-exito-suave text-exito',
  alerta: 'bg-alerta-suave text-alerta',
}

export function ceremoniaActiva(registro) {
  return registro?.ceremonia_activa === true || registro?.ceremonia_activa === 1
}

/** Texto, colores e ícono del estado de una participación. */
export function estadoParticipacion(registro) {
  const activa = ceremoniaActiva(registro)
  if (!activa && registro.estado === 'ACEPTADO') return { texto: 'Finalizada', clases: TONOS.neutro, Icono: CheckCircle2 }
  if (registro.estado === 'RECHAZADO') return { texto: 'No participó', clases: TONOS.peligro, Icono: XCircle }
  if (registro.estado === 'ACEPTADO') {
    return activa
      ? { texto: 'Participación confirmada', clases: TONOS.exito, Icono: CheckCircle2 }
      : { texto: 'Finalizada', clases: TONOS.neutro, Icono: CheckCircle2 }
  }
  return { texto: activa ? 'Pendiente de respuesta' : 'Cerrada sin respuesta', clases: TONOS.alerta, Icono: Clock3 }
}

/** «15 de diciembre de 2026», o «Fecha no informada». */
export function fechaLegible(fecha) {
  if (!fecha) return 'Fecha no informada'
  return new Date(fecha).toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })
}

/** Fecha límite para confirmar en línea y si ya venció. */
export function plazoConfirmacion(graduado) {
  const fechaLimite = graduado?.ceremonia_fecha_limite_confirmacion || graduado?.ceremonia_fecha_limite || graduado?.fecha_limite_confirmacion || null
  const vencido = Boolean(fechaLimite && new Date(fechaLimite).getTime() < Date.now())
  return { fechaLimite, vencido }
}

/** «Hasta el 10 de diciembre, 18:00 hs.» o «Cerró el 10 dic, 18:00 hs.» */
export function textoPlazo({ fechaLimite, vencido }) {
  if (!fechaLimite) return ''
  const fecha = new Date(fechaLimite)
  return vencido
    ? `Cerró el ${fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })} hs.`
    : `Hasta el ${fecha.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: false })} hs.`
}
