'use client'
import { useState, useEffect } from 'react'
import { validarToken } from '@/cliente/api/graduados'
import { limpiarTokenSesion, obtenerTokenSesion } from '@/cliente/api/base'

/**
 * Enlace de invitación (`?token=`): aísla la sesión que hubiera abierta y
 * valida el enlace; si es válido, abre la sesión del graduado. Devuelve el
 * error (si lo hay) y si todavía está validando.
 */
export function useEnlaceInvitacion({
  tokenURL, esModoPreview, setEsModoPreview,
  setAdminActivo, setAdminUser, setGraduadoActivo, setGraduadoUsuario,
  manejarLoginGraduadoExitoso,
}) {
  const [errorToken, setErrorToken] = useState(null)
  const [validandoToken, setValidandoToken] = useState(!!tokenURL)

  // Limpiar cualquier sesión previa si ingresamos por URL con un token
  useEffect(() => {
    if (tokenURL) {
      const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
      const esAdmin = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
      const esPreview = params?.get('vista') === 'preview' || 
                        params?.get('admin_preview') === '1' || 
                        esAdmin || 
                        esModoPreview

      if (esPreview) {
        setEsModoPreview(true)
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('sigic_admin_preview', '1')
        }
        console.log("Acceso a token en modo vista previa de administración: preservando sesión de admin.")
      } else {
        console.log("Detectado token de acceso en URL. Limpiando sesiones previas para evitar conflictos...")
        localStorage.removeItem('sesion_admin')
        localStorage.removeItem('admin_user')
        setAdminActivo(false)
        setAdminUser({ nombre: '', correo: '' })
        limpiarTokenSesion()
      }
      
      // Siempre aislamos el estado previo del graduado
      setGraduadoActivo(false)
      setGraduadoUsuario(null)
    }
  }, [tokenURL, esModoPreview])

  useEffect(() => {
    async function validar() {
      if (!tokenURL) return
      
      setValidandoToken(true)
      try {
        // En modo preview de admin, guardar el JWT real antes de que validarToken lo sobrescriba
        const esAdmin = typeof window !== 'undefined' && localStorage.getItem('sesion_admin') === 'true'
        const tokenAdminActual = esAdmin ? obtenerTokenSesion() : null

        const datos = await validarToken(tokenURL)

        // El portal usa la sesión del graduado recién validada. El token anterior
        // se reserva exclusivamente para volver a la administración al cerrar.
        if (tokenAdminActual) {
          sessionStorage.setItem('sigic_admin_token_backup', tokenAdminActual)
        }

        // El token personal incluido en la invitación ya fue validado por el
        // servidor y genera una sesión segura. Abrimos directamente la decisión
        // de asistencia, sin pedir un segundo inicio de sesión por OTP.
        manejarLoginGraduadoExitoso(datos.egresado)
      } catch (err) {
        console.error("Token inválido:", err.message)
        setErrorToken(err.message || 'Este link de invitación ya no es válido o está mal escrito.')
      } finally {
        setValidandoToken(false)
      }
    }
    validar()
  }, [tokenURL])

  return { errorToken, validandoToken }
}
