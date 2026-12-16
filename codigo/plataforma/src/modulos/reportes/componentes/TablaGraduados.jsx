import { useMemo, useState } from 'react'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { butaca, estadoGraduado, filtrarGraduados } from '../datos/reportes'

const TH = 'px-3 py-2.5 text-left text-xs font-bold text-apagado'

/** Lista de graduados con su estado y butaca. */
export function TablaGraduados({ graduados }) {
  const [busqueda, setBusqueda] = useState('')
  const lista = useMemo(() => filtrarGraduados(graduados, busqueda), [graduados, busqueda])
  return (
    <div className="space-y-3">
      <Buscador valor={busqueda} alCambiar={setBusqueda} etiqueta="Buscar graduado" placeholder="Buscar por nombre, DNI, legajo o carrera…" />
      <div className="overflow-x-auto rounded-2xl border border-borde">
        <table className="w-full text-sm">
          <thead className="border-b border-borde bg-fondo">
            <tr><th className={TH}>#</th><th className={TH}>Nombre</th><th className={TH}>Carrera</th><th className={TH}>DNI y legajo</th><th className={TH}>Estado</th><th className={TH}>Butaca</th><th className={TH}>Promedio</th></tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {!lista.length ? (
              <tr><td colSpan={7} className="py-10 text-center text-sm text-apagado">Ningún graduado coincide con la búsqueda.</td></tr>
            ) : lista.map((g, n) => {
              const estado = estadoGraduado(g)
              return (
                <tr key={g.id} className="hover:bg-entrada">
                  <td className="px-3 py-2.5 text-xs text-apagado">{n + 1}</td>
                  <td className="px-3 py-2.5 font-bold text-texto">{g.nombre}</td>
                  <td className="px-3 py-2.5 text-texto-secundario">{g.carrera}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-texto-secundario">DNI {g.dni}{g.legajo ? ` · Legajo ${g.legajo}` : ''}</td>
                  <td className="px-3 py-2.5"><Insignia tono={estado.tono}>{estado.texto}</Insignia></td>
                  <td className="px-3 py-2.5 text-texto-secundario">{butaca(g)}</td>
                  <td className="px-3 py-2.5 text-texto-secundario">{g.promedio || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
