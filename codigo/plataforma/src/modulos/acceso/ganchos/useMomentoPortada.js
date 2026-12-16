'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

const DURACION_BORRADO = 700

/** La pantalla se dibuja sólo en el navegador (sin SSR), así que se puede leer la preferencia al arrancar. */
const pideSinMovimiento = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/**
 * En qué momento está la portada: «presentacion» (el título con la goma), «saliendo»
 * (la presentación se borra) o «bienvenida» (la bienvenida a la versión 1.0).
 * Con «reducir movimiento» activado en el equipo se muestra la bienvenida directamente.
 */
export function useMomentoPortada() {
  const [sinMovimiento] = useState(pideSinMovimiento)
  const [momento, setMomento] = useState(() => (pideSinMovimiento() ? 'bienvenida' : 'presentacion'))
  const [pasada, setPasada] = useState(0)
  const temporizador = useRef(null)

  useEffect(() => () => clearTimeout(temporizador.current), [])

  const terminarPresentacion = useCallback(() => {
    setMomento('saliendo')
    temporizador.current = setTimeout(() => setMomento('bienvenida'), DURACION_BORRADO)
  }, [])

  const repetir = useCallback(() => {
    clearTimeout(temporizador.current)
    setPasada((n) => n + 1)
    setMomento('presentacion')
  }, [])

  return { momento, pasada, sinMovimiento, terminarPresentacion, repetir }
}
