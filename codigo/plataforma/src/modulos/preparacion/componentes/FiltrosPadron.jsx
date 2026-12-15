import { Buscador } from '@/compartido/diseno/componentes/Buscador'

/** Grupo de botones donde sólo uno queda elegido. opciones: [{ id, texto, cantidad }]. */
function Grupo({ etiqueta, opciones, valor, alCambiar }) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex flex-wrap rounded-control border border-borde bg-superficie p-0.5">
      {opciones.map(({ id, texto, cantidad }) => (
        <button key={id} type="button" onClick={() => alCambiar(id)} aria-pressed={valor === id}
          className={`h-7 rounded-[8px] px-2 text-[11px] font-bold transition cursor-pointer ${valor === id ? 'bg-primario text-sobre-primario' : 'text-apagado hover:text-texto'}`}>
          {texto} <span className="tabular-nums opacity-80">({cantidad})</span>
        </button>
      ))}
    </div>
  )
}

/** Búsqueda y filtros del padrón. filtros: { asistencia, asignacion, juramento, busqueda }. */
export function FiltrosPadron({ filtros, alCambiar, totales, mostrados }) {
  const cambiar = (clave) => (valor) => alCambiar({ ...filtros, [clave]: valor })
  return (
    <div className="space-y-2 border-b border-borde bg-fondo p-3">
      <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-center">
        <Buscador valor={filtros.busqueda} alCambiar={cambiar('busqueda')} etiqueta="Buscar en el padrón" placeholder="Buscar por nombre, DNI, carrera o butaca..." className="flex-1" />
        <span className="shrink-0 text-xs font-bold text-apagado">Mostrando {mostrados} de {totales.graduados}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Grupo etiqueta="Asistencia" valor={filtros.asistencia} alCambiar={cambiar('asistencia')} opciones={[
          { id: 'TODOS', texto: 'Todos', cantidad: totales.graduados },
          { id: 'CONFIRMADOS', texto: 'Confirmados', cantidad: totales.confirmados },
          { id: 'PENDIENTES', texto: 'Sin responder', cantidad: totales.pendientes },
          { id: 'RECHAZADOS', texto: 'No asisten', cantidad: totales.rechazados },
        ]} />
        <Grupo etiqueta="Butaca" valor={filtros.asignacion} alCambiar={cambiar('asignacion')} opciones={[
          { id: 'TODOS', texto: 'Todas', cantidad: totales.graduados },
          { id: 'SIN_ASIENTO', texto: 'Sin butaca', cantidad: totales.sinButaca },
          { id: 'CON_ASIENTO', texto: 'Con butaca', cantidad: totales.graduadosUbicados },
        ]} />
        <Grupo etiqueta="Juramento" valor={filtros.juramento} alCambiar={cambiar('juramento')} opciones={[
          { id: 'TODOS', texto: 'Cualquier juramento', cantidad: totales.graduados },
          { id: 'DIOS_Y_PATRIA', texto: 'Dios y Patria', cantidad: totales.porDios },
          { id: 'PATRIA', texto: 'Por la Patria', cantidad: totales.porPatria },
        ]} />
      </div>
    </div>
  )
}
