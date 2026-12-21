/**
 * PantallaAceptacion: el graduado acepta o rechaza la invitación a la ceremonia.
 * Se muestra cuando su estado es PENDIENTE (primer ingreso).
 */
import { useState } from 'react'
import { CheckCircle, History, Info, XCircle } from 'lucide-react'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { DetallesInvitacion } from '@/modulos/portal-graduado/componentes/DetallesInvitacion'
import { ModalRechazo } from '@/modulos/portal-graduado/componentes/ModalRechazo'
import { ListaHistorialGraduado } from '@/modulos/portal-graduado/componentes/TarjetaParticipacion'
import { plazoConfirmacion } from '@/modulos/portal-graduado/datos/participacion'
import '@/modulos/portal-graduado/portal-graduado.css'

export function PantallaAceptacion({ graduado, onAceptar, onRechazar }) {
  const [cargando, setCargando] = useState(false)
  const [mensaje, setMensaje] = useState(null)
  const [confirmandoRechazo, setConfirmandoRechazo] = useState(false)
  const [viendoHistorial, setViendoHistorial] = useState(false)
  const anteriores = (graduado.historial || []).filter((registro) => String(registro.id) !== String(graduado.id))
  const plazo = plazoConfirmacion(graduado)

  async function responder(accion, textoError) {
    setCargando(true)
    setMensaje(null)
    try {
      await accion()
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err?.message || textoError })
    } finally {
      setCargando(false)
      setConfirmandoRechazo(false)
    }
  }

  return (
    <div className="portal-fondo flex min-h-dvh items-center justify-center px-4 py-8 text-texto">
      <div className="portal-entra w-full max-w-lg">
        <div className="portal-tarjeta p-8 text-center sm:p-10">
          <span className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-superficie shadow-sm ring-1 ring-borde">
            <img src="/logo.png" alt="SiGIC" className="h-10 w-10 object-contain" />
          </span>
          <h1 className="mb-2 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">¡Felicitaciones, {graduado.nombre?.split(' ')[0] || 'graduado/a'}!</h1>
          <p className="mb-6 text-sm text-apagado">Te invitamos a participar de la ceremonia de colación.</p>

          <DetallesInvitacion graduado={graduado} plazo={plazo} />

          {plazo.vencido && (
            <div className="mb-6 flex gap-3 rounded-2xl bg-alerta-suave p-4 text-left text-sm text-alerta">
              <Info size={18} className="mt-0.5 shrink-0" />
              <p>¿No llegaste a responder a tiempo? Acercate o comunicate con <strong>Bedelía del Instituto</strong> para que te inscriban a mano.</p>
            </div>
          )}

          {anteriores.length > 0 && (
            <button
              type="button"
              onClick={() => setViendoHistorial(true)}
              className="mb-6 flex w-full items-center justify-between rounded-2xl border border-borde bg-suave px-5 py-4 text-left transition hover:brightness-95 cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <History size={18} className="text-acento" />
                <span>
                  <span className="block text-sm font-bold text-acento">Ceremonias anteriores</span>
                  <span className="block text-xs text-apagado">Consultá tus otras carreras y ceremonias.</span>
                </span>
              </span>
              <span className="rounded-full bg-primario px-2.5 py-1 text-xs font-bold text-sobre-primario">{anteriores.length}</span>
            </button>
          )}

          <div className="mb-4"><Aviso mensaje={mensaje} alCerrar={() => setMensaje(null)} /></div>

          <div className="space-y-3">
            <Boton
              variante="primario"
              tamano="grande"
              anchoCompleto
              icono={CheckCircle}
              cargando={cargando}
              disabled={plazo.vencido}
              onClick={() => responder(onAceptar, 'No pudimos registrar tu respuesta. Probá de nuevo.')}
            >
              {plazo.vencido ? 'Ya cerró el plazo en línea' : 'Acepto participar'}
            </Boton>
            <Boton variante="peligro" tamano="grande" anchoCompleto icono={XCircle} disabled={cargando} onClick={() => setConfirmandoRechazo(true)}>
              No voy a participar
            </Boton>
            <p className="text-xs text-apagado">Tu respuesta vale sólo para esta carrera y esta ceremonia.</p>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-tenue">Instituto Beltrán · SiGIC</p>
      </div>

      <ModalRechazo
        abierto={confirmandoRechazo}
        carrera={graduado.carrera}
        cargando={cargando}
        alCerrar={() => setConfirmandoRechazo(false)}
        alConfirmar={() => responder(onRechazar, 'No pudimos registrar tu respuesta. Probá de nuevo.')}
      />

      <Modal
        abierto={viendoHistorial}
        alCerrar={() => setViendoHistorial(false)}
        titulo="Ceremonias anteriores"
        descripcion={`Son sólo para consulta y no cambian tu respuesta para ${graduado.carrera || 'esta carrera'}.`}
        ancho="grande"
      >
        <ListaHistorialGraduado historial={anteriores} actualId={graduado.id} />
      </Modal>
    </div>
  )
}
