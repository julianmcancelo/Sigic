import { LogOut } from 'lucide-react'

/** Barra superior: logo, nombre de la ceremonia y «Cerrar sesión». */
export function EncabezadoPortal({ nombreCeremonia, alCerrarSesion }) {
  return (
    <header className="portal-encabezado sticky top-0 z-30 border-b border-borde/60">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-superficie shadow-sm ring-1 ring-borde">
            <img src="/logo.png" alt="" className="h-6 w-6 object-contain" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <b className="text-sm font-bold tracking-tight text-texto">SiGIC</b>
            <span className="truncate text-[11px] text-apagado">{nombreCeremonia || 'Instituto Tecnológico Beltrán'}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={alCerrarSesion}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-apagado transition hover:bg-peligro-suave hover:text-peligro cursor-pointer"
        >
          <LogOut size={14} aria-hidden="true" /> <span className="hidden sm:inline">Cerrar sesión</span><span className="sr-only sm:hidden">Cerrar sesión</span>
        </button>
      </div>
    </header>
  )
}
