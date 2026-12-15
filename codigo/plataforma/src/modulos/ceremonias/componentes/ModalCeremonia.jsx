import { useState } from 'react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'

/**
 * Formulario para crear o editar una ceremonia. inicial: datos de partida
 * (con id si se edita). alGuardar(datos) lanza el error si algo falla.
 */
export function ModalCeremonia({ inicial, alCerrar, alGuardar }) {
  const editando = Boolean(inicial.id)
  const [datos, setDatos] = useState(inicial)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState(null)
  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    setGuardando(true)
    setError(null)
    try {
      await alGuardar(datos)
    } catch (err) {
      setError(err.message || 'No se pudo guardar la ceremonia.')
      setGuardando(false)
    }
  }

  return (
    <Modal abierto alCerrar={alCerrar} ancho="chico"
      titulo={editando ? 'Editar ceremonia' : 'Nueva ceremonia'}
      descripcion={editando ? null : 'Al crearla, pasa a ser la ceremonia con la que trabajás.'}
      acciones={(
        <>
          <Boton id={editando ? undefined : 'btn-cancelar-crear-ceremonia'} onClick={alCerrar}>Cancelar</Boton>
          <Boton id={editando ? undefined : 'btn-crear-submit-ceremonia'} variante="primario" type="submit" form="form-ceremonia" cargando={guardando}>
            {editando ? 'Guardar cambios' : 'Crear ceremonia'}
          </Boton>
        </>
      )}>
      <form id="form-ceremonia" onSubmit={enviar} className="space-y-4">
        <CampoTexto id="input-nombre-ceremonia" name="nombre" etiqueta="Nombre" required autoFocus placeholder="Ej: Colación 2026" value={datos.nombre} onChange={cambiar('nombre')} />
        <div className="grid grid-cols-2 gap-3">
          <CampoTexto id="input-fecha-ceremonia" name="fecha" etiqueta="Fecha del acto" type="date" required value={datos.fecha} onChange={cambiar('fecha')} />
          <CampoTexto id="input-max-invitados-ceremonia" etiqueta="Invitados por graduado" type="number" min="1" max="10" value={datos.max_invitados} onChange={cambiar('max_invitados')} />
        </div>
        <CampoTexto id="input-lugar-ceremonia" etiqueta="Lugar" value={datos.lugar} onChange={cambiar('lugar')} />
        <CampoTexto id="input-limite-ceremonia" etiqueta="Fecha límite para confirmar (opcional)" type="datetime-local" value={datos.fecha_limite_confirmacion} onChange={cambiar('fecha_limite_confirmacion')}
          ayuda="Los graduados ven hasta cuándo pueden confirmar. Desde la administración se puede cargar igual después." />
        {error && <p role="alert" className="rounded-xl bg-peligro-suave p-3 text-sm font-bold text-peligro">{error}</p>}
      </form>
    </Modal>
  )
}
