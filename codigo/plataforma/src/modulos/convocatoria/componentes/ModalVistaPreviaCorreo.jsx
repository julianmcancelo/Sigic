import { useMemo, useState } from 'react'
import { Monitor, Send, Smartphone } from 'lucide-react'
import { origenPortalGraduados } from '@/servidor/origen/origen-graduados'
import { enviarCorreoPrueba } from '@/cliente/api/ajustes'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CORREOS_VISTA_PREVIA, htmlVistaPrevia } from '@/modulos/convocatoria/datos/vistaPreviaCorreo'

const ANCHO_DISPOSITIVO = { escritorio: 640, celular: 390 }

/** Vista previa de los correos oficiales: muestra el HTML real que reciben los graduados. */
export function ModalVistaPreviaCorreo({ graduadoEjemplo, ceremonia, onCerrar, usuarioActual }) {
  const [correo, setCorreo] = useState('invitacion')
  const [dispositivo, setDispositivo] = useState('escritorio')
  const [enviandoPrueba, setEnviandoPrueba] = useState(false)
  const [mensajePrueba, setMensajePrueba] = useState(null)

  const html = useMemo(
    () => htmlVistaPrevia(correo, { graduado: graduadoEjemplo, ceremonia, origen: origenPortalGraduados() }),
    [correo, graduadoEjemplo, ceremonia],
  )

  async function enviarPrueba() {
    const destino = usuarioActual?.email || usuarioActual?.correo
    if (!destino) {
      setMensajePrueba({ tipo: 'error', texto: 'No encontramos tu correo para mandarte la prueba.' })
      return
    }
    setEnviandoPrueba(true)
    setMensajePrueba(null)
    try {
      await enviarCorreoPrueba(destino, correo)
      setMensajePrueba({ tipo: 'exito', texto: `Te mandamos una muestra de este correo a ${destino}.` })
    } catch (err) {
      setMensajePrueba({ tipo: 'error', texto: err.message || 'No se pudo enviar la prueba.' })
    } finally {
      setEnviandoPrueba(false)
    }
  }

  return (
    <Modal
      abierto
      alCerrar={onCerrar}
      ancho="grande"
      titulo="Vista previa de los correos"
      descripcion="Así le llegan a cada graduado, con datos de ejemplo."
      acciones={(
        <>
          {mensajePrueba && (
            <p role="status" className={`mr-auto self-center text-xs font-semibold ${mensajePrueba.tipo === 'exito' ? 'text-exito' : 'text-peligro'}`}>
              {mensajePrueba.texto}
            </p>
          )}
          <Boton icono={Send} cargando={enviandoPrueba} onClick={enviarPrueba}>Enviarme este correo</Boton>
          <Boton variante="primario" onClick={onCerrar}>Cerrar</Boton>
        </>
      )}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-full bg-pista p-1" role="tablist" aria-label="Correo">
          {CORREOS_VISTA_PREVIA.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={correo === item.id}
              onClick={() => setCorreo(item.id)}
              className={`rounded-full px-3 py-1.5 text-xs transition cursor-pointer ${correo === item.id ? 'bg-superficie font-bold text-texto shadow-sm' : 'font-semibold text-apagado hover:text-texto'}`}
            >
              {item.etiqueta}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-full bg-pista p-1" role="group" aria-label="Pantalla">
          {[['escritorio', Monitor, 'Escritorio'], ['celular', Smartphone, 'Celular']].map(([id, Icono, texto]) => (
            <button
              key={id}
              type="button"
              aria-pressed={dispositivo === id}
              onClick={() => setDispositivo(id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition cursor-pointer ${dispositivo === id ? 'bg-superficie font-bold text-texto shadow-sm' : 'font-semibold text-apagado hover:text-texto'}`}
            >
              <Icono size={14} aria-hidden="true" /> {texto}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-center overflow-hidden rounded-2xl border border-borde bg-fondo">
        <iframe
          title="Vista previa del correo"
          srcDoc={html}
          sandbox=""
          className="h-[60dvh] max-w-full border-0 bg-fondo transition-[width] duration-300"
          style={{ width: ANCHO_DISPOSITIVO[dispositivo] }}
        />
      </div>
    </Modal>
  )
}
