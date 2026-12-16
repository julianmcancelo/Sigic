import { Lock, ZoomIn, ZoomOut } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { PINCELES } from '../datos/pinceles'

/** Colores de sector para pintar butacas libres y control de tamaño del plano. */
export function PanelPinceles({ editando, alEditar, pincel, alElegirPincel, zoom, alAchicar, alAgrandar }) {
  return (
    <div className="space-y-2.5">
      <div className="space-y-2 rounded-xl border border-borde bg-superficie p-3">
        <div className="flex items-center justify-between border-b border-borde pb-1.5">
          <h2 className="text-[11px] font-black uppercase tracking-wider text-texto-secundario">Sectores de la sala</h2>
          {editando && <span className="rounded bg-alerta-suave px-1.5 py-0.5 text-[10px] font-bold text-alerta">Editando</span>}
        </div>

        {!editando && (
          <div className="space-y-1.5 rounded-lg bg-entrada p-2.5 text-xs text-apagado">
            <p className="flex items-center gap-1 font-bold text-texto"><Lock size={12} /> El plano está protegido</p>
            <p>Así nadie cambia un sector por error. Para pintar butacas, activá la edición.</p>
            <Boton tamano="chico" variante="primario" anchoCompleto onClick={alEditar}>Editar sectores</Boton>
          </div>
        )}

        <div role="radiogroup" aria-label="Sector a pintar" className="grid gap-1">
          {PINCELES.map((p) => {
            const elegido = pincel === p.id
            return (
              <button key={p.id} type="button" role="radio" aria-checked={elegido} onClick={() => alElegirPincel(p.id)}
                className={`flex items-center gap-2 rounded-lg border p-1.5 text-left transition cursor-pointer ${elegido ? 'border-acento bg-suave ring-1 ring-acento/40' : 'border-transparent hover:bg-entrada'}`}>
                <span className={`h-4 w-4 shrink-0 rounded ${p.color}`} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-texto">{p.etiqueta}</span>
                  <span className="block truncate text-[10px] text-apagado">{p.descripcion}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-borde bg-superficie p-2">
        <span className="ml-1 text-[11px] font-black uppercase tracking-wider text-apagado">Tamaño del plano</span>
        <div className="flex items-center gap-1">
          <button type="button" onClick={alAchicar} aria-label="Achicar plano" className="flex h-7 w-7 items-center justify-center rounded-md border border-borde text-texto-secundario hover:bg-entrada cursor-pointer"><ZoomOut size={12} /></button>
          <span className="w-9 text-center text-xs font-bold text-texto tabular-nums">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={alAgrandar} aria-label="Agrandar plano" className="flex h-7 w-7 items-center justify-center rounded-md border border-borde text-texto-secundario hover:bg-entrada cursor-pointer"><ZoomIn size={12} /></button>
        </div>
      </div>
    </div>
  )
}
