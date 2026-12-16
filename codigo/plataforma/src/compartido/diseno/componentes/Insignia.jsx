import { unirClases } from '@/compartido/diseno/tokens'

const TONOS = {
  neutro: 'bg-entrada text-apagado border-borde',
  info: 'bg-suave text-acento border-transparent',
  exito: 'bg-exito-suave text-exito border-transparent',
  alerta: 'bg-alerta-suave text-alerta border-transparent',
  peligro: 'bg-peligro-suave text-peligro border-transparent',
}

/** Etiqueta corta de estado. tono: neutro | info | exito | alerta | peligro. */
export function Insignia({ tono = 'neutro', icono: Icono = null, className = '', children }) {
  return (
    <span className={unirClases('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-extrabold', TONOS[tono] || TONOS.neutro, className)}>
      {Icono && <Icono size={12} aria-hidden="true" />}
      {children}
    </span>
  )
}
