import { Inbox } from 'lucide-react'
import { unirClases } from '@/compartido/diseno/tokens'

/** Mensaje para listas vacías, con una acción opcional debajo. */
export function EstadoVacio({ titulo = 'Todavía no hay nada acá.', descripcion, icono: Icono = Inbox, accion, className = '' }) {
  return (
    <div className={unirClases('flex flex-col items-center justify-center rounded-tarjeta border border-dashed border-borde bg-entrada px-6 py-12 text-center', className)}>
      <span className="grid h-12 w-12 place-items-center rounded-full bg-suave text-acento">
        <Icono size={22} aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-bold text-texto">{titulo}</p>
      {descripcion && <p className="mt-1 max-w-sm text-sm text-apagado">{descripcion}</p>}
      {accion && <div className="mt-5">{accion}</div>}
    </div>
  )
}
