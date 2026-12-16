/** Referencia de colores cuando el plano muestra los juramentos. */
export function LeyendaJuramento({ totales }) {
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-alerta/40 bg-alerta-suave p-2.5 text-xs">
      <p className="font-bold text-texto">Así quedan agrupados para tomar el juramento desde el escenario.</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-superficie px-2 py-1 font-bold text-texto">
          <span className="inline-block h-3.5 w-3.5 rounded border-2 border-amber-400 bg-blue-700" /> Dios y la Patria ({totales.porDios})
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-superficie px-2 py-1 font-bold text-texto">
          <span className="inline-block h-3.5 w-3.5 rounded border-2 border-sky-300 bg-sky-600" /> Por la Patria ({totales.porPatria})
        </span>
        {totales.sinDefinir > 0 && <span className="font-semibold text-apagado">{totales.sinDefinir} sin elegir</span>}
      </div>
    </div>
  )
}
