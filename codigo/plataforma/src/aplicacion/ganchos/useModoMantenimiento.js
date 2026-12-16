'use client'
import { useState, useEffect } from 'react'

/**
 * Modo mantenimiento: arranca con lo guardado en el navegador y se mantiene
 * al día cuando el manual o los Ajustes lo cambian.
 */
export function useModoMantenimiento() {
  const [enMantenimiento, setEnMantenimiento] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('modo_mantenimiento') === 'true'
    }
    return false
  })

  useEffect(() => {
    const sincronizar = (evento) => {
      if (evento && typeof evento.detail === 'boolean') {
        setEnMantenimiento(evento.detail)
      } else if (typeof window !== 'undefined') {
        setEnMantenimiento(localStorage.getItem('modo_mantenimiento') === 'true')
      }
    }

    window.addEventListener('sigic-mantenimiento-cambiado', sincronizar)
    window.addEventListener('storage', sincronizar)
    return () => {
      window.removeEventListener('sigic-mantenimiento-cambiado', sincronizar)
      window.removeEventListener('storage', sincronizar)
    }
  }, [])

  return [enMantenimiento, setEnMantenimiento]
}
