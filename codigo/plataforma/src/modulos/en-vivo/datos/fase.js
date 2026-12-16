/** En qué momento está la ceremonia según su fecha. tono: lo usa la Insignia. */
export function faseDeCeremonia(fecha) {
  if (!fecha) return { etiqueta: 'Sin fecha', tono: 'neutro' }
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  const dia = new Date(`${String(fecha).slice(0, 10)}T00:00:00`)
  if (dia.getTime() === hoy.getTime()) return { etiqueta: 'Es hoy', tono: 'exito' }
  if (dia > hoy) return { etiqueta: 'Todavía no empezó', tono: 'info' }
  return { etiqueta: 'Ya terminó', tono: 'neutro' }
}

export function formatearFecha(fecha) {
  if (!fecha) return 'Fecha a definir'
  return new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${String(fecha).slice(0, 10)}T12:00:00`))
}
