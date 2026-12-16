import Image from 'next/image'
import { LogOut } from 'lucide-react'

/** Barra superior: logo, nombre de la ceremonia y «Cerrar sesión». */
export function EncabezadoPortal({ nombreCeremonia, alCerrarSesion }) {
  return (
    <header className="sticky top-0 z-30 border-b border-borde bg-superficie/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="relative h-9 w-9 overflow-hidden rounded-xl border border-borde bg-white p-1">
            <Image src="/logo-oficial.png" alt="Logo Beltrán" fill className="object-contain" sizes="36px" />
          </div>
          <div>
            <p className="m-0 text-xs font-bold text-apagado">SiGIC · Instituto Beltrán</p>
            <p className="m-0 text-sm font-black text-texto">{nombreCeremonia}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={alCerrarSesion}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-borde px-3 text-sm font-bold text-texto-secundario transition hover:border-peligro/30 hover:bg-peligro-suave hover:text-peligro"
        >
          <LogOut size={16} aria-hidden="true" /> <span className="hidden sm:inline">Cerrar sesión</span><span className="sr-only sm:hidden">Cerrar sesión</span>
        </button>
      </div>
    </header>
  )
}
