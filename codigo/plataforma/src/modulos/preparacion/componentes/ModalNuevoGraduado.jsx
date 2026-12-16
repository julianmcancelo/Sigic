import { Modal } from '@/compartido/diseno/componentes/Modal'
import { FormularioGraduado } from '@/compartido/componentes/FormularioGraduado'

/** Alta de un graduado desde esta pantalla. Con asientoId, al crearlo queda sentado en esa butaca. */
export function ModalNuevoGraduado({ asientoId, alCerrar, alCreado }) {
  return (
    <Modal abierto alCerrar={alCerrar} titulo="Registrar nuevo graduado"
      descripcion={asientoId ? `Va a quedar sentado en la butaca ${asientoId}.` : 'Se suma al padrón de esta ceremonia.'}>
      <FormularioGraduado enModal={true} onCancelar={alCerrar} onCreado={alCreado} />
    </Modal>
  )
}
