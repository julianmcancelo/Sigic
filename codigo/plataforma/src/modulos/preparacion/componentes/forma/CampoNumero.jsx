import { Minus, Plus } from 'lucide-react'

const BOTON = 'flex w-8 shrink-0 items-center justify-center text-texto-secundario hover:bg-fondo disabled:opacity-40 cursor-pointer'

/** Número con botones − y +, para que no haga falta tipear. */
export function CampoNumero({ etiqueta, valor, minimo = 1, maximo = 60, alCambiar, chico = false }) {
  const cambiar = (n) => alCambiar(Math.min(maximo, Math.max(minimo, n)))
  return (
    <div className={`inline-flex items-stretch overflow-hidden rounded-control border border-borde bg-entrada ${chico ? 'h-8' : 'h-9'}`}>
      <button type="button" className={BOTON} onClick={() => cambiar(valor - 1)} disabled={valor <= minimo} aria-label={`Restar en ${etiqueta}`}><Minus size={14} /></button>
      <input type="number" inputMode="numeric" min={minimo} max={maximo} value={valor} aria-label={etiqueta}
        onChange={(e) => e.target.value !== '' && cambiar(parseInt(e.target.value, 10) || minimo)}
        className="w-11 border-x border-borde bg-superficie text-center text-sm font-bold text-texto tabular-nums focus:outline-none focus:ring-2 focus:ring-acento/50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" />
      <button type="button" className={BOTON} onClick={() => cambiar(valor + 1)} disabled={valor >= maximo} aria-label={`Sumar en ${etiqueta}`}><Plus size={14} /></button>
    </div>
  )
}
