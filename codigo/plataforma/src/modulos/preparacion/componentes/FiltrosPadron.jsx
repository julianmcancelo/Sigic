import { Buscador } from '@/compartido/diseno/componentes/Buscador'

const CAMPO = 'h-9 rounded-control border border-borde bg-superficie px-2.5 text-xs font-semibold text-texto-secundario outline-none transition focus:border-acento focus:ring-2 focus:ring-acento/20 cursor-pointer'

/** Búsqueda, filtro rápido por butaca y dos listas para asistencia y juramento. filtros: { asistencia, asignacion, juramento, busqueda }. */
export function FiltrosPadron({ filtros, alCambiar, totales, mostrados }) {
  const cambiar = (clave) => (valor) => alCambiar({ ...filtros, [clave]: valor })
  const butacas = [
    { id: 'TODOS', texto: 'Todos', cantidad: totales.graduados },
    { id: 'SIN_ASIENTO', texto: 'Sin butaca', cantidad: totales.sinButaca },
    { id: 'CON_ASIENTO', texto: 'Con butaca', cantidad: totales.graduadosUbicados },
  ]
  return (
    <div className="space-y-2.5 border-b border-borde bg-fondo p-3">
      <Buscador valor={filtros.busqueda} alCambiar={cambiar('busqueda')} etiqueta="Buscar en el padrón" placeholder="Buscar por nombre, DNI, carrera o butaca…" />
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Butaca" className="inline-flex rounded-control border border-borde bg-superficie p-0.5">
          {butacas.map(({ id, texto, cantidad }) => (
            <button key={id} type="button" aria-pressed={filtros.asignacion === id} onClick={() => cambiar('asignacion')(id)}
              className={`h-8 rounded-[8px] px-3 text-xs font-bold transition cursor-pointer ${filtros.asignacion === id ? 'bg-primario text-sobre-primario' : 'text-apagado hover:text-texto'}`}>
              {texto} <span className="tabular-nums opacity-80">({cantidad})</span>
            </button>
          ))}
        </div>
        <select aria-label="Asistencia" value={filtros.asistencia} onChange={(e) => cambiar('asistencia')(e.target.value)} className={CAMPO}>
          <option value="TODOS">Cualquier respuesta</option>
          <option value="CONFIRMADOS">Confirmaron ({totales.confirmados})</option>
          <option value="PENDIENTES">Sin responder ({totales.pendientes})</option>
          <option value="RECHAZADOS">No asisten ({totales.rechazados})</option>
        </select>
        <select aria-label="Juramento" value={filtros.juramento} onChange={(e) => cambiar('juramento')(e.target.value)} className={CAMPO}>
          <option value="TODOS">Cualquier juramento</option>
          <option value="DIOS_Y_PATRIA">Dios y Patria ({totales.porDios})</option>
          <option value="PATRIA">Por la Patria ({totales.porPatria})</option>
        </select>
        <span className="ml-auto text-xs font-semibold text-apagado">Mostrando {mostrados} de {totales.graduados}</span>
      </div>
    </div>
  )
}
