import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { personas } from '../datos/enviar'

/** «Le llega a N personas», con la lista para revisar. */
export function ResumenDestinatarios({ destinatarios, icono: Icono }) {
  const [abierto, setAbierto] = useState(false)
  const { lista, sinCorreo, cargando, error } = destinatarios
  if (cargando) return <Cargando texto="Contando…" enLinea className="text-sm" />
  if (error) return <p role="alert" className="rounded-xl bg-peligro-suave p-3 text-sm font-bold text-peligro">{error}</p>
  return (
    <div className="rounded-xl bg-fondo p-3">
      <button type="button" onClick={() => setAbierto(!abierto)} disabled={!lista.length} aria-expanded={abierto}
        className="flex w-full cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-default">
        <span className="flex items-center gap-2 text-sm font-bold text-texto">
          <Icono size={16} className="text-acento" aria-hidden="true" />
          {lista.length ? `Le llega a ${personas(lista.length)}` : 'Todavía no hay nadie elegido'}
        </span>
        {lista.length > 0 && <span className="flex items-center gap-1 text-xs font-bold text-acento">{abierto ? 'Ocultar' : 'Ver quiénes'} <ChevronDown size={14} className={abierto ? 'rotate-180' : ''} /></span>}
      </button>
      {sinCorreo > 0 && <p className="mt-1 text-xs text-apagado">{personas(sinCorreo)} del grupo no {sinCorreo === 1 ? 'tiene' : 'tienen'} correo y no {sinCorreo === 1 ? 'lo va' : 'lo van'} a recibir.</p>}
      {abierto && (
        <ul className="mt-3 max-h-60 divide-y divide-borde overflow-y-auto rounded-lg border border-borde bg-superficie">
          {lista.map((d) => (
            <li key={`${d.tipo}-${d.id}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <span className="min-w-0 truncate font-semibold text-texto">{d.nombre}</span>
              <span className="shrink-0 truncate text-xs text-apagado">{d.correo}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
