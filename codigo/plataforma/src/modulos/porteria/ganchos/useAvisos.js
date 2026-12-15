import { useState } from 'react'

/** Mensajes de error y de éxito de la pantalla. El de éxito se cierra solo. */
export function useAvisos() {
  const [error, setError] = useState(null)
  const [exito, setExito] = useState(null)
  return {
    error,
    exito,
    mostrarError: (texto) => setError(texto),
    mostrarExito: (texto, milisegundos = 3500) => {
      setExito(texto)
      setTimeout(() => setExito(null), milisegundos)
    },
    limpiar: () => { setError(null); setExito(null) },
    cerrarError: () => setError(null),
    cerrarExito: () => setExito(null),
  }
}
