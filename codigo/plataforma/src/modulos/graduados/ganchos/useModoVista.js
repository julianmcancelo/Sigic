import { useState } from 'react'

const CLAVE = 'sigic_vista_graduados'

/** Vista del padrón ('tarjetas' o 'lista'), recordada en localStorage. */
export function useModoVista() {
  const [modoVista, setModoVista] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem(CLAVE) || 'tarjetas' : 'tarjetas',
  )

  function cambiarModoVista(nuevoModo) {
    setModoVista(nuevoModo)
    if (typeof window !== 'undefined') localStorage.setItem(CLAVE, nuevoModo)
  }

  return [modoVista, cambiarModoVista]
}
