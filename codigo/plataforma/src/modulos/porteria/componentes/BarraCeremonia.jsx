import { CheckCircle2, XCircle } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'

/** Ceremonia para la que se dan los permisos, cuántos pueden trabajar y acciones para todos. */
export function BarraCeremonia({ personal, habilitados, totalPorteria }) {
  const { ceremonias, ceremoniaId, setCeremoniaId, cargandoCeremonias, procesandoLote, guardandoAutorizacion, cargandoAutorizaciones } = personal
  const sinCeremonia = !ceremoniaId
  const loteDeshabilitado = sinCeremonia || procesandoLote || cargandoAutorizaciones

  return (
    <div className="flex flex-col justify-between gap-3 rounded-2xl border border-borde bg-fondo p-4 md:flex-row md:items-end">
      <div className="min-w-0 flex-1">
        <label htmlFor="ceremonia-porteria" className="block text-xs font-bold text-texto-secundario">Permisos para la ceremonia</label>
        <select id="ceremonia-porteria" value={ceremoniaId} onChange={(e) => setCeremoniaId(e.target.value)}
          disabled={cargandoCeremonias || procesandoLote || guardandoAutorizacion !== null}
          className={`${CLASES_CONTROL} mt-1.5 max-w-md cursor-pointer font-bold`}>
          {!ceremonias.length && <option value="">{cargandoCeremonias ? 'Cargando ceremonias…' : 'Todavía no hay ceremonias'}</option>}
          {ceremonias.map((c) => <option key={c.id} value={c.id}>{c.nombre}{c.activa ? ' (en curso)' : ''}</option>)}
        </select>
        {!sinCeremonia && (
          <p className="mt-1.5 text-xs text-apagado">
            <strong className="text-texto">{habilitados} de {totalPorteria}</strong> personas de portería pueden controlar el ingreso.
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Boton tamano="chico" icono={CheckCircle2} onClick={personal.autorizarTodos} disabled={loteDeshabilitado}>Habilitar a todos</Boton>
        <Boton tamano="chico" variante="peligro" icono={XCircle} onClick={personal.revocarTodos} disabled={loteDeshabilitado}>Quitar a todos</Boton>
      </div>
    </div>
  )
}
