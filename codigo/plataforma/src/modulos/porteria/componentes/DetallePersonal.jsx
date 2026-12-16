import { Check, Lock, Mail, Trash2, Unlock } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { CLASES_CONTROL } from '@/compartido/diseno/componentes/CampoTexto'
import { ROLES, estaActivo, esAdministrativo } from '../datos/personal'

/** Más opciones de una persona: su tarea, en qué ceremonias trabaja y su cuenta. */
export function DetallePersonal({ persona, personal }) {
  const activo = estaActivo(persona)
  const asignadas = (persona.ceremoniasAutorizadas || []).map(String)

  return (
    <div className="space-y-4 border-t border-borde bg-fondo px-5 py-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`rol-${persona.id}`} className="block text-xs font-bold text-texto-secundario">Tarea</label>
          <select id={`rol-${persona.id}`} value={persona.rol} onChange={(e) => personal.cambiarRol(persona.id, e.target.value)} className={`${CLASES_CONTROL} mt-1.5 cursor-pointer`}>
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.nombre}: {r.descripcion.toLowerCase()}</option>)}
          </select>
        </div>
        <div>
          <span className="block text-xs font-bold text-texto-secundario">Última vez que entró</span>
          <p className="mt-1.5 py-2 text-sm text-texto">{persona.ultimo_login ? new Date(persona.ultimo_login).toLocaleString('es-AR') : 'Todavía no entró nunca'}</p>
        </div>
      </div>

      {!esAdministrativo(persona) && (
        <div>
          <span className="block text-xs font-bold text-texto-secundario">Ceremonias en las que puede controlar el ingreso</span>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {personal.ceremonias.map((c) => {
              const asignada = asignadas.includes(String(c.id))
              return (
                <button key={c.id} type="button" aria-pressed={asignada} onClick={() => personal.alternarAutorizacion(persona.id, c.id)} disabled={!activo || personal.ocupado}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-control border px-3 text-xs font-bold transition disabled:opacity-60 cursor-pointer ${asignada ? 'border-acento bg-suave text-acento' : 'border-borde bg-superficie text-apagado hover:border-acento/40'}`}>
                  {asignada ? <Check size={13} /> : <span className="h-3 w-3 rounded border border-borde" />} {c.nombre}
                </button>
              )
            })}
            {!personal.ceremonias.length && <span className="text-xs text-tenue">Todavía no hay ceremonias.</span>}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <Boton tamano="chico" icono={Mail} cargando={personal.enviandoInvitacionId === persona.id} disabled={!activo} onClick={() => personal.enviarInvitacion(persona)}
            title="Le llega un correo con un enlace para entrar y crear su contraseña">
            Reenviar correo de acceso
          </Boton>
          <Boton tamano="chico" icono={activo ? Lock : Unlock} onClick={() => personal.alternarEstado(persona)}
            title={activo ? 'No va a poder entrar hasta que lo reactives' : 'Vuelve a poder entrar'}>
            {activo ? 'Suspender' : 'Reactivar'}
          </Boton>
        </div>
        <Boton tamano="chico" variante="peligro" icono={Trash2} cargando={personal.eliminandoId === persona.id} onClick={() => personal.eliminar(persona)}>Eliminar del equipo</Boton>
      </div>
    </div>
  )
}
