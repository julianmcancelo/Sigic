import { CalendarDays, GraduationCap, History, MapPin } from 'lucide-react'
import { estadoParticipacion, fechaLegible } from '@/modulos/portal-graduado/datos/participacion'

/** Una ceremonia del historial del graduado. */
export function TarjetaParticipacion({ registro, seleccionada }) {
  const estado = estadoParticipacion(registro)
  return (
    <article className={`relative overflow-hidden rounded-3xl border bg-superficie p-5 shadow-sm ${seleccionada ? 'border-acento ring-4 ring-acento/15' : 'border-borde'}`}>
      {seleccionada && <span className="absolute right-4 top-4 rounded-full bg-primario px-2.5 py-1 text-[10px] font-bold text-sobre-primario">Seleccionada</span>}
      <div className="mb-4 flex items-start gap-3 pr-24">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-suave text-acento">
          <GraduationCap size={21} />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-black leading-snug text-texto">{registro.ceremonia_nombre || 'Ceremonia de colación'}</h3>
          <p className="mt-1 text-xs font-bold text-acento">{registro.carrera || 'Carrera no informada'}</p>
        </div>
      </div>

      <div className="grid gap-2 text-xs text-apagado sm:grid-cols-2">
        <p className="flex items-center gap-2"><CalendarDays size={13} className="text-tenue" /> {fechaLegible(registro.ceremonia_fecha)}</p>
        <p className="flex items-center gap-2"><MapPin size={13} className="text-tenue" /> {registro.ceremonia_lugar || 'Sede Beltrán'}</p>
        <p className="flex items-center gap-2"><History size={13} className="text-tenue" /> Legajo {registro.legajo || '—'}</p>
        <p className="text-tenue">Cohorte {registro.anio_inscripcion || '—'}</p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-borde pt-4">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${estado.clases}`}>
          <estado.Icono size={13} /> {estado.texto}
        </span>
        {registro.promedio && <span className="text-xs font-bold text-tenue">Promedio {registro.promedio}</span>}
      </div>
    </article>
  )
}

/** Todas las participaciones, en grilla. */
export function ListaHistorialGraduado({ historial = [], actualId }) {
  if (!historial.length) {
    return <p className="rounded-2xl border border-borde bg-superficie p-6 text-sm text-apagado">No hay otras participaciones registradas.</p>
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {historial.map((registro) => (
        <TarjetaParticipacion key={registro.id} registro={registro} seleccionada={String(registro.id) === String(actualId)} />
      ))}
    </div>
  )
}
