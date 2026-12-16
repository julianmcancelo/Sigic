import { useMemo, useState } from 'react'
import { FlaskConical } from 'lucide-react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { Pestanas } from '@/compartido/diseno/componentes/Pestanas'
import { Aviso } from '@/compartido/diseno/componentes/Aviso'
import { VistaCorreo } from '@/compartido/componentes/VistaCorreo'
import { generarPlantillaInvitacion, generarPlantillaCredencialCeremonia, asuntoInvitacion, asuntoCredencial } from '@/compartido/correo'
import { enviarCorreoPrueba } from '@/cliente/api/ajustes'
import { enlacePortal } from '../datos/convocatoria'

const PESTANAS = [
  { id: 'invitacion', texto: 'Invitación' },
  { id: 'recordatorio', texto: 'Recordatorio' },
  { id: 'credencial', texto: 'Credencial' },
]

/** Muestra los correos reales (los mismos que se mandan) con los datos de un graduado de ejemplo. */
export function ModalVistaPreviaCorreo({ graduadoEjemplo, ceremonia, onCerrar, usuarioActual }) {
  const [plantilla, setPlantilla] = useState('invitacion')
  const [enviando, setEnviando] = useState(false)
  const [mensaje, setMensaje] = useState(null)

  const g = graduadoEjemplo || { nombre: 'Sofía García', token: 'EJEMPLO' }
  const enlace = enlacePortal(g)

  const { html, asunto } = useMemo(() => {
    if (plantilla === 'credencial') {
      return {
        asunto: asuntoCredencial(ceremonia?.nombre),
        html: generarPlantillaCredencialCeremonia({
          nombre: g.nombre, ceremonia: ceremonia?.nombre || 'Ceremonia de graduación', fecha: ceremonia?.fecha || '',
          lugar: ceremonia?.lugar || '', asiento: g.asiento_id || 'baja-A-1', acceso: enlace,
          acompanantes: [{ nombre: 'Acompañante de ejemplo', relacion: 'Familiar', asiento: 'baja-C-4' }],
        }),
      }
    }
    const recordatorio = plantilla === 'recordatorio'
    return { asunto: asuntoInvitacion(recordatorio), html: generarPlantillaInvitacion(g.nombre, enlace, '', { ceremonia: ceremonia?.nombre, fecha: ceremonia?.fecha, lugar: ceremonia?.lugar, recordatorio }) }
  }, [plantilla, g.nombre, g.asiento_id, enlace, ceremonia?.nombre, ceremonia?.fecha, ceremonia?.lugar])

  const destino = usuarioActual?.email || usuarioActual?.correo
  async function probar() {
    setEnviando(true)
    setMensaje(null)
    try {
      await enviarCorreoPrueba(destino)
      setMensaje({ tipo: 'exito', texto: `Te mandamos un correo de prueba a ${destino}.` })
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message || 'No se pudo mandar la prueba.' })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal abierto alCerrar={onCerrar} ancho="grande" titulo="Así llegan los correos"
      descripcion={`Con los datos de ${g.nombre}, como ejemplo.`}
      acciones={<>
        {destino && <Boton icono={FlaskConical} onClick={probar} cargando={enviando}>Probar que el correo funciona</Boton>}
        <Boton variante="primario" onClick={onCerrar}>Cerrar</Boton>
      </>}>
      <div className="space-y-4">
        <Pestanas pestanas={PESTANAS} activa={plantilla} alCambiar={setPlantilla} />
        <p className="text-sm text-apagado">Asunto: <strong className="text-texto">{asunto}</strong></p>
        <Aviso mensaje={mensaje} alCerrar={() => setMensaje(null)} />
        <VistaCorreo html={html} alto={560} />
        {plantilla === 'recordatorio' && <p className="text-xs text-apagado">El recordatorio sale solo cuando le volvés a mandar la invitación a alguien que ya la recibió.</p>}
      </div>
    </Modal>
  )
}
