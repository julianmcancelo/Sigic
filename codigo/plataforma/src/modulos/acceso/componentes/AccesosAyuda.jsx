import { BookOpen, LifeBuoy } from 'lucide-react'

/** Manual y soporte, debajo del formulario. */
export function AccesosAyuda({ onIrAManual }) {
  const irAManual = (evento) => {
    if (!onIrAManual) return
    evento.preventDefault()
    onIrAManual()
  }

  return (
    <div className="border-t border-borde pt-4">
      <nav aria-label="Ayuda" className="flex items-center justify-center gap-6 text-xs font-semibold text-apagado">
        <a href="/manual" onClick={irAManual} className="flex items-center gap-1.5 hover:text-acento"><BookOpen size={13} /> Manual de uso</a>
        <span className="text-tenue">·</span>
        <a href="mailto:soporte@ibeltran.com.ar" className="flex items-center gap-1.5 hover:text-acento"><LifeBuoy size={13} /> Pedir ayuda</a>
      </nav>
    </div>
  )
}
