import { Users, FileSpreadsheet, Upload, Download, UserPlus } from 'lucide-react'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'

/** Padrón sin alumnos: guía para cargar con Excel o de a uno. */
export function PadronVacio({ alImportar, alDescargarPlantilla, alCargarManual }) {
  return (
    <div className="space-y-6 rounded-2xl border border-borde bg-entrada p-6 text-center sm:p-8">
      <div className="mx-auto max-w-md space-y-2">
        <div className="mb-1 inline-flex rounded-2xl border border-transparent bg-exito-suave p-3 text-exito">
          <Users size={28} />
        </div>
        <h3 className="text-base font-black tracking-tight text-texto">El padrón de graduados está vacío</h3>
        <p className="text-xs font-medium leading-relaxed text-apagado sm:text-sm">
          Cargá a los estudiantes de la colación para comenzar el flujo de acreditación e invitaciones:
        </p>
      </div>

      <div className="mx-auto grid max-w-2xl gap-4 text-left sm:grid-cols-2">
        <OpcionCarga
          icono={FileSpreadsheet}
          colorIcono="bg-emerald-500"
          etiqueta="Recomendado"
          claseEtiqueta="bg-exito-suave text-exito"
          titulo="Carga Masiva con Excel (.xlsx / .csv)"
          texto="Importá la nómina completa con DNI, legajo, correo y carrera en un solo paso."
          claseCaja="border-emerald-500/30 hover:border-emerald-500"
        >
          <button type="button" onClick={alImportar} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-xs transition hover:bg-emerald-500 active:scale-95 cursor-pointer">
            <Upload size={14} /> Subir Archivo Excel
          </button>
          <button type="button" onClick={alDescargarPlantilla} className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-bold text-exito transition hover:opacity-80 cursor-pointer">
            <Download size={13} /> Descargar plantilla modelo (.xlsx)
          </button>
        </OpcionCarga>

        <OpcionCarga
          icono={UserPlus}
          colorIcono="bg-primario"
          etiqueta="Manual"
          claseEtiqueta="bg-entrada text-texto-secundario"
          titulo="Carga Individual"
          texto="Registrá a un estudiante de forma individual completando el formulario."
          claseCaja="border-borde hover:border-acento"
        >
          <button type="button" onClick={alCargarManual} className="flex w-full items-center justify-center gap-2 rounded-xl bg-marca py-2.5 text-xs font-black uppercase tracking-wider text-sobre-marca shadow-xs transition hover:opacity-90 active:scale-95 cursor-pointer">
            <UserPlus size={14} /> Cargar Alumno Manualmente
          </button>
        </OpcionCarga>
      </div>
    </div>
  )
}

function OpcionCarga({ icono: Icono, colorIcono, etiqueta, claseEtiqueta, titulo, texto, claseCaja, children }) {
  return (
    <div className={`flex flex-col justify-between space-y-3 rounded-2xl border-2 bg-superficie p-5 transition ${claseCaja}`}>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className={`inline-block rounded-xl p-2 text-white shadow-xs ${colorIcono}`}><Icono size={18} /></span>
          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${claseEtiqueta}`}>{etiqueta}</span>
        </div>
        <h4 className="text-sm font-black text-texto">{titulo}</h4>
        <p className="text-xs font-medium leading-relaxed text-apagado">{texto}</p>
      </div>
      <div className="space-y-2 pt-2">{children}</div>
    </div>
  )
}

/** Hay alumnos pero ninguno coincide con la búsqueda o el filtro. */
export function SinCoincidencias() {
  return (
    <EstadoVacio
      icono={Users}
      titulo="Sin coincidencias para esta búsqueda"
      descripcion="Probá con otro término o limpiá los filtros activos."
    />
  )
}
