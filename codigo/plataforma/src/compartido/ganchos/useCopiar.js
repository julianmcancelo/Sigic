import { useState } from 'react'

/** Copia texto al portapapeles y recuerda durante 2 s qué se copió. */
export function useCopiar() {
  const [copiado, setCopiado] = useState(null)
  function copiar(texto, clave) {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return
    navigator.clipboard.writeText(texto)
    setCopiado(clave)
    setTimeout(() => setCopiado((actual) => (actual === clave ? null : actual)), 2000)
  }
  return [copiado, copiar]
}
