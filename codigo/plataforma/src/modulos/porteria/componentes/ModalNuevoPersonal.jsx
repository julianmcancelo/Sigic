import { useState } from 'react'
import { Modal } from '@/compartido/diseno/componentes/Modal'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CampoTexto } from '@/compartido/diseno/componentes/CampoTexto'
import { ROLES } from '../datos/personal'

const FORMULARIO_VACIO = { nombre: '', email: '', password: '', rol: 'ADMINISTRATIVO', enviarInvitacion: true, autorizarEnCeremonia: true }

/** Alta de una cuenta del equipo, con invitación por correo o contraseña manual. */
export function ModalNuevoPersonal({ abierto, alCerrar, alCrear }) {
  const [datos, setDatos] = useState(FORMULARIO_VACIO)
  const [error, setError] = useState(null)
  const [creando, setCreando] = useState(false)
  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  async function enviar(e) {
    e.preventDefault()
    if (!datos.nombre || !datos.email) return setError('El nombre y el correo electrónico son obligatorios.')
    if (!datos.enviarInvitacion && !datos.password) return setError('Ingresá una contraseña o tildá el envío de invitación por correo.')
    setCreando(true)
    setError(null)
    try {
      await alCrear(datos)
      setDatos(FORMULARIO_VACIO)
      alCerrar()
    } catch (err) {
      setError(err.message || 'Error al intentar registrar el usuario.')
    } finally {
      setCreando(false)
    }
  }

  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Registrar / Invitar Personal"
      descripcion="Crear cuenta institucional para el equipo"
      ancho="chico"
      acciones={(
        <>
          <Boton onClick={alCerrar}>Cancelar</Boton>
          <Boton variante="primario" type="submit" form="form-nuevo-personal" cargando={creando}>Guardar e Invitar</Boton>
        </>
      )}
    >
      <form id="form-nuevo-personal" onSubmit={enviar} className="space-y-4">
        <CampoTexto etiqueta="Nombre Completo" value={datos.nombre} onChange={cambiar('nombre')} placeholder="Ej: Marcos Gómez" required />
        <CampoTexto etiqueta="Correo Electrónico" type="email" value={datos.email} onChange={cambiar('email')} placeholder="usuario@sigic.com" required />

        <fieldset>
          <legend className="mb-2 block text-xs font-bold text-texto-secundario">Rol Asignado</legend>
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map((r) => {
              const elegido = datos.rol === r.id
              return (
                <button key={r.id} type="button" aria-pressed={elegido} onClick={() => setDatos((d) => ({ ...d, rol: r.id }))}
                  className={`flex flex-col rounded-xl border p-2.5 text-left transition active:scale-95 cursor-pointer ${
                    elegido ? 'border-acento bg-suave ring-2 ring-acento/20' : 'border-borde bg-superficie hover:border-acento/40'
                  }`}>
                  <span className="mb-0.5 flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-texto">{r.nombre}</span>
                    <span className={`flex h-3 w-3 items-center justify-center rounded-full border ${elegido ? 'border-acento bg-acento' : 'border-borde'}`}>
                      {elegido && <span className="h-1 w-1 rounded-full bg-superficie" />}
                    </span>
                  </span>
                  <span className="text-[9px] font-semibold leading-tight text-apagado">{r.descripcion}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-suave p-3.5">
          <input type="checkbox" checked={datos.enviarInvitacion} onChange={cambiar('enviarInvitacion')} className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--sg-acento)]" />
          <span>
            <span className="block text-xs font-bold leading-tight text-texto">Enviar enlace de activación por correo electrónico</span>
            <span className="mt-0.5 block text-[11px] font-medium text-texto-secundario">El usuario recibirá un correo institucional para definir su propia contraseña privada.</span>
          </span>
        </label>

        {!datos.enviarInvitacion && (
          <CampoTexto etiqueta="Contraseña Manual" type="password" value={datos.password} onChange={cambiar('password')} placeholder="Mínimo 8 caracteres" required minLength={8} />
        )}

        <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-borde bg-entrada p-3.5">
          <input type="checkbox" checked={datos.autorizarEnCeremonia} onChange={cambiar('autorizarEnCeremonia')} className="h-4 w-4 cursor-pointer accent-[var(--sg-acento)]" />
          <span className="text-xs font-bold leading-snug text-texto-secundario">Habilitar automáticamente en la ceremonia en foco</span>
        </label>

        {error && <p role="alert" className="rounded-xl bg-peligro-suave p-3 text-xs font-bold text-peligro">{error}</p>}
      </form>
    </Modal>
  )
}
