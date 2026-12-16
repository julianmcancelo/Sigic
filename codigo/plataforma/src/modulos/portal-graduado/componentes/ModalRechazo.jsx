import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Pide confirmación antes de registrar que el graduado no va a participar. */
export function ModalRechazo({ abierto, carrera, cargando, alCerrar, alConfirmar }) {
  return (
    <Modal
      abierto={abierto}
      alCerrar={() => !cargando && alCerrar()}
      titulo="¿Seguro que no vas a participar?"
      ancho="chico"
      acciones={
        <>
          <Boton variante="secundario" onClick={alCerrar} disabled={cargando}>Volver</Boton>
          <Boton variante="peligro" onClick={alConfirmar} cargando={cargando}>Sí, no voy a participar</Boton>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-texto-secundario">
        Vale sólo para <strong>{carrera || 'esta carrera'}</strong> en esta ceremonia. Tus otras carreras o ceremonias no cambian.
      </p>
    </Modal>
  )
}
