import { LayoutGrid } from 'lucide-react'
import { PLANTILLAS } from '../../datos/plantillas'

/** Modelos de sala listos para empezar. */
export function ModelosSala({ alAplicar }) {
  return (
    <section className="space-y-2 rounded-xl border border-borde bg-superficie p-4">
      <h2 className="flex items-center gap-1.5 text-sm font-black text-texto"><LayoutGrid size={15} className="text-acento" aria-hidden="true" /> Empezar desde un modelo</h2>
      <p className="text-xs text-apagado">Arma las dos plantas y los sectores de una vez. Después ajustalo y guardá.</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {PLANTILLAS.map((p) => (
          <button key={p.id} type="button" onClick={() => alAplicar(p)}
            className={`rounded-lg border p-2.5 text-left transition cursor-pointer ${p.peligro ? 'border-transparent bg-peligro-suave text-peligro hover:brightness-95' : p.destacada ? 'border-acento/40 bg-suave text-texto hover:brightness-95' : 'border-borde bg-entrada text-texto hover:bg-fondo'}`}>
            <p className="text-xs font-black">{p.titulo}</p>
            {p.descripcion && <p className="text-[11px] text-apagado">{p.descripcion}</p>}
          </button>
        ))}
      </div>
    </section>
  )
}
