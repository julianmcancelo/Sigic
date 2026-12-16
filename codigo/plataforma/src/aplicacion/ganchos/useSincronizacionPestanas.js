'use client'
import { useRef, useEffect } from 'react'

/**
 * Mantiene al día las sesiones (personal y graduado) y la presentación inicial
 * cuando otra pestaña cambia lo guardado en el navegador. Devuelve los `ref`
 * con el estado actual de cada sesión para los manejadores globales.
 */
export function useSincronizacionPestanas({
  adminActivo, graduadoActivo,
  setAdminActivo, setAdminUser,
  setGraduadoActivo, setGraduadoUsuario,
  setMostrarPresentacionInicial, setVistaLogin,
}) {
  // Refs para evitar stale closures en el interceptor global
  const adminActivoRef = useRef(adminActivo)
  const graduadoActivoRef = useRef(graduadoActivo)
  
  useEffect(() => {
    adminActivoRef.current = adminActivo
  }, [adminActivo])
  
  useEffect(() => {
    graduadoActivoRef.current = graduadoActivo
  }, [graduadoActivo])

  // Sincronizar sesiones entre pestañas de forma activa
  useEffect(() => {
    const sincronizarPestanas = (e) => {
      if (e.key === 'sesion_admin') {
        const nuevoEstado = e.newValue === 'true'
        setAdminActivo(nuevoEstado)
        if (!nuevoEstado) setAdminUser({ nombre: '', correo: '' })
      }
      if (e.key === 'sesion_graduado') {
        // Si esta pestaña tiene una sesión de admin activa, ignoramos para no cerrarle la sesión al admin
        if (adminActivoRef.current || localStorage.getItem('sesion_admin') === 'true') {
          return
        }
        const nuevoEstado = e.newValue === 'true'
        setGraduadoActivo(nuevoEstado)
        if (!nuevoEstado) setGraduadoUsuario(null)
      }
      if (e.key === 'admin_user') {
        setAdminUser(e.newValue ? JSON.parse(e.newValue) : { nombre: '', correo: '' })
      }
      if (e.key === 'graduado_usuario') {
        // Si esta pestaña tiene sesión de admin activa, ignoramos
        if (adminActivoRef.current || localStorage.getItem('sesion_admin') === 'true') {
          return
        }
        setGraduadoUsuario(e.newValue ? JSON.parse(e.newValue) : null)
      }
      if (e.key === 'mostrar_presentacion_inicial') {
        const mostrar = e.newValue !== 'false'
        setMostrarPresentacionInicial(mostrar)
        if (!mostrar) setVistaLogin('admin')
      }
    }
    window.addEventListener('storage', sincronizarPestanas)
    return () => window.removeEventListener('storage', sincronizarPestanas)
  }, [])

  useEffect(() => {
    const aplicarPresentacion = (evento) => {
      const mostrar = evento.detail?.mostrar !== false
      setMostrarPresentacionInicial(mostrar)
      if (!mostrar) setVistaLogin('admin')
    }
    window.addEventListener('sigic-presentacion-cambiada', aplicarPresentacion)
    return () => window.removeEventListener('sigic-presentacion-cambiada', aplicarPresentacion)
  }, [])

  return { adminActivoRef, graduadoActivoRef }
}
