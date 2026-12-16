'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const SEPARACION = 6
const MARGEN = 8

/**
 * Menú que se abre al tocar un botón. El panel se dibuja fuera de la tabla o tarjeta
 * (en el <body>, con posición fija), así nunca lo corta un `overflow`. Se abre hacia abajo
 * y, si no entra, hacia arriba. Se cierra con Escape, al tocar afuera, al elegir una opción
 * o al mover la pantalla.
 *
 * boton: (props) => nodo, recibe { abierto, alternar, ref, ariaProps }.
 * children: las opciones; recibe cerrar() si es una función.
 */
export function MenuDesplegable({ boton, ancho = 240, alinear = 'derecha', children, etiqueta = 'Más opciones' }) {
  const [abierto, setAbierto] = useState(false)
  const [estilo, setEstilo] = useState(null)
  const refBoton = useRef(null)
  const refPanel = useRef(null)

  const cerrar = useCallback(() => { setAbierto(false); setEstilo(null) }, [])

  const colocar = useCallback(() => {
    const b = refBoton.current
    const p = refPanel.current
    if (!b || !p) return
    const r = b.getBoundingClientRect()
    const alto = p.offsetHeight
    const hayLugarAbajo = r.bottom + SEPARACION + alto <= window.innerHeight - MARGEN
    const hayLugarArriba = r.top - SEPARACION - alto >= MARGEN
    const haciaArriba = !hayLugarAbajo && hayLugarArriba
    let top = haciaArriba ? r.top - SEPARACION - alto : r.bottom + SEPARACION
    top = Math.max(MARGEN, Math.min(top, window.innerHeight - alto - MARGEN))
    let left = alinear === 'derecha' ? r.right - ancho : r.left
    left = Math.max(MARGEN, Math.min(left, window.innerWidth - ancho - MARGEN))
    setEstilo({ top, left, width: ancho })
  }, [alinear, ancho])

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- se mide el panel ya dibujado para ubicarlo
    if (abierto) colocar()
  }, [abierto, colocar])

  useEffect(() => {
    if (!abierto) return
    const alTocar = (e) => {
      if (refPanel.current?.contains(e.target) || refBoton.current?.contains(e.target)) return
      cerrar()
    }
    const alTecla = (e) => { if (e.key === 'Escape') { cerrar(); refBoton.current?.focus() } }
    window.addEventListener('mousedown', alTocar)
    window.addEventListener('keydown', alTecla)
    window.addEventListener('resize', cerrar)
    window.addEventListener('scroll', cerrar, true)
    return () => {
      window.removeEventListener('mousedown', alTocar)
      window.removeEventListener('keydown', alTecla)
      window.removeEventListener('resize', cerrar)
      window.removeEventListener('scroll', cerrar, true)
    }
  }, [abierto, cerrar])

  return (
    <>
      {boton({
        abierto,
        alternar: () => (abierto ? cerrar() : setAbierto(true)),
        ref: refBoton,
        ariaProps: { 'aria-haspopup': 'menu', 'aria-expanded': abierto, 'aria-label': etiqueta },
      })}
      {abierto && typeof document !== 'undefined' && createPortal(
        <div
          ref={refPanel}
          role="menu"
          style={estilo ? { position: 'fixed', ...estilo } : { position: 'fixed', top: 0, left: 0, width: ancho, visibility: 'hidden' }}
          onClick={(e) => { if (e.target.closest('button, a')) cerrar() }}
          className="z-[100] max-h-[calc(100dvh-16px)] overflow-y-auto rounded-xl border border-borde bg-superficie p-1 text-left shadow-xl"
        >
          {typeof children === 'function' ? children(cerrar) : children}
        </div>,
        document.body
      )}
    </>
  )
}
