/**
 * Enlace que abre el puesto de acreditación en un celular.
 * Ojo: el token es un texto fijo, no una sesión real (ver BITACORA entrada 6).
 */
export function enlacePuestoMovil(urlServidor) {
  return `${urlServidor.replace(/\/api\/?$/, '')}/acreditacion?token=porteria-movil-sesion-directa`
}

/** URL de la API para una IP de esta red, con el puerto de la página actual. */
export function urlApiParaIp(ip) {
  const puerto = (typeof window !== 'undefined' && window.location.port) || '3000'
  return `http://${ip}:${puerto}/api`
}

/** Total de personas esperadas (invitados + graduados), o null si no hay datos. */
export function totalEsperado(stats) {
  return stats?.totalInvitados ? stats.totalInvitados + (stats.totalEgresados || 0) : null
}

/** «hace un momento», «hace 5 min», «hace 2 h» o la fecha, a partir de un instante. */
export function haceCuanto(instante, ahora = Date.now()) {
  if (!instante) return null
  const minutos = Math.round((ahora - new Date(instante).getTime()) / 60000)
  if (Number.isNaN(minutos)) return null
  if (minutos < 1) return 'hace un momento'
  if (minutos < 60) return `hace ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `hace ${horas} h`
  return `el ${new Date(instante).toLocaleDateString('es-AR')}`
}
