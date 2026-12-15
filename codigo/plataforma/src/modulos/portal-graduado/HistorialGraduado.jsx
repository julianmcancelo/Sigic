import { CheckCircle2, LogOut, RotateCcw } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { ListaHistorialGraduado } from '@/modulos/portal-graduado/componentes/TarjetaParticipacion'
import { ceremoniaActiva, estadoParticipacion, plazoConfirmacion } from '@/modulos/portal-graduado/datos/participacion'

export { ListaHistorialGraduado }

/** Consulta de participaciones: rechazadas o de ceremonias que ya cerraron. */
export function HistorialGraduado({ graduado, onCerrarSesion, onCambiarCeremonia, onRevertirRechazo }) {
  const historial = graduado.historial?.length ? graduado.historial : [graduado]
  const estado = estadoParticipacion(graduado)
  const puedeRevertir = ceremoniaActiva(graduado) && graduado.estado === 'RECHAZADO' && !plazoConfirmacion(graduado).vencido && typeof onRevertirRechazo === 'function'

  return (
    <main className="min-h-dvh bg-fondo px-4 py-6 text-texto sm:px-8 sm:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-5 rounded-[28px] bg-marca p-6 text-sobre-marca shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <img src="/logo-oficial.png" alt="SiGIC" className="h-14 w-14 rounded-2xl bg-white object-contain p-1.5" />
            <div>
              <p className="text-xs font-bold opacity-75">Tus ceremonias</p>
              <h1 className="mt-1 text-2xl font-black">{graduado.nombre}</h1>
              <p className="mt-1 text-xs opacity-75">DNI {graduado.dni} · {historial.length} {historial.length === 1 ? 'participación' : 'participaciones'}</p>
            </div>
          </div>
          <button onClick={onCerrarSesion} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold hover:bg-white/20 cursor-pointer">
            <LogOut size={15} /> Cerrar sesión
          </button>
        </header>

        <section className="mb-8 rounded-[24px] border border-borde bg-superficie p-6 shadow-sm">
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
          <h2 className="text-2xl font-black">Historial de ceremonias</h2>
          <p className="mt-1 text-sm text-apagado">Las ceremonias que ya cerraron quedan para consulta y no cambian tus inscripciones actuales.</p>
        </div>
        <ListaHistorialGraduado historial={historial} actualId={graduado.id} />
      </div>
    </main>
  )
}
