import { LayoutGrid, Save } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { PLANTILLAS } from '../datos/plantillas'

const PLANTAS = [{ id: 'baja', titulo: 'Platea baja' }, { id: 'alta', titulo: 'Pullman' }]

/** Modelos de sala listos y medidas de cada planta. */
export function PestanaEstructura({ estructura, capacidad, guardando, alAplicarPlantilla, alCambiarDimension, alGuardar }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <section className="space-y-2.5 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="flex items-center gap-1.5 border-b border-borde pb-1.5 text-sm font-black text-texto"><LayoutGrid size={15} className="text-acento" /> Modelos de sala</h2>
        <p className="text-xs text-apagado">Elegí un modelo para armar pasillos y sectores de una vez. Después revisalo en el plano y guardá.</p>
        <div className="space-y-1.5">
          {PLANTILLAS.map((p) => (
            <button key={p.id} type="button" onClick={() => alAplicarPlantilla(p)}
              className={`w-full rounded-lg border p-2.5 text-left transition cursor-pointer ${p.peligro ? 'border-transparent bg-peligro-suave text-peligro hover:brightness-95' : p.destacada ? 'border-acento/40 bg-suave text-texto hover:brightness-95' : 'border-borde bg-entrada text-texto hover:bg-fondo'}`}>
              <p className="text-xs font-black">{p.titulo}</p>
              {p.descripcion && <p className="text-[11px] text-apagado">{p.descripcion}</p>}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-borde bg-superficie p-4">
        <h2 className="border-b border-borde pb-1.5 text-sm font-black text-texto">Tamaño de la sala</h2>
        {PLANTAS.map(({ id, titulo }) => (
          <fieldset key={id}>
            <legend className="text-xs font-black text-texto-secundario">{titulo}</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <CampoTexto etiqueta="Filas" type="number" min="1" max="30" value={estructura[id].filas} onChange={(e) => alCambiarDimension(id, 'filas', e.target.value)} />
              <CampoTexto etiqueta="Butacas por fila" type="number" min="1" max="40" value={estructura[id].asientos} onChange={(e) => alCambiarDimension(id, 'asientos', e.target.value)} />
            </div>
          </fieldset>
        ))}
        <div className="flex items-center justify-between border-t border-borde pt-2">
          <div>
            <p className="text-[10px] font-black uppercase text-tenue">Capacidad total</p>
            <p className="text-sm font-black text-texto">{capacidad} butacas</p>
          </div>
          <Boton tamano="chico" variante="primario" icono={Save} cargando={guardando} onClick={alGuardar}>Guardar cambios</Boton>
        </div>
      </section>
    </div>
  )
}
