import { ChevronRight } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'

/** Las últimas personas que pasaron por la puerta. */
export function UltimasEntradas({ ingresos = [], alVerReportes }) {
  return (
    <Tarjeta
      titulo="Últimas entradas"
      descripcion="Las últimas personas que pasaron por la puerta"
      acciones={<Boton variante="fantasma" tamano="chico" onClick={alVerReportes}>Ver reportes <ChevronRight size={14} aria-hidden="true" /></Boton>}
    >
      {ingresos.length ? (
        <ul className="m-0 max-h-60 list-none divide-y divide-borde overflow-y-auto p-0">
          {ingresos.map((i) => (
            <li key={i.id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <p className="m-0 truncate text-sm font-bold text-texto">{i.nombre}</p>
                <p className="m-0 truncate text-xs text-apagado">{i.relacion || 'Acompañante'} de {i.egresado}</p>
              </div>
              <Insignia tono="exito">{i.hora}</Insignia>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 py-6 text-center text-sm text-apagado">Todavía no entró nadie.</p>
      )}
    </Tarjeta>
  )
}
