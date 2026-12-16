import { CheckCircle2, WifiOff, UploadCloud } from 'lucide-react'
import { Tarjeta } from '@/compartido/diseno/componentes/Tarjeta'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { totalEsperado } from '../datos/constantes'

/** Cuánta gente ya entró, con barra de avance, y si todo está subido o falta internet. */
export function ResumenIngreso({ stats, conexion }) {
  const entraron = stats?.presentes || 0
  const total = totalEsperado(stats)
  const graduados = stats?.egresadosPresentes ?? 0
  const avance = total ? Math.min(100, Math.round((entraron / total) * 100)) : 0
  return (
    <Tarjeta>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="m-0 text-sm font-bold text-apagado">Ya entraron</p>
          <p className="m-0 flex items-baseline gap-2">
            <span className="text-5xl font-black tabular-nums text-texto">{entraron}</span>
            {total && <span className="text-lg font-bold text-apagado">de {total}</span>}
          </p>
          {stats?.totalEgresados ? (
            <p className="m-0 mt-1 text-sm text-texto-secundario">
              Graduados: <strong className="tabular-nums">{graduados}</strong> de {stats.totalEgresados}
            </p>
          ) : null}
        </div>
        <EstadoSubida conexion={conexion} />
      </div>
      {total && (
        <div className="mt-4 h-3 overflow-hidden rounded-full bg-pista" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={avance} aria-label="Personas que ya entraron">
          <div className="h-full rounded-full bg-primario transition-all duration-700" style={{ width: `${avance}%` }} />
        </div>
      )}
    </Tarjeta>
  )
}

function EstadoSubida({ conexion }) {
  const { enLinea, pendientes, sincronizando, sincronizarPendientes } = conexion
  if (!enLinea) {
    return (
      <div className="max-w-sm rounded-control bg-alerta-suave px-4 py-3 text-sm text-alerta">
        <p className="m-0 flex items-center gap-2 font-bold"><WifiOff size={16} aria-hidden="true" /> Sin internet</p>
        <p className="m-0 mt-0.5">Tranqui, se sigue anotando. Se sube solo cuando vuelva.{pendientes > 0 ? ` Quedan ${pendientes} por subir.` : ''}</p>
      </div>
    )
  }
  if (pendientes > 0) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-control bg-alerta-suave px-4 py-3 text-sm font-bold text-alerta">
        <span>Hay {pendientes} {pendientes === 1 ? 'ingreso' : 'ingresos'} sin subir</span>
        <Boton tamano="chico" variante="primario" icono={UploadCloud} cargando={sincronizando} onClick={sincronizarPendientes}>
          Subir ahora
        </Boton>
      </div>
    )
  }
  return (
    <p className="m-0 flex items-center gap-2 rounded-control bg-exito-suave px-4 py-2.5 text-sm font-bold text-exito">
      <CheckCircle2 size={16} aria-hidden="true" /> Todo al día
    </p>
  )
}
