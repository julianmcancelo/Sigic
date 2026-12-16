import { Sparkles, Users, CheckCircle2 } from 'lucide-react'
import { Cargando } from '@/compartido/diseno/componentes/Cargando'
import { EstadoVacio } from '@/compartido/diseno/componentes/EstadoVacio'
import { Avatar } from './Avatar'
import { Buscador } from '@/compartido/diseno/componentes/Buscador'
import { InsigniaEstado } from './InsigniaEstado'

const COLUMNAS = ['Alumno', 'Identificación', 'Carrera', 'Ceremonia Asignada', 'Estado en Acto Activo']

/**
 * Pestaña del padrón histórico: todas las ceremonias juntas, marcando quién ya
 * está en la ceremonia mostrada (por DNI o por ceremonia_id).
 */
export function PadronGeneral({ registros, total, totalCeremonia, graduadosCeremonia, ceremoniaId, cargando, busqueda, alBuscar }) {
  const dnisEnCeremonia = new Set(graduadosCeremonia.map((g) => String(g.dni || '').replace(/\D/g, '')).filter(Boolean))
  const estaEnCeremonia = (g) => dnisEnCeremonia.has(String(g.dni || '').replace(/\D/g, '')) || String(g.ceremonia_id) === String(ceremoniaId)

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-slate-900 p-5 text-white shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <span className="block text-[10px] font-black uppercase tracking-widest text-amber-400">Archivo Central de Alumnos</span>
          <h3 className="text-base font-black tracking-tight sm:text-lg">Padrón General Institucional ({total} registros totales)</h3>
          <p className="max-w-xl text-xs font-medium text-slate-400">
            Registro histórico que reúne graduados de todas las colaciones anteriores y en curso. Permite verificar si una persona ya fue cargada, en qué fecha colacionó y evitar duplicaciones accidentales.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2">
          <Sparkles size={16} className="text-amber-400" />
          <div className="text-xs">
            <span className="block text-[10px] font-bold uppercase text-slate-400">En Ceremonia Activa</span>
            <strong className="font-mono text-sm text-emerald-400">{totalCeremonia} alumnos</strong>
          </div>
        </div>
      </div>

      <Buscador className="flex-1" valor={busqueda} alCambiar={alBuscar} placeholder="Buscar en el archivo histórico por nombre, DNI, carrera o nombre de colación..." />

      {cargando ? (
        <Cargando texto="Cargando padrón histórico completo..." />
      ) : registros.length === 0 ? (
        <EstadoVacio icono={Users} titulo="No se encontraron registros en el padrón general" descripcion="Verificá el término de búsqueda ingresado." />
      ) : (
        <div className="rounded-2xl border border-borde bg-superficie shadow-xs">
          <div className="min-h-[260px] overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-borde bg-entrada text-[10px] font-bold uppercase tracking-wider text-apagado">
                <tr>
                  {COLUMNAS.map((titulo) => <th key={titulo} className="px-4 py-3">{titulo}</th>)}
                  <th className="px-4 py-3 text-right">Verificación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borde">
                {registros.map((graduado) => (
                  <FilaHistorica key={graduado.id} graduado={graduado} enCeremonia={estaEnCeremonia(graduado)} />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

function FilaHistorica({ graduado, enCeremonia }) {
  return (
    <tr className="transition-colors hover:bg-entrada">
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-3">
          <Avatar nombre={graduado.nombre} tamano="chico" color={enCeremonia ? 'bg-emerald-600' : 'bg-slate-600'} />
          <div>
            <p className="text-sm font-bold leading-tight text-texto">{graduado.nombre}</p>
            <p className="mt-0.5 text-[11px] text-apagado">{graduado.correo || 'Sin correo registrado'}</p>
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5">
        <p className="font-mono font-bold text-texto-secundario">DNI {graduado.dni}</p>
        <p className="font-mono text-[10.5px] text-apagado">Leg: {graduado.legajo || '—'}</p>
      </td>
      <td className="px-4 py-3.5 font-semibold text-texto-secundario">{graduado.carrera || 'No especificada'}</td>
      <td className="px-4 py-3.5">
        <span className="block text-xs font-bold text-texto-secundario">
          {graduado.ceremoniaNombre || graduado.ceremonia_nombre || 'Sin ceremonia asignada'}
        </span>
        {graduado.ceremonia_fecha && <span className="text-[10px] font-medium text-tenue">Fecha: {graduado.ceremonia_fecha}</span>}
      </td>
      <td className="px-4 py-3.5">
        {enCeremonia ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-exito-suave px-2.5 py-1 text-[10.5px] font-black text-exito">
            <CheckCircle2 size={13} /> Registrado en ceremonia actual
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-borde bg-entrada px-2.5 py-1 text-[10.5px] font-bold text-apagado">
            No está en esta colación
          </span>
        )}
      </td>
      <td className="px-4 py-3.5 text-right"><InsigniaEstado graduado={graduado} /></td>
    </tr>
  )
}
