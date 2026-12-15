import { BookOpen, ChevronRight, GraduationCap, Users } from 'lucide-react'

function Opcion({ Icono, titulo, detalle, onClick }) {
  return (
    <button type="button" onClick={onClick} className="group relative flex w-full items-center gap-3.5 rounded-2xl border border-borde bg-superficie p-4 text-left transition hover:border-acento/40 hover:bg-suave active:scale-[0.98] cursor-pointer">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-suave text-acento transition group-hover:bg-primario group-hover:text-sobre-primario">
        <Icono size={20} />
      </span>
      <span>
        <span className="block text-sm font-bold text-texto">{titulo}</span>
        <span className="block text-xs text-apagado">{detalle}</span>
      </span>
      <ChevronRight size={16} className="absolute right-4 text-tenue transition group-hover:translate-x-1 group-hover:text-acento" />
    </button>
  )
}

/** Elegir cómo entrar: personal, graduado o manual. */
export function MenuAcceso({ onSeleccionarAdmin, onSeleccionarEgresado, onSeleccionarManual, alVolver }) {
  return (
    <div className="relative z-10 flex w-full max-w-sm flex-col rounded-tarjeta border border-borde bg-superficie px-6 py-8 shadow-tarjeta animate-aparecer">
      <div className="mb-5 flex items-center justify-between border-b border-borde pb-3">
        <h2 className="text-lg font-black text-texto">¿Cómo querés entrar?</h2>
        <button type="button" onClick={alVolver} className="rounded-lg px-2.5 py-1 text-xs font-bold text-apagado hover:bg-suave hover:text-texto cursor-pointer">Volver</button>
      </div>
      <div className="space-y-3">
        <Opcion Icono={Users} titulo="Personal del Instituto" detalle="Organización, preparación y control" onClick={onSeleccionarAdmin} />
        <Opcion Icono={GraduationCap} titulo="Soy graduado" detalle="Confirmar asistencia, invitados y pase" onClick={onSeleccionarEgresado} />
        <Opcion Icono={BookOpen} titulo="Manual de uso" detalle="Guías paso a paso" onClick={onSeleccionarManual} />
      </div>
      <p className="mt-6 text-center text-xs text-tenue">Instituto Tecnológico Beltrán</p>
    </div>
  )
}
