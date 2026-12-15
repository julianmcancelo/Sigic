import { ShieldCheck, CalendarDays, Smartphone, Volume2, VolumeX } from 'lucide-react'
import { URL_APK_OFICIAL, VERSION_APK, VERSION_APK_COMPLETA } from '@/modulos/ingreso/datos/constantes'

/** Título, ceremonia en curso (con selector de puesto) y acciones del turno. */
export function EncabezadoAcreditacion({ entorno, sonidoHabilitado, alAlternarSonido, onVolver, onCerrarSesion }) {
  const { ceremonia, ceremonias, cambiandoCeremonia, cambiarCeremonia } = entorno
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-borde bg-superficie p-4 shadow-xs sm:p-5">
      <div className="flex items-center gap-3.5">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-acento/30 bg-suave text-acento">
          <ShieldCheck size={24} />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-black tracking-tight text-texto sm:text-xl">Control de Acreditación</h1>
            <span className="flex items-center gap-1 rounded-full bg-exito-suave px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-exito">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" /> En vivo
            </span>
            <span className="hidden rounded-full bg-suave px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-acento sm:inline-flex">
              Portería v{VERSION_APK_COMPLETA}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-apagado">
              <CalendarDays size={13} className="text-acento" />
              {ceremonia?.nombre || 'Ceremonia en curso'} · {ceremonia?.lugar || 'Sede Central Beltrán'}
            </span>
            {ceremonias.length > 1 && (
              <label className="ml-1 flex items-center gap-1.5">
                <span className="text-[10px] font-extrabold uppercase text-apagado">Puesto:</span>
                <select
                  value={ceremonia?.id || ''}
                  onChange={(e) => cambiarCeremonia(e.target.value)}
                  disabled={cambiandoCeremonia}
                  title="Cambiar ceremonia activa para esta terminal"
                  className="rounded-lg border border-borde bg-entrada px-2 py-0.5 text-[11px] font-bold text-acento outline-none cursor-pointer"
                >
                  {ceremonias.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} {c.activa === 1 || c.activa === true ? '(Activa)' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <a
          href={URL_APK_OFICIAL}
          target="_blank"
          rel="noopener noreferrer"
          download
          title={`Descargar instalador APK oficial v${VERSION_APK} desde GitHub Releases`}
          className="flex items-center gap-1.5 rounded-xl bg-primario px-3.5 py-2 text-xs font-black text-sobre-primario shadow-xs transition hover:brightness-110 active:scale-95"
        >
          <Smartphone size={14} />
          <span className="hidden sm:inline">Descargar APK v{VERSION_APK}</span>
          <span className="sm:hidden">APK</span>
        </a>
        <button
          type="button"
          onClick={alAlternarSonido}
          aria-pressed={sonidoHabilitado}
          title={sonidoHabilitado ? 'Sonido activado' : 'Sonido desactivado'}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
            sonidoHabilitado ? 'border-acento/30 bg-suave text-acento' : 'border-borde bg-entrada text-tenue'
          }`}
        >
          {sonidoHabilitado ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <span className="hidden sm:inline">{sonidoHabilitado ? 'Sonido' : 'Silencio'}</span>
        </button>
        {onVolver && (
          <button type="button" onClick={onVolver} className="rounded-xl border border-borde bg-entrada px-4 py-2 text-xs font-bold text-texto-secundario transition hover:bg-pista active:scale-95 cursor-pointer">
            Volver
          </button>
        )}
        {onCerrarSesion && (
          <button type="button" onClick={onCerrarSesion} className="rounded-xl bg-peligro-suave px-4 py-2 text-xs font-bold text-peligro transition hover:brightness-95 active:scale-95 cursor-pointer">
            Cerrar Turno
          </button>
        )}
      </div>
    </header>
  )
}
