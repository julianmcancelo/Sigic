import { useState } from 'react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'

/** Cargar o corregir el correo de un graduado. alGuardar(correo) devuelve true si salió bien. */
export function ModalCorreo({ graduado, alCerrar, alGuardar }) {
  const [correo, setCorreo] = useState(graduado.correo || '')
  const [guardando, setGuardando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    const ok = await alGuardar(correo.trim())
    setGuardando(false)
    if (ok) alCerrar()
  }

  return (
    <Modal abierto alCerrar={alCerrar} ancho="chico" titulo={graduado.correo ? 'Corregir correo' : 'Cargar correo'} descripcion={`${graduado.nombre} · DNI ${graduado.dni}`}
      acciones={(
        <>
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton variante="primario" type="submit" form="form-correo" cargando={guardando} disabled={!correo.trim()}>Guardar</Boton>
        </>
      )}>
      <form id="form-correo" onSubmit={enviar}>
        <CampoTexto etiqueta="Correo" type="email" required autoFocus placeholder="nombre@correo.com" value={correo} onChange={(e) => setCorreo(e.target.value)} />
      </form>
    </Modal>
  )
}
