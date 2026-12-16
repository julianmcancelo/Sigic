'use client'

import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { unirClases } from '@/compartido/diseno/tokens'

const ANCHOS = { chico: 'max-w-md', mediano: 'max-w-xl', grande: 'max-w-3xl' }

/**
 * Base de todos los modales: fondo oscurecido, cierre con Escape o tocando
 * afuera, foco inicial dentro del modal y pie de acciones opcional.
 */
export function Modal({ abierto, alCerrar, titulo, descripcion, acciones, ancho = 'mediano', children }) {
  const idTitulo = useId()
  const caja = useRef(null)

  useEffect(() => {
    if (!abierto) return
    const alPresionar = (e) => e.key === 'Escape' && alCerrar?.()
    document.addEventListener('keydown', alPresionar)
    caja.current?.focus()
    return () => document.removeEventListener('keydown', alPresionar)
  }, [abierto, alCerrar])

  if (!abierto) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && alCerrar?.()}>
      <div
        ref={caja}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titulo ? idTitulo : undefined}
        className={unirClases('w-full max-h-[90dvh] overflow-y-auto rounded-tarjeta border border-borde bg-superficie text-texto shadow-2xl outline-none', ANCHOS[ancho] || ANCHOS.mediano)}
      >
        <header className="flex items-start justify-between gap-4 border-b border-borde px-6 py-4">
          <div>
            {titulo && <h2 id={idTitulo} className="text-lg font-black tracking-tight">{titulo}</h2>}
            {descripcion && <p className="mt-0.5 text-sm text-apagado">{descripcion}</p>}
          </div>
          <button type="button" onClick={alCerrar} aria-label="Cerrar" className="grid h-8 w-8 place-items-center rounded-lg text-apagado hover:bg-entrada hover:text-texto cursor-pointer">
            <X size={18} />
          </button>
        </header>
        <div className="px-6 py-5">{children}</div>
        {acciones && <footer className="flex flex-wrap justify-end gap-2 border-t border-borde px-6 py-4">{acciones}</footer>}
      </div>
    </div>
  )
}
