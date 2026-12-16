import { Modal } from '@/compartido/diseno/componentes/Modal'
import { EQUIPO_DESARROLLO } from '@/modulos/acceso/datos/equipoDesarrollo'

/** Quiénes hicieron el sistema (proyecto final del Instituto). */
export function ModalEquipo({ abierto, alCerrar }) {
  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo="Nuestro equipo" descripcion="Proyecto final · Instituto Tecnológico Beltrán" ancho="chico">
      <ul className="space-y-1">
        {EQUIPO_DESARROLLO.map((integrante) => (
          <li key={integrante.nombre} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-suave">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primario text-sm font-black text-sobre-primario">
              {integrante.nombre.charAt(0)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-texto">{integrante.nombre}</span>
              <span className="block text-xs text-apagado">{integrante.rol}</span>
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  )
}
