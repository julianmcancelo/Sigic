'use client'

import { Loader2 } from 'lucide-react'
import { unirClases } from '@/compartido/diseno/tokens'

const VARIANTES = {
  primario: 'bg-primario text-sobre-primario border-transparent hover:brightness-110',
  secundario: 'bg-superficie text-texto-secundario border-borde hover:bg-entrada',
  suave: 'bg-suave text-acento border-transparent hover:brightness-95',
  fantasma: 'bg-transparent text-texto-secundario border-transparent hover:bg-entrada',
  peligro: 'bg-peligro-suave text-peligro border-transparent hover:brightness-95',
}

const TAMANOS = {
  chico: 'h-8 px-3 text-xs gap-1.5',
  mediano: 'h-10 px-4 text-sm gap-2',
  grande: 'h-11 px-5 text-sm gap-2',
}

/**
 * Botón base. variante: primario | secundario | suave | fantasma | peligro.
 * tamano: chico | mediano | grande. icono: componente de lucide-react.
 */
export function Boton({
  variante = 'secundario',
  tamano = 'mediano',
  icono: Icono = null,
  cargando = false,
  anchoCompleto = false,
  type = 'button',
  className = '',
  children,
  disabled,
  ...resto
}) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      className={unirClases(
        'inline-flex items-center justify-center rounded-control border font-bold transition',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-acento/60',
        'disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[.98]',
        VARIANTES[variante] || VARIANTES.secundario,
        TAMANOS[tamano] || TAMANOS.mediano,
        anchoCompleto && 'w-full',
        className,
      )}
      {...resto}
    >
      {cargando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : Icono && <Icono size={16} aria-hidden="true" />}
      {children}
    </button>
  )
}
