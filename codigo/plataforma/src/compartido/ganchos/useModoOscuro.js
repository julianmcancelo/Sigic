'use client'

import { useEffect, useState } from 'react'

const estaOscuro = () =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

/**
 * Indica si la interfaz está en modo oscuro (clase `dark` en <html>)
 * y se actualiza cuando el usuario cambia el tema.
 * (React exige el prefijo `use` en los ganchos; es la única excepción al español.)
 */
export function useModoOscuro() {
  const [oscuro, setOscuro] = useState(estaOscuro)

  useEffect(() => {
    if (typeof document === 'undefined') return
    const sincronizar = () => setOscuro(estaOscuro())
    const observador = new MutationObserver(sincronizar)
    observador.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observador.disconnect()
  }, [])

  return oscuro
}
