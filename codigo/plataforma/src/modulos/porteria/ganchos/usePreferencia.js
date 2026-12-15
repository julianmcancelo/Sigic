import { useState } from 'react'

/** Valor sí/no recordado en localStorage con la clave dada. */
export function usePreferencia(clave, valorInicial) {
  const [valor, setValor] = useState(() => {
    if (typeof window === 'undefined') return valorInicial
    const guardado = localStorage.getItem(clave)
    return guardado === null ? valorInicial : guardado === 'true'
  })
  function alternar() {
    const nuevo = !valor
    setValor(nuevo)
    if (typeof window !== 'undefined') localStorage.setItem(clave, String(nuevo))
  }
  return [valor, alternar]
}
