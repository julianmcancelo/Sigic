import { Activity, Users } from 'lucide-react'
import { aforoTotal } from '@/modulos/ingreso/datos/constantes'

/**
 * Tarjetas de aforo y estado, más el registro de actividad en puerta.
 * El registro todavía no tiene una fuente de datos (ver BITACORA entrada 6).
 */
export function VistaMonitor({ stats, totalTerminales, enLinea, pendientes }) {
  return (
    <main className="mx-auto my-6 max-w-7xl space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <Indicador titulo="Aforo presente" valor={stats?.presentes || 0} detalle={`/ ${aforoTotal(stats)}`} color="text-exito" pie="Graduados e invitados dentro del recinto" />
        <Indicador titulo="Graduados presentes" valor={stats?.egresadosPresentes || stats?.presentes || 0} detalle={`/ ${stats?.totalEgresados || '—'}`} color="text-acento" pie="Titulares acreditados para entrega" />
        <Indicador titulo="Terminales móviles" valor={totalTerminales} detalle="celular(es)" color="text-indigo-500" pie="Equipos de portería sincronizando" />
        <Indicador
          titulo="Estado del padrón"
          valor={<span className="text-xl">{enLinea ? 'Online (En Línea)' : 'Offline (Local)'}</span>}
          color={enLinea ? 'text-exito' : 'text-alerta'}
          pie={pendientes > 0 ? `${pendientes} en cola offline` : 'Base de datos sincronizada'}
        />
      </div>

      <section className="space-y-4 rounded-3xl border border-borde bg-superficie p-6 shadow-xs">
        <div className="flex items-center justify-between border-b border-borde pb-3">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-acento" />
            <h3 className="text-sm font-black text-texto">Registro de Actividad en Puerta</h3>
          </div>
          <span className="text-xs font-semibold text-apagado">Mostrando últimos 0 accesos</span>
        </div>
        <div className="space-y-2 py-12 text-center text-apagado">
          <Users size={32} className="mx-auto text-tenue" />
          <p className="text-xs font-medium">Aún no se registraron ingresos en esta sesión.</p>
          <p className="text-[11px] text-tenue">A medida que la app Flutter o el puesto de mesa acredite, aparecerán aquí al instante.</p>
        </div>
      </section>
    </main>
  )
}

function Indicador({ titulo, valor, detalle, color, pie }) {
  return (
    <div className="rounded-2xl border border-borde bg-superficie p-5 shadow-xs">
      <span className="mb-1 block text-[10px] font-black uppercase tracking-wider text-apagado">{titulo}</span>
      <div className="flex items-baseline gap-2">
        <span className={`text-3xl font-black ${color}`}>{valor}</span>
        {detalle && <span className="text-xs font-bold text-apagado">{detalle}</span>}
      </div>
      <p className="mt-2 text-[11px] font-medium text-apagado">{pie}</p>
    </div>
  )
}
