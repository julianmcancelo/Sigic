import { Clock3 } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { formatearFecha } from '../datos/fase'

/** La próxima ceremonia programada, con acceso para prepararla. */
export function SiguienteCeremonia({ ceremonia, alPreparar }) {
  return (
    <Tarjeta titulo="La que sigue" descripcion="Próxima ceremonia programada">
      {ceremonia ? (
        <div>
          <p className="m-0 flex items-center gap-2 text-base font-black text-texto"><Clock3 size={16} className="text-acento" aria-hidden="true" /> {ceremonia.nombre}</p>
          <p className="m-0 mt-1 text-sm text-texto-secundario">{formatearFecha(ceremonia.fecha)}</p>
          <p className="m-0 text-sm text-apagado">{ceremonia.lugar || 'Lugar a definir'}</p>
          <Boton className="mt-4" variante="suave" tamano="chico" onClick={alPreparar}>Prepararla</Boton>
        </div>
      ) : (
        <p className="m-0 py-4 text-sm text-apagado">No hay otra ceremonia programada.</p>
      )}
    </Tarjeta>
  )
}
