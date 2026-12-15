import { Check, Lock, Mail, QrCode, Trash2, Unlock } from 'lucide-react'
import { ROLES, estaActivo, esAdministrativo } from '../datos/personal'

const CLASE_ETIQUETA = 'mb-1 block text-[10px] font-black uppercase tracking-wider text-apagado'
const CLASE_BOTON = 'inline-flex items-center gap-1.5 rounded-xl border border-borde bg-superficie px-3 py-1.5 text-xs font-bold text-texto-secundario transition hover:bg-entrada active:scale-95 disabled:opacity-50 cursor-pointer'

/** Detalle desplegado de una persona: rol, último ingreso, ceremonias habilitadas y acciones. */
export function DetallePersonal({ persona, alPaseQr, personal }) {
  const activo = estaActivo(persona)
  const asignadas = (persona.ceremoniasAutorizadas || []).map(String)

  return (
    <div className="space-y-4 border-t border-borde bg-fondo px-6 py-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={`rol-${persona.id}`} className={CLASE_ETIQUETA}>Cambiar Rol de Sistema</label>
          <select id={`rol-${persona.id}`} value={persona.rol} onChange={(e) => personal.cambiarRol(persona.id, e.target.value)}
            className="w-full rounded-xl border border-borde bg-entrada px-3 py-2 text-xs font-bold text-texto outline-none focus:border-acento cursor-pointer">
            {ROLES.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
        </div>
        <div>
          <span className={CLASE_ETIQUETA}>Último Ingreso</span>
          <div className="py-2 text-xs font-bold text-texto-secundario">
            {persona.ultimo_login ? new Date(persona.ultimo_login).toLocaleString('es-AR') : 'Nunca inició sesión'}
          </div>
        </div>
        <div>
          <span className={CLASE_ETIQUETA}>Estado de la Cuenta</span>
          <div className="py-1.5">
            <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold ${activo ? 'bg-exito-suave text-exito' : 'bg-peligro-suave text-peligro'}`}>
              <span className="h-2 w-2 rounded-full bg-current" />
              {activo ? 'Cuenta Habilitada' : 'Cuenta Bloqueada'}
            </span>
          </div>
        </div>
      </div>

      {!esAdministrativo(persona) && (
        <div className="border-t border-borde pt-2">
          <span className={`${CLASE_ETIQUETA} mb-2`}>Ceremonias en las que está habilitado este operador</span>
          <div className="flex flex-wrap gap-2">
            {personal.ceremonias.map((c) => {
              const asignada = asignadas.includes(String(c.id))
              return (
                <button key={c.id} type="button" aria-pressed={asignada}
                  onClick={() => personal.alternarAutorizacion(persona.id, c.id)}
                  disabled={!activo || personal.ocupado}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 disabled:opacity-60 cursor-pointer ${
                    asignada ? 'border-acento bg-suave text-acento' : 'border-borde bg-superficie text-apagado hover:border-acento/40'
                  }`}>
                  {asignada ? <Check size={13} /> : <span className="h-3 w-3 rounded border border-borde" />}
                  <span>{c.nombre}</span>
                </button>
              )
            })}
            {!personal.ceremonias.length && <span className="text-xs text-tenue">No hay ceremonias cargadas.</span>}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-borde pt-3">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => alPaseQr(persona)} disabled={!activo} title="Generar Pase QR de acceso móvil" className={`${CLASE_BOTON} bg-suave text-acento`}>
            <QrCode size={14} /> <span>Pase QR Móvil</span>
          </button>
          <button type="button" onClick={() => personal.enviarInvitacion(persona)} disabled={personal.enviandoInvitacionId === persona.id || !activo} className={CLASE_BOTON}>
            <Mail size={14} className="text-apagado" />
            <span>{personal.enviandoInvitacionId === persona.id ? 'Enviando…' : 'Enviar Invitación'}</span>
          </button>
          <button type="button" onClick={() => personal.alternarEstado(persona)} className={CLASE_BOTON}>
            {activo ? <Lock size={14} className="text-alerta" /> : <Unlock size={14} className="text-exito" />}
            <span>{activo ? 'Bloquear Cuenta' : 'Reactivar Cuenta'}</span>
          </button>
        </div>
        <button type="button" onClick={() => personal.eliminar(persona)} disabled={personal.eliminandoId === persona.id}
          className="inline-flex items-center gap-1.5 rounded-xl bg-peligro-suave px-3 py-1.5 text-xs font-bold text-peligro transition hover:brightness-95 active:scale-95 disabled:opacity-50 cursor-pointer">
          <Trash2 size={14} /> <span>Eliminar</span>
        </button>
      </div>
    </div>
  )
}
