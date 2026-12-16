import { DoorOpen, Volume2, VolumeX, ArrowLeft, LogOut } from 'lucide-react'
import { EncabezadoModulo } from '@/compartido/diseno/componentes/EncabezadoModulo'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Título «Ingreso», la ceremonia (con selector si hay varias) y los botones del turno. */
export function EncabezadoIngreso({ entorno, sonidoHabilitado, alAlternarSonido, onVolver, onCerrarSesion }) {
  const { ceremonia, ceremonias, cambiandoCeremonia, cambiarCeremonia } = entorno
  const nombre = ceremonia?.nombre || 'Ceremonia'
  return (
    <EncabezadoModulo
      icono={DoorOpen}
      titulo="Ingreso"
      descripcion={
        ceremonias.length > 1 ? (
          <label className="inline-flex flex-wrap items-center gap-2">
            <span>Ceremonia:</span>
            <select
              value={ceremonia?.id || ''}
              onChange={(e) => cambiarCeremonia(e.target.value)}
              disabled={cambiandoCeremonia}
              className="rounded-control border border-borde bg-entrada px-2.5 py-1 text-sm font-bold text-texto outline-none focus:border-acento cursor-pointer"
            >
              {ceremonias.map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </select>
          </label>
        ) : (
          <>Hoy: <strong className="font-bold text-texto-secundario">{nombre}</strong>{ceremonia?.lugar ? ` · ${ceremonia.lugar}` : ''}</>
        )
      }
      acciones={(
        <>
          <Boton
            tamano="chico"
            variante={sonidoHabilitado ? 'suave' : 'secundario'}
            icono={sonidoHabilitado ? Volume2 : VolumeX}
            onClick={alAlternarSonido}
            aria-pressed={sonidoHabilitado}
          >
            {sonidoHabilitado ? 'Sonido' : 'Sin sonido'}
          </Boton>
          {onVolver && <Boton tamano="chico" icono={ArrowLeft} onClick={onVolver}>Volver</Boton>}
          {onCerrarSesion && <Boton tamano="chico" variante="peligro" icono={LogOut} onClick={onCerrarSesion}>Terminar turno</Boton>}
        </>
      )}
    />
  )
}
