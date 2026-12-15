import { CalendarDays, CheckCircle2, XCircle } from 'lucide-react'

const CLASE_SELECTOR = 'max-w-sm truncate rounded-xl border border-borde bg-entrada px-3 py-1.5 text-xs font-black text-texto outline-none focus:border-acento focus:ring-2 focus:ring-acento/30 cursor-pointer disabled:opacity-60'

/** Ceremonia en foco para los permisos y las acciones en lote sobre ella. */
export function BarraCeremonia({ personal }) {
  const { ceremonias, ceremoniaId, setCeremoniaId, cargandoCeremonias, procesandoLote, guardandoAutorizacion, cargandoAutorizaciones } = personal
  const actual = ceremonias.find((c) => String(c.id) === String(ceremoniaId))
  const loteDeshabilitado = !ceremoniaId || procesandoLote || cargandoAutorizaciones

  return (
    <div className="flex flex-col justify-between gap-4 border-b border-borde bg-fondo p-4 sm:p-5 md:flex-row md:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-borde bg-superficie text-acento">
          <CalendarDays size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <span className="block text-[10px] font-black uppercase tracking-wider text-apagado">Ceremonia bajo control</span>
          <div className="mt-0.5 flex items-center gap-2">
            <select
              aria-label="Ceremonia para permisos"
              value={ceremoniaId}
              disabled={cargandoCeremonias || procesandoLote || guardandoAutorizacion !== null}
              onChange={(e) => setCeremoniaId(e.target.value)}
              className={CLASE_SELECTOR}
            >
              {!ceremonias.length && <option value="">{cargandoCeremonias ? 'Cargando ceremonias…' : 'Sin ceremonias disponibles'}</option>}
              {ceremonias.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre} {c.activa ? '· Activa en Puesto' : ''}</option>
              ))}
            </select>
            {actual?.activa && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-exito-suave px-2 py-0.5 text-[10px] font-black text-exito">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" /> Activa
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button type="button" onClick={personal.autorizarTodos} disabled={loteDeshabilitado} title="Habilitar a todo el personal activo en esta ceremonia"
          className="inline-flex items-center gap-1.5 rounded-xl bg-exito-suave px-3 py-2 text-xs font-bold text-exito transition hover:brightness-95 active:scale-95 disabled:opacity-50 cursor-pointer">
          <CheckCircle2 size={14} /> <span>Autorizar Todos</span>
        </button>
        <button type="button" onClick={personal.revocarTodos} disabled={loteDeshabilitado} title="Revocar acceso a esta ceremonia a todo el personal"
          className="inline-flex items-center gap-1.5 rounded-xl bg-peligro-suave px-3 py-2 text-xs font-bold text-peligro transition hover:brightness-95 active:scale-95 disabled:opacity-50 cursor-pointer">
          <XCircle size={14} /> <span>Revocar Todos</span>
        </button>
      </div>
    </div>
  )
}
