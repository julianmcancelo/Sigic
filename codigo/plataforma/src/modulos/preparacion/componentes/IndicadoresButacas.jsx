/** Avance de la ubicación (personas con butaca sobre el total) y tres números de la sala. totales: resumen() de datos/padron.js. */
export function IndicadoresButacas({ totales }) {
  const personas = totales.graduados + totales.invitados
  const ubicadas = totales.graduadosUbicados + totales.invitadosUbicados
  const porcentaje = personas > 0 ? Math.round((ubicadas / personas) * 100) : 0
  const completo = personas > 0 && ubicadas === personas
  return (
    <section aria-label="Avance de la ubicación" className="grid gap-4 rounded-2xl border border-borde bg-superficie p-4 sm:p-5 lg:grid-cols-[1.6fr_1fr]">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="m-0 text-sm font-bold text-texto-secundario">Personas con butaca</p>
          <p className="m-0 text-sm font-black text-texto tabular-nums">{ubicadas} <span className="font-semibold text-apagado">de {personas}</span></p>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-pista" role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label="Personas con butaca">
          <div className={`h-full rounded-full transition-all ${completo ? 'bg-exito' : 'bg-acento'}`} style={{ width: `${porcentaje}%` }} />
        </div>
        <p className="m-0 mt-2 text-xs text-apagado">
          {totales.graduadosUbicados} de {totales.graduados} graduados y {totales.invitadosUbicados} de {totales.invitados} acompañantes ubicados.
        </p>
      </div>

      <dl className="m-0 grid grid-cols-3 gap-2 text-center">
        <Dato titulo="Sin butaca" valor={totales.sinButaca} tono={totales.sinButaca > 0 ? 'text-alerta' : 'text-exito'} />
        <Dato titulo="Ocupadas" valor={totales.ocupadas} tono="text-texto" />
        <Dato titulo="Libres" valor={totales.libres} tono="text-texto" extra={`de ${totales.capacidad}`} />
      </dl>
    </section>
  )
}

function Dato({ titulo, valor, tono, extra }) {
  return (
    <div className="rounded-xl bg-entrada px-2 py-2.5">
      <dt className="text-[11px] font-bold text-apagado">{titulo}</dt>
      <dd className={`m-0 mt-0.5 text-xl font-black tabular-nums ${tono}`}>{valor}</dd>
      {extra && <p className="m-0 text-[10px] text-tenue">{extra}</p>}
    </div>
  )
}
