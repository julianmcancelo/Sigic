import { CheckCircle2, ChevronRight, KeyRound, Lock, QrCode, RefreshCw, ShieldCheck } from 'lucide-react'
import { estaActivo, esAdministrativo } from '../datos/personal'
import { DetallePersonal } from './DetallePersonal'

/** Una persona del equipo: identidad, rol, permiso en la ceremonia en foco y su detalle desplegable. */
export function FilaPersonal({ persona, esUsuarioActual, comprimido, expandido, alExpandir, alPaseQr, personal }) {
  const activo = estaActivo(persona)
  const administrativo = esAdministrativo(persona)
  const autorizado = !!personal.autorizados[String(persona.id)]
  const tamanoIcono = comprimido ? 14 : 16

  return (
    <article className={`transition-colors ${expandido ? 'bg-suave/40' : 'hover:bg-entrada/60'}`}>
      <div className={`grid grid-cols-1 items-center gap-3 transition-all sm:grid-cols-12 sm:gap-4 ${comprimido ? 'p-2.5 sm:px-6 sm:py-2' : 'p-4 sm:px-6 sm:py-3.5'}`}>
        <div className="flex min-w-0 items-center gap-3 sm:col-span-5">
          <div className={`flex shrink-0 items-center justify-center rounded-xl font-black ${comprimido ? 'h-8 w-8 text-xs' : 'h-10 w-10 rounded-2xl text-sm'} ${
            !activo ? 'bg-pista text-tenue' : administrativo ? 'bg-indigo-500/10 text-indigo-500' : 'bg-suave text-acento'
          }`}>
            {persona.nombre?.charAt(0)?.toUpperCase() || 'P'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className={`truncate font-black text-texto ${comprimido ? 'text-[11.5px]' : 'text-xs'}`}>{persona.nombre}</span>
              {esUsuarioActual && <span className="rounded-md bg-suave px-1.5 text-[8.5px] font-black uppercase text-acento">Vos</span>}
            </div>
            <span className={`block truncate font-semibold text-apagado ${comprimido ? 'text-[10px]' : 'text-[11px]'}`}>{persona.email}</span>
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className={`inline-flex items-center rounded-lg px-2.5 text-[9.5px] font-black uppercase tracking-wider ${comprimido ? 'py-0.5' : 'py-1'} ${
            administrativo ? 'bg-indigo-500/10 text-indigo-500' : 'bg-suave text-acento'
          }`}>
            {administrativo ? 'Administrativo' : 'Portería'}
          </span>
        </div>

        <div className="sm:col-span-3">
          {!activo ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-peligro"><Lock size={13} /> <span>Bloqueado</span></span>
          ) : administrativo ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-texto-secundario"><ShieldCheck size={14} className="text-indigo-500" /> <span>Gestión Total</span></span>
          ) : (
            <button
              type="button"
              onClick={() => personal.alternarAutorizacion(persona.id)}
              disabled={!personal.ceremoniaId || personal.ocupado}
              aria-pressed={autorizado}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 font-bold transition active:scale-95 disabled:opacity-60 cursor-pointer ${comprimido ? 'py-1 text-[11px]' : 'py-1.5 text-xs'} ${
                autorizado ? 'bg-exito-suave text-exito hover:brightness-95' : 'bg-pista text-texto-secundario hover:bg-entrada'
              }`}
            >
              {personal.guardandoAutorizacion === persona.id
                ? <RefreshCw size={13} className="animate-spin text-acento" />
                : autorizado ? <CheckCircle2 size={13} /> : <KeyRound size={13} className="text-tenue" />}
              <span>{autorizado ? 'Habilitado' : 'Sin permiso'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
          {activo && (
            <button type="button" onClick={() => alPaseQr(persona)} title="Generar Pase QR de acceso móvil" aria-label="Generar pase QR"
              className={`rounded-xl text-apagado transition hover:bg-suave hover:text-acento active:scale-95 cursor-pointer ${comprimido ? 'p-1.5' : 'p-2'}`}>
              <QrCode size={tamanoIcono} />
            </button>
          )}
          <button type="button" onClick={alExpandir} title="Ver detalle y permisos del operador" aria-expanded={expandido} aria-label="Ver detalle"
            className={`rounded-xl text-tenue transition hover:bg-entrada hover:text-texto active:scale-95 cursor-pointer ${comprimido ? 'p-1.5' : 'p-2'} ${expandido ? 'rotate-90 bg-entrada text-texto' : ''}`}>
            <ChevronRight size={comprimido ? 15 : 17} />
          </button>
        </div>
      </div>

      {expandido && <DetallePersonal persona={persona} alPaseQr={alPaseQr} personal={personal} />}
    </article>
  )
}
