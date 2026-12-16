import { Check } from 'lucide-react'

/** Saludo, qué conviene hacer ahora y el avance de los 4 pasos. */
export function BienvenidaGraduado({ graduado, nombreCeremonia, fechaCeremonia, pasos, proximo, alIr }) {
  const listos = pasos.filter((p) => p.completada).length
  return (
    <section className="overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0c1e33] via-[#10243c] to-[#0a1829] p-6 text-white shadow-xl sm:p-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-3">
          <p className="m-0 inline-flex flex-wrap items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-sky-300">
            <span>{nombreCeremonia}</span>
            <span className="h-1 w-1 rounded-full bg-sky-400" aria-hidden="true" />
            <span className="text-white/80">{fechaCeremonia}</span>
          </p>
          <div>
            <h1 className="m-0 text-2xl font-black tracking-tight text-white sm:text-3xl">Hola, {graduado.nombre}</h1>
            <p className="m-0 mt-1 text-sm text-white/70">
              Legajo {graduado.legajo} · {graduado.carrera || 'Tecnicatura Superior'} · DNI {graduado.dni}
            </p>
          </div>
        </div>

        <div className="w-full rounded-2xl border border-white/10 bg-white/10 p-4 lg:max-w-md">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-black text-sky-300">Próximo paso</span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs font-bold text-white">{listos} de {pasos.length} listos</span>
          </div>
          <h2 className="m-0 mt-2 text-base font-black text-white">{proximo.titulo}</h2>
          <p className="m-0 mt-1 text-sm leading-relaxed text-white/75">{proximo.detalle}</p>
          <button
            type="button"
            onClick={() => alIr(proximo.destino)}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-black text-white shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
          >
            {proximo.etiqueta}
          </button>
        </div>
      </div>

      <ol className="m-0 mt-6 grid list-none grid-cols-2 gap-2.5 border-t border-white/10 p-0 pt-5 sm:grid-cols-4" aria-label="Tu avance">
        {pasos.map((paso, i) => (
          <li key={paso.etiqueta} className="flex items-center gap-2">
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-black ${paso.completada ? 'bg-emerald-500 text-white' : 'bg-white/10 text-white/60'}`}>
              {paso.completada ? <Check size={14} strokeWidth={3} aria-label="Listo" /> : i + 1}
            </span>
            <span className={`truncate text-sm font-bold ${paso.completada ? 'text-white' : 'text-white/60'}`}>{paso.etiqueta}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
