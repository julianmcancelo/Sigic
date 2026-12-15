import { ChevronDown, Smartphone } from 'lucide-react'
import { Insignia } from '@/compartido/diseno/componentes/Insignia'
import { estaActivo, esAdministrativo } from '../datos/personal'
import { DetallePersonal } from './DetallePersonal'

/** Una persona del equipo: quién es, qué hace y si puede trabajar en la ceremonia elegida. */
export function FilaPersonal({ persona, esUsuarioActual, expandido, alExpandir, alConectar, personal }) {
  const activo = estaActivo(persona)
  const administrativo = esAdministrativo(persona)
  const autorizado = !!personal.autorizados[String(persona.id)]
  const guardando = personal.guardandoAutorizacion === persona.id

  return (
    <article className={expandido ? 'bg-suave/40' : ''}>
      <div className="grid grid-cols-1 items-center gap-3 p-4 sm:grid-cols-12 sm:px-5">
        <div className="flex min-w-0 items-center gap-3 sm:col-span-5">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-black ${activo ? 'bg-suave text-acento' : 'bg-pista text-tenue'}`}>
            {persona.nombre?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-2 truncate text-sm font-bold text-texto">
              {persona.nombre} {esUsuarioActual && <Insignia tono="info">Vos</Insignia>}
            </p>
            <p className="truncate text-xs text-apagado">{persona.email}</p>
          </div>
        </div>

        <div className="sm:col-span-2">
          <span className="text-xs font-bold text-texto-secundario">{administrativo ? 'Administración' : 'Portería'}</span>
        </div>

        <div className="sm:col-span-3">
          {!activo ? (
            <Insignia tono="peligro">Suspendido</Insignia>
          ) : administrativo ? (
            <span className="text-xs text-apagado">Puede hacer todo</span>
          ) : (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-texto-secundario">
              <button type="button" role="switch" aria-checked={autorizado} aria-label={`${persona.nombre} puede controlar el ingreso`}
                onClick={() => personal.alternarAutorizacion(persona.id)} disabled={!personal.ceremoniaId || personal.ocupado}
                className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 cursor-pointer ${autorizado ? 'bg-exito' : 'bg-pista'}`}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${autorizado ? 'left-[22px]' : 'left-0.5'} ${guardando ? 'animate-pulse' : ''}`} />
              </button>
              <span className={autorizado ? 'text-exito' : 'text-apagado'}>{autorizado ? 'Puede trabajar' : 'Sin permiso'}</span>
            </label>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:col-span-2">
          {activo && (
            <button type="button" onClick={() => alConectar(persona)}
              className="inline-flex h-8 items-center gap-1.5 rounded-control border border-borde bg-superficie px-2.5 text-xs font-bold text-texto-secundario transition hover:bg-entrada cursor-pointer">
              <Smartphone size={14} /> Conectar celular
            </button>
          )}
          <button type="button" onClick={alExpandir} aria-expanded={expandido} aria-label={`Más opciones de ${persona.nombre}`} title="Más opciones"
            className="grid h-8 w-8 place-items-center rounded-control text-apagado transition hover:bg-entrada hover:text-texto cursor-pointer">
            <ChevronDown size={17} className={`transition ${expandido ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {expandido && <DetallePersonal persona={persona} personal={personal} />}
    </article>
  )
}
