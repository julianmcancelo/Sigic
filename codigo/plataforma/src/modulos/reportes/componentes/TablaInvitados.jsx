import { useMemo, useState } from 'react'
import { DoorOpen } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { butaca, estaPresente, filtrarInvitados, graduadoDe } from '../datos/reportes'

const TH = 'px-3 py-2.5 text-left text-xs font-bold text-apagado'

/** Lista de invitados con su llegada; se puede marcar a mano que llegó. */
export function TablaInvitados({ invitados, graduados, ocupadoId, alMarcarLlegada }) {
  const [busqueda, setBusqueda] = useState('')
  const lista = useMemo(() => filtrarInvitados(invitados, graduados, busqueda), [invitados, graduados, busqueda])
  return (
    <div className="space-y-3">
      <Buscador valor={busqueda} alCambiar={setBusqueda} etiqueta="Buscar invitado" placeholder="Buscar por nombre, DNI o graduado…" />
      <div className="overflow-x-auto rounded-2xl border border-borde">
        <table className="w-full text-sm">
          <thead className="border-b border-borde bg-fondo">
            <tr><th className={TH}>#</th><th className={TH}>Invitado</th><th className={TH}>Viene con</th><th className={TH}>Tipo</th><th className={TH}>Butaca</th><th className={TH}>¿Llegó?</th><th className={TH}><span className="sr-only">Acción</span></th></tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {!lista.length ? (
              <tr><td colSpan={7} className="py-10 text-center text-sm text-apagado">Ningún invitado coincide con la búsqueda.</td></tr>
            ) : lista.map((i, n) => {
              const presente = estaPresente(i)
              return (
                <tr key={i.id} className="hover:bg-entrada">
                  <td className="px-3 py-2.5 text-xs text-apagado">{n + 1}</td>
                  <td className="px-3 py-2.5"><p className="font-bold text-texto">{i.nombre}</p><p className="text-xs text-apagado">{i.dni ? `DNI ${i.dni}` : 'Sin DNI'}</p></td>
                  <td className="px-3 py-2.5 text-texto-secundario">{graduadoDe(i, graduados)?.nombre || '—'}</td>
                  <td className="px-3 py-2.5 text-texto-secundario">{i.tipo || 'Acompañante'}</td>
                  <td className="px-3 py-2.5 text-texto-secundario">{butaca(i)}</td>
                  <td className="px-3 py-2.5">{presente ? <Insignia tono="exito">Llegó</Insignia> : <Insignia tono="neutro">Todavía no</Insignia>}</td>
                  <td className="px-3 py-2.5 text-right">
                    {!presente && <Boton tamano="chico" variante="suave" icono={DoorOpen} cargando={ocupadoId === i.id} onClick={() => alMarcarLlegada(i)}>Marcar que llegó</Boton>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
