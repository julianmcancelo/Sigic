import { useState } from 'react'
import { Rows3, TrendingUp } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { LIMITES, cambiarButacasDeFila, cambiarFilas, escalonarButacas, igualarButacas, letraFila } from '@/compartido/plano/formaSala'
import { CampoNumero } from './CampoNumero'

/** Cantidad de filas y de butacas: igual en todas o una por una. */
export function EditorFilas({ leida, alCambiar }) {
  const iguales = leida.butacasPorFila.every((n) => n === leida.butacasPorFila[0])
  const [unaPorUna, setUnaPorUna] = useState(false)
  const verPorFila = unaPorUna || !iguales
  const primera = leida.butacasPorFila[0] ?? leida.asientos

  return (
    <fieldset className="space-y-3">
      <legend className="flex items-center gap-1.5 text-sm font-black text-texto"><Rows3 size={15} className="text-acento" aria-hidden="true" /> Filas y butacas</legend>

      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-texto-secundario">Filas</p>
          <CampoNumero etiqueta="Filas" valor={leida.filas} maximo={LIMITES.filas} alCambiar={(n) => alCambiar((p) => cambiarFilas(p, n))} />
        </div>
        {!verPorFila && (
          <div className="space-y-1">
            <p className="text-xs font-bold text-texto-secundario">Butacas por fila</p>
            <CampoNumero etiqueta="Butacas por fila" valor={primera} maximo={LIMITES.butacas} alCambiar={(n) => alCambiar((p) => igualarButacas(p, n))} />
          </div>
        )}
      </div>

      {!verPorFila ? (
        <button type="button" onClick={() => setUnaPorUna(true)} className="text-xs font-bold text-acento hover:underline cursor-pointer">
          Mi sala tiene filas de distinto largo
        </button>
      ) : (
        <div className="space-y-2 rounded-lg border border-borde bg-entrada/60 p-2.5">
          <p className="text-xs text-apagado">Butacas de cada fila, de adelante (A, junto al escenario) hacia atrás.</p>
          <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {leida.butacasPorFila.map((n, i) => (
              <div key={i} className="flex items-center justify-between gap-1.5 rounded-md bg-superficie py-1 pl-2 pr-1">
                <span className="whitespace-nowrap text-xs font-black text-texto">Fila {letraFila(i)}</span>
                <CampoNumero chico etiqueta={`Butacas de la fila ${letraFila(i)}`} valor={n} maximo={LIMITES.butacas} alCambiar={(v) => alCambiar((p) => cambiarButacasDeFila(p, i, v))} />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Boton tamano="chico" icono={TrendingUp} onClick={() => alCambiar((p) => escalonarButacas(p, primera, 2))}>Que cada fila tenga 2 más</Boton>
            <Boton tamano="chico" onClick={() => { alCambiar((p) => igualarButacas(p, primera)); setUnaPorUna(false) }}>Todas iguales a la fila A</Boton>
          </div>
        </div>
      )}
    </fieldset>
  )
}
