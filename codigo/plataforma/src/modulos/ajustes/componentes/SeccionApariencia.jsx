import { Check } from 'lucide-react'
import { FONDOS_DISPONIBLES } from '@/compartido/datos/fondos-pantalla'
import { SelectorTemaAnimado } from '@/compartido/componentes/SelectorTemaAnimado'
import { FilaInterruptor } from './FilaInterruptor'

/** Cómo se ve el sistema en este equipo: fondo, día o noche y detalles del fondo. */
export function SeccionApariencia({ apariencia: a }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-borde bg-superficie p-4">
        <div>
          <p className="text-sm font-bold text-texto">Modo día o noche</p>
          <p className="mt-0.5 text-xs text-apagado">Elegí lo que te resulte más cómodo para la vista.</p>
        </div>
        <SelectorTemaAnimado size="sm" />
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-black text-texto">Fondo de pantalla</h2>
        <div role="radiogroup" aria-label="Fondo de pantalla" className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {FONDOS_DISPONIBLES.map((f) => {
            const activo = a.fondoId === f.id
            return (
              <button key={f.id} type="button" role="radio" aria-checked={activo} onClick={() => a.cambiarFondo(f.id)}
                className={`relative flex items-center gap-3 rounded-2xl border p-3 text-left transition cursor-pointer ${activo ? 'border-acento bg-suave ring-2 ring-acento/30' : 'border-borde bg-superficie hover:bg-entrada'}`}>
                <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-borde" style={{ background: `linear-gradient(135deg, ${f.colores[0]}, ${f.colores[1]})` }}>
                  <span className="h-3 w-3 rounded-full border border-white/60" style={{ backgroundColor: f.colorPrincipal }} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-texto">{f.nombre}</span>
                  {f.descripcion && <span className="line-clamp-2 block text-xs text-apagado">{f.descripcion}</span>}
                </span>
                {activo && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-primario text-sobre-primario"><Check size={12} strokeWidth={3} /></span>}
              </button>
            )
          })}
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <FilaInterruptor etiqueta="Cuadrícula de fondo" ayuda="Unas líneas suaves detrás de las pantallas." activo={a.cuadricula} alCambiar={a.alternarCuadricula} />
        <FilaInterruptor etiqueta="Logo de fondo" ayuda="El logo de la institución, muy tenue, detrás de las pantallas." activo={a.marcaAgua} alCambiar={a.alternarMarcaAgua} />
      </div>
    </div>
  )
}
