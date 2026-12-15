import { Users, CheckCircle2, KeyRound, Smartphone } from 'lucide-react'

/**
 * Cuatro tarjetas de resumen. Tocar una lleva a la pestaña y al filtro que la
 * explica. activa: clave de la tarjeta que coincide con la vista actual.
 */
export function MetricasPorteria({ visible, activa, totales, alElegir }) {
  const tarjetas = [
    { clave: 'todos', titulo: 'Total Personal', valor: totales.personal, pie: 'Operadores y gestión', icono: Users, color: 'text-acento', fondo: 'bg-suave' },
    { clave: 'activos', titulo: 'Cuentas Activas', valor: totales.activos, pie: 'Habilitados para operar', icono: CheckCircle2, color: 'text-exito', fondo: 'bg-exito-suave' },
    { clave: 'sin-acceso', titulo: 'Sin Permiso', valor: totales.sinPermiso, pie: 'En ceremonia activa', icono: KeyRound, color: 'text-alerta', fondo: 'bg-alerta-suave' },
    { clave: 'dispositivos', titulo: 'Terminales Móviles', valor: totales.dispositivosEnLinea, extra: `/ ${totales.dispositivos} tot.`, pie: 'Enlazados a la app Flutter', icono: Smartphone, color: 'text-indigo-500', fondo: 'bg-indigo-500/10' },
  ]
  return (
    <div className={`overflow-hidden transition-all duration-300 ease-in-out ${visible ? 'max-h-[500px] opacity-100' : 'pointer-events-none max-h-0 opacity-0'}`}>
      <div className="grid grid-cols-2 gap-3.5 pt-0.5 lg:grid-cols-4">
        {tarjetas.map(({ clave, titulo, valor, extra, pie, icono: Icono, color, fondo }) => (
          <button
            key={clave}
            type="button"
            onClick={() => alElegir(clave)}
            aria-pressed={activa === clave}
            className={`group flex flex-col justify-between rounded-2xl border bg-superficie p-4 text-left transition-all active:scale-[0.99] cursor-pointer ${
              activa === clave ? 'border-acento ring-1 ring-acento/20' : 'border-borde hover:border-acento/40'
            }`}
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-apagado">{titulo}</span>
              <div className={`flex h-8 w-8 items-center justify-center rounded-xl transition-transform group-hover:scale-110 ${fondo} ${color}`}><Icono size={16} /></div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xl font-black tracking-tight sm:text-2xl ${clave === 'todos' ? 'text-texto' : color}`}>{valor}</span>
                {extra && <span className="text-xs font-bold text-tenue">{extra}</span>}
              </div>
              <p className="mt-0.5 text-[11px] font-semibold text-apagado">{pie}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
