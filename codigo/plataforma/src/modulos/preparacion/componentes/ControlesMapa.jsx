import { Lock, PanelRightClose, PanelRightOpen, ScrollText, Unlock } from 'lucide-react'

const BASE = 'inline-flex h-8 items-center gap-1.5 rounded-control border px-2.5 text-xs font-bold transition cursor-pointer'
const NORMAL = 'border-borde bg-superficie text-texto-secundario hover:bg-entrada'
const ACTIVO = 'border-transparent bg-alerta-suave text-alerta ring-1 ring-alerta/40'

/** Botones sobre el plano: editar sectores, mostrar colores, ver juramentos y elegir planta. */
export function ControlesMapa({ editando, alAlternarEdicion, panelVisible, alAlternarPanel, verJuramento, alAlternarJuramento, totalJuramentos, nivel, alCambiarNivel }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={alAlternarEdicion} aria-pressed={editando} className={`${BASE} ${editando ? ACTIVO : NORMAL}`}
        title={editando ? 'Tocá una butaca libre para cambiarle el sector' : 'Tocar una butaca sólo muestra quién está sentado'}>
        {editando ? <Unlock size={13} /> : <Lock size={13} />}
        {editando ? 'Terminar edición' : 'Editar sectores'}
      </button>
      <button type="button" onClick={alAlternarPanel} aria-pressed={panelVisible} className={`${BASE} ${NORMAL}`}>
        {panelVisible ? <PanelRightClose size={13} /> : <PanelRightOpen size={13} />}
        {panelVisible ? 'Ocultar colores' : 'Ver colores'}
      </button>
      <button type="button" onClick={alAlternarJuramento} aria-pressed={verJuramento} className={`${BASE} ${verJuramento ? ACTIVO : NORMAL}`}
        title="Pinta a cada graduado según jure por Dios y la Patria o por la Patria">
        <ScrollText size={13} /> Ver juramentos
        <span className="rounded bg-entrada px-1 text-[10px] font-black text-apagado tabular-nums">{totalJuramentos}</span>
      </button>
      <div role="group" aria-label="Planta" className="inline-flex rounded-control border border-borde bg-entrada p-0.5">
        {[{ id: 'baja', texto: 'Platea baja' }, { id: 'alta', texto: 'Pullman' }].map(({ id, texto }) => (
          <button key={id} type="button" onClick={() => alCambiarNivel(id)} aria-pressed={nivel === id}
            className={`h-7 rounded-[8px] px-2.5 text-xs font-bold transition cursor-pointer ${nivel === id ? 'bg-superficie text-texto shadow-tarjeta' : 'text-apagado hover:text-texto'}`}>
            {texto}
          </button>
        ))}
      </div>
    </div>
  )
}
