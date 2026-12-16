import { Smartphone, RefreshCw, X } from 'lucide-react'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { haceCuanto } from '../datos/constantes'

/** Celulares que hoy pueden registrar ingresos, con su estado y el botón para quitarlos. */
export function CelularesConectados({ terminales }) {
  const { dispositivos, cargando, desvinculandoId, cargar, desvincular } = terminales
  return (
    <Tarjeta
      titulo={`Celulares conectados (${dispositivos.length})`}
      descripcion="Estos celulares pueden registrar ingresos. Se actualiza solo."
      acciones={<Boton tamano="chico" variante="fantasma" icono={RefreshCw} cargando={cargando} onClick={cargar}>Actualizar</Boton>}
    >
      {dispositivos.length === 0 ? (
        <div className="rounded-tarjeta border border-dashed border-borde bg-entrada px-4 py-8 text-center">
          <Smartphone size={28} className="mx-auto text-tenue" aria-hidden="true" />
          <p className="m-0 mt-2 text-sm font-bold text-texto">Todavía no hay ningún celular conectado</p>
          <p className="m-0 mt-1 text-sm text-apagado">Seguí los dos pasos de arriba y va a aparecer acá.</p>
        </div>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 md:grid-cols-2">
          {dispositivos.map((d, i) => (
            <FilaCelular
              key={d.dispositivoId || `sin-id-${i}`}
              dispositivo={d}
              quitando={desvinculandoId === d.dispositivoId}
              alQuitar={() => desvincular(d.dispositivoId)}
            />
          ))}
        </ul>
      )}
    </Tarjeta>
  )
}

function FilaCelular({ dispositivo, quitando, alQuitar }) {
  const activo = Boolean(dispositivo.enLinea)
  const cuando = haceCuanto(dispositivo.ultimoAcceso)
  return (
    <li className="flex items-center gap-3 rounded-tarjeta border border-borde bg-entrada p-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-control bg-suave text-acento">
        <Smartphone size={18} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-sm font-bold text-texto">{dispositivo.usuarioNombre || dispositivo.usuarioEmail || 'Sin nombre'}</p>
        <p className="m-0 truncate text-xs text-apagado">
          {dispositivo.nombreDispositivo || dispositivo.modelo || 'Celular'}
          {cuando ? ` · usado ${cuando}` : ''}
        </p>
      </div>
      <Insignia tono={activo ? 'exito' : 'neutro'}>{activo ? 'Activo' : 'Sin señal'}</Insignia>
      <Boton tamano="chico" variante="fantasma" icono={X} cargando={quitando} onClick={alQuitar} aria-label="Quitar este celular" className="text-peligro">
        <span className="hidden sm:inline">Quitar</span>
      </Boton>
    </li>
  )
}
