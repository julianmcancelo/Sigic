import { useState } from 'react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'

/** Nueva carrera. alGuardar(formulario) devuelve true si salió bien. */
export function ModalCarrera({ alCerrar, alGuardar }) {
  const [formulario, setFormulario] = useState({ nombre: '', sigla: '', duracion_anios: 3 })
  const [guardando, setGuardando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    const ok = await alGuardar(formulario)
    setGuardando(false)
    if (ok) alCerrar()
  }

  return (
    <Modal abierto alCerrar={alCerrar} ancho="chico" titulo="Nueva carrera"
      acciones={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton variante="primario" type="submit" form="form-carrera" cargando={guardando} disabled={!formulario.nombre.trim()}>Guardar</Boton></>}>
      <form id="form-carrera" onSubmit={enviar} className="space-y-3">
        <CampoTexto etiqueta="Nombre de la carrera" required autoFocus placeholder="Ej.: Tecnicatura Superior en Ciberseguridad" value={formulario.nombre} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <CampoTexto etiqueta="Sigla" placeholder="Ej.: TSCS" value={formulario.sigla} onChange={(e) => setFormulario({ ...formulario, sigla: e.target.value })} />
          <CampoTexto etiqueta="Duración en años" type="number" min="1" max="6" value={formulario.duracion_anios} onChange={(e) => setFormulario({ ...formulario, duracion_anios: parseInt(e.target.value, 10) || 3 })} />
        </div>
      </form>
    </Modal>
  )
}
