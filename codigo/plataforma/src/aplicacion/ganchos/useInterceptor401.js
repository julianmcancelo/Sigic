'use client'
import { useEffect, useRef } from 'react'
import { obtenerTokenSesion } from '@/cliente/api/base'

/**
 * Interceptor global de `fetch`: si el servidor responde 401 o 403 con una
 * sesión guardada, avisa con el evento `sigic-desautorizado` y se cierra la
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

        const response = await originalFetch(...args)
        
        const esRutaAuth = url.includes('/verificar-otp') || 
                           url.includes('/auth/') || 
                           url.includes('/egresados/token/') ||
                           url.includes('/solicitar-otp')

        const token = obtenerTokenSesion()

        if (token && (response.status === 401 || response.status === 403) && !esRutaAuth) {
          // No cerrar la sesión si el admin está en modo preview del egresado
          const esAdminPreview = sessionStorage.getItem('sigic_admin_preview') === '1'
          if (!esAdminPreview) {
            window.dispatchEvent(new CustomEvent('sigic-desautorizado'))
          }
        }
        return response;
      }
    }

    const manejarDesautorizado = () => {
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
