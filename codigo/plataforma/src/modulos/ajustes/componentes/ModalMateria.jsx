import { useState } from 'react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { Selector } from '@/compartido/diseno/componentes/Selector'
import { aniosDe } from '../datos/ajustes'

/** Nueva materia de una carrera. alGuardar(formulario) devuelve true si salió bien. */
export function ModalMateria({ carrera, docentes, alCerrar, alGuardar }) {
  const [formulario, setFormulario] = useState({ nombre: '', anio_cursada: 1, profesor_titular_id: '' })
  const [guardando, setGuardando] = useState(false)

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    const ok = await alGuardar(formulario)
    setGuardando(false)
    if (ok) alCerrar()
  }

  return (
    <Modal abierto alCerrar={alCerrar} ancho="chico" titulo="Nueva materia" descripcion={carrera.nombre}
      acciones={<><Boton onClick={alCerrar}>Cancelar</Boton><Boton variante="primario" type="submit" form="form-materia" cargando={guardando} disabled={!formulario.nombre.trim()}>Guardar</Boton></>}>
      <form id="form-materia" onSubmit={enviar} className="space-y-3">
        <CampoTexto etiqueta="Nombre de la materia" required autoFocus placeholder="Ej.: Redes y Conectividad" value={formulario.nombre} onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <Selector etiqueta="Año" value={formulario.anio_cursada} onChange={(e) => setFormulario({ ...formulario, anio_cursada: parseInt(e.target.value, 10) })}
            opciones={aniosDe(carrera).map((a) => ({ valor: a, texto: `${a}° año` }))} />
          <Selector etiqueta="Docente a cargo" value={formulario.profesor_titular_id} onChange={(e) => setFormulario({ ...formulario, profesor_titular_id: e.target.value })}
            placeholder="Sin docente por ahora" opciones={docentes.map((d) => ({ valor: d.id, texto: d.nombre }))} />
        </div>
      </form>
    </Modal>
  )
}
