import { Loader2 } from 'lucide-react'
import { unirClases } from '@/compartido/diseno/tokens'

/** Indicador de carga. texto opcional; enLinea para usarlo dentro de una fila. */
export function Cargando({ texto = 'Cargando…', enLinea = false, className = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={unirClases('flex items-center gap-2 text-sm font-semibold text-apagado', enLinea ? 'inline-flex' : 'justify-center py-10', className)}
    >
      <Loader2 size={18} className="animate-spin text-acento" aria-hidden="true" />
      {texto}
    </div>
  )
}
