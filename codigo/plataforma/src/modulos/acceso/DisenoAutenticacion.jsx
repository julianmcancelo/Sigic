import { ArrowLeft } from 'lucide-react'
import { PRESENTACION } from '@/modulos/acceso/datos/guiasAcceso'
import { GuiaAnimada } from '@/modulos/acceso/componentes/guia/GuiaAnimada'
import './diseno-autenticacion.css'

function BotonVolver({ onVolver }) {
  return (
    <button
      type="button"
      onClick={onVolver}
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-apagado transition hover:bg-superficie hover:text-texto cursor-pointer"
    >
      <ArrowLeft size={14} /> Volver al inicio
    </button>
  )
}

function Encabezado({ onVolver }) {
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-5 pt-5 sm:px-8 lg:pt-7">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-superficie shadow-sm ring-1 ring-borde">
          <img src="/logo.png" alt="" className="h-6 w-6 object-contain" />
        </span>
        <span className="flex flex-col leading-tight">
          <b className="text-sm font-bold tracking-tight text-texto">SiGIC</b>
          <span className="text-[11px] text-apagado">Instituto Tecnológico Beltrán</span>
        </span>
      </div>
      {onVolver && <BotonVolver onVolver={onVolver} />}
    </header>
  )
}

/**
 * Marco de las pantallas de ingreso: fondo claro con luces suaves, presentación y guía animada
 * a la izquierda y el formulario en una tarjeta de vidrio a la derecha.
 * `variante`: 'personal', 'graduado' o 'restablecer' (elige textos y guía).
 */
export function DisenoAutenticacion({ children, centrado = false, onVolver, variante = 'personal' }) {
  const presentacion = PRESENTACION[variante] || PRESENTACION.personal

  if (centrado) {
    return (
      <main className="acceso-fondo relative flex min-h-dvh flex-col font-sans text-texto">
        <Encabezado onVolver={onVolver} />
        <div className="relative z-10 flex flex-1 items-center justify-center p-4 sm:p-6">
          <div className="acceso-tarjeta w-full max-w-md p-8">{children}</div>
        </div>
      </main>
    )
  }

  return (
    <main className="acceso-fondo relative flex min-h-dvh flex-col font-sans text-texto">
      <Encabezado onVolver={onVolver} />

      <div className="relative z-10 mx-auto grid w-full max-w-[1180px] flex-1 grid-cols-1 items-center gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_440px] lg:gap-16 lg:py-10">
        <section className="flex flex-col gap-6 lg:gap-8">
          <div className="flex flex-col gap-3">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-borde bg-superficie px-3 py-1 text-[11px] font-semibold text-apagado">
              <span className="h-1.5 w-1.5 rounded-full bg-exito" /> Sistema de Colaciones · v1.0
            </span>
            <h2 className="text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] text-texto sm:text-4xl lg:text-[52px]">
              {presentacion.titulo}
            </h2>
            <p className="max-w-[520px] text-sm leading-relaxed text-apagado sm:text-base lg:text-lg">{presentacion.bajada}</p>
          </div>
          <div className="hidden lg:block">
            <GuiaAnimada key={variante} variante={variante} />
          </div>
        </section>

        <section className="acceso-tarjeta w-full p-6 sm:p-8">{children}</section>
      </div>

      <footer className="relative z-10 pb-5 text-center text-[11px] text-tenue">
        Instituto Tecnológico Beltrán · Sistema de Gestión Institucional de Colaciones
      </footer>
    </main>
  )
}
