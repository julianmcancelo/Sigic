import { obtenerConfigCategoria } from '../datos/auditoria'

/** Etiqueta de color con el ícono de la categoría del movimiento. */
export function renderBadgeAccion(accion, entidad) {
  const config = obtenerConfigCategoria(accion, entidad)
  const Icono = config.icono
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-bold border ${config.colorBadge} transition-all`}
    >
      <Icono size={12} className="shrink-0" />
      <span className="truncate max-w-[150px]">{accion}</span>
    </span>
  )
}
