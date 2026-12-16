/**
 * Decide qué pantalla toca mostrar. Es una función pura: recibe la URL, el host
 * y el estado de la aplicación, y devuelve el nombre de la vista. El orden de
 * los `if` es el orden de prioridad (ver CONTEXTO.md §4.4).
 */
const HOST_GRADUADOS = 'graduados.sigic.com.ar'
const HOST_APP = 'app.sigic.com.ar'

export function resolverVista({
  ruta, host,
  desafioQrNfc, licenciaBloqueada, cargando, requiereConfiguracion,
  tokenInvitacion, graduadoActivo, graduadoUsuario, adminActivo, vistaLogin,
}) {
  if (ruta === '/manual') return 'manual-directo'
  if (desafioQrNfc) return 'puente-qr-nfc'
  if (licenciaBloqueada) return 'licencia-bloqueada'
  if (cargando) return 'cargando'
  if (requiereConfiguracion) return 'configuracion-inicial'
  if (tokenInvitacion) return 'invitacion'
  if (graduadoActivo && graduadoUsuario) return 'graduado'
  if (adminActivo) return 'administrador'

  const esHostGraduados = host === HOST_GRADUADOS
  if (!esHostGraduados && (vistaLogin === 'admin' || (host === HOST_APP && !vistaLogin))) return 'acceso-personal'
  if (vistaLogin === 'graduado' || esHostGraduados) return 'acceso-graduado'
  if (vistaLogin === 'manual') return 'manual'
  if (vistaLogin === 'landing') return 'portal-institucional'
  return 'seleccion'
}
