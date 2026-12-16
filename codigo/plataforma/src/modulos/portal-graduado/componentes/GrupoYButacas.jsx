import { Armchair, ArrowRight, Award, GraduationCap, ScrollText, Users } from 'lucide-react'
import { textoButaca } from '@/modulos/portal-graduado/datos/paseGraduado'

function Persona({ destacada, inicial, nombre, detalle, asiento }) {
  return (
    <div className={`flex items-center justify-between rounded-2xl border p-3.5 ${destacada ? 'border-acento/40 bg-suave' : 'border-borde bg-entrada'}`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold ${destacada ? 'bg-primario text-sobre-primario' : 'bg-pista text-apagado'}`}>{inicial}</div>
        <div>
          <p className="text-xs font-black text-texto">{nombre}</p>
          <p className="text-[11px] text-apagado">{detalle}</p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-xl border border-borde bg-superficie px-3 py-1 text-[11px] font-bold text-texto-secundario">
        <Armchair size={13} className="text-acento" /> {textoButaca(asiento)}
      </span>
    </div>
  )
}

/** Desplegable con el grupo (graduado y acompañantes), butacas, padrino y juramento. */
export function GrupoYButacas({ pase, entregadores, onEditarDatos }) {
  const { graduado, invitados, formulaJuramento } = pase
  const total = 1 + invitados.length
  return (
    <details className="sigic-pase-detalle">
      <summary>Tu grupo y butacas · {total} {total === 1 ? 'persona' : 'personas'}</summary>
      <div className="space-y-4 rounded-[26px] border border-borde bg-superficie p-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-black text-texto"><Users size={15} className="text-acento" /> Tu grupo</h3>
          {onEditarDatos && (
            <button onClick={onEditarDatos} className="flex items-center gap-1 text-xs font-bold text-acento hover:underline cursor-pointer">
              Editar <ArrowRight size={13} />
            </button>
          )}
        </div>

        <div className="space-y-2">
          <Persona destacada inicial={<GraduationCap size={16} />} nombre={graduado?.nombre} detalle={`Graduado · DNI ${graduado?.dni || 'S/D'}`} asiento={graduado?.asiento_id} />
          {invitados.length > 0 ? invitados.map((inv, i) => (
            <Persona key={inv.id || i} inicial={i + 1} nombre={inv.nombre} detalle={`${inv.relacion || 'Acompañante'} · DNI ${inv.dni}`} asiento={inv.asiento_id} />
          )) : (
            <p className="p-3 text-center text-xs italic text-apagado">Asistís sin acompañantes.</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
          <div className="rounded-2xl border border-borde bg-entrada p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-apagado"><Award size={13} className="text-alerta" /> Padrino / entregador</span>
            <p className="mt-1 text-xs font-bold text-texto">{entregadores.length > 0 ? entregadores[0].nombre : 'Autoridad institucional'}</p>
          </div>
          <div className="rounded-2xl border border-borde bg-entrada p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-apagado"><ScrollText size={13} className="text-acento" /> Fórmula de juramento</span>
            <p className="mt-1 truncate text-xs font-bold text-texto">{formulaJuramento.titulo}</p>
          </div>
        </div>
      </div>
    </details>
  )
}
