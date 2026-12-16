import { LogOut, Smartphone } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { estadoDispositivo, filtrarDispositivos, nombreDispositivo } from '../datos/personal'

const haceCuanto = (valor) => (valor ? new Date(valor).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : null)

/** Pestaña «Celulares»: los teléfonos con la app de portería, quién los usa y cómo están. */
export function PestanaDispositivos({ dispositivos, busqueda, alBuscar }) {
  const visibles = filtrarDispositivos(dispositivos.dispositivos, busqueda)

  return (
    <div className="overflow-hidden rounded-2xl border border-borde bg-superficie">
      <div className="flex flex-col justify-between gap-3 border-b border-borde p-4 sm:flex-row sm:items-center">
        <Buscador valor={busqueda} alCambiar={alBuscar} etiqueta="Buscar celulares" placeholder="Buscar por celular o persona…" className="sm:max-w-sm" />
        <p className="text-sm text-apagado"><strong className="text-exito">{dispositivos.enLinea}</strong> conectados ahora</p>
      </div>

      {dispositivos.cargando ? (
        <Cargando texto="Buscando celulares…" className="py-16" />
      ) : !visibles.length ? (
        <EstadoVacio icono={Smartphone} className="m-4"
          titulo={busqueda ? 'Ningún celular coincide' : 'Todavía no hay celulares conectados'}
          descripcion={busqueda ? 'Probá con otro nombre.' : 'Cuando alguien entre a la app de portería, su celular aparece acá.'} />
      ) : (
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
          {visibles.map((d) => {
            const estado = estadoDispositivo(d)
            const ultimo = haceCuanto(d.ultimoAcceso)
            const sesionAbierta = Number(d.sesionActiva) === 1
            return (
              <article key={d.dispositivoId} className="flex flex-col gap-3 rounded-2xl border border-borde p-4">
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${d.enLinea ? 'bg-exito-suave text-exito' : 'bg-entrada text-tenue'}`}><Smartphone size={20} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="truncate text-sm text-texto">{nombreDispositivo(d)}</strong>
                      <Insignia tono={estado.tono}>{estado.texto}</Insignia>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-apagado">Lo usa <strong className="text-texto-secundario">{d.usuarioNombre || 'nadie por ahora'}</strong></p>
                    {ultimo && <p className="text-xs text-tenue">Último uso: {ultimo}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Boton tamano="chico" variante="fantasma" onClick={() => dispositivos.setSeleccionado(d)}>Ver datos del celular</Boton>
                  {sesionAbierta && (
                    <Boton tamano="chico" variante="peligro" icono={LogOut} cargando={dispositivos.desvinculandoId === d.dispositivoId}
                      onClick={() => dispositivos.cerrarSesionRemota(d.dispositivoId)} title="Por ejemplo, si se perdió o lo va a usar otra persona">
                      Desconectar
                    </Boton>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
