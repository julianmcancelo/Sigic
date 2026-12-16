import { Lock, Paintbrush, ZoomIn, ZoomOut } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { PINCELES } from '../datos/pinceles'

const BOTON_ZOOM = 'flex h-8 w-8 items-center justify-center rounded-control border border-borde bg-superficie text-texto-secundario hover:bg-entrada cursor-pointer disabled:opacity-40'

/**
 * Colores de los sectores, a lo ancho y arriba del plano: así el plano usa
 * todo el ancho. Con la edición activa, el color elegido pinta butacas libres.
 */
export function BarraSectores({ editando, alEditar, pincel, alElegirPincel, zoom, alAchicar, alAgrandar }) {
  return (
    <section aria-label="Sectores de la sala" className={`space-y-2.5 rounded-xl border p-3 ${editando ? 'border-alerta/50 bg-alerta-suave/40' : 'border-borde bg-superficie'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="text-sm font-black text-texto">Sectores de la sala</h2>
          {editando ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-alerta-suave px-2 py-0.5 text-xs font-bold text-alerta">
              <Paintbrush size={12} aria-hidden="true" /> Elegí un color y tocá una butaca libre
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs text-apagado">
              <Lock size={12} aria-hidden="true" /> El plano está protegido para que nadie cambie un sector por error.
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!editando && <Boton tamano="chico" variante="primario" icono={Paintbrush} onClick={alEditar}>Editar sectores</Boton>}
          <div role="group" aria-label="Tamaño del plano" className="flex items-center gap-1">
            <button type="button" onClick={alAchicar} disabled={zoom <= 0.5} aria-label="Achicar plano" className={BOTON_ZOOM}><ZoomOut size={14} /></button>
            <span className="w-11 text-center text-xs font-bold text-texto tabular-nums">{Math.round(zoom * 100)}%</span>
            <button type="button" onClick={alAgrandar} disabled={zoom >= 1.3} aria-label="Agrandar plano" className={BOTON_ZOOM}><ZoomIn size={14} /></button>
          </div>
        </div>
      </div>

      <div role="radiogroup" aria-label="Sector a pintar" className="flex flex-wrap gap-1.5">
        {PINCELES.map((p) => {
          const elegido = editando && pincel === p.id
          return (
            <button key={p.id} type="button" role="radio" aria-checked={elegido} title={p.descripcion}
              onClick={() => { alElegirPincel(p.id); if (!editando) alEditar() }}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer ${elegido ? 'border-acento bg-suave ring-2 ring-acento/40' : 'border-borde bg-superficie hover:bg-entrada'}`}>
              <span className={`h-4 w-4 shrink-0 rounded ${p.color}`} aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs font-bold leading-tight text-texto">{p.etiqueta}</span>
                <span className="block text-[11px] leading-tight text-apagado">{p.descripcion}</span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
