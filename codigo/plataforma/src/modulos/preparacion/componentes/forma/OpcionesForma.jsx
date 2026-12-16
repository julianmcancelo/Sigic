import { Spline, Theater } from 'lucide-react'
import { cambiarCurvatura, cambiarEscenario } from '@/compartido/plano/formaSala'

const ANCHOS = [{ id: 'angosto', texto: 'Angosto' }, { id: 'mediano', texto: 'Mediano' }, { id: 'ancho', texto: 'Ancho' }]

function nombreCurva(valor) {
  if (valor === 0) return 'Recta'
  if (valor < 35) return 'Apenas curva'
  if (valor < 70) return 'Curva'
  return 'Muy curva'
}

/** Curvatura de las filas y ancho del escenario. */
export function OpcionesForma({ leida, alCambiar }) {
  return (
    <div className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="flex items-center gap-1.5 text-sm font-black text-texto"><Spline size={15} className="text-acento" aria-hidden="true" /> Forma de las filas</legend>
        <div className="flex items-center gap-3">
          <input type="range" min="0" max="100" step="5" value={leida.curvatura} aria-label="Curvatura" aria-valuetext={nombreCurva(leida.curvatura)}
            onChange={(e) => alCambiar((p) => cambiarCurvatura(p, e.target.value))}
            className="h-2 w-full cursor-pointer accent-[var(--sg-acento)]" />
          <span className="w-24 shrink-0 text-xs font-bold text-texto">{nombreCurva(leida.curvatura)}</span>
        </div>
        <p className="text-xs text-apagado">Recta para un salón o aula; curva para un anfiteatro.</p>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="flex items-center gap-1.5 text-sm font-black text-texto"><Theater size={15} className="text-acento" aria-hidden="true" /> Escenario</legend>
        <div role="group" aria-label="Ancho del escenario" className="inline-flex rounded-control border border-borde bg-entrada p-0.5">
          {ANCHOS.map(({ id, texto }) => (
            <button key={id} type="button" aria-pressed={leida.escenario === id} onClick={() => alCambiar((p) => cambiarEscenario(p, id))}
              className={`h-8 rounded-[8px] px-3 text-xs font-bold transition cursor-pointer ${leida.escenario === id ? 'bg-superficie text-texto shadow-tarjeta' : 'text-apagado hover:text-texto'}`}>
              {texto}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
