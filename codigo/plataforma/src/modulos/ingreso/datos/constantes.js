/** Versión publicada de la app de portería (Flutter) y sus enlaces de descarga. */
export const VERSION_APK = '1.0.9'
export const VERSION_APK_COMPLETA = '1.0.9+10'
export const TAMANO_APK = '68.6 MB'
export const URL_GITHUB_RELEASES = 'https://github.com/julianmcancelo/Sigic/releases/latest'
export const URL_APK_OFICIAL = `https://github.com/julianmcancelo/Sigic/releases/latest/download/SIGIC-Porteria-Release-v${VERSION_APK}.apk`
export const URL_APK_ESPEJO = `/descargas/SIGIC-Porteria-${VERSION_APK}.apk`
export const NOMBRE_ARCHIVO_APK = `SIGIC-Porteria-Release-v${VERSION_APK}.apk`

/** Versión del lector web que se muestra en las insignias. */
export const VERSION_LECTOR_WEB = 'v0.3.6'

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

/** Total de personas esperadas (invitados + graduados) o «—» si no hay datos. */
export function aforoTotal(stats) {
  return stats?.totalInvitados ? stats.totalInvitados + (stats.totalEgresados || 0) : '—'
}
