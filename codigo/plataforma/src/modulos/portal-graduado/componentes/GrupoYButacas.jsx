import { Armchair, ArrowRight, Award, GraduationCap, ScrollText } from 'lucide-react'
import { textoButaca } from '@/modulos/portal-graduado/datos/paseGraduado'

function Persona({ destacada, inicial, nombre, detalle, asiento }) {
  return (
    <li className={`flex items-center justify-between gap-3 rounded-2xl p-3 ${destacada ? 'bg-suave' : 'bg-entrada'}`}>
      <span className="flex min-w-0 items-center gap-3">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold ${destacada ? 'bg-primario text-sobre-primario' : 'bg-superficie text-apagado ring-1 ring-borde'}`}>{inicial}</span>
        <span className="min-w-0">
          <b className="block truncate text-[13px] text-texto">{nombre}</b>
          <span className="block truncate text-[11px] text-apagado">{detalle}</span>
        </span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-superficie px-2.5 py-1 text-[11px] font-semibold text-texto-secundario ring-1 ring-borde">
        <Armchair size={12} className="text-acento" aria-hidden="true" /> {textoButaca(asiento)}
      </span>
    </li>
  )
}

/** «Tu grupo»: graduado y acompañantes con sus butacas, padrino y juramento. */
export function GrupoYButacas({ pase, entregadores, onEditarDatos }) {
  const { graduado, invitados, formulaJuramento } = pase
  const total = 1 + invitados.length
  return (
    <section className="portal-tarjeta flex flex-col gap-4 p-5 sm:p-6" aria-labelledby="pase-grupo">
      <div className="flex items-center justify-between gap-3">
        <h2 id="pase-grupo" className="m-0 text-lg font-bold tracking-tight text-texto">
          Tu grupo <span className="text-sm font-semibold text-apagado">· {total} {total === 1 ? 'persona' : 'personas'}</span>
        </h2>
        {onEditarDatos && (
          <button type="button" onClick={onEditarDatos} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-acento transition hover:bg-suave cursor-pointer">
            Editar <ArrowRight size={13} aria-hidden="true" />
          </button>
        )}
      </div>

      <ul className="m-0 list-none space-y-2 p-0">
        <Persona destacada inicial={<GraduationCap size={16} aria-hidden="true" />} nombre={graduado?.nombre} detalle={`Graduado · DNI ${graduado?.dni || 'S/D'}`} asiento={graduado?.asiento_id} />
        {invitados.map((inv, i) => (
          <Persona key={inv.id || i} inicial={i + 1} nombre={inv.nombre} detalle={`${inv.relacion || 'Acompañante'} · DNI ${inv.dni}`} asiento={inv.asiento_id} />
        ))}
      </ul>
      {invitados.length === 0 && <p className="m-0 text-center text-xs text-apagado">Asistís sin acompañantes.</p>}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div className="rounded-2xl border border-borde p-3">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-apagado"><Award size={13} className="text-alerta" aria-hidden="true" /> Padrino / entregador</span>
          <b className="mt-1 block text-[13px] text-texto">{entregadores.length > 0 ? entregadores[0].nombre : 'Autoridad institucional'}</b>
        </div>
        <div className="rounded-2xl border border-borde p-3">
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-apagado"><ScrollText size={13} className="text-acento" aria-hidden="true" /> Fórmula de juramento</span>
          <b className="mt-1 block truncate text-[13px] text-texto">{formulaJuramento.titulo}</b>
        </div>
      </div>
    </section>
  )
}
