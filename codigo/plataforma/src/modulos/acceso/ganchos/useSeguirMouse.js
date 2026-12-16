import { useState } from 'react'

/** Posición del mouse de -1 a 1 en cada eje, para mover suavemente el fondo. */
export function useSeguirMouse() {
  const [posicion, setPosicion] = useState({ x: 0, y: 0 })
  const alMover = (evento) => setPosicion({
    x: (evento.clientX / window.innerWidth - 0.5) * 2,
    y: (evento.clientY / window.innerHeight - 0.5) * 2,
  })
  return { posicion, alMover }
}
