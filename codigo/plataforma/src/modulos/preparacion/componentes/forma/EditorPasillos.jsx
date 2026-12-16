import { useState } from 'react'
import { Plus, SeparatorVertical, X } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { agregarPasillo, quitarPasillo } from '@/compartido/plano/formaSala'

/** Pasillos: después de qué butaca se corta cada fila. */
export function EditorPasillos({ leida, alCambiar }) {
  const sugerido = Math.max(1, Math.floor(leida.asientos / 2))
  const [despuesDe, setDespuesDe] = useState('')
  const valor = Number(despuesDe || sugerido)
  const valido = valor >= 1 && valor < leida.asientos && !leida.pasillos.includes(valor)

  function agregar() {
    if (!valido) return
    alCambiar((p) => agregarPasillo(p, valor))
    setDespuesDe('')
  }

  return (
    <fieldset className="space-y-2">
      <legend className="flex items-center gap-1.5 text-sm font-black text-texto"><SeparatorVertical size={15} className="text-acento" aria-hidden="true" /> Pasillos</legend>
      <p className="text-xs text-apagado">Contando en la fila más larga ({leida.asientos} butacas). En las filas más cortas el pasillo queda en el mismo lugar del salón.</p>

      <div className="flex flex-wrap gap-1.5">
        {leida.pasillos.length === 0 && <span className="text-xs font-semibold text-tenue">Sin pasillos: las filas van de punta a punta.</span>}
        {leida.pasillos.map((p) => (
          <span key={p} className="inline-flex items-center gap-1 rounded-full border border-borde bg-entrada py-0.5 pl-2.5 pr-1 text-xs font-bold text-texto">
            Después de la butaca {p}
            <button type="button" onClick={() => alCambiar((pl) => quitarPasillo(pl, p))} aria-label={`Quitar el pasillo después de la butaca ${p}`}
              className="flex h-5 w-5 items-center justify-center rounded-full text-apagado hover:bg-peligro-suave hover:text-peligro cursor-pointer"><X size={12} /></button>
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 whitespace-nowrap text-xs font-bold text-texto-secundario">
          Después de la butaca
          <input type="number" min="1" max={leida.asientos - 1} value={despuesDe} placeholder={String(sugerido)}
            aria-label="Agregar pasillo después de la butaca"
            onChange={(e) => setDespuesDe(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && agregar()}
            className="h-8 w-16 rounded-control border border-borde bg-entrada px-2 text-center text-sm font-bold text-texto focus:outline-none focus:ring-2 focus:ring-acento/50" />
        </label>
        <Boton tamano="chico" icono={Plus} onClick={agregar} disabled={!valido}>Agregar pasillo</Boton>
      </div>
    </fieldset>
  )
}
