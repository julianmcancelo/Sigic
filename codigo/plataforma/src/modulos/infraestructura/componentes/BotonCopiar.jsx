import { Copy, Check } from 'lucide-react'
import { useState } from 'react'

export function BotonCopiar({ texto, label = 'Copiar', size = 11, className = '' }) {
  const [copiado, setCopiado] = useState(false)

  const manejarCopia = async (e) => {
    e.stopPropagation()
    if (!texto) return
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch {
      // Fallback
    }
  }

  return (
    <button
      type="button"
      onClick={manejarCopia}
      title={`Copiar ${label}`}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium transition cursor-pointer select-none ${
        copiado
          ? 'bg-emerald-500 text-white'
          : 'bg-entrada hover:bg-slate-200 text-texto-secundario dark:bg-slate-800 dark:text-slate-300'
      } ${className}`}
    >
      {copiado ? <Check size={size} className="stroke-[2.5]" /> : <Copy size={size} />}
      <span>{copiado ? '¡Copiado!' : label}</span>
    </button>
  )
}

/**
 * Componente Principal: PanelAuditoriaMovimientos
 */
