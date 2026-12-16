import { Send, Clock, AlertCircle, CheckCircle2, UserX } from 'lucide-react'

/**
 * Estados del flujo de un graduado (columna estado_flujo que calcula la API).
 * tono: el de <Insignia> del sistema de diseño.
 */
export const ESTADOS_FLUJO = {
  SIN_INVITAR: { etiqueta: 'Sin invitar', tono: 'neutro', icono: Send },
  PENDIENTE: { etiqueta: 'Esperando respuesta', tono: 'alerta', icono: Clock },
  CARGA_INCOMPLETA: { etiqueta: 'Carga incompleta', tono: 'alerta', icono: AlertCircle },
  COMPLETO: { etiqueta: 'Listo para asignar', tono: 'exito', icono: CheckCircle2 },
  RECHAZADO: { etiqueta: 'No aceptó', tono: 'peligro', icono: UserX },
}

/** Estado del flujo de un graduado; si no se reconoce, se toma «Sin invitar». */
export function estadoDe(graduado) {
  return ESTADOS_FLUJO[graduado?.estado_flujo] || ESTADOS_FLUJO.SIN_INVITAR
}

/** Botones de filtro del padrón, en el orden en que se muestran. */
export const FILTROS_ESTADO = [
  { clave: 'TODOS', etiqueta: 'Todos', color: 'bg-marca text-sobre-marca' },
  { clave: 'SIN_INVITAR', etiqueta: 'Sin invitar', color: 'bg-slate-500 text-white' },
  { clave: 'PENDIENTE', etiqueta: 'Esperando respuesta', color: 'bg-amber-500 text-white' },
  { clave: 'CARGA_INCOMPLETA', etiqueta: 'Carga incompleta', color: 'bg-orange-500 text-white' },
  { clave: 'COMPLETO', etiqueta: 'Listos para asignar', color: 'bg-emerald-600 text-white' },
  { clave: 'SIN_ASIENTO', etiqueta: 'Sin butaca', color: 'bg-indigo-600 text-white' },
  { clave: 'RECHAZADO', etiqueta: 'Rechazados', color: 'bg-rose-500 text-white' },
]

export const esRechazado = (graduado) => graduado.estado_flujo === 'RECHAZADO'

/** Aceptó la invitación pero todavía no tiene butaca. */
export const sinAsiento = (graduado) => !graduado.butaca_id && !graduado.asiento && !esRechazado(graduado)

/** Qué falta hacer con el graduado, en palabras para el personal. */
export function siguientePaso(graduado) {
  if (graduado.estado_flujo === 'RECHAZADO' || graduado.estado === 'RECHAZADO') return 'Participación rechazada'
  if (!graduado.invitacion_enviada) return 'Enviar invitación'
  if (graduado.estado !== 'ACEPTADO') return 'Esperar respuesta'
  if (graduado.estado_asignacion_butacas === 'CONFIRMADA') return 'Butacas confirmadas'
  if (graduado.estado_asignacion_butacas === 'PENDIENTE_REVISION') return 'Revisar propuesta de butacas'
  if (graduado.estado_flujo === 'COMPLETO') return 'Asignar butacas'
  return 'Completar grupo'
}
