import { CalendarDays, MapPin } from 'lucide-react'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { faseDeCeremonia, formatearFecha } from '../datos/fase'

/** La ceremonia activa y cuánta gente ya entró, con una barra de avance. */
export function BannerCeremonia({ ceremonia, entraron, total, porcentaje }) {
  const fase = faseDeCeremonia(ceremonia.fecha)
  const avance = Math.min(100, Math.max(0, Number(porcentaje) || 0))
  return (
    <Tarjeta>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Insignia tono={fase.tono}>{fase.etiqueta}</Insignia>
          <h3 className="mt-2 text-2xl font-black tracking-tight text-texto">{ceremonia.nombre}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-texto-secundario">
            <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} className="text-acento" aria-hidden="true" /> {formatearFecha(ceremonia.fecha)}</span>
            <span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-acento" aria-hidden="true" /> {ceremonia.lugar || 'Lugar a definir'}</span>
          </p>
        </div>
        <div className="text-right">
          <p className="m-0 text-4xl font-black tabular-nums text-texto">{entraron}</p>
          <p className="m-0 text-sm text-apagado">personas ya entraron</p>
        </div>
      </div>
      <div className="mt-5">
        <div className="mb-1.5 flex justify-between text-sm font-bold text-texto-secundario">
          <span>{entraron} de {total} personas</span>
          <span>{avance}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-pista" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance} aria-label="Personas que ya entraron">
          <div className="h-full rounded-full bg-primario transition-all duration-700" style={{ width: `${avance}%` }} />
        </div>
      </div>
    </Tarjeta>
  )
}
