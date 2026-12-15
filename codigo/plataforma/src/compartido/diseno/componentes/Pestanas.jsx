'use client'

import { unirClases } from '@/compartido/diseno/tokens'

/**
 * Pestañas controladas. pestanas: [{ id, texto, icono?, contador? }].
 * activa: id de la pestaña elegida. alCambiar(id).
 */
export function Pestanas({ pestanas = [], activa, alCambiar, className = '' }) {
  return (
    <div role="tablist" className={unirClases('inline-flex flex-wrap gap-1 rounded-control border border-borde bg-entrada p-1', className)}>
      {pestanas.map(({ id, texto, icono: Icono, contador }) => {
        const elegida = id === activa
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={elegida}
            onClick={() => alCambiar?.(id)}
            className={unirClases(
              'inline-flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-sm font-bold transition cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acento/60',
              elegida ? 'bg-superficie text-texto shadow-tarjeta' : 'text-apagado hover:text-texto',
            )}
          >
            {Icono && <Icono size={15} aria-hidden="true" />}
            {texto}
            {contador != null && <span className="rounded-full bg-suave px-1.5 text-[11px] font-extrabold text-acento tabular-nums">{contador}</span>}
          </button>
        )
      })}
    </div>
  )
}
