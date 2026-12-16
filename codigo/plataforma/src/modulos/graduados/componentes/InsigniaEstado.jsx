import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { estadoDe } from '@/modulos/graduados/datos/estados'

/** Estado del flujo del graduado como insignia con ícono. */
export function InsigniaEstado({ graduado, className = '' }) {
  const estado = estadoDe(graduado)
  return (
    <Insignia tono={estado.tono} icono={estado.icono} className={`shrink-0 py-1 text-[10px] uppercase tracking-wider ${className}`}>
      {estado.etiqueta}
    </Insignia>
  )
}
