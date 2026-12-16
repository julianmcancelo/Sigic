import { BarChart3, FileText, RefreshCw } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Título, acta del acto y actualizar. */
export function EncabezadoReportes({ ceremonia, cargando, alVerActa, alActualizar }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 lg:flex-row lg:items-center">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><BarChart3 size={22} /></div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Reportes</h1>
          <p className="mt-0.5 text-sm text-apagado">
            Cómo viene la ceremonia y las listas para descargar{ceremonia ? <> · <strong className="text-texto-secundario">{ceremonia.nombre}</strong></> : ''}.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Boton icono={RefreshCw} variante="fantasma" cargando={cargando} onClick={alActualizar}>Actualizar</Boton>
        <Boton icono={FileText} variante="primario" onClick={alVerActa}>Acta del acto</Boton>
      </div>
    </header>
  )
}
