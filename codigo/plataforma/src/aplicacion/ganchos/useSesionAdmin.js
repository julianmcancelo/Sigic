'use client'
import { limpiarTokenSesion } from '@/cliente/api/base'
import { cerrarSesionServidor } from '@/cliente/api/sesion'
import { normalizarCorreoInstitucional } from '@/compartido/datos/correo'

/** Iniciar y cerrar la sesión del personal. */
export function useSesionAdmin({
  setAdminUser, setAdminActivo,
  setGraduadoActivo, setGraduadoUsuario,
  setPantallaAdmin, setVistaLogin,
}) {
  // ─── 4. LÓGICA DE ADMINISTRACIÓN ───
  function manejarLoginAdminExitoso(datos) {
    // Limpiar sesión de graduado previa para disparar la sincronización en otras pestañas
    localStorage.removeItem('sesion_graduado')
    localStorage.removeItem('graduado_usuario')
    setGraduadoActivo(false)
    setGraduadoUsuario(null)

    const datosNormalizados = { ...datos, correo: normalizarCorreoInstitucional(datos?.correo) }
    setAdminUser(datosNormalizados)
    setAdminActivo(true)
    localStorage.setItem('sesion_admin', 'true')
    localStorage.setItem('admin_user', JSON.stringify(datosNormalizados))
    
    if (datosNormalizados?.rol === 'ADMINISTRATIVO') {
      setPantallaAdmin('bienvenida')
    } else if (datosNormalizados && (datosNormalizados.rol === 'PORTERIA' || datosNormalizados.rol === 'SEGURIDAD')) {
      setPantallaAdmin('control-ingreso')
    } else {
      setPantallaAdmin('bienvenida')
    }
    
    setVistaLogin(null)
  }

  async function cerrarSesionAdmin() {
    // Primero se avisa al servidor con el token que se está cerrando; recién después se borra.
    // Si se borrara antes, el pedido saldría sólo con la cookie (que puede ser de una sesión
    // nueva) y el servidor revocaría la sesión equivocada.
    try {
      await cerrarSesionServidor()
    } catch (_) {}
    setAdminUser({ nombre: '', correo: '' })
    setAdminActivo(false)
    localStorage.removeItem('sesion_admin')
    localStorage.removeItem('admin_user')
    limpiarTokenSesion()
    setVistaLogin(null)
    if (typeof window !== 'undefined') {
      window.location.href = '/'
    }
  }

  return { manejarLoginAdminExitoso, cerrarSesionAdmin }
}
