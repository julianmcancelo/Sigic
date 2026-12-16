'use client'
import { limpiarTokenSesion, guardarTokenSesion, obtenerTokenSesion } from '@/cliente/api/base'
import { responderInvitacion } from '@/cliente/api/graduados'

/**
 * Sesión del graduado: iniciar y cerrar sesión, aceptar o rechazar la invitación
 * y salir de un enlace de invitación. En modo vista previa del personal todo se
 * guarda aislado en `sessionStorage` y se conserva la sesión de quien mira.
 */
export function useSesionGraduado({
  esModoPreview, setEsModoPreview,
  graduadoUsuario, setGraduadoUsuario, setGraduadoActivo,
  setAdminActivo, setAdminUser,
  setVistaLogin, setTokenURL,
}) {
  // ─── 5. LÓGICA DE GRADUADO ───
  function manejarLoginGraduadoExitoso(datos) {
    const esAdmin = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
    const esPreview = esModoPreview || esAdmin

    if (!esPreview) {
      // Limpiar sesión de administrador previa para disparar la sincronización en otras pestañas
      localStorage.removeItem('sesion_admin')
      localStorage.removeItem('admin_user')
      setAdminActivo(false)
      setAdminUser({ nombre: '', correo: '' })

      setGraduadoUsuario(datos)
      setGraduadoActivo(true)
      localStorage.setItem('sesion_graduado', 'true')
      localStorage.setItem('graduado_usuario', JSON.stringify(datos))
    } else {
      // Modo vista previa de administración: aislamiento total en sessionStorage
      setGraduadoUsuario(datos)
      setGraduadoActivo(true)
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('preview_graduado_usuario', JSON.stringify(datos))
      }
    }
    
    // En vista previa de administración se conserva el JWT real del administrador:
    // el servidor lo autoriza como personal para leer y editar al graduado.
    const tokenActual = obtenerTokenSesion()
    if (esPreview && tokenActual && typeof window !== 'undefined' && !sessionStorage.getItem('sigic_admin_token_backup')) {
      sessionStorage.setItem('sigic_admin_token_backup', tokenActual)
    }
    
    setVistaLogin(null)
    setTokenURL(null)
    if (typeof window !== 'undefined' && !esPreview) {
      window.history.replaceState({}, document.title, "/")
    }
  }

  function cerrarSesionGraduado() {
    setGraduadoUsuario(null)
    setGraduadoActivo(false)

    if (typeof window !== 'undefined') {
      // Restaurar el JWT del admin si salimos del modo preview
      const tokenBackup = sessionStorage.getItem('sigic_admin_token_backup')
      if (tokenBackup) {
        guardarTokenSesion(tokenBackup)
        sessionStorage.removeItem('sigic_admin_token_backup')
      }
      sessionStorage.removeItem('preview_graduado_usuario')
      sessionStorage.removeItem('sigic_admin_preview')
    }

    if (!esModoPreview) {
      localStorage.removeItem('sesion_graduado')
      localStorage.removeItem('graduado_usuario')
      limpiarTokenSesion()
    }

    setTokenURL(null)
    setEsModoPreview(false)

    if (esModoPreview && typeof window !== 'undefined' && window.opener) {
      window.close()
    } else if (typeof window !== 'undefined') {
      window.history.replaceState({}, document.title, "/")
    }
  }

  // ─── 5.1 FLUJO DE ACEPTACIÓN/RECHAZO ───
  async function manejarAceptarInvitacion() {
    await responderInvitacion(graduadoUsuario.id, 'ACEPTADO')
    const historial = (graduadoUsuario.historial || []).map((registro) =>
      String(registro.id) === String(graduadoUsuario.id) ? { ...registro, estado: 'ACEPTADO' } : registro
    )
    const actualizado = { ...graduadoUsuario, estado: 'ACEPTADO', historial }
    setGraduadoUsuario(actualizado)
    if (!esModoPreview) {
      localStorage.setItem('graduado_usuario', JSON.stringify(actualizado))
    } else if (typeof window !== 'undefined') {
      sessionStorage.setItem('preview_graduado_usuario', JSON.stringify(actualizado))
    }
  }

  async function manejarRechazarInvitacion() {
    await responderInvitacion(graduadoUsuario.id, 'RECHAZADO')
    const historial = (graduadoUsuario.historial || []).map((registro) =>
      String(registro.id) === String(graduadoUsuario.id) ? { ...registro, estado: 'RECHAZADO' } : registro
    )
    const actualizado = { ...graduadoUsuario, estado: 'RECHAZADO', historial }
    setGraduadoUsuario(actualizado)
    if (!esModoPreview) {
      localStorage.setItem('graduado_usuario', JSON.stringify(actualizado))
    } else if (typeof window !== 'undefined') {
      sessionStorage.setItem('preview_graduado_usuario', JSON.stringify(actualizado))
    }
  }

  function limpiarTodo() {
    if (esModoPreview) {
      if (typeof window !== 'undefined' && window.opener) {
        window.close()
      } else {
        cerrarSesionGraduado()
      }
      return
    }
    localStorage.clear()
    window.location.href = '/'
  }

  return {
    manejarLoginGraduadoExitoso, cerrarSesionGraduado,
    manejarAceptarInvitacion, manejarRechazarInvitacion, limpiarTodo,
  }
}
