'use client'
import { useEffect, useRef } from 'react'
import { obtenerTokenSesion } from '@/cliente/api/base'

/**
 * Interceptor global de `fetch`: si el servidor responde 401 (sesión vencida o
 * revocada) a un pedido hecho con la sesión guardada, avisa con el evento `sigic-desautorizado` y se cierra la
 * sesión que esté abierta. Se registra una sola vez; usa siempre la última
 * versión de las funciones de cierre.
 */
export function useInterceptor401({ adminActivoRef, graduadoActivoRef, cerrarSesionAdmin, cerrarSesionGraduado }) {
  const cierresRef = useRef({ cerrarSesionAdmin, cerrarSesionGraduado })
  useEffect(() => {
    cierresRef.current = { cerrarSesionAdmin, cerrarSesionGraduado }
  })

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.__fetch_interceptado) {
      window.__fetch_interceptado = true
      const originalFetch = window.fetch
      window.fetch = async function (...args) {
        const urlParam = args[0]
        let url = ''
        if (typeof urlParam === 'string') {
          url = urlParam
        } else if (urlParam && typeof urlParam === 'object') {
          url = urlParam.url || ''
        }

        // Token con el que sale ESTE pedido (cabecera explícita o el guardado en este momento).
        const cabeceraEnviada = (args[1] && args[1].headers && (args[1].headers.Authorization || args[1].headers.authorization)) || ''
        const tokenEnviado = cabeceraEnviada.startsWith('Bearer ') ? cabeceraEnviada.slice(7) : obtenerTokenSesion()

        const response = await originalFetch(...args)

        const esRutaAuth = url.includes('/verificar-otp') || 
                           url.includes('/auth/') || 
                           url.includes('/egresados/token/') ||
                           url.includes('/solicitar-otp')

        const token = obtenerTokenSesion()

        // Sólo cuenta el 401 de la sesión que sigue vigente: si el pedido salió con un token viejo
        // y ya hay otro (por ejemplo, recién se volvió a ingresar), se ignora. Si no, el cierre de
        // sesión invalida también la sesión nueva y la app entra en un bucle.
        const esDeLaSesionActual = Boolean(tokenEnviado) && tokenEnviado === token
        if (token && esDeLaSesionActual && response.status === 401 && !esRutaAuth) {
          // No cerrar la sesión si el admin está en modo preview del egresado
          const esAdminPreview = sessionStorage.getItem('sigic_admin_preview') === '1'
          if (!esAdminPreview) {
            window.dispatchEvent(new CustomEvent('sigic-desautorizado'))
          }
        }
        return response;
      }
    }

    let cerrando = false
    const manejarDesautorizado = () => {
      if (cerrando) return
      cerrando = true
      setTimeout(() => { cerrando = false }, 3000)
      console.warn('La sesión expiró o ya no tiene autorización. Cerrando el acceso actual...')
      if (adminActivoRef.current) cierresRef.current.cerrarSesionAdmin()
      if (graduadoActivoRef.current) cierresRef.current.cerrarSesionGraduado()
    }


    window.addEventListener('sigic-desautorizado', manejarDesautorizado)
    return () => {
      window.removeEventListener('sigic-desautorizado', manejarDesautorizado)
    }
  }, [])
}
