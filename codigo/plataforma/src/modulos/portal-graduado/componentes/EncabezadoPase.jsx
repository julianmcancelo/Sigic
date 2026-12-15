import Image from 'next/image'
import { Edit3, LogOut } from 'lucide-react'

/** Barra superior del pase: logo, nombre y acciones. */
export function EncabezadoPase({ graduado, onEditarDatos, onCerrarSesion }) {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b border-borde bg-superficie/90 px-4 py-3.5 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="relative flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-borde bg-white p-1">
          <Image src="/logo-oficial.png" alt="Logo Beltrán" fill className="object-contain p-1" sizes="44px" priority />
        </div>
        <div>
          <span className="rounded-full bg-suave px-2.5 py-0.5 text-[10px] font-bold text-acento">Portal del graduado</span>
          <h1 className="mt-1 text-sm font-black leading-none tracking-tight text-texto">
            {graduado?.nombre || 'Graduado'} <span className="hidden text-xs font-medium text-apagado sm:inline">· {graduado?.carrera || 'Egresado'}</span>
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {onEditarDatos && (
          <button onClick={onEditarDatos} className="flex items-center gap-1.5 rounded-xl border border-borde bg-superficie px-3.5 py-2 text-xs font-bold text-texto-secundario transition hover:bg-entrada active:scale-95 cursor-pointer">
            <Edit3 size={14} className="text-acento" />
            <span className="hidden sm:inline">Modificar datos</span>
          </button>
        )}
        {onCerrarSesion && (
          <button onClick={onCerrarSesion} title="Cerrar sesión" className="flex items-center gap-1.5 rounded-xl border border-borde bg-entrada px-3.5 py-2 text-xs font-bold text-apagado transition hover:bg-peligro-suave hover:text-peligro active:scale-95 cursor-pointer">
            <LogOut size={14} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        )}
      </div>
    </header>
  )
}
