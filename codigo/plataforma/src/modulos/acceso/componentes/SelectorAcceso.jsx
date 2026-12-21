import { GraduationCap, UserRound } from 'lucide-react'

/** Selector «Personal | Soy egresado» arriba del formulario del personal. */
export function SelectorAcceso({ onIrAEgresado }) {
  const irAEgresado = () => {
    if (onIrAEgresado) onIrAEgresado()
    else window.dispatchEvent(new CustomEvent('ir-a-login-egresado'))
  }

  return (
    <div className="grid grid-cols-2 gap-1 rounded-full bg-pista p-1" role="group" aria-label="¿Cómo querés ingresar?">
      <span aria-current="true" className="flex items-center justify-center gap-1.5 rounded-full bg-superficie py-2 text-xs font-bold text-texto shadow-sm">
        <UserRound size={14} aria-hidden="true" /> Personal
      </span>
      <button
        type="button"
        onClick={irAEgresado}
        className="flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-semibold text-apagado transition hover:text-texto cursor-pointer"
      >
        <GraduationCap size={14} aria-hidden="true" /> Soy egresado
      </button>
    </div>
  )
}
