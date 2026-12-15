import { Award, Download, FileSpreadsheet, Plus } from 'lucide-react'
import { Boton } from '@/compartido/diseno/componentes/Boton'

/** Título y acciones generales: descargar la lista, importar un Excel y agregar un docente. */
export function EncabezadoDocentes({ hayDocentes, alDescargar, alImportar, alAgregar }) {
  return (
    <header className="flex flex-col justify-between gap-4 border-b border-borde pb-5 lg:flex-row lg:items-center">
      <div className="flex items-center gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primario text-sobre-primario shadow-md"><Award size={22} /></div>
        <div>
          <h1 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Docentes</h1>
          <p className="mt-0.5 text-sm text-apagado">Los profesores y las materias que dictan. Se usan para la entrega de diplomas.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Boton icono={Download} variante="fantasma" disabled={!hayDocentes} onClick={alDescargar}>Descargar lista</Boton>
        <Boton id="btn-importar-docentes" icono={FileSpreadsheet} onClick={alImportar}>Importar Excel</Boton>
        <Boton id="btn-agregar-profesor" icono={Plus} variante="primario" onClick={alAgregar}>Agregar docente</Boton>
      </div>
    </header>
  )
}
