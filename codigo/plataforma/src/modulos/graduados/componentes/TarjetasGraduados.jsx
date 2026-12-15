import { Award, Mail } from 'lucide-react'
import { esRechazado, siguientePaso } from '@/modulos/graduados/datos/estados'
import { Avatar } from './Avatar'
import { InsigniaEstado } from './InsigniaEstado'
import { Acompanantes } from './Acompanantes'
import { BotonesGraduado } from './BotonesGraduado'
import { MenuAccionesGraduado } from './MenuAccionesGraduado'

/**
 * Vista en cuadrícula del padrón: una tarjeta por graduado.
 * acciones: { editar, asignar, verificar, enlace, credencial, eliminar }.
 */
export function TarjetasGraduados({ graduados, invitadosDe, acciones, verificando, columnasAnchas = true }) {
  return (
    <div className={`grid grid-cols-1 gap-4 ${columnasAnchas ? 'md:grid-cols-2 xl:grid-cols-3' : 'md:grid-cols-2'}`}>
      {graduados.map((graduado) => (
        <TarjetaGraduado
          key={graduado.id}
          graduado={graduado}
          invitados={invitadosDe(graduado.id)}
          acciones={acciones}
          verificando={verificando}
        />
      ))}
    </div>
  )
}

function TarjetaGraduado({ graduado, invitados, acciones, verificando }) {
  const rechazado = esRechazado(graduado)
  return (
    <article className={`group relative flex flex-col justify-between rounded-2xl border bg-superficie p-4 shadow-xs transition-all duration-200 hover:shadow-md sm:p-5 ${
      rechazado ? 'border-peligro/30 opacity-80' : 'border-borde hover:border-acento/50'
    }`}>
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar nombre={graduado.nombre} tamano="grande" color={rechazado ? 'bg-rose-500' : undefined} />
            <div className="min-w-0">
              <h4 className="truncate text-sm font-bold text-texto transition group-hover:text-acento" title={graduado.nombre}>{graduado.nombre}</h4>
              <p className="mt-0.5 font-mono text-xs font-medium text-apagado">
                DNI {graduado.dni} {graduado.legajo ? `· Leg. ${graduado.legajo}` : ''}
              </p>
            </div>
          </div>
          <InsigniaEstado graduado={graduado} />
        </div>

        <div className="space-y-1.5 border-t border-borde py-2 text-xs text-apagado">
          {graduado.carrera && (
            <div className="flex items-center gap-2 truncate">
              <Award size={13} className="shrink-0 text-acento" />
              <span className="truncate font-semibold text-texto-secundario">{graduado.carrera}</span>
            </div>
          )}
          <div className="flex items-center gap-2 truncate">
            <Mail size={13} className="shrink-0 text-tenue" />
            <span className={`truncate font-mono ${graduado.correo ? '' : 'font-bold text-alerta'}`}>
              {graduado.correo || 'Sin correo registrado'}
            </span>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-2 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="font-medium text-apagado">Siguiente:</span>
            <span className="rounded-md bg-entrada px-2 py-0.5 text-[11px] font-bold text-texto-secundario">{siguientePaso(graduado)}</span>
          </div>
          <Acompanantes invitados={invitados} />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-borde pt-3">
        <div className="flex items-center gap-2">
          <BotonesGraduado graduado={graduado} alEditar={acciones.editar} alAsignar={acciones.asignar} />
        </div>
        <MenuAccionesGraduado graduado={graduado} haciaArriba acciones={acciones} verificando={verificando} />
      </div>
    </article>
  )
}
