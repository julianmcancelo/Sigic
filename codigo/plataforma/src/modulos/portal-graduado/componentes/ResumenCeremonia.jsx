import { CalendarDays, GraduationCap, MapPin, ScrollText } from 'lucide-react'
import { FORMULAS_JURAMENTO } from '@/compartido/componentes/SeccionJuramento'

/** Cuatro datos rápidos: fecha, lugar, juramento y padrinos. */
export function ResumenCeremonia({ fechaCeremonia, lugarCeremonia, formulaJuramento, cantidadPadrinos }) {
  const datos = [
    { titulo: 'Fecha', valor: fechaCeremonia, icono: CalendarDays },
    { titulo: 'Lugar', valor: lugarCeremonia, icono: MapPin },
    { titulo: 'Juramento', valor: FORMULAS_JURAMENTO[formulaJuramento]?.etiquetaCorta || 'Por la Patria', icono: ScrollText },
    { titulo: 'Padrinos', valor: cantidadPadrinos > 0 ? `${cantidadPadrinos}/3 asignados` : 'Sin asignar', icono: GraduationCap },
  ]
  return (
    <dl className="m-0 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {datos.map(({ titulo, valor, icono: Icono }) => (
        <div key={titulo} className="rounded-2xl border border-borde bg-superficie p-3 sm:p-4">
          <dt className="text-xs font-bold text-apagado">{titulo}</dt>
          <dd className="m-0 mt-1 flex items-center gap-1.5 text-sm font-bold text-texto">
            <Icono size={14} className="shrink-0 text-acento" aria-hidden="true" />
            <span className="truncate">{valor}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
