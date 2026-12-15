import { ArrowLeft } from 'lucide-react'
import { PASOS_CIRCUITO } from '@/modulos/acceso/datos/pasosCircuito'

function BotonVolver({ onVolver, className }) {
  return (
    <button type="button" onClick={onVolver} className={`inline-flex items-center gap-1.5 rounded-control border px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${className}`}>
      <ArrowLeft size={14} /> Inicio
    </button>
  )
}

function PasosCircuito() {
  return (
    <ol className="m-0 hidden list-none flex-col p-0 lg:flex">
      {PASOS_CIRCUITO.map((paso, indice) => {
        const esUltimo = indice === PASOS_CIRCUITO.length - 1
        return (
          <li key={paso.numero} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${paso.destacado ? 'bg-primario text-sobre-primario' : 'border border-acento/60 text-acento'}`}>
                {paso.numero}
              </span>
              {!esUltimo && <span className="min-h-[20px] w-px flex-1 bg-borde" />}
            </div>
            <div className={`flex flex-col gap-1 pt-1 ${esUltimo ? '' : 'pb-5'}`}>
              <span className="text-[15px] font-semibold text-texto">{paso.titulo}</span>
              <span className="text-sm leading-snug text-apagado">{paso.descripcion}</span>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** Marco de las pantallas de ingreso: panel institucional a la izquierda y formulario a la derecha. */
export function DisenoAutenticacion({ children, centrado = false, onVolver }) {
  if (centrado) {
    return (
      <main className="relative flex min-h-dvh flex-col items-center justify-center bg-fondo p-4 font-sans text-texto sm:p-6">
        {onVolver && <BotonVolver onVolver={onVolver} className="absolute left-6 top-6 border-borde bg-superficie text-texto-secundario hover:bg-suave" />}
        <div className="w-full max-w-md rounded-tarjeta border border-borde bg-superficie p-8 shadow-sm">{children}</div>
      </main>
    )
  }

  return (
    <main className="grid min-h-dvh w-full grid-cols-1 bg-fondo font-sans text-texto lg:grid-cols-2">
      {/* El panel institucional va siempre oscuro: la clase "dark" aplica los tokens del modo oscuro sólo acá. */}
      <section className="dark relative flex flex-col justify-between gap-6 bg-superficie px-5 py-5 text-texto sm:px-8 sm:py-6 lg:gap-10 lg:px-14 lg:py-10">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-primario p-2">
              <img src="/logo.png" alt="SiGIC" className="h-full w-full object-contain brightness-0 invert" />
            </div>
            <div className="flex flex-col gap-0.5 leading-tight">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-acento">Instituto Tecnológico Beltrán</span>
              <span className="text-xs font-medium sm:text-sm">Tecnicatura Superior en Analista de Sistemas</span>
            </div>
          </div>
          {onVolver && <BotonVolver onVolver={onVolver} className="border-borde text-texto-secundario hover:border-acento/50 hover:text-texto" />}
        </header>

        <div className="flex max-w-[560px] flex-1 flex-col justify-center gap-6 lg:gap-11">
          <div className="flex flex-col gap-3 lg:gap-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-acento lg:text-xs">Colación de grado</span>
            <h2 className="text-2xl font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-3xl lg:text-[50px]">Sistema de Colaciones</h2>
            <p className="text-xs leading-relaxed text-apagado sm:text-sm lg:text-base">
              Ceremonias, egresados, butacas y control de ingreso, todo en un solo lugar.
            </p>
          </div>
          <PasosCircuito />
        </div>

        <footer className="hidden flex-wrap items-center justify-between gap-3 text-xs text-tenue lg:flex">
          <span>Instituto Tecnológico Beltrán · Sistema de Gestión Institucional de Colaciones</span>
        </footer>
      </section>

      <section className="flex min-w-0 flex-1 flex-col items-center justify-start bg-fondo px-5 py-8 sm:px-10 lg:justify-center lg:px-12 lg:py-12">
        <div className="w-full max-w-[400px]">{children}</div>
        <p className="mt-8 text-center text-[11px] text-tenue lg:hidden">Instituto Tecnológico Beltrán · SiGIC</p>
      </section>
    </main>
  )
}
