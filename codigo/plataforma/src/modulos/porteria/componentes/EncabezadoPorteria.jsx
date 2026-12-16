import { ShieldCheck, Smartphone, UserPlus } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'
import { URL_APK_OFICIAL } from '@/compartido/datos/app-porteria'

/** Título de la pantalla y las dos acciones de todos los días. */
export function EncabezadoPorteria({ alNuevo }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md">
          <ShieldCheck size={24} />
        </div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Portería</h1>
          <p className="mt-0.5 text-sm text-apagado">Quién controla el ingreso en cada ceremonia y desde qué celular.</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <a href={URL_APK_OFICIAL} target="_blank" rel="noopener noreferrer" download
          className="inline-flex h-10 items-center gap-2 rounded-control border border-borde bg-superficie px-4 text-sm font-bold text-texto-secundario transition hover:bg-entrada">
          <Smartphone size={16} /> Descargar la app
        </a>
        <Boton variante="primario" icono={UserPlus} onClick={alNuevo}>Agregar persona</Boton>
      </div>
    </header>
  )
}
