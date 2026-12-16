import { useState } from 'react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'

/** Confirmación fuerte antes de borrar todo: hay que escribir RESET. */
export function ModalReinicio({ alCerrar, alConfirmar }) {
  const [texto, setTexto] = useState('')
  return (
    <Modal abierto alCerrar={alCerrar} ancho="chico" titulo="Borrar todo el sistema"
      descripcion="Se eliminan graduados, invitados, ceremonias y cuentas. Después se abre el asistente de configuración inicial. No se puede deshacer."
      acciones={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton variante="peligro" disabled={texto !== 'RESET'} onClick={alConfirmar}>Borrar todo</Boton></>}>
      <CampoTexto etiqueta="Para confirmar, escribí RESET" autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} />
    </Modal>
  )
}
