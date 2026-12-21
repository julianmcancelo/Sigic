import { Edit3, LogOut } from 'lucide-react'

/** Barra superior del pase: logo, nombre y acciones. */
export function EncabezadoPase({ graduado, onEditarDatos, onCerrarSesion }) {
  return (
    <header className="portal-encabezado sticky top-0 z-40 flex items-center justify-between border-b border-borde/60 px-4 py-3 sm:px-8">
      <div className="flex items-center gap-3 sm:gap-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-superficie shadow-sm ring-1 ring-borde">
          <img src="/logo.png" alt="" className="h-6 w-6 object-contain" />
        </span>
        <div>
          <span className="rounded-full bg-suave px-2.5 py-0.5 text-[10px] font-bold text-acento">Portal del graduado</span>
          <h1 className="mt-1 text-sm font-black leading-none tracking-tight text-texto">
            {graduado?.nombre || 'Graduado'} <span className="hidden text-xs font-medium text-apagado sm:inline">· {graduado?.carrera || 'Egresado'}</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {onEditarDatos && (
          <button onClick={onEditarDatos} className="flex items-center gap-1.5 rounded-full border border-borde bg-superficie px-3.5 py-1.5 text-xs font-semibold text-texto-secundario transition hover:bg-entrada active:scale-95 cursor-pointer">
            <Edit3 size={14} className="text-acento" />
            <span className="hidden sm:inline">Modificar datos</span>
          </button>
        )}
        {onCerrarSesion && (
          <button onClick={onCerrarSesion} title="Cerrar sesión" className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-apagado transition hover:bg-peligro-suave hover:text-peligro active:scale-95 cursor-pointer">
            <LogOut size={14} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        )}
      </div>
    </header>
  )
}
