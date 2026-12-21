import { ArrowRight, Check } from 'lucide-react'

/** Saludo, qué conviene hacer ahora y el avance de los 4 pasos. */
export function BienvenidaGraduado({ graduado, nombreCeremonia, fechaCeremonia, pasos, proximo, alIr }) {
  const listos = pasos.filter((p) => p.completada).length
  return (
    <section className="grid grid-cols-1 items-end gap-6 pt-4 lg:grid-cols-[1fr_400px] lg:gap-10 lg:pt-8">
      <div className="portal-entra flex flex-col gap-3">
        <span className="inline-flex w-fit flex-wrap items-center gap-1.5 rounded-full border border-borde bg-superficie px-3 py-1 text-[11px] font-semibold text-apagado">
          <span className="h-1.5 w-1.5 rounded-full bg-exito" aria-hidden="true" />
          <span>{nombreCeremonia}</span>
          {fechaCeremonia && <><span aria-hidden="true">·</span><span>{fechaCeremonia}</span></>}
        </span>
        <h1 className="m-0 text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] text-texto sm:text-4xl lg:text-[52px]">
          Hola, {graduado.nombre}
        </h1>
        <p className="m-0 text-sm text-apagado sm:text-base">
          Legajo {graduado.legajo} · {graduado.carrera || 'Tecnicatura Superior'} · DNI {graduado.dni}
        </p>

        <div className="mt-3 max-w-[520px]" aria-label="Tu avance">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-apagado">
            <span>Tu avance</span>
            <span>{listos} de {pasos.length} listos</span>
          </div>
          <div className="flex gap-1.5">
            {pasos.map((paso) => (
              <span key={paso.etiqueta} className="h-1.5 flex-1 overflow-hidden rounded-full bg-pista">
                {paso.completada && <span className="portal-barra-llena block h-full rounded-full bg-exito" />}
              </span>
            ))}
          </div>
          <ol className="m-0 mt-3 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-4">
            {pasos.map((paso, i) => (
              <li key={paso.etiqueta} className="flex items-center gap-2">
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${paso.completada ? 'bg-exito text-sobre-primario' : 'border border-borde bg-superficie text-apagado'}`}>
                  {paso.completada ? <Check size={12} strokeWidth={3} aria-label="Listo" /> : i + 1}
                </span>
                <span className={`truncate text-[13px] font-semibold ${paso.completada ? 'text-texto' : 'text-apagado'}`}>{paso.etiqueta}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="portal-tarjeta portal-entra portal-entra-2 p-5 sm:p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-suave px-2.5 py-0.5 text-[11px] font-bold text-acento">
          <span className="h-1.5 w-1.5 rounded-full bg-acento" aria-hidden="true" /> Próximo paso
        </span>
        <h2 className="m-0 mt-3 text-lg font-bold tracking-tight text-texto">{proximo.titulo}</h2>
        <p className="m-0 mt-1 text-sm leading-relaxed text-apagado">{proximo.detalle}</p>
        <button
          type="button"
          onClick={() => alIr(proximo.destino)}
          className="group mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-control bg-primario px-4 text-sm font-bold text-sobre-primario shadow-md transition hover:brightness-110 active:scale-[.99] cursor-pointer"
        >
          {proximo.etiqueta}
          <ArrowRight size={16} className="transition group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
