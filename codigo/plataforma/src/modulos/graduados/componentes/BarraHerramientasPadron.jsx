import { LayoutGrid, List, FileSpreadsheet, UserPlus, X, Download, Upload, Trash2, MoreHorizontal } from 'lucide-react'

const CLASE_OPCION_MENU = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold cursor-pointer'

/**
 * Cabecera del padrón: título, ceremonia, totales, selector de vista y acciones
 * (importar, nuevo alumno, plantilla, vaciar).
 */
export function BarraHerramientasPadron({
  sinEncabezado, ceremonia, totalGraduados, totalInvitados,
  modoVista, alCambiarVista, formularioAbierto,
  alImportar, alAlternarFormulario, alDescargarPlantilla, alVaciar,
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-borde pb-3 md:flex-row md:items-center">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {!sinEncabezado && <h2 className="text-xl font-black tracking-tight text-texto sm:text-2xl">Padrón de Graduados</h2>}
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-acento/25 bg-suave px-2.5 py-1 text-xs font-bold text-acento">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
            {ceremonia ? ceremonia.nombre : 'Ceremonia activa'}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-entrada px-2.5 py-1 text-xs font-bold text-texto-secundario">
            <strong className="text-texto">{totalGraduados}</strong> alumnos {totalInvitados > 0 ? `· ${totalInvitados} acomp.` : ''}
          </span>
        </div>
        {sinEncabezado && (
          <p className="mt-1 text-xs font-medium text-apagado">Nómina oficial de graduados y gestión de acompañantes para la ceremonia activa.</p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <div className="flex items-center rounded-xl border border-borde bg-entrada p-0.5">
          <BotonVista activo={modoVista === 'tarjetas'} alTocar={() => alCambiarVista('tarjetas')} titulo="Vista en cuadrícula (Tarjetas)" icono={LayoutGrid} />
          <BotonVista activo={modoVista === 'lista'} alTocar={() => alCambiarVista('lista')} titulo="Vista en tabla (Lista detallada)" icono={List} />
        </div>

        <button
          id="btn-importar-excel"
          type="button"
          onClick={alImportar}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-2.5 py-2 text-xs font-black text-white shadow-xs transition-all hover:bg-emerald-500 active:scale-95 cursor-pointer sm:gap-2 sm:px-3.5"
        >
          <FileSpreadsheet size={15} />
          <span className="hidden sm:inline">Importar Excel / CSV</span>
          <span className="sm:hidden">Importar</span>
        </button>

        <button
          type="button"
          onClick={alAlternarFormulario}
          className="inline-flex items-center gap-1.5 rounded-xl bg-primario px-2.5 py-2 text-xs font-black text-sobre-primario shadow-xs transition-all hover:brightness-110 active:scale-95 cursor-pointer sm:gap-2 sm:px-3.5"
        >
          {formularioAbierto ? <X size={15} /> : <UserPlus size={15} />}
          <span>{formularioAbierto ? 'Cerrar' : 'Nuevo Alumno'}</span>
        </button>

        <button
          type="button"
          onClick={alDescargarPlantilla}
          title="Descargar plantilla Excel modelo (.xlsx)"
          className="hidden items-center gap-1.5 rounded-xl border border-borde bg-superficie px-3 py-2 text-xs font-bold text-texto-secundario transition hover:bg-entrada cursor-pointer lg:inline-flex"
        >
          <Download size={14} className="text-apagado" />
          <span>Plantilla</span>
        </button>

        <details className="relative">
          <summary className="flex cursor-pointer list-none items-center rounded-xl border border-borde bg-superficie p-2 text-apagado transition hover:bg-entrada hover:text-texto" aria-label="Más opciones">
            <MoreHorizontal size={16} />
          </summary>
          <div className="absolute right-0 z-30 mt-1 w-52 overflow-hidden rounded-2xl border border-borde bg-superficie p-1.5 shadow-xl">
            <button type="button" onClick={alDescargarPlantilla} className={`${CLASE_OPCION_MENU} text-texto-secundario hover:bg-entrada`}>
              <Download size={14} className="text-apagado" /> Descargar plantilla Excel
            </button>
            <button type="button" onClick={alImportar} className={`${CLASE_OPCION_MENU} text-texto-secundario hover:bg-entrada`}>
              <Upload size={14} className="text-apagado" /> Importar archivo
            </button>
            {totalGraduados > 0 && (
              <button type="button" onClick={alVaciar} className={`${CLASE_OPCION_MENU} mt-1 border-t border-borde pt-1.5 text-peligro hover:bg-peligro-suave`}>
                <Trash2 size={14} /> Vaciar padrón completo
              </button>
            )}
          </div>
        </details>
      </div>
    </div>
  )
}

function BotonVista({ activo, alTocar, titulo, icono: Icono }) {
  return (
    <button
      type="button"
      onClick={alTocar}
      title={titulo}
      aria-pressed={activo}
      className={`rounded-lg p-1.5 transition-all cursor-pointer sm:p-2 ${activo ? 'bg-superficie font-bold text-texto shadow-xs' : 'text-tenue hover:text-texto'}`}
    >
      <Icono size={15} />
    </button>
  )
}
