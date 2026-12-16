import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { EQUIPO_DESARROLLO } from '@/modulos/acceso/datos/equipoDesarrollo'

const iniciales = (nombre) => nombre.split(' ').slice(0, 2).map((parte) => parte[0]).join('').toUpperCase()

/** Qué es SiGIC y quiénes lo hicieron. */
export function ModalProyecto({ abierto, alCerrar }) {
  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo="Proyecto integrador final" descripcion="Prácticas Profesionalizantes 3 · Analista de Sistemas" ancho="chico"
      acciones={<Boton variante="primario" anchoCompleto onClick={alCerrar}>Cerrar</Boton>}>
      <p className="text-sm leading-relaxed text-texto-secundario">
        SiGIC es el sistema de gestión de ceremonias desarrollado como proyecto integrador en el Instituto Tecnológico Beltrán.
      </p>
      <p className="mt-4 mb-2 text-xs font-bold text-apagado">Equipo de desarrollo</p>
      <ul className="flex flex-wrap gap-2">
        {EQUIPO_DESARROLLO.map((integrante) => (
          <li key={integrante.nombre} title={integrante.rol} className="flex items-center gap-2 rounded-full bg-suave py-1 pl-1 pr-3 text-xs font-semibold text-texto">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primario text-[11px] font-black text-sobre-primario">{iniciales(integrante.nombre)}</span>
            {integrante.nombre}
          </li>
        ))}
      </ul>
    </Modal>
  )
}
