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
    <dl className="portal-entra portal-entra-3 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
      {datos.map(({ titulo, valor, icono: Icono }) => (
        <div key={titulo} className="portal-tarjeta portal-tarjeta-chica flex items-center gap-3 p-3 sm:p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-suave text-acento">
            <Icono size={17} aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <dt className="text-[11px] font-semibold text-apagado">{titulo}</dt>
            <dd className="m-0 truncate text-sm font-bold text-texto">{valor}</dd>
          </span>
        </div>
      ))}
    </dl>
  )
}
