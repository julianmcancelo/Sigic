import { CheckCircle2, RotateCcw } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { ListaHistorialGraduado } from '@/modulos/portal-graduado/componentes/TarjetaParticipacion'
import { ceremoniaActiva, estadoParticipacion, plazoConfirmacion } from '@/modulos/portal-graduado/datos/participacion'
import { EncabezadoPortal } from '@/modulos/portal-graduado/componentes/EncabezadoPortal'
import '@/modulos/portal-graduado/portal-graduado.css'

export { ListaHistorialGraduado }

/** Consulta de participaciones: rechazadas o de ceremonias que ya cerraron. */
export function HistorialGraduado({ graduado, onCerrarSesion, onCambiarCeremonia, onRevertirRechazo }) {
  const historial = graduado.historial?.length ? graduado.historial : [graduado]
  const estado = estadoParticipacion(graduado)
  const puedeRevertir = ceremoniaActiva(graduado) && graduado.estado === 'RECHAZADO' && !plazoConfirmacion(graduado).vencido && typeof onRevertirRechazo === 'function'

  return (
    <div className="portal-fondo min-h-dvh text-texto">
      <EncabezadoPortal nombreCeremonia="Tus ceremonias" alCerrarSesion={onCerrarSesion} />
      <main className="mx-auto max-w-5xl px-4 pb-12 pt-8 sm:px-6 lg:pt-12">
        <header className="portal-entra mb-8 flex flex-col gap-3">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-borde bg-superficie px-3 py-1 text-[11px] font-semibold text-apagado">
            <span className="h-1.5 w-1.5 rounded-full bg-exito" aria-hidden="true" /> DNI {graduado.dni} · {historial.length} {historial.length === 1 ? 'participación' : 'participaciones'}
          </span>
          <h1 className="m-0 text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-4xl lg:text-[52px]">{graduado.nombre}</h1>
          <p className="m-0 text-sm text-apagado sm:text-base">Tus ceremonias de colación, en un solo lugar.</p>
        </header>

        <section className="portal-tarjeta portal-entra portal-entra-2 mb-10 p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-bold text-apagado">Participación seleccionada</p>
              <h2 className="mt-2 text-xl font-black">{graduado.ceremonia_nombre || 'Ceremonia de colación'}</h2>
              <p className="mt-1 text-sm font-bold text-acento">{graduado.carrera || 'Carrera no informada'}</p>
              <span className={`mt-4 inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${estado.clases}`}>
                <estado.Icono size={14} /> {estado.texto}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {puedeRevertir && (
                <Boton variante="primario" icono={CheckCircle2} onClick={onRevertirRechazo}>Ahora sí quiero participar</Boton>
              )}
              <Boton variante="secundario" icono={RotateCcw} onClick={onCambiarCeremonia}>Elegir otra ceremonia</Boton>
            </div>
          </div>
        </section>

        <div className="mb-5">
          <h2 className="text-2xl font-extrabold tracking-tight">Historial de ceremonias</h2>
          <p className="mt-1 text-sm text-apagado">Las ceremonias que ya cerraron quedan para consulta y no cambian tus inscripciones actuales.</p>
        </div>
        <ListaHistorialGraduado historial={historial} actualId={graduado.id} />
      </main>
    </div>
  )
}
