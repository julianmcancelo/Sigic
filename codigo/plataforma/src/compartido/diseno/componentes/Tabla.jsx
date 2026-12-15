import { unirClases } from '@/compartido/diseno/tokens'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'

/**
 * Tabla simple. columnas: [{ clave, titulo, alinear?: 'derecha', ancho?, celda?(fila) }].
 * filas: lista de objetos. claveFila(fila) devuelve la key (por defecto fila.id).
 */
export function Tabla({ columnas = [], filas = [], claveFila = (f) => f.id, vacio = 'No hay datos para mostrar.', alTocarFila, className = '' }) {
  if (!filas.length) return <EstadoVacio titulo={vacio} />
  return (
    <div className={unirClases('overflow-x-auto rounded-tarjeta border border-borde bg-superficie', className)}>
      <table className="w-full text-sm text-texto">
        <thead>
          <tr className="border-b border-borde bg-entrada text-left text-xs font-extrabold uppercase tracking-wider text-apagado">
            {columnas.map((c) => (
              <th key={c.clave} style={c.ancho ? { width: c.ancho } : undefined} className={unirClases('px-4 py-3', c.alinear === 'derecha' && 'text-right')}>
                {c.titulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr
              key={claveFila(fila)}
              onClick={alTocarFila ? () => alTocarFila(fila) : undefined}
              className={unirClases('border-b border-borde last:border-0', alTocarFila && 'cursor-pointer hover:bg-entrada')}
            >
              {columnas.map((c) => (
                <td key={c.clave} className={unirClases('px-4 py-3', c.alinear === 'derecha' && 'text-right tabular-nums')}>
                  {c.celda ? c.celda(fila) : fila[c.clave]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
