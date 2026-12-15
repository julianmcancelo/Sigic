'use client'

import { useState } from 'react'
import { ImageOff, ZoomIn } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'

/**
 * Captura del sistema con su título. Tocándola se ve grande.
 * Si la imagen no existe, prueba la siguiente fuente y al final muestra un aviso.
 */
export function ImagenManual({ src, titulo, descripcion, movil = false }) {
  const fuentes = Array.isArray(src) ? src : [src]
  const [indice, setIndice] = useState(0)
  const [ampliada, setAmpliada] = useState(false)
  const actual = fuentes[indice]

  return (
    <figure className="m-0 flex flex-col gap-2">
      {actual ? (
        <button
          type="button"
          onClick={() => setAmpliada(true)}
          className="group relative block overflow-hidden rounded-xl border border-borde bg-fondo focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sg-acento)]"
          aria-label={`Ver más grande: ${titulo}`}
        >
          <img
            src={actual}
            alt={titulo}
            loading="lazy"
            onError={() => setIndice((i) => i + 1)}
            className={movil ? 'mx-auto max-h-80 w-auto object-contain' : 'max-h-72 w-full object-cover object-top'}
          />
          <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-xs font-bold text-white">
            <ZoomIn size={13} aria-hidden="true" /> Ver grande
          </span>
        </button>
      ) : (
        <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-borde bg-fondo text-apagado">
          <ImageOff size={22} aria-hidden="true" />
          <span className="text-sm">Imagen no disponible</span>
        </div>
      )}
      <figcaption className="text-sm">
        <span className="font-bold text-texto">{titulo}.</span>{' '}
        <span className="text-apagado">{descripcion}</span>
      </figcaption>

      <Modal abierto={ampliada} alCerrar={() => setAmpliada(false)} titulo={titulo} descripcion={descripcion} ancho="grande">
        <img src={actual} alt={titulo} className="mx-auto max-h-[70dvh] w-auto rounded-lg object-contain" />
      </Modal>
    </figure>
  )
}
