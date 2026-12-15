import { ArrowRight, BookOpen, GraduationCap, LifeBuoy } from 'lucide-react'

/** «¿Sos egresado?», manual y soporte, debajo del formulario. */
export function AccesosAyuda({ onIrAEgresado, onIrAManual }) {
  const irAEgresado = () => {
    if (onIrAEgresado) onIrAEgresado()
    else window.dispatchEvent(new CustomEvent('ir-a-login-egresado'))
  }
  const irAManual = (evento) => {
    if (!onIrAManual) return
    evento.preventDefault()
    onIrAManual()
  }

  return (
    <div className="space-y-4 border-t border-borde pt-3">
      <button
        type="button"
        onClick={irAEgresado}
        className="group flex w-full items-center justify-between rounded-2xl border border-borde bg-entrada p-3.5 text-left transition hover:border-acento/40 hover:bg-suave cursor-pointer"
      >
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primario text-sobre-primario"><GraduationCap size={20} /></span>
          <span>
            <span className="block text-sm font-bold text-texto">¿Sos egresado?</span>
            <span className="block text-xs text-apagado">Mirá tu estado o descargá tu pase con QR</span>
          </span>
        </span>
        <ArrowRight size={15} className="ml-2 shrink-0 text-tenue transition group-hover:translate-x-0.5 group-hover:text-acento" />
      </button>

      <nav aria-label="Ayuda" className="flex items-center justify-center gap-6 text-xs font-semibold text-apagado">
        <a href="/manual" onClick={irAManual} className="flex items-center gap-1.5 hover:text-acento"><BookOpen size={13} /> Manual de uso</a>
        <span className="text-tenue">·</span>
        <a href="mailto:soporte@ibeltran.com.ar" className="flex items-center gap-1.5 hover:text-acento"><LifeBuoy size={13} /> Pedir ayuda</a>
      </nav>
    </div>
  )
}
