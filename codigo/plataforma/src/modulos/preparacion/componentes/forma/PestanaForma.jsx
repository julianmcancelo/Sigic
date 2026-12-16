import { useState } from 'react'
import { Eye, Save } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { PlanoSala } from '@/compartido/componentes/PlanoSala'
import { NOMBRES_PLANTA, capacidadPlanta, leerPlanta } from '@/compartido/plano/formaSala'
import '@/compartido/componentes/mapa-asientos.css'
import { EditorFilas } from './EditorFilas'
import { EditorPasillos } from './EditorPasillos'
import { OpcionesForma } from './OpcionesForma'
import { ModelosSala } from './ModelosSala'

/**
 * Forma de la sala: filas, butacas por fila, pasillos, curva y escenario de
 * cada planta, con el plano a la vista mientras se cambia.
 */
export function PestanaForma({ estructura, mapaRoles, capacidad, guardando, alAplicarPlantilla, alCambiarPlanta, alGuardar }) {
  const [planta, setPlanta] = useState('baja')
  const leida = leerPlanta(estructura[planta])
  const cambiar = (cambio) => alCambiarPlanta(planta, cambio)

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-[minmax(360px,440px)_1fr]">
        <section className="space-y-4 rounded-xl border border-borde bg-superficie p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borde pb-3">
            <h2 className="text-sm font-black text-texto">Forma de la sala</h2>
            <div role="group" aria-label="Planta a editar" className="inline-flex rounded-control border border-borde bg-entrada p-0.5">
              {Object.keys(NOMBRES_PLANTA).map((id) => (
                <button key={id} type="button" aria-pressed={planta === id} onClick={() => setPlanta(id)}
                  className={`h-8 rounded-[8px] px-3 text-xs font-bold transition cursor-pointer ${planta === id ? 'bg-superficie text-texto shadow-tarjeta' : 'text-apagado hover:text-texto'}`}>
                  {NOMBRES_PLANTA[id]}
                </button>
              ))}
            </div>
          </div>

          {/* key: al cambiar de planta, el editor de filas arranca de nuevo. */}
          <EditorFilas key={planta} leida={leida} alCambiar={cambiar} />
          <EditorPasillos leida={leida} alCambiar={cambiar} />
          <OpcionesForma leida={leida} alCambiar={cambiar} />

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-3">
            <div>
              <p className="text-[11px] font-black uppercase text-tenue">Capacidad total</p>
              <p className="text-sm font-black text-texto">{capacidad} butacas <span className="font-semibold text-apagado">({capacidadPlanta(estructura.baja)} en platea baja y {capacidadPlanta(estructura.alta)} en pullman)</span></p>
            </div>
            <Boton tamano="chico" variante="primario" icono={Save} cargando={guardando} onClick={alGuardar}>Guardar cambios</Boton>
          </div>
        </section>

        <section aria-label="Vista previa" className="min-w-0 space-y-2 rounded-xl border border-borde bg-superficie p-3 xl:sticky xl:top-3">
          <p className="flex items-center gap-1.5 text-xs font-bold text-apagado"><Eye size={14} aria-hidden="true" /> Así se va a ver {NOMBRES_PLANTA[planta].toLowerCase()} · los cambios se ven al instante</p>
          <PlanoSala estructura={estructura} mapaRoles={mapaRoles} nivel={planta} zoom={0.62} soloLectura />
        </section>
      </div>

      <ModelosSala alAplicar={alAplicarPlantilla} />
    </div>
  )
}
