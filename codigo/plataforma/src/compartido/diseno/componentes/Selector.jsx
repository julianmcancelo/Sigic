'use client'

import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import { Campo, CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { unirClases } from '@/compartido/diseno/tokens'

/**
 * Lista desplegable. opciones: [{ valor, texto }] o lista de textos.
 * Acepta las props de <select> (value, onChange, disabled…).
 */
export function Selector({ etiqueta, ayuda, error, opciones = [], placeholder, className = '', id, ...resto }) {
  const idAuto = useId()
  const idCampo = id || idAuto
  const normalizadas = opciones.map((o) => (typeof o === 'object' ? o : { valor: o, texto: o }))
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda} error={error} id={idCampo} className={className}>
      <div className="relative">
        <select id={idCampo} className={unirClases(CLASES_CONTROL, 'appearance-none pr-9 cursor-pointer', error && 'border-peligro')} {...resto}>
          {placeholder && <option value="">{placeholder}</option>}
          {normalizadas.map((o) => (
            <option key={o.valor} value={o.valor}>{o.texto}</option>
          ))}
        </select>
        <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-tenue" />
      </div>
    </Campo>
  )
}
