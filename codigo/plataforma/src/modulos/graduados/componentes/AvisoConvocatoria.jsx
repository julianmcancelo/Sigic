import { CheckCircle2, ArrowRight } from 'lucide-react'

/** Aviso para pasar al paso 3 (convocatoria) cuando ya hay alumnos cargados. */
export function AvisoConvocatoria({ totalGraduados, alContinuar }) {
  return (
    <div className="flex flex-col items-start justify-between gap-3.5 rounded-2xl border border-acento/20 bg-suave p-4 shadow-xs sm:flex-row sm:items-center sm:p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primario text-sobre-primario shadow-xs">
          <CheckCircle2 size={20} />
        </div>
        <div>
          <p className="text-sm font-black leading-tight text-texto">Padrón cargado ({totalGraduados} alumnos registrados)</p>
          <p className="mt-0.5 text-xs font-medium text-texto-secundario">
            ¿Listo para continuar? Despachá las invitaciones con tokens OTP por correo institucional.
          </p>
        </div>
      </div>
      <button
        id="btn-paso3-convocatoria"
        type="button"
        onClick={alContinuar}
        className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primario px-4 py-2.5 text-xs font-black uppercase tracking-wider text-sobre-primario shadow-xs transition hover:brightness-110 active:scale-95 cursor-pointer"
      >
        <span>Paso 3: Convocatoria</span>
        <ArrowRight size={14} />
      </button>
    </div>
  )
}
