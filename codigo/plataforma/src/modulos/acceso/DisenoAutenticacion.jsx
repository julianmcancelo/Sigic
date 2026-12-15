import React from 'react'
import { ArrowLeft } from 'lucide-react'

const PASOS_CIRCUITO = [
  {
    numero: 1,
    titulo: 'Importar el padrón',
    descripcion: 'Carga masiva de egresados desde Excel.',
  },
  {
    numero: 2,
    titulo: 'Confirmar invitados',
    descripcion: 'Cada egresado confirma por invitación, sin contraseña.',
  },
  {
    numero: 3,
    titulo: 'Asignar butacas',
    descripcion: 'Cada asignación queda registrada con fecha y usuario.',
  },
  {
    numero: 4,
    titulo: 'Acreditar en puerta',
    descripcion: 'El día de la ceremonia se controla cada pase grupal.',
    destacado: true,
  },
]

export function DisenoAutenticacion({ children, centrado = false, onVolver }) {
  if (centrado) {
    return (
      <main className="relative flex min-h-dvh flex-col items-center justify-center bg-[#F5F7FA] p-4 sm:p-6 text-[#0B1220] font-sans">
        {onVolver && (
          <button
            onClick={onVolver}
            className="absolute top-6 left-6 inline-flex items-center gap-2 rounded-lg border border-[#D0D6DE] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A3341] shadow-xs hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Inicio</span>
          </button>
        )}
        <div className="w-full max-w-md rounded-2xl border border-[#DDE2E9] bg-white p-8 shadow-sm">
          {children}
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-dvh w-full grid grid-cols-1 lg:grid-cols-2 bg-[#F5F7FA] text-[#0B1220] font-sans">
      {/* Panel institucional izquierdo (#12151A) */}
      <section className="relative flex flex-col justify-between gap-6 lg:gap-10 bg-[#12151A] px-5 py-5 sm:px-8 sm:py-6 lg:px-14 lg:py-10 text-[#E6E8EB]">
        {/* Header institucional */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#1662D6] p-2">
              <img
                src="/logo.png"
                alt="SiGIC"
                className="h-full w-full object-contain brightness-0 invert"
              />
            </div>
            <div className="flex flex-col gap-0.5 leading-tight">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6FB6FF]">
                Instituto Tecnológico Beltrán
              </span>
              <span className="text-xs sm:text-sm font-medium text-[#E6E8EB]">
                Tecnicatura Superior en Analista de Sistemas
              </span>
            </div>
          </div>

          {onVolver && (
            <button
              onClick={onVolver}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#2E3540] px-3.5 text-[13px] font-medium text-[#C9CFD6] hover:border-[#3B9EFF]/50 hover:text-white transition-colors cursor-pointer"
            >
              <span aria-hidden="true">←</span>
              <span>Inicio</span>
            </button>
          )}
        </header>

        {/* Bloque central + Stepper 1-4 */}
        <div className="flex flex-1 flex-col justify-center gap-6 lg:gap-11 max-w-[560px]">
          <div className="flex flex-col gap-3 lg:gap-4">
            <span className="text-[11px] lg:text-xs font-semibold uppercase tracking-[0.12em] text-[#6FB6FF]">
              Colación de Grado · SiGIC
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-[50px] font-extrabold leading-[1.05] tracking-[-0.02em] text-white">
              Sistema de Colaciones
            </h2>
            <p className="text-xs sm:text-sm lg:text-base leading-relaxed text-[#A6AFBA]">
              Gestión integral de ceremonias, padrón de egresados, butacas y acreditación en puerta.
            </p>
          </div>

          {/* Stepper vertical (solo escritorio para que en móvil el login entre sin scroll) */}
          <ol className="hidden lg:flex flex-col list-none m-0 p-0">
            {PASOS_CIRCUITO.map((paso, idx) => {
              const esUltimo = idx === PASOS_CIRCUITO.length - 1
              return (
                <li key={paso.numero} className="flex gap-[18px]">
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                        paso.destacado
                          ? 'bg-[#1662D6] text-white'
                          : 'border border-[#3B9EFF] text-[#6FB6FF]'
                      }`}
                    >
                      {paso.numero}
                    </span>
                    {!esUltimo && (
                      <span className="w-px flex-1 min-h-[20px] bg-[#2A313B]" />
                    )}
                  </div>
                  <div className={`flex flex-col gap-1 pt-1 ${esUltimo ? 'pb-0' : 'pb-[22px]'}`}>
                    <span className="text-[15px] font-semibold text-white">
                      {paso.titulo}
                    </span>
                    <span className="text-sm leading-snug text-[#A6AFBA]">
                      {paso.descripcion}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {/* Footer institucional (escritorio) */}
        <footer className="hidden lg:flex items-center justify-between gap-3 flex-wrap text-xs text-[#7F8995]">
          <span>Instituto Tecnológico Beltrán · Sistema de Gestión Institucional de Colaciones</span>
          <span className="font-mono text-[11px]">SiGIC · v0.3.6</span>
        </footer>
      </section>

      {/* Panel derecho: Formulario */}
      <section className="flex min-w-0 flex-1 flex-col items-center justify-start lg:justify-center bg-[#F5F7FA] px-5 py-8 sm:px-10 lg:px-12 lg:py-12">
        <div className="w-full max-w-[400px]">
          {children}
        </div>
        <p className="mt-8 text-center text-[11px] text-[#7F8995] lg:hidden">
          Instituto Tecnológico Beltrán · SiGIC
        </p>
      </section>
    </main>
  )
}
