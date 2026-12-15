import { Armchair, CheckCircle2, Layers, UserCheck, Users } from 'lucide-react'

/** Cinco números del anfiteatro: capacidad, ubicados y libres. totales: resumen() de datos/padron.js. */
export function IndicadoresButacas({ totales }) {
  const tarjetas = [
    { titulo: 'Capacidad', valor: `${totales.capacidad} butacas`, icono: Layers, color: 'text-texto-secundario', fondo: 'bg-entrada' },
    { titulo: 'Graduados', valor: totales.graduadosUbicados, extra: `/ ${totales.graduados}`, icono: UserCheck, color: 'text-acento', fondo: 'bg-suave' },
    { titulo: 'Acompañantes', valor: totales.invitadosUbicados, extra: `/ ${totales.invitados}`, icono: Users, color: 'text-alerta', fondo: 'bg-alerta-suave' },
    { titulo: 'Ocupadas', valor: `${totales.ocupadas} asientos`, icono: Armchair, color: 'text-indigo-500', fondo: 'bg-indigo-500/10' },
    { titulo: 'Disponibles', valor: `${totales.libres} libres`, icono: CheckCircle2, color: 'text-exito', fondo: 'bg-exito-suave' },
  ]
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
      {tarjetas.map(({ titulo, valor, extra, icono: Icono, color, fondo }, i) => (
        <div key={titulo} className={`flex items-center gap-2.5 rounded-xl border border-borde bg-superficie p-3 ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}>
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${fondo} ${color}`}><Icono size={16} /></div>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-black uppercase tracking-wider text-apagado">{titulo}</p>
            <p className="truncate text-sm font-black leading-tight text-texto">
              {valor} {extra && <span className="text-[10px] font-bold text-tenue">{extra}</span>}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}
