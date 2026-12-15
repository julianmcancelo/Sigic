'use client'

import { useId } from 'react'
import { unirClases } from '@/compartido/diseno/tokens'

export const CLASES_CONTROL =
  'w-full h-10 rounded-control border border-borde bg-entrada px-3 text-sm text-texto placeholder:text-tenue ' +
  'focus:outline-none focus:ring-2 focus:ring-acento/50 focus:border-acento disabled:opacity-60'

/** Envoltorio común de etiqueta, ayuda y error para cualquier control. */
export function Campo({ etiqueta, ayuda, error, id, children, className = '' }) {
  return (
    <div className={unirClases('space-y-1.5', className)}>
      {etiqueta && <label htmlFor={id} className="block text-xs font-bold text-texto-secundario">{etiqueta}</label>}
      {children}
      {error ? <p className="text-xs font-semibold text-peligro">{error}</p> : ayuda && <p className="text-xs text-apagado">{ayuda}</p>}
    </div>
  )
}

/** Campo de texto con etiqueta. Acepta todas las props de <input>. icono: lucide-react. */
export function CampoTexto({ etiqueta, ayuda, error, icono: Icono = null, className = '', id, ...resto }) {
  const idAuto = useId()
  const idCampo = id || idAuto
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error} id={idCampo} className={className}>
      <div className="relative">
        {Icono && <Icono size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-tenue" />}
        <input
          id={idCampo}
          aria-invalid={Boolean(error)}
          className={unirClases(CLASES_CONTROL, Icono && 'pl-9', error && 'border-peligro')}
          {...resto}
        />
      </div>
    </Campo>
  )
}
